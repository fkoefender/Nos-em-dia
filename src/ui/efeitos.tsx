import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { sorteador } from '../core/acaso';
import { CORACAO, QUADRO } from '../core/coracoes';
import { festejar } from '../nativo/vibrar';
import { T } from './base';
import { linhasParelhas } from './linhas';
import { useMovimento } from './prazer';
import { cor, fonte, LARGURA } from './tema';
import { tique } from './toque';

/** Os efeitos das telas curtas. Todos são só enfeite: sem movimento, cada um mostra direto o fim. */
const NATIVO = Platform.OS !== 'web';
/** Até quanto a letra grande do celular aumenta os textos daqui, que não têm como rolar. */
const CRESCE = 1.2;
const MUDO = { pointerEvents: 'none', accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const;

/** Falso para quem não deve ver festa agora, e em parte das vezes por sorteio: o enfeite fica calmo e nada comemora. */
export const Festa = createContext(false);
export const useFesta = () => useContext(Festa);
/** A tela tem fundo escuro: os papeizinhos escuros sumiriam nele. */
export const Escuro = createContext(false);

/** Vai de 0 a 1 uma vez, depois da espera. */
export function useLinha(ms: number, espera = 0, easing: (n: number) => number = Easing.linear) {
  const mover = useMovimento();
  const [v] = useState(() => new Animated.Value(0));
  // O jeito de andar não muda enquanto a tela está aberta.
  const [jeito] = useState(() => easing);
  useEffect(() => {
    if (!mover) return v.setValue(1);
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: ms, delay: espera, easing: jeito, useNativeDriver: NATIVO });
    a.start();
    return () => a.stop();
  }, [mover, v, ms, espera, jeito]);
  return v;
}
/** Vai de 0 a 1 sem parar. */
function useVolta(ms: number, ligado = true) {
  const mover = useMovimento() && ligado;
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!mover) return;
    v.setValue(0);
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: NATIVO }));
    a.start();
    return () => a.stop();
  }, [mover, v, ms]);
  return { v, mover };
}
/** Uma vibração ou outro aviso, na hora em que algo chega. Sem movimento, não acontece. */
export function useNaHora(ms: number, f: () => void, ligado = true) {
  const mover = useMovimento() && ligado;
  const ultima = useRef(f);
  useEffect(() => { ultima.current = f; });
  useEffect(() => {
    if (!mover) return;
    const t = setTimeout(() => ultima.current(), ms);
    return () => clearTimeout(t);
  }, [mover, ms]);
}

/** O coração do app, chapado, para voar e cair. */
export const CoracaoChapado = ({ t, tom }: { t: number; tom: string }) => (
  <Svg width={t} height={(t * QUADRO.a) / QUADRO.l} viewBox={`${QUADRO.x} ${QUADRO.y} ${QUADRO.l} ${QUADRO.a}`}><Path d={CORACAO.inteiro} fill={tom} /></Svg>
);

export type Vida = 'raios' | 'bolhas' | 'coracoes' | 'estrelas' | 'ondas';
/** O centro do que se mexe atrás, na altura da tela. */
const MEIO = 0.46;
const RAIOS = Array.from({ length: 12 }, (_, i) => {
  const p = (g: number) => `${(100 * Math.cos((g * Math.PI) / 180)).toFixed(2)} ${(100 * Math.sin((g * Math.PI) / 180)).toFixed(2)}`;
  return `M0 0L${p(i * 30)}L${p(i * 30 + 15)}Z`;
}).join('');
/** Cada peça tem o seu caminho, sempre o mesmo. `vezes` é inteiro, para a volta não ter emenda. */
const SOBEM = Array.from({ length: 11 }, (_, i) => ({ x: (i * 37 + 9) % 96, t: 26 + ((i * 29) % 46), fase: ((i * 61) % 100) / 100, vezes: 1 + (i % 2), dx: 10 + ((i * 13) % 22), lado: i % 3 ? 1 : -1 }));
const acaso = sorteador(7);
const PONTOS = Array.from({ length: 54 }, (_, i) => ({ x: acaso() * 100, y: acaso() * 100, t: 2 + (i % 4) * 1.3 }));

