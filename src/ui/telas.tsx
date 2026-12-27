import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { StackActions, useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { config } from '../core/config';
import type { Passo } from '../core/tipos';
import { Botao, FundoForte, T } from './base';
import { Escuro, Festa, FundoVivo, Onda, Pulso, Respira, type Vida } from './efeitos';
import { useNaTela } from './grafico';
import { larguraDe, nomeEmLinhas } from './linhas';
import { Entra, useMovimento } from './prazer';
import { cor, fonte, LARGURA } from './tema';
import { tique, Toque } from './toque';

const NATIVO = Platform.OS !== 'web';
/** Metade da distância entre os centros, em raios. É a mesma ideia dos círculos de cada tema. */
export const DISTANCIA: Record<Passo, number> = { desalinhados: 1.12, desalinhando: 0.95, alinhando: 0.68, alinhados: 0.42 };

/** O nome dentro de um círculo: diminui para caber, e o composto vai em duas linhas. */
export function NomeNoCirculo({ nome, largura, maior }: { nome: string; largura: number; maior: number }) {
  const linhas = nomeEmLinhas(nome);
  const tam = Math.min(linhas.length > 1 ? maior * 0.8 : maior, largura / (Math.max(...linhas.map(larguraDe)) + 0.5));
  return <View style={{ width: largura, alignItems: 'center' }}>{linhas.map((x, k) => <T key={k} cresce={1} style={{ fontFamily: fonte.titulo, fontSize: tam, lineHeight: tam * 1.2, color: cor.tinta }}>{x}</T>)}</View>;
}

/** Os dois círculos andando de uma distância a outra. A parte em comum se forma sozinha, dentro do segundo círculo. */
export function DoisCirculos({ de, para, raio, espera = 300, ms = 1400, bate, nomes }: { de: number; para: number; raio: number; espera?: number; ms?: number; /** Chegam depressa, passam um pouco e voltam, como em um encontro. */ bate?: boolean; /** Um nome em cada círculo, fora da parte em comum. */ nomes?: [string, string] }) {
  const mover = useMovimento();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!mover) return v.setValue(1);
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: ms, delay: espera, easing: bate ? Easing.out(Easing.back(1.5)) : Easing.inOut(Easing.cubic), useNativeDriver: NATIVO });
    a.start();
    return () => a.stop();
  }, [mover, v, espera, ms, bate]);
  const x = (k: number) => v.interpolate({ inputRange: [0, 1], outputRange: [de * raio * k, para * raio * k] });
  const bola = { position: 'absolute', width: raio * 2, height: raio * 2, borderRadius: raio } as const;
  // O nome fica na parte que é só daquele círculo.
  const livre = Math.max(raio * 0.8, para * raio * 2 - 10);
  const nome = (n: string, k: 1 | -1) => (
    <Animated.View style={[bola, { alignItems: k < 0 ? 'flex-start' : 'flex-end', justifyContent: 'center', transform: [{ translateX: x(k) }] }]}>
      <NomeNoCirculo nome={n} largura={livre} maior={30} />
    </Animated.View>
  );
  return (
    <View accessible={!!nomes} accessibilityLabel={nomes?.join(' e ')} style={{ width: raio * 4.4, height: raio * 2, alignSelf: 'center', alignItems: 'center' }}>
      <Animated.View style={[bola, { backgroundColor: cor.sol, transform: [{ translateX: x(-1) }] }]} />
      <Animated.View style={[bola, { backgroundColor: cor.ceu, overflow: 'hidden', transform: [{ translateX: x(1) }] }]}>
        <Animated.View style={[bola, { backgroundColor: cor.coral, transform: [{ translateX: x(-2) }] }]} />
      </Animated.View>
      {nomes ? nome(nomes[0], -1) : null}
      {nomes ? nome(nomes[1], 1) : null}
    </View>
  );
}

