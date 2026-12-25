import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect, Text as TextoSvg } from 'react-native-svg';
import { RETRO } from '../content/juntos';
import { NOME_APP } from '../content/textos';
import { planoDoCasal } from '../core/assinatura';
import { NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, NOME_NIVEL } from '../core/casal';
import { config } from '../core/config';
import { retrospectiva, type Retro } from '../core/retrospectiva';
import type { Passo } from '../core/tipos';
import { enviarDesenho } from '../nativo/imagem';
import { Botao, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { Entra, useMovimento } from '../ui/prazer';
import { diaMes } from '../ui/tempo';
import { cor, fonte, LARGURA } from '../ui/tema';
import { Toque } from '../ui/toque';

const [L, H] = [360, 540];
const NATIVO = Platform.OS !== 'web';
/** Metade da distância entre os centros, em raios. É a mesma ideia dos círculos de cada tema. */
const DISTANCIA: Record<Passo, number> = { desalinhados: 1.12, desalinhando: 0.95, alinhando: 0.68, alinhados: 0.42 };

/** Os dois círculos andando de uma distância a outra. A parte em comum se forma sozinha, dentro do círculo azul. */
function DoisCirculos({ de, para, raio, espera = 300 }: { de: number; para: number; raio: number; espera?: number }) {
  const mover = useMovimento();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!mover) return v.setValue(1);
    const a = Animated.timing(v, { toValue: 1, duration: 1400, delay: espera, easing: Easing.inOut(Easing.cubic), useNativeDriver: NATIVO });
    a.start();
    return () => a.stop();
  }, [mover, v, espera]);
  const x = (k: number) => v.interpolate({ inputRange: [0, 1], outputRange: [de * raio * k, para * raio * k] });
  const bola = { position: 'absolute', width: raio * 2, height: raio * 2, borderRadius: raio } as const;
  return (
    <View style={{ width: raio * 4.4, height: raio * 2, alignSelf: 'center', alignItems: 'center' }}>
      <Animated.View style={[bola, { backgroundColor: cor.sol, transform: [{ translateX: x(-1) }] }]} />
      <Animated.View style={[bola, { backgroundColor: cor.ceu, overflow: 'hidden', transform: [{ translateX: x(1) }] }]}>
        <Animated.View style={[bola, { backgroundColor: cor.coral, transform: [{ translateX: x(-2) }] }]} />
      </Animated.View>
    </View>
  );
}

/** O número sobe até o valor. */
function Conta({ ate, espera, style }: { ate: number; espera: number; style: object }) {
  const mover = useMovimento();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!mover) return setN(ate);
    const inicio = Date.now() + espera;
    const id = setInterval(() => {
      const f = Math.max(0, Math.min(1, (Date.now() - inicio) / 900));
      setN(Math.round(ate * (1 - (1 - f) ** 3)));
      if (f === 1) clearInterval(id);
    }, 33);
    return () => clearInterval(id);
  }, [ate, espera, mover]);
  return <T style={style}>{n}</T>;
}

const gigante = { fontFamily: fonte.titulo, fontSize: 132, lineHeight: 138, color: cor.tinta } as const;
const grande = { fontSize: 40, lineHeight: 45 } as const;