/** O fundo que nunca para, sempre bem claro sobre a cor da tela, para não disputar com o texto. */
export function FundoVivo({ tipo, tom }: { tipo: Vida; tom: string }) {
  const { width: l, height: a } = useWindowDimensions();
  const festa = useFesta();
  const { v } = useVolta(tipo === 'raios' ? 26_000 : tipo === 'estrelas' ? 3600 : tipo === 'ondas' ? 5200 : 13_000);
  const surge = useLinha(500, 150);
  const fase = (f: number, vezes = 1) => Animated.modulo(Animated.add(Animated.multiply(v, vezes), f), 1);
  // Os corações só aparecem na festa. Fora dela, a mesma subida é de bolhas.
  const coracoes = tipo === 'coracoes' && festa;
  // Montar as contas de cada peça uma vez só: elas não mudam enquanto a tela está aberta.
  const pecas = useMemo(() => SOBEM.map((p) => {
    const f = fase(p.fase, p.vezes);
    return {
      ...p,
      y: f.interpolate({ inputRange: [0, 1], outputRange: [a + 80, -120] }),
      balanca: f.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, p.dx * p.lado, 0, -p.dx * p.lado, 0] }),
      gira: f.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: ['-12deg', '12deg', '-12deg', '12deg', '-12deg'] }),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [a]);
  const R = Math.hypot(l / 2, a * Math.max(MEIO, 1 - MEIO));
  return (
    <Animated.View {...MUDO} style={[StyleSheet.absoluteFill, { overflow: 'hidden', opacity: surge }]}>
      {tipo === 'raios' ? (
        // Desenhado pequeno e aumentado: do tamanho da tela inteira, a figura pesaria na memória do celular.
        <Animated.View style={{ position: 'absolute', left: l / 2 - 160, top: a * MEIO - 160, transform: [{ scale: R / 158 }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
          <Svg width={320} height={320} viewBox="-100 -100 200 200"><Path d={RAIOS} fill={tom} opacity={0.42} /></Svg>
        </Animated.View>
      ) : tipo === 'ondas' ? (
        [0, 0.25, 0.5, 0.75].map((f) => {
          const x = fase(f);
          return <Animated.View key={f} style={{ position: 'absolute', left: l / 2 - 100, top: a * MEIO - 100, width: 200, height: 200, borderRadius: 100, backgroundColor: tom, opacity: x.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.3, 0] }), transform: [{ scale: x.interpolate({ inputRange: [0, 1], outputRange: [0.2, R / 90] }) }] }} />;
        })
      ) : tipo === 'estrelas' ? (
        [0, 1, 2].map((g) => (
          <Animated.View key={g} style={[StyleSheet.absoluteFill, { opacity: fase(g / 3).interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.2, 0.95, 0.2] }) }]}>
            {PONTOS.filter((_, i) => i % 3 === g).map((p, i) => <View key={i} style={{ position: 'absolute', left: `${p.x}%`, top: `${p.y}%`, width: p.t, height: p.t, borderRadius: p.t, backgroundColor: tom }} />)}
          </Animated.View>
        ))
      ) : (
        pecas.map((p, i) => (
          <Animated.View key={i} style={{ position: 'absolute', left: `${p.x}%`, top: 0, opacity: coracoes ? 0.55 : 0.4, transform: [{ translateY: p.y }, { translateX: p.balanca }, ...(coracoes ? [{ rotate: p.gira }] : [])] }}>
            {coracoes ? <CoracaoChapado t={p.t} tom={tom} /> : <View style={{ width: p.t, height: p.t, borderRadius: p.t, backgroundColor: tom }} />}
          </Animated.View>
        ))
      )}
    </Animated.View>
  );
}

const CANTOS = [[0.86, 0.8], [0.5, 0.46], [0.12, 0.84], [0.9, 0.16]] as const;
/** A cor da tela nova cresce em círculo por cima da anterior. */
export function Onda({ tom, i }: { tom: string; i: number }) {
  const { width: l, height: a } = useWindowDimensions();
  const v = useLinha(460, 0, Easing.out(Easing.cubic));
  const [x, y] = CANTOS[i % CANTOS.length];
  const R = Math.hypot(Math.max(x, 1 - x) * l, Math.max(y, 1 - y) * a);
  return <Animated.View {...MUDO} style={{ position: 'absolute', left: x * l - 60, top: y * a - 60, width: 120, height: 120, borderRadius: 60, backgroundColor: tom, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.01, (R / 60) * 1.05] }) }] }} />;
}