export type TelaCurta = {
  id: string;
  fundo: string;
  claro?: boolean;
  /** O que se mexe atrás, e de que cor. */
  vida: [Vida, string];
  /** Quanto fica antes de passar sozinha. */
  ms?: number;
  /** Com função, a tela sabe o palpite da pessoa. */
  corpo: ReactNode | ((palpite?: string) => ReactNode);
  /** Opções para tocar. Quem não toca vê a resposta do mesmo jeito, na tela seguinte. */
  palpite?: string[];
  /** O que só a pessoa deve ler: a tela passa sem mostrar, e só o toque no botão descobre. `ms`: o tempo de ler, contado do toque. */
  coberta?: { botao: string; aberta: ReactNode; ms: number };
};

const CORES_DO_PALPITE = [cor.sol, cor.ceu, cor.branco];
/** Um toque escolhe e já leva para a resposta. O palpite não fica guardado e não entra no registro de toques. */
function Palpite({ opcoes, escolhido, escolher }: { opcoes: string[]; escolhido?: string; escolher: (x: string) => void }) {
  return (
    <View style={{ gap: 12, marginTop: 26 }}>
      {opcoes.map((x, k) => (
        <Entra key={x} de={k % 2 ? 'lado' : 'outroLado'} espera={650 + k * 130} ms={320}>
          <Toque sigiloso tipo="escolha" accessibilityRole="button" accessibilityState={{ selected: escolhido === x }} onPress={() => escolher(x)}
            style={({ pressed }) => ({ minHeight: 60, borderRadius: 30, paddingVertical: 12, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: CORES_DO_PALPITE[k % 3], opacity: escolhido && escolhido !== x ? 0.35 : 1, transform: [{ scale: escolhido === x ? 1.05 : pressed ? 0.96 : 1 }] })}>
            <T cresce={1.2} style={{ fontFamily: fonte.titulo, fontSize: 21, lineHeight: 27, color: cor.tinta, textAlign: 'center' }}>{x}</T>
          </Toque>
        </Entra>
      ))}
    </View>
  );
}