/** As telas que têm o que mostrar, na ordem. A última é sempre o cartão. */
function montar(r: Retro, agora: number, cartao: ReactNode): { id: string; fundo: string; claro?: boolean; corpo: ReactNode }[] {
  const pontos = r.totalSemanas <= 53 ? r.totalSemanas : 0;
  return [
    { id: 'abre', fundo: cor.tinta, claro: true, corpo: (
      <>
        <DoisCirculos de={1.12} para={0.42} raio={72} />
        <View style={{ height: 28 }} />
        <Entra espera={900} ms={500}><T tipo="grande" style={[grande, { color: cor.branco }]}>{r.titulo} {RETRO.cuidando}</T></Entra>
        <Entra espera={1400} ms={500}><T style={{ color: cor.branco, fontSize: 18, lineHeight: 26 }}>{diaMes(r.desde)} a {diaMes(agora)}</T></Entra>
      </>
    ) },
    { id: 'semanas', fundo: cor.sol, corpo: (
      <>
        <Entra ms={400}><T tipo="titulo">{RETRO.semanasTeaser}</T></Entra>
        <Entra espera={1100} ms={350} de="dentro"><Conta ate={r.semanas} espera={1100} style={gigante} /></Entra>
        <Entra espera={1900} ms={400}><T tipo="titulo">{RETRO.semanasDe(r.semanas, r.totalSemanas)}</T></Entra>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {Array.from({ length: pontos }, (_, i) => (
            <Entra key={i} de="dentro" ms={220} espera={1300 + i * Math.min(70, 1400 / pontos)}>
              <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2.5, borderColor: cor.tinta, backgroundColor: i < r.semanas ? cor.tinta : 'transparent' }} />
            </Entra>
          ))}
        </View>
      </>
    ) },
    ...(r.tema ? [{ id: 'tema', fundo: cor.ceuClaro, corpo: (
      <>
        <Entra ms={400}><T tipo="titulo">{RETRO.temaTeaser}</T></Entra>
        <View style={{ height: 24 }} />
        <DoisCirculos de={DISTANCIA[r.tema.de]} para={DISTANCIA[r.tema.para]} raio={62} espera={1000} />
        <View style={{ height: 24 }} />
        <Entra espera={1300} ms={450}><T tipo="grande" style={grande}>{r.tema.nome}</T></Entra>
        <Entra espera={2100} ms={450}><T style={{ fontSize: 18, lineHeight: 26 }}>De {NOME_NIVEL[r.tema.de]} para <T tipo="forte" style={{ fontSize: 18, lineHeight: 26 }}>{NOME_NIVEL[r.tema.para]}</T></T></Entra>
      </>
    ) }] : []),
    ...(r.combinados || r.sonhos ? [{ id: 'combinados', fundo: cor.coral, corpo: (
      <>
        <Entra ms={400}><T tipo="titulo">{RETRO.combinadosTeaser}</T></Entra>
        <Entra espera={900} ms={350} de="dentro"><Conta ate={r.combinados || r.sonhos} espera={900} style={gigante} /></Entra>
        <Entra espera={1500} ms={400}><T tipo="titulo">{(r.combinados ? RETRO.combinados(r.combinados) : RETRO.sonhos(r.sonhos)).replace(/^\d+ /, '')}</T></Entra>
        {r.ultimoCombinado ? <Entra espera={2100} ms={450} style={{ marginTop: 14 }}><T>{RETRO.ultimo}</T><T tipo="sub">“{r.ultimoCombinado}”</T></Entra> : null}
        {r.combinados && r.sonhos ? <Entra espera={2700} ms={400} style={{ marginTop: 18, alignSelf: 'flex-start' }}><View style={{ backgroundColor: cor.tinta, borderRadius: 24, paddingVertical: 10, paddingHorizontal: 18 }}><T tipo="forte" style={{ color: cor.branco }}>E {RETRO.sonhos(r.sonhos)}</T></View></Entra> : null}
      </>
    ) }] : []),
    ...(r.dia ? [{ id: 'dia', fundo: cor.ceu, corpo: (
      <>
        <Entra ms={400}><T tipo="titulo">{RETRO.diaTeaser}</T></Entra>
        <Entra espera={1200} ms={400} de="dentro"><T tipo="grande" style={{ fontSize: 64, lineHeight: 72 }}>{RETRO.dias[r.dia.qual]}</T></Entra>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 24, height: 176 }}>
          {r.dia.vezes.map((n, d) => (
            <Entra key={d} espera={500 + d * 90} ms={350} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
              <View style={{ alignSelf: 'stretch', height: 10 + (130 * n) / Math.max(...r.dia!.vezes), borderRadius: 8, backgroundColor: d === r.dia!.qual ? cor.tinta : cor.branco }} />
              <T tipo="forte" style={{ fontSize: 14, lineHeight: 20 }}>{RETRO.dias[d][0]}</T>
            </Entra>
          ))}
        </View>
      </>
    ) }] : []),
    { id: 'cartao', fundo: cor.sol, corpo: cartao },
  ];
}