/** A tela inteira se aproxima bem devagar, para nunca ficar parada. */
export function Respira({ ms, children, style }: { ms: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useLinha(ms);
  const mover = useMovimento();
  return <Animated.View style={[style, mover && { transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.035] }) }] }]}>{children}</Animated.View>;
}

/** O texto chega palavra por palavra, cada uma com um pulinho. O leitor de tela lê a frase inteira. */
export function Palavras({ texto, espera = 0, passo = 70, tam = 28, tom = cor.tinta, meio, style }: { texto: string; espera?: number; passo?: number; tam?: number; tom?: string; /** Centralizado, em linhas de tamanho parecido. */ meio?: boolean; style?: StyleProp<TextStyle> }) {
  const { width, fontScale } = useWindowDimensions();
  const linhas = useMemo(() => (meio ? linhasParelhas(texto, (Math.min(width, LARGURA) - 48) / (tam * Math.min(fontScale, CRESCE))) : [texto.split(/\s+/)]), [texto, meio, width, tam, fontScale]);
  const total = linhas.reduce((n, l) => n + l.length, 0);
  const ms = total * passo + 380;
  const v = useLinha(ms, espera);
  const palavra = (p: string, i: number) => {
    const [de, ate] = [(i * passo) / ms, (i * passo + 380) / ms];
    const em = (f: number) => de + (ate - de) * f;
    const faixa = (saida: number[] | string[]) => v.interpolate({ inputRange: [0, ...(de ? [de] : []), em(0.55), em(0.8), ate, ...(ate < 1 ? [1] : [])], outputRange: [saida[0], ...(de ? [saida[0]] : []), saida[1], saida[2], saida[3], ...(ate < 1 ? [saida[3]] : [])] as string[] });
    return (
      <Animated.View key={i} style={{ opacity: faixa([0, 1, 1, 1] as never), transform: [{ translateY: faixa([tam * 0.7, -tam * 0.12, tam * 0.03, 0] as never) }, { rotate: faixa(['5deg', '-1.5deg', '0.5deg', '0deg']) }] }}>
        <T cresce={CRESCE} style={[{ fontFamily: fonte.titulo, fontSize: tam, lineHeight: tam * 1.18, color: tom }, style]}>{p}</T>
      </Animated.View>
    );
  };
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={texto}>
      {linhas.map((l, k) => {
        const antes = linhas.slice(0, k).flat().length;
        return <View key={k} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: tam * 0.25, justifyContent: meio ? 'center' : 'flex-start' }}>{l.map((p, j) => palavra(p, antes + j))}</View>;
      })}
    </View>
  );
}

/** O tranco de quando algo chega: cresce, passa um pouco e assenta. */
export function Soco({ espera, forca = 1.2, children, style }: { espera: number; forca?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useLinha(560, espera);
  const mover = useMovimento();
  const faixa = (saida: number[] | string[]) => v.interpolate({ inputRange: [0, 0.2, 0.45, 0.7, 1], outputRange: saida as string[] });
  return <Animated.View style={[style, mover && { transform: [{ scale: faixa([1, forca, 0.95, 1.03, 1]) }, { rotate: faixa(['0deg', '-2.5deg', '1.5deg', '-0.5deg', '0deg']) }] }]}>{children}</Animated.View>;
}

/** Bate na tela vindo de longe, como um carimbo. */
export function Selo({ espera, children, gira = -5, style }: { espera: number; children: ReactNode; gira?: number; style?: StyleProp<ViewStyle> }) {
  const v = useLinha(420, espera);
  useNaHora(espera + 200, tique);
  return (
    <Animated.View style={[{ alignSelf: 'center', opacity: v.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 1, 1] }), transform: [{ rotate: `${gira}deg` }, { scale: v.interpolate({ inputRange: [0, 0.48, 0.72, 1], outputRange: [2.6, 0.9, 1.06, 1] }) }] }, style]}>{children}</Animated.View>
  );
}
/** O carimbo com texto curto. */
export const Etiqueta = ({ espera, texto, fundo = cor.tinta, tom = cor.branco, gira }: { espera: number; texto: string; fundo?: string; tom?: string; gira?: number }) => (
  <Selo espera={espera} gira={gira} style={{ backgroundColor: fundo, borderRadius: 22, paddingVertical: 9, paddingHorizontal: 18 }}><T tipo="forte" cresce={1.2} style={{ color: tom, textAlign: 'center' }}>{texto}</T></Selo>
);