/** Telas curtas que passam sozinhas: tocar à direita avança, à esquerda volta, segurar para. `fim` é o que fica embaixo da última. */
export function TelasCurtas({ titulo, telas, fim, festa, por }: { titulo: string; telas: TelaCurta[]; /** Há comemoração, e não só movimento. */ festa: boolean; /** Por cima da última tela, como a chuva do fim. */ por?: ReactNode; fim: (deNovo: () => void) => ReactNode }) {
  const nav = useNavigation();
  const mover = useMovimento();
  const [i, setI] = useState(0);
  const [antes, setAntes] = useState(telas[0].fundo);
  const [leitor, setLeitor] = useState(false);
  const [segura, setSegura] = useState(false);
  const [palpite, setPalpite] = useState<string>();
  const [abriu, setAbriu] = useState(false);
  const [v] = useState(() => new Animated.Value(0));
  const passou = useRef(0);
  const segurou = useRef(false);
  /** A tela de agora, para o que só acontece um instante depois. */
  const aqui = useRef(0);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);

  // Com leitor de tela, nada passa sozinho. No navegador, a resposta é sempre sim, então não serve.
  useEffect(() => {
    if (!NATIVO) return;
    AccessibilityInfo.isScreenReaderEnabled().then(setLeitor, () => {});
    const s = AccessibilityInfo.addEventListener('screenReaderChanged', setLeitor);
    return () => s.remove();
  }, []);

  const t = telas[i];
  const ultima = i === telas.length - 1;
  const sozinha = mover && !leitor && !ultima;
  const descoberta = abriu ? t.coberta : undefined;
  const fechada = abriu ? undefined : t.coberta;
  const comBotao = !!t.palpite || !!fechada;
  const ms = descoberta?.ms ?? t.ms ?? (t.palpite ? config.telas.palpiteMs : config.telas.ms);

  const ir = (k: number) => {
    if (k < 0 || k >= telas.length) return;
    clearTimeout(espera.current);
    passou.current = 0;
    v.setValue(0);
    setSegura(false);
    setAbriu(false);
    setAntes(telas[aqui.current].fundo);
    aqui.current = k;
    setI(k);
  };
  const irDepois = useRef(ir);
  useEffect(() => { irDepois.current = ir; });
  const descobrir = () => { passou.current = 0; v.setValue(0); tique(); setAbriu(true); };
  const escolher = (x: string) => {
    setPalpite(x);
    clearTimeout(espera.current);
    // Um instante para ver a própria escolha acender.
    espera.current = setTimeout(() => { if (aqui.current === i) irDepois.current(i + 1); }, mover ? 420 : 0);
  };
  useEffect(() => {
    if (!sozinha || segura) return;
    const a = Animated.timing(v, { toValue: 1, duration: ms * (1 - passou.current), easing: Easing.linear, useNativeDriver: false });
    a.start(({ finished }) => { if (finished) irDepois.current(i + 1); });
    return () => v.stopAnimation((x) => void (passou.current = x));
  }, [i, sozinha, segura, v, ms]);
  // Um toque leve a cada troca de tela.
  useEffect(() => { if (i && mover) tique(); }, [i, mover]);

  const tom = t.claro ? cor.branco : cor.tinta;
  const lado = (nome: string, k: number, largura: `${number}%`) => (
    <Toque tipo="link" accessibilityRole="button" accessibilityLabel={nome} disabled={k < 0} delayLongPress={250}
      onPress={() => ir(k)}
      onLongPress={() => { segurou.current = true; setSegura(true); }}
      onPressOut={() => { if (segurou.current) setSegura(false); segurou.current = false; }}
      style={{ width: largura }} />
  );
  /** As áreas de toque. Onde há botão, ficam embaixo dele; nas outras telas, por cima de tudo. */
  const areas = ultima ? null : <View key="areas" style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>{lado('Tela anterior', i - 1, '32%')}{lado('Próxima tela', i + 1, '68%')}</View>;
  const conteudo = descoberta ? descoberta.aberta : typeof t.corpo === 'function' ? t.corpo(palpite) : t.corpo;
  const corpo = (
    <View key={abriu ? `${t.id}-aberta` : t.id} pointerEvents={comBotao ? 'box-none' : ultima ? 'auto' : 'none'} style={[{ justifyContent: 'center' }, ultima ? { flexGrow: 1, paddingBottom: 12 } : { flex: 1, paddingBottom: 40 }]}>
      <FundoForte fundo={t.fundo}>
        <View pointerEvents={comBotao ? 'none' : 'auto'} style={{ flexShrink: 1 }}>
          {mover && !ultima ? <Respira ms={ms}>{conteudo}</Respira> : conteudo}
        </View>
        {t.palpite ? <Palpite opcoes={t.palpite} escolhido={palpite} escolher={escolher} /> : null}
        {fechada ? <Entra de="baixo" espera={900} ms={350} style={{ marginTop: 26, alignSelf: 'center' }}><Botao sigiloso texto={fechada.botao} onPress={descobrir} /></Entra> : null}
      </FundoForte>
    </View>
  );
  return (
    <Festa.Provider value={festa}><Escuro.Provider value={!!t.claro}>
      <View style={{ flex: 1, backgroundColor: antes, overflow: 'hidden' }}>
        <Onda key={`onda${i}`} i={i} tom={t.fundo} />
        <FundoVivo key={`vida${i}`} tipo={t.vida[0]} tom={t.vida[1]} />
        <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1 }}>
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
              <T tipo="forte" cresce={1.2} style={{ flex: 1, color: tom }}>{titulo}</T>
            </View>
            {ultima ? (
              // Só a última rola, e só quando a letra grande ou a tela pequena não deixam tudo caber.
              <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
                {corpo}
                <View style={{ gap: 6, paddingBottom: 12 }}>{fim(() => ir(0))}</View>
              </ScrollView>
            ) : comBotao ? [areas, corpo] : [corpo, areas]}
            <Toque tipo="voltar" accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={8} onPress={() => nav.goBack()} style={{ position: 'absolute', top: 18, right: 14, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M6 6l12 12M18 6L6 18" stroke={tom} strokeWidth={2.4} strokeLinecap="round" /></Svg>
            </Toque>
          </View>
        </SafeAreaView>
        {ultima ? por : null}
      </View>
    </Escuro.Provider></Festa.Provider>
  );
}