/** Telas curtas que passam sozinhas: tocar à direita avança, à esquerda volta, segurar para. Só o cartão do fim pode sair do aparelho, e só no toque. */
export function Retrospectiva() {
  const { e, agora } = useLoja();
  const nav = useNavigation();
  const mover = useMovimento();
  const desenho = useRef<ComponentRef<typeof Svg>>(null);
  const [aviso, setAviso] = useState('');
  // A tela não muda enquanto é vista, mesmo se chegar algo novo do par.
  const [{ r, em }] = useState(() => ({ r: retrospectiva(e, agora, config.previa), em: agora }));
  const vale = !!retrospectiva(e, agora, config.previa);
  const [i, setI] = useState(0);
  const [leitor, setLeitor] = useState(false);
  const [segura, setSegura] = useState(false);
  const [v] = useState(() => new Animated.Value(0));
  const passou = useRef(0);
  const segurou = useRef(false);

  // Com leitor de tela, nada passa sozinho. No navegador, a resposta é sempre sim, então não serve.
  useEffect(() => {
    if (!NATIVO) return;
    AccessibilityInfo.isScreenReaderEnabled().then(setLeitor, () => {});
    const s = AccessibilityInfo.addEventListener('screenReaderChanged', setLeitor);
    return () => s.remove();
  }, []);

  const linhas = r ? ([r.semanas && RETRO.semanas(r.semanas), r.combinados && RETRO.combinados(r.combinados), r.sonhos && RETRO.sonhos(r.sonhos)].filter((x) => !!x) as string[]) : [];
  const cartao = r ? (
    <Entra de="dentro" ms={450} style={{ flex: 1, maxHeight: 480 }}>
      <Svg ref={desenho} width="100%" height="100%" viewBox={`0 0 ${L} ${H}`} accessibilityLabel={`${NOME_APP}. ${r.titulo} ${RETRO.cuidando}. ${linhas.join('. ')}`}>
        <Defs><ClipPath id="retro"><Circle cx={138} cy={186} r={84} /></ClipPath></Defs>
        <Rect width={L} height={H} rx={28} fill={cor.tinta} />
        <TextoSvg x={28} y={50} fill={cor.sol} fontSize={20} fontFamily={fonte.titulo}>{NOME_APP}</TextoSvg>
        <Circle cx={138} cy={186} r={84} fill={cor.sol} />
        <Circle cx={222} cy={186} r={84} fill={cor.ceu} />
        <G clipPath="url(#retro)"><Circle cx={222} cy={186} r={84} fill={cor.coral} /></G>
        <TextoSvg x={28} y={350} fill={cor.branco} fontSize={36} fontFamily={fonte.titulo}>{r.titulo}</TextoSvg>
        <TextoSvg x={28} y={390} fill={cor.branco} fontSize={36} fontFamily={fonte.titulo}>{RETRO.cuidando}</TextoSvg>
        {linhas.map((t, k) => <TextoSvg key={t} x={28} y={436 + k * 26} fill={cor.branco} fontSize={17} fontFamily={fonte.corpo}>{t}</TextoSvg>)}
      </Svg>
    </Entra>
  ) : null;
  const telas = r && vale ? montar(r, em, cartao) : [];
  const ultima = i === telas.length - 1;
  const sozinha = mover && !leitor && telas.length > 0 && !ultima;

  const ir = (k: number) => {
    if (k < 0 || k >= telas.length) return;
    passou.current = 0;
    v.setValue(0);
    setSegura(false);
    setI(k);
  };
  useEffect(() => {
    if (!sozinha || segura) return;
    const a = Animated.timing(v, { toValue: 1, duration: config.retrospectiva.telaMs * (1 - passou.current), easing: Easing.linear, useNativeDriver: false });
    a.start(({ finished }) => {
      if (!finished) return;
      passou.current = 0;
      v.setValue(0);
      setI(i + 1);
    });
    return () => v.stopAnimation((x) => void (passou.current = x));
  }, [i, sozinha, segura, v]);

  if (!telas.length) {
    return (
      <Tela voltar titulo={RETRO.titulo}>
        <T tipo="titulo">{NAO_DISPONIVEL}</T>
        <T>{NAO_DISPONIVEL_EXPLICA}</T>
      </Tela>
    );
  }
  const t = telas[i];
  const tom = t.claro ? cor.branco : cor.tinta;
  const lado = (nome: string, k: number, largura: `${number}%`) => (
    <Toque tipo="link" accessibilityRole="button" accessibilityLabel={nome} disabled={k < 0} delayLongPress={250}
      onPress={() => ir(k)}
      onLongPress={() => { segurou.current = true; setSegura(true); }}
      onPressOut={() => { if (segurou.current) setSegura(false); segurou.current = false; }}
      style={{ width: largura }} />
  );
  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: t.fundo }}>
      <View style={{ flex: 1, width: '100%', maxWidth: LARGURA, alignSelf: 'center', paddingHorizontal: 24 }}>
        <View accessible accessibilityLabel={`Tela ${i + 1} de ${telas.length}`} style={{ flexDirection: 'row', gap: 5, paddingTop: 12 }}>
          {telas.map((x, k) => (
            <View key={x.id} style={{ flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' }}>
              <View style={[StyleSheet.absoluteFill, { backgroundColor: tom, opacity: 0.25 }]} />
              {k < i || (k === i && !sozinha) ? <View style={[StyleSheet.absoluteFill, { backgroundColor: tom }]} /> : null}
              {k === i && sozinha ? <Animated.View style={{ height: 4, backgroundColor: tom, width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} /> : null}
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
          <T tipo="forte" style={{ flex: 1, color: tom }}>{RETRO.titulo}</T>
        </View>
        <View key={t.id} style={{ flex: 1, justifyContent: 'center', gap: 6, paddingBottom: ultima ? 12 : 48 }}>{t.corpo}</View>
        {/* As áreas de toque ficam por cima do conteúdo e abaixo dos botões. */}
        {ultima ? null : <View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>{lado('Tela anterior', i - 1, '32%')}{lado('Próxima tela', i + 1, '68%')}</View>}
        {ultima ? (
          <View style={{ gap: 6, paddingBottom: 12 }}>
            <T tipo="pequeno" style={{ color: cor.tinta }}>{RETRO.aviso}</T>
            {aviso ? <T tipo="forte">{aviso}</T> : null}
            {config.previa && planoDoCasal(e, agora)?.plano !== config.retrospectiva.plano ? <T tipo="pequeno" style={{ color: cor.tinta }}>Só na prévia: no app, a retrospectiva vem com o plano Completo, depois de 3 meses.</T> : null}
            <Botao texto="Compartilhar" onPress={() => void enviarDesenho(desenho.current, 'nos-em-dia.png', { width: L * 3, height: H * 3 }).then(setAviso)} />
            <Botao jeito="texto" texto={RETRO.deNovo} onPress={() => { setAviso(''); ir(0); }} />
          </View>
        ) : null}
        <Toque tipo="voltar" accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={8} onPress={() => nav.goBack()} style={{ position: 'absolute', top: 18, right: 14, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M6 6l12 12M18 6L6 18" stroke={tom} strokeWidth={2.4} strokeLinecap="round" /></Svg>
        </Toque>
      </View>
    </SafeAreaView>
  );
}

/** A entrada na História: mostra o que é antes de abrir. */
export function ConviteRetrospectiva() {
  const { e, agora } = useLoja();
  const nav = useNavigation();
  const r = retrospectiva(e, agora, config.previa);
  if (!r) return null;
  const n = montar(r, agora, null).length;
  return (
    <Toque tipo="link" accessibilityRole="button" accessibilityLabel={`${RETRO.titulo}. ${RETRO.assistir(n)}`} onPress={() => nav.navigate('Retrospectiva')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: cor.tinta, borderRadius: 28, padding: 20, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: cor.sol, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z" fill={cor.tinta} /></Svg>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T tipo="sub" style={{ color: cor.branco }}>{RETRO.titulo}</T>
        <T style={{ color: cor.branco }}>{RETRO.assistir(n)}</T>
      </View>
    </Toque>
  );
}