const CORES = [cor.coral, cor.ceu, cor.tinta, cor.branco, cor.sol, cor.coral];
const useCor = () => { const escuro = useContext(Escuro); return (tom: string) => (escuro && tom === cor.tinta ? cor.sol : tom); };
const ESTOURO = Array.from({ length: 30 }, (_, i) => {
  const a = (i / 30) * 2 * Math.PI + (i % 3) * 0.17;
  const longe = 0.78 + ((i * 37) % 60) / 100;
  return { x: Math.cos(a) * longe, y: Math.sin(a) * longe * 0.92, gira: `${((i * 97) % 540) - 270}deg`, tom: CORES[i % CORES.length], t: 9 + (i % 3) * 4, coracao: i % 3 === 0, redondo: i % 3 === 1 };
});
const FAISCAS = Array.from({ length: 12 }, (_, i) => i * 30);

/** Sai do meio de onde está: corações e papeizinhos na festa, só um brilho fora dela. `boa`: há o que comemorar. */
export function Estouro({ espera, raio = 170, boa = true }: { espera: number; raio?: number; boa?: boolean }) {
  const festa = useFesta() && boa;
  const mover = useMovimento();
  const pinta = useCor();
  const v = useLinha(festa ? 1500 : 700, espera);
  useNaHora(espera, festejar, festa);
  if (!mover) return null;
  const em = (saida: number[], entrada = [0, 1]) => v.interpolate({ inputRange: entrada, outputRange: saida });
  return (
    <View {...MUDO} style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, zIndex: 3 }}>
      {festa ? ESTOURO.map((p, i) => (
        <Animated.View key={i} style={{ position: 'absolute', left: -p.t / 2, top: -p.t / 2, opacity: em([0, 1, 1, 0], [0, 0.03, 0.62, 1]), transform: [{ translateX: em([0, p.x * raio * 0.78, p.x * raio * 0.95, p.x * raio], [0, 0.12, 0.3, 1]) }, { translateY: em([0, p.y * raio * 0.78, p.y * raio * 0.97, p.y * raio + 130], [0, 0.12, 0.3, 1]) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', p.gira] }) }, { scale: em([0.3, 1.3, 1], [0, 0.14, 1]) }] }}>
          {p.coracao ? <CoracaoChapado t={p.t * 1.9} tom={pinta(p.tom)} /> : <View style={{ width: p.t, height: p.redondo ? p.t : p.t * 1.6, borderRadius: p.redondo ? p.t : 2.5, backgroundColor: pinta(p.tom) }} />}
        </Animated.View>
      )) : FAISCAS.map((g) => (
        <Animated.View key={g} style={{ position: 'absolute', left: -2.5, top: -11, width: 5, height: 22, borderRadius: 3, backgroundColor: cor.branco, opacity: em([0, 0.9, 0], [0, 0.25, 1]), transform: [{ rotate: `${g}deg` }, { translateY: em([-raio * 0.45, -raio * 0.95]) }, { scaleY: em([0.4, 1.2, 0.3], [0, 0.5, 1]) }] }} />
      ))}
    </View>
  );
}

const CHUVA = Array.from({ length: 30 }, (_, i) => ({ x: (i * 41 + 5) % 100, t: 10 + ((i * 17) % 12), de: ((i * 53) % 60) / 100, dx: ((i * 31) % 60) - 30, gira: ((i * 131) % 720) - 360, tom: CORES[(i * 5) % CORES.length], coracao: i % 3 === 0, redondo: i % 3 === 1 }));
/** A chuva do fim: cai uma vez e acaba, para não atrapalhar a leitura. Só na festa. */
export function Chuva({ espera = 200 }: { espera?: number }) {
  const { height: a } = useWindowDimensions();
  const festa = useFesta();
  const mover = useMovimento();
  const v = useLinha(4200, espera);
  useNaHora(espera, festejar, festa);
  if (!festa || !mover) return null;
  return (
    <View {...MUDO} style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {CHUVA.map((p, i) => {
        const cai = (saida: number[] | string[]) => v.interpolate({ inputRange: [0, p.de + 0.001, p.de + 0.4, 1], outputRange: [saida[0], saida[0], saida[1], saida[1]] as string[] });
        return (
          <Animated.View key={i} style={{ position: 'absolute', left: `${p.x}%`, top: 0, transform: [{ translateY: cai([-60, a + 60]) }, { translateX: cai([0, p.dx]) }, { rotate: cai(['0deg', `${p.gira}deg`]) }] }}>
            {p.coracao ? <CoracaoChapado t={p.t * 1.7} tom={p.tom} /> : <View style={{ width: p.t, height: p.redondo ? p.t : p.t * 1.6, borderRadius: p.redondo ? p.t : 2.5, backgroundColor: p.tom }} />}
          </Animated.View>
        );
      })}
    </View>
  );
}

/** O número sobe até o valor, com um toque leve na mão a cada pedaço, e freia na chegada. */
export function Conta({ de = 0, ate, espera, ms = 1300, style, sinal = '' }: { de?: number; ate: number; espera: number; ms?: number; style: StyleProp<TextStyle>; sinal?: string }) {
  const mover = useMovimento();
  const [n, setN] = useState(de);
  useEffect(() => {
    if (!mover) return setN(ate);
    setN(de);
    const inicio = Date.now() + espera;
    const pedaco = Math.max(1, Math.abs(ate - de) / 14);
    let batidas = 0;
    const id = setInterval(() => {
      const f = Math.max(0, Math.min(1, (Date.now() - inicio) / ms));
      const x = de + (ate - de) * (1 - (1 - f) ** 3);
      setN(Math.round(x));
      const agora = Math.floor(Math.abs(x - de) / pedaco);
      if (agora > batidas) { batidas = agora; tique(); }
      if (f === 1) clearInterval(id);
    }, 33);
    return () => clearInterval(id);
  }, [de, ate, espera, ms, mover]);
  return <T cresce={1.1} style={style}>{n}{sinal}</T>;
}

/** A largura de cada algarismo na letra dos títulos. Com uma largura só para todos, o 1 ficaria solto. */
const LARGO = [0.66, 0.367, 0.553, 0.55, 0.604, 0.553, 0.568, 0.525, 0.555, 0.568];
/** O número gira como em um painel, casa por casa, da esquerda para a direita. */
export function Rolo({ n, espera, tam, tom, ms = 1100 }: { n: number; espera: number; tam: number; tom: string; ms?: number }) {
  const casas = String(n).split('').map(Number);
  const alto = tam * 1.12;
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={String(n)} style={{ flexDirection: 'row' }}>
      {casas.map((d, i) => (
        <View key={i} style={{ flexDirection: 'row' }}>
          {i && (casas.length - i) % 3 === 0 ? <T cresce={1} style={{ fontFamily: fonte.titulo, fontSize: tam, lineHeight: alto, color: tom }}>.</T> : null}
          <Casa d={d} tam={tam} alto={alto} tom={tom} espera={espera} ms={ms + i * 320} />
        </View>
      ))}
    </View>
  );
}
function Casa({ d, tam, alto, tom, espera, ms }: { d: number; tam: number; alto: number; tom: string; espera: number; ms: number }) {
  const v = useLinha(ms, espera, Easing.out(Easing.poly(3)));
  useNaHora(espera + ms * 0.86, tique);
  const folga = ((0.7 - LARGO[d]) * tam) / 2;
  return (
    <View style={{ height: alto, width: tam * 0.7, marginHorizontal: -folga, overflow: 'hidden' }}>
      <Animated.View style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [alto, -10 * alto] }) }] }}>
        {Array.from({ length: 11 }, (_, k) => <T key={k} cresce={1} style={{ fontFamily: fonte.titulo, fontSize: tam, lineHeight: alto, height: alto, textAlign: 'center', color: tom }}>{(d + k) % 10}</T>)}
      </Animated.View>
    </View>
  );
}