const Tocar = ({ t, tom }: { t: number; tom: string }) => (
  <Svg width={t} height={t} viewBox="0 0 24 24"><Path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z" fill={tom} /></Svg>
);

export type OutrasTelas = { titulo: string; detalhe: string; rota: 'Retrospectiva' } | { titulo: string; detalhe: string; rota: 'RelatorioEmTelas'; lado: 'nosso' | 'meu' };
/** No fim, o caminho para as próximas telas. Só abre no toque: nada começa sozinho. */
export function ASeguir({ x }: { x: OutrasTelas }) {
  const nav = useNavigation();
  return (
    <Entra de="baixo" espera={500} ms={400}>
      <Toque tipo="link" accessibilityRole="button" accessibilityLabel={`A seguir: ${x.titulo}. ${x.detalhe}`} onPress={() => nav.dispatch(x.rota === 'Retrospectiva' ? StackActions.replace('Retrospectiva') : StackActions.replace('RelatorioEmTelas', { lado: x.lado }))}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: cor.branco, borderRadius: 22, paddingVertical: 11, paddingHorizontal: 14, opacity: pressed ? 0.85 : 1 })}>
        <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
          <Pulso t={42} tom={cor.coral} ligado />
          <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: cor.coral, alignItems: 'center', justifyContent: 'center' }}><Tocar t={19} tom={cor.tinta} /></View>
        </View>
        <View style={{ flex: 1 }}>
          <T tipo="forte">{x.titulo}</T>
          <T tipo="pequeno">{x.detalhe}</T>
        </View>
      </Toque>
    </Entra>
  );
}

/** O convite para assistir: diz o que é antes de abrir. O botão pulsa enquanto está à vista, e "Novo" some depois que a pessoa assiste. */
export function ConviteTelas({ titulo, detalhe, claro, novo, onPress }: { titulo: string; detalhe: string; /** Para ficar ao lado de um cartão escuro. */ claro?: boolean; /** Há resultado que a pessoa ainda não viu em telas. */ novo?: boolean; onPress: () => void }) {
  const { caixa, vista } = useNaTela();
  const tom = claro ? cor.tinta : cor.branco;
  const [fundo, bola, seta] = claro ? [cor.coral, cor.tinta, cor.sol] : [cor.tinta, cor.sol, cor.tinta];
  return (
    <Toque tipo="link" accessibilityRole="button" accessibilityLabel={`${novo ? 'Novo. ' : ''}${titulo}. ${detalhe}`} onPress={onPress} style={({ pressed }) => ({ overflow: 'hidden', backgroundColor: fundo, borderRadius: 28, opacity: pressed ? 0.85 : 1 })}>
      <View ref={caixa} collapsable={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20 }}>
        <View style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
          <Pulso t={56} tom={bola} ligado={vista} />
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: bola, alignItems: 'center', justifyContent: 'center' }}><Tocar t={24} tom={seta} /></View>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          {novo ? <View style={{ alignSelf: 'flex-start', backgroundColor: cor.sol, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 2, marginBottom: 2 }}><T tipo="forte" style={{ fontSize: 14, lineHeight: 19 }}>Novo</T></View> : null}
          <T tipo="sub" style={{ color: tom }}>{titulo}</T>
          <T style={{ color: tom }}>{detalhe}</T>
        </View>
      </View>
    </Toque>
  );
}