/** Uma bolinha por item em volta do número. As cheias acendem uma a uma, no tempo em que o número sobe. */
export function Roda({ cheios, total, lado, espera, ms = 1300, tom = cor.tinta, children }: { cheios: number; total: number; lado: number; espera: number; ms?: number; tom?: string; children: ReactNode }) {
  const b = Math.min(total < 7 ? 44 : 28, (Math.PI * lado * 0.56) / total);
  const r = lado / 2 - b / 2;
  const v = useLinha(ms + 300, espera);
  return (
    <View style={{ width: lado, height: lado, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
      <View {...MUDO} style={StyleSheet.absoluteFill}>
        {Array.from({ length: total }, (_, i) => {
          const a = (i / total) * 2 * Math.PI - Math.PI / 2;
          const onde = { position: 'absolute', left: lado / 2 + Math.cos(a) * r - b / 2, top: lado / 2 + Math.sin(a) * r - b / 2, width: b, height: b, borderRadius: b } as const;
          // O número freia na chegada, e as bolinhas freiam junto.
          const de = ((1 - (1 - (i + 1) / Math.max(1, cheios)) ** (1 / 3)) * ms) / (ms + 300);
          const ate = Math.min(1, de + 240 / (ms + 300));
          return (
            <View key={i}>
              <View style={[onde, { borderWidth: 2.5, borderColor: tom, opacity: 0.35 }]} />
              {i < cheios ? <Animated.View style={[onde, { backgroundColor: tom, transform: [{ scale: v.interpolate({ inputRange: [0, Math.max(0.0001, de), (de + ate) / 2 + 0.0001, ate + 0.0002, 1.001], outputRange: [0, 0, 1.45, 1, 1] }) }] }]} /> : null}
            </View>
          );
        })}
      </View>
      {children}
    </View>
  );
}

/** Os nomes passam depressa, freiam e param no certo. */
export function Roleta({ nomes, certo, espera, ms = 1900, tam = 38, largura, tom = cor.tinta, fundo }: { /** Os que só passam. */ nomes: string[]; certo: string; espera: number; ms?: number; tam?: number; largura: number; tom?: string; /** A cor da tela, para clarear os vizinhos enquanto passam. */ fundo: string }) {
  const lista = useMemo(() => [...Array.from({ length: 13 }, (_, i) => nomes[(i * 5) % Math.max(1, nomes.length)] ?? certo), certo], [nomes, certo]);
  const alto = tam * 1.5;
  const v = useLinha(ms, espera, Easing.out(Easing.poly(4)));
  const mover = useMovimento();
  // Um toque leve para cada nome que passa, cada vez mais devagar, como na roda.
  useEffect(() => {
    if (!mover) return;
    const n = lista.length - 1;
    const ts = Array.from({ length: n }, (_, k) => setTimeout(tique, espera + (1 - (1 - (k + 1) / (n + 0.02)) ** 0.25) * ms));
    return () => ts.forEach(clearTimeout);
  }, [mover, lista, espera, ms]);
  const apaga = useLinha(200, espera + ms - 60);
  const cabe = (t: string) => Math.min(tam, largura / (t.length * 0.55));
  const some = apaga.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const veu = { position: 'absolute', left: 0, right: 0, height: alto, backgroundColor: fundo, opacity: apaga.interpolate({ inputRange: [0, 1], outputRange: [0.62, 0] }) } as const;
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={certo} style={{ width: largura, height: alto * 3, overflow: 'hidden', alignSelf: 'center' }}>
      <Animated.View style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [alto, -(lista.length - 2) * alto] }) }] }}>
        {lista.map((t, i) => (
          <Animated.View key={i} style={{ height: alto, alignItems: 'center', justifyContent: 'center', opacity: i === lista.length - 1 ? 1 : some }}><T cresce={1} style={{ fontFamily: fonte.titulo, fontSize: cabe(t), lineHeight: alto, color: tom, textAlign: 'center' }}>{t}</T></Animated.View>
        ))}
      </Animated.View>
      <Animated.View style={[veu, { top: 0 }]} />
      <Animated.View style={[veu, { bottom: 0 }]} />
    </View>
  );
}

/** Três pontinhos de quem está escrevendo, e então o texto. */
export function Balao({ nome, texto, lado, fundo, espera, tam = 20 }: { nome: string; texto: string; lado: 'esquerda' | 'direita'; fundo: string; espera: number; tam?: number }) {
  const mover = useMovimento();
  const [abriu, setAbriu] = useState(false);
  useNaHora(espera + 750, () => { setAbriu(true); tique(); });
  const v = useLinha(320, espera, Easing.out(Easing.back(1.6)));
  const { v: volta } = useVolta(750, !abriu);
  const sai = lado === 'esquerda' ? -1 : 1;
  const mostra = abriu || !mover;
  return (
    <Animated.View style={{ alignSelf: lado === 'esquerda' ? 'flex-start' : 'flex-end', maxWidth: '88%', opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }), transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [70 * sai, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }}>
      <View accessible accessibilityLabel={`${nome}: ${texto}`} style={{ backgroundColor: fundo, borderRadius: 24, borderBottomLeftRadius: lado === 'esquerda' ? 6 : 24, borderBottomRightRadius: lado === 'direita' ? 6 : 24, paddingVertical: 14, paddingHorizontal: 18 }}>
        <T tipo="forte" cresce={1.2} style={{ fontSize: 15, lineHeight: 20, opacity: 0.75 }}>{nome}</T>
        <T cresce={1.2} style={{ fontFamily: fonte.titulo, fontSize: tam, lineHeight: tam * 1.28, color: cor.tinta, opacity: mostra ? 1 : 0 }}>{texto}</T>
        {mostra ? null : (
          <View {...MUDO} style={{ position: 'absolute', left: 18, top: 34 + (tam * 1.28 - 9) / 2, flexDirection: 'row', gap: 6 }}>
            {[0, 1, 2].map((k) => <Animated.View key={k} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: cor.tinta, transform: [{ translateY: Animated.modulo(Animated.add(volta, 1 - k * 0.16), 1).interpolate({ inputRange: [0, 0.25, 0.5, 1], outputRange: [0, -7, 0, 0] }) }] }} />)}
          </View>
        )}
      </View>
    </Animated.View>
  );
}

/** Um coração que bate, duas vezes e uma pausa. */
export function Batendo({ t, tom, espera = 0 }: { t: number; tom: string; espera?: number }) {
  const chega = useLinha(500, espera, Easing.out(Easing.back(2)));
  const { v } = useVolta(1050);
  return <Animated.View {...MUDO} style={{ alignSelf: 'center', transform: [{ scale: Animated.multiply(chega, v.interpolate({ inputRange: [0, 0.12, 0.24, 0.36, 0.52, 1], outputRange: [1, 1.16, 1.02, 1.12, 1, 1] })) }] }}><CoracaoChapado t={t} tom={tom} /></Animated.View>;
}

/** Uma faixa de luz que atravessa o cartão de tempos em tempos. */
export function Brilho({ largura }: { largura: number }) {
  const { v, mover } = useVolta(3200);
  if (!mover) return null;
  return <Animated.View {...MUDO} style={{ position: 'absolute', top: -80, bottom: -80, width: 54, backgroundColor: cor.branco, opacity: 0.2, transform: [{ translateX: v.interpolate({ inputRange: [0, 0.45, 1], outputRange: [-140, largura + 140, largura + 140] }) }, { rotate: '20deg' }] }} />;
}

/** Um pulso atrás do botão de assistir, enquanto ele está à vista. */
export function Pulso({ t, tom, ligado }: { t: number; tom: string; ligado: boolean }) {
  const { v, mover } = useVolta(1900, ligado);
  if (!mover) return null;
  return (
    <>
      {[0, 0.5].map((f) => {
        const x = Animated.modulo(Animated.add(v, f), 1);
        return <Animated.View key={f} {...MUDO} style={{ position: 'absolute', width: t, height: t, borderRadius: t, backgroundColor: tom, opacity: x.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }), transform: [{ scale: x.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] }) }] }} />;
      })}
    </>
  );
}
