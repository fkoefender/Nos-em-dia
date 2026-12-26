import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Dimensions, Easing, Platform, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { porNome } from '../content/grupos';
import { SENTIR_FAZER_LEGENDA, SENTIR_FAZER_NOME } from '../content/textos';
import { diasDeHistorico, naJanela, planoDoCasal, planos } from '../core/assinatura';
import { NOME_NIVEL } from '../core/casal';
import { config } from '../core/config';
import type { Direcao, Equilibrio } from '../core/medicao';
import { DIA } from '../core/seguranca';
import type { Passo } from '../core/tipos';
import { Botao, T } from './base';
import { useMovimento } from './prazer';
import { dataCurta, diaMes, periodo, semanaOuMais } from './tempo';
import { useLoja } from './loja';
import { Toque } from './toque';
import { cor } from './tema';

/** Da esquerda para a direita, do mais distante ao mais próximo. O meio do caminho tem dois lados: Desalinhando e Alinhando. */
const FAIXAS: { id: Passo; nome: string }[] = (['desalinhados', 'desalinhando', 'alinhando', 'alinhados'] as const).map((id) => ({ id, nome: NOME_NIVEL[id] }));
/** Em que ponto da pista, contado em colunas. */
const lugarDoPasso = (p: Passo) => FAIXAS.findIndex((c) => c.id === p) + 0.5;
/** De onde o tema veio, sempre com o nome da posição em que ele está. */
export function fraseDoCaminho(direcao: Exclude<Direcao, 'primeira'>, hoje: Passo, antes?: Passo): string {
  if (antes && antes !== hoje) return `${direcao === 'revista' ? 'Com as respostas revistas, passou' : 'Passou'} de ${NOME_NIVEL[antes]} para ${NOME_NIVEL[hoje]}.`;
  return `Continua em ${NOME_NIVEL[hoje]}${{ revista: ', com as respostas revistas', perto: ', mais perto que na anterior', igual: ', quase igual à anterior', longe: ', mais longe que na anterior' }[direcao]}.`;
}
/** O período em que cada medição valeu. Duas no mesmo dia: a primeira leva a hora. A que começou antes do histórico do plano só diz até quando foi. */
const quando = (em: number, proxima: number | undefined, agora: number, janela: number) => {
  if (!proxima) return semanaOuMais(em, agora);
  if (em < janela) return `até ${diaMes(proxima)}`;
  const d = new Date(em);
  return new Date(proxima).toDateString() === d.toDateString() ? `${diaMes(em)}, ${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}` : periodo(em, proxima);
};

/** Diz se o meio do gráfico está à vista. Fora da tela nada se mexe. */
export function useNaTela() {
  const naFrente = useIsFocused();
  const caixa = useRef<ComponentRef<typeof View>>(null);
  const [vista, setVista] = useState(false);
  const [largura, setLargura] = useState(0);
  useEffect(() => {
    if (!naFrente) return setVista(false);
    const olhar = setInterval(() => caixa.current?.measureInWindow((_x, y, l, h) => {
      // O aviso de tamanho pode falhar no navegador, e sem largura nenhuma bolinha aparece.
      if (l) setLargura(l);
      const meio = y + Math.min(h, 300) / 2;
      setVista(!!h && meio > 0 && meio < Dimensions.get('window').height - 40);
    }), 300);
    return () => clearInterval(olhar);
  }, [naFrente]);
  return { caixa, vista, largura, setLargura };
}

/**
 * A bolinha nunca fica parada: sai da última posição, desliza até a atual, balança e recomeça.
 * Ela some antes de recomeçar, para ninguém ler a volta como se o tema tivesse andado para trás. Sem posição anterior, só balança.
 */
function Bola({ de, x, y, viva, vazia, t = 20 }: { de?: number; x: number; y: number; viva: boolean; vazia?: boolean; t?: number }) {
  const mover = useMovimento() && viva;
  const [v] = useState(() => ({ ida: new Animated.Value(0), cor: new Animated.Value(0), balanco: new Animated.Value(0) }));
  const anda = de !== undefined && de !== x;
  useEffect(() => {
    const ir = (valor: Animated.Value, toValue: number, duration: number, easing = Easing.inOut(Easing.sin)) => Animated.timing(valor, { toValue, duration, easing, useNativeDriver: Platform.OS !== 'web' });
    const balancar = [ir(v.balanco, 1, 600), ir(v.balanco, -1, 1200), ir(v.balanco, 0, 600)];
    v.balanco.setValue(0);
    if (!mover) { v.ida.setValue(1); return v.cor.setValue(1); }
    if (!anda) { v.ida.setValue(1); v.cor.setValue(1); }
    const a = Animated.loop(Animated.sequence(anda
      ? [ir(v.ida, 0, 0), ir(v.cor, 1, 200), ir(v.ida, 1, config.bolinhaMs, Easing.inOut(Easing.cubic)), ...balancar, ir(v.cor, 0, 200)]
      : balancar), { iterations: -1, resetBeforeIteration: false });
    if (anda) v.cor.setValue(0);
    a.start();
    return () => a.stop();
  }, [mover, anda, v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', left: -t / 2, top: y - t / 2, width: t, height: t, borderRadius: t / 2, borderWidth: 2, borderColor: cor.tinta, backgroundColor: vazia ? cor.branco : cor.coral, opacity: v.cor,
        transform: [{ translateX: Animated.add(v.ida.interpolate({ inputRange: [0, 1], outputRange: [anda ? de : x, x] }), v.balanco.interpolate({ inputRange: [-1, 1], outputRange: [-6, 6] })) }],
      }}
    />
  );
}

/** De onde a bolinha saiu: a marca vazia e o risco até a posição atual. */
const Rastro = ({ de, x, y }: { de: number; x: number; y: number }) => (
  <>
    <View style={{ position: 'absolute', top: y - 1, height: 2, left: Math.min(de, x), width: Math.abs(x - de), backgroundColor: cor.neutro }} />
    <View style={{ position: 'absolute', top: y - 6, left: de - 6, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: cor.neutro, backgroundColor: cor.branco }} />
  </>
);

type Ponto<K extends string> = { quando: string; id: K; chave: string; /** O ponto exato na pista, contado em colunas. Sem ele, o meio da coluna. */ onde?: number };
/** Decisão do produto (25/12/2026): com a letra grande do celular, os nomes da régua crescem no máximo 15%. */
const LETRA_NA_REGUA = 1.15;
/** Em tela estreita, a letra diminui para um nome não encostar no outro. */
const Nomes = ({ colunas, aqui, largura }: { colunas: { id: string; nome: string }[]; aqui?: string; largura: number }) => {
  const tamanho = largura ? Math.max(9, Math.min(12.5, largura / colunas.length / (Math.max(...colunas.map((c) => c.nome.length)) * 0.51 * LETRA_NA_REGUA))) : 12.5;
  return (
  <View style={{ flexDirection: 'row' }}>
    {colunas.map((c) => <T key={c.id} tipo={c.id === aqui ? 'forte' : 'pequeno'} cresce={LETRA_NA_REGUA} style={{ flex: 1, textAlign: 'center', fontSize: tamanho, lineHeight: tamanho + 6 }}>{c.nome}</T>)}
  </View>
  );
};

/** Os nomes em cima e uma pista só, com a bolinha indo da última posição até a atual. */
function Caminho<K extends string>({ colunas, lugar, pontos, atual, leitura, botao, alcance }: { /** Mostra as datas embaixo, com o que o plano alcança. */ alcance?: string; /** Em que ponto da pista cada marca fica, contado em colunas. */ lugar: (id: K) => number; colunas: { id: string; nome: string }[]; pontos: Ponto<K>[]; atual?: K; leitura: string; botao?: ReactNode }) {
  const { caixa, vista, largura, setLargura } = useNaTela();
  const x = (id: K) => (largura / colunas.length) * lugar(id);
  const p = pontos.at(-1);
  const xDe = (m: Ponto<K>) => (m.onde === undefined ? x(m.id) : (largura / colunas.length) * m.onde);
  const antes = pontos.findLast((m) => p && xDe(m) !== xDe(p));
  /** A data cabe em uma linha. Com duas datas lado a lado, cada uma fica mais perto da largura da coluna. */
  const larguraDaData = Math.max(antes && antes.id !== p?.id ? 76 : 96, largura / colunas.length);
  const aqui = atual && p?.id;
  const historico = !!alcance && pontos.length > 1;
  const alt = historico ? 42 : pontos.length ? 56 : 60;
  /** A data fica embaixo da posição dela, sem sair pelas bordas. */
  const naPista = (id: K, w: number) => ({ position: 'absolute', left: Math.max(0, Math.min(largura - w, x(id) - w / 2)), width: w, textAlign: 'center' }) as const;
  return (
    <View>
      <View ref={caixa} accessible accessibilityRole="image" accessibilityLabel={leitura} style={{ width: '100%', gap: 4 }}>
        <Nomes colunas={colunas} aqui={aqui} largura={largura} />
        <View onLayout={(q) => setLargura(q.nativeEvent.layout.width)} style={{ height: alt, flexDirection: 'row', gap: 2 }}>
          {colunas.map((c) => <View key={c.id} style={{ flex: 1, borderRadius: 10, backgroundColor: aqui === c.id ? cor.solClaro : cor.cinza }} />)}
          {largura && p ? (
            <>
              {antes ? <Rastro de={xDe(antes)} x={xDe(p)} y={21} /> : null}
              {historico ? null : (antes && antes.id !== p.id ? [antes, p] : [p]).map((m) => <T key={m.chave} tipo="pequeno" style={{ ...naPista(m.id, larguraDaData), top: 35, fontSize: largura / colunas.length < 90 ? 11 : 12, lineHeight: 16 }}>{m.quando}</T>)}
              <Bola de={antes && xDe(antes)} x={xDe(p)} y={21} viva={vista} vazia={!atual} />
            </>
          ) : null}
        </View>
        {historico ? (
          <View style={{ gap: 2, marginTop: 6 }}>
            <T tipo="pequeno">Histórico {alcance}</T>
            {pontos.map((m) => (
              <View key={m.chave} style={{ height: 26 }}>
                {largura ? <T tipo={m === p ? 'forte' : 'pequeno'} style={{ ...naPista(m.id, 124), top: 1, fontSize: 13, lineHeight: 24, borderRadius: 12, overflow: 'hidden', backgroundColor: m === p ? cor.solClaro : cor.cinza }}>{m.quando}</T> : null}
              </View>
            ))}
          </View>
        ) : null}
      </View>
      {botao && !pontos.length ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: alt, alignItems: 'center', justifyContent: 'center' }}>{botao}</View> : null}
    </View>
  );
}

export type Pista = {
  grupo: number;
  nome: string;
  nota: string;
  /** A coluna de agora e os pontos da pista, contados em colunas. */
  id?: string;
  lugar?: number;
  de?: number;
  leitura: string;
  acao?: { texto: string; ir: () => void };
};
/** Vários temas sem respostas viram uma linha só, "Faltam 11 temas". Um toque mostra quais são. */
function useFaltam<X>(todos: X[], tem: (x: X) => boolean): { lista: X[]; faltam: ReactNode } {
  const [abertos, setAbertos] = useState(false);
  const n = todos.filter((x) => !tem(x)).length;
  if (n < 3) return { lista: todos, faltam: null };
  return { lista: abertos ? [...todos.filter(tem), ...todos.filter((x) => !tem(x))] : todos.filter(tem), faltam: <View style={{ alignItems: 'center', paddingTop: 10 }}><BotaoNoGrafico texto={abertos ? 'Esconder os que faltam' : `Faltam ${n} temas`} tema={abertos ? '' : 'ver quais são'} onPress={() => setAbertos(!abertos)} /></View> };
}

/**
 * Os 15 temas em uma lista só, cada um com a bolinha indo da última posição até a atual. Tocar abre ali mesmo o quadro do tema, no lugar da pista, para o gráfico não aparecer duas vezes.
 * Quem ainda não tem medição fica com a pista vazia e, dentro dela, o próximo passo.
 */
export function Pistas({ colunas, pistas, quadro }: { colunas: { id: string; nome: string }[]; pistas: Pista[]; quadro: (g: number) => ReactNode }) {
  const { caixa, vista, largura, setLargura } = useNaTela();
  const [aberto, setAberto] = useState<number | null>(null);
  const x = (n: number) => (largura / colunas.length) * n;
  const { lista, faltam } = useFaltam(pistas, (t) => t.lugar !== undefined);
  return (
    <View ref={caixa} onLayout={(q) => setLargura(q.nativeEvent.layout.width)} style={{ gap: 6 }}>
      <Nomes colunas={colunas} largura={largura} />
      {lista.map((t) => {
        if (aberto === t.grupo) {
          return (
            <View key={t.grupo} style={{ paddingVertical: 6 }}>
              {quadro(t.grupo)}
              <Botao jeito="texto" texto="Fechar" leitura={`Fechar ${t.nome}`} onPress={() => setAberto(null)} />
            </View>
          );
        }
        const medido = t.lugar !== undefined;
        return (
          <View key={t.grupo} style={{ paddingTop: 5 }}>
            <Toque tipo="link" accessibilityRole="button" accessibilityLabel={`${t.nome}: ${t.leitura}. Abrir`} aria-expanded={false} disabled={!medido} onPress={() => setAberto(t.grupo)} style={({ pressed }) => ({ gap: 3, opacity: pressed ? 0.6 : 1 })}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 18 }} />
                <T tipo="forte" style={{ flex: 1, textAlign: 'center', fontSize: 14, lineHeight: 18 }}>{t.nome}{t.nota ? <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 18 }}> {t.nota}</T> : null}</T>
                <View style={{ width: 18 }}>
                  {medido ? (
                    <Svg width={18} height={18} viewBox="0 0 18 18">
                      <Path d="M4 7l5 5 5-5" stroke={cor.texto2} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  ) : null}
                </View>
              </View>
              <View style={{ height: !medido && t.acao ? 54 : 26, flexDirection: 'row', gap: 2 }}>
                {colunas.map((c) => <View key={c.id} style={{ flex: 1, borderRadius: 8, backgroundColor: t.id === c.id ? cor.solClaro : cor.cinza }} />)}
                {largura && medido && t.de !== undefined ? <Rastro de={x(t.de)} x={x(t.lugar!)} y={13} /> : null}
                {largura && medido ? <Bola t={18} de={t.de === undefined ? undefined : x(t.de)} x={x(t.lugar!)} y={13} viva={vista} /> : null}
              </View>
            </Toque>
            {t.acao ? <View style={medido ? { alignItems: 'center', paddingTop: 6 } : { position: 'absolute', left: 0, right: 0, bottom: 0, height: 54, alignItems: 'center', justifyContent: 'center' }}><BotaoNoGrafico texto={t.acao.texto} tema={t.nome} onPress={t.acao.ir} /></View> : null}
          </View>
        );
      })}
      {faltam}
    </View>
  );
}

/** Botão curto, na cor do sol, para o meio do gráfico. */
export function BotaoNoGrafico({ texto, tema, onPress }: { texto: string; tema: string; onPress: () => void }) {
  return <Botao texto={texto} leitura={`${texto}: ${tema}`} jeito="contorno" onPress={onPress} style={{ backgroundColor: cor.sol, minHeight: 46, paddingVertical: 8, paddingHorizontal: 18 }} />;
}

/**
 * Os temas do casal, os medidos antes. O limite de dias do plano vale aqui também.
 * A posição já está nos nomes de cima. Todos usam a mesma nota, com quantas medições e o dia da última, para a bolinha parada não parecer "sempre foi assim".
 */
export function TodosAndando({ temas, agora, espera, acao, quadro }: { temas: { grupo: number; nome: string; /** O dia das respostas novas que ainda deixam dúvida. */ confirmar?: number; medicoes: { em: number; passo: Passo; revisao?: boolean }[] }[]; agora: number; /** O que dizer de quem ainda não tem medição. */ espera: (g: number) => string; acao: (g: number) => Pista['acao']; quadro: (g: number) => ReactNode }) {
  const { e } = useLoja();
  const janela = agora - diasDeHistorico(e, agora) * DIA;
  const comeco: number[] = [];
  const pistas = temas.map((t): Pista => {
    if (!t.medicoes.length) return { grupo: t.grupo, nome: t.nome, nota: espera(t.grupo), leitura: `ainda sem retrato ${espera(t.grupo)}`.trim(), acao: acao(t.grupo) };
    const lista = naJanela(t.medicoes, janela);
    const n = lista.at(-1)!.passo;
    const de = lista.findLast((m) => m.passo !== n)?.passo;
    comeco.push(lista[0].em);
    // Rever respostas completa a mesma medição, então não conta como outra.
    const feitas = t.medicoes.filter((m) => !m.revisao);
    // O dia é o da última novidade dos dois, mesmo que ela tenha vindo das 5 perguntas novas.
    const n1 = Math.max(1, feitas.length) + (t.confirmar ? 1 : 0);
    const nota = `${n1 > 1 ? `${n1} vezes` : '1 vez'}, ${diaMes(t.confirmar ?? t.medicoes.at(-1)!.em)}${t.confirmar ? ', falta confirmar' : ''}`;
    return { grupo: t.grupo, nome: t.nome, nota, id: n, lugar: lugarDoPasso(n), de: de && lugarDoPasso(de), leitura: `${NOME_NIVEL[n]}${de ? `, antes ${NOME_NIVEL[de]}` : ''}, ${nota}`, acao: acao(t.grupo) };
  }).sort((a, b) => +(b.lugar !== undefined) - +(a.lugar !== undefined));
  return (
    <View style={{ gap: 6 }}>
      {comeco.length ? <T tipo="titulo">{semanaOuMais(Math.max(janela, Math.min(...comeco)), agora)}</T> : null}
      <T tipo="pequeno">{comeco.length ? 'Ao lado de cada tema: quantas vezes vocês responderam e o dia da última. Toque no tema para abrir.' : 'A bolinha aparece com o primeiro retrato de cada tema.'}</T>
      <Pistas colunas={FAIXAS} pistas={pistas} quadro={quadro} />
    </View>
  );
}

/** Quanto mais alta a barra, mais alinhados. A cor repete a altura, e o nome da posição de agora vem escrito em cada tema. */
export const BARRA: Record<Passo, { alto: number; tom: string; /** Nos dias em que o casal não mediu, e a posição continua valendo. */ claro: string }> = {
  desalinhados: { alto: 0.25, tom: '#E8503F', claro: '#F8C5BF' },
  desalinhando: { alto: 0.5, tom: '#F59A8D', claro: '#FCE0DC' },
  alinhando: { alto: 0.75, tom: '#7CC0F1', claro: '#D3E9FA' },
  alinhados: { alto: 1, tom: '#1F78BF', claro: '#B5D3EA' },
};
const ALTURA = 40;

/** As colunas do gráfico, do primeiro dia que o plano mostra até agora, e em quais delas algum tema mudou de posição, com o dia da primeira mudança. */
export function colunasDoTempo(temas: { medicoes: { em: number; passo: Passo }[] }[], agora: number, dias: number) {
  const primeira = Math.min(agora, ...temas.flatMap((t) => t.medicoes.map((m) => m.em)));
  const inicio = Math.max(agora - dias * DIA, primeira);
  const n = Math.max(1, Math.min(config.colunasDoTempo, Math.ceil((agora - inicio) / DIA)));
  const fins = Array.from({ length: n }, (_, k) => (k === n - 1 ? agora : inicio + ((agora - inicio) * (k + 1)) / n));
  const mudancas = fins.flatMap((fim, k) => {
    if (!k) return [];
    const dia = temas.flatMap((t) => {
      const antes = t.medicoes.findLast((m) => m.em <= fins[k - 1]);
      const depois = t.medicoes.findLast((m) => m.em <= fim);
      return antes && depois && antes.passo !== depois.passo ? [t.medicoes.find((m) => m.em > fins[k - 1] && m.passo !== antes.passo)!.em] : [];
    });
    return dia.length ? [{ k, em: Math.min(...dia) }] : [];
  });
  return { inicio, fins, mudancas };
}

export const periodoDe = (em: number) => `De ${diaMes(em)} até agora`;

type TemaNoTempo = { grupo: number; nome: string; medicoes: { em: number; passo: Passo }[] };
/**
 * Os 15 temas ao longo do tempo, em um gráfico só: uma linha por tema, da medição mais antiga que o plano mostra até hoje.
 * Antes da primeira medição a linha fica vazia. As barras crescem da esquerda para a direita quando o gráfico entra na tela.
 * `escolher` liga as bolinhas: cada uma é um dia em que algum tema mudou, e o nível escrito em cada tema passa a ser o daquela coluna.
 * Quando o gráfico aparece, ele passa sozinho por todas, uma vez, e volta para `coluna`, porque é fácil não perceber que dá para tocar. Escolher uma data para o passeio; rolar a página não para.
 */
export function GraficoDoTempo({ temas, agora, abrir, coluna, periodo, escolher }: { temas: TemaNoTempo[]; agora: number; abrir: (g: number) => void; coluna?: number; /** O período escolhido, escrito no lugar do convite. */ periodo?: string; escolher?: (k: number) => void }) {
  const { e } = useLoja();
  const { caixa, vista, largura, setLargura } = useNaTela();
  const mover = useMovimento();
  const { inicio, fins, mudancas } = colunasDoTempo(temas, agora, diasDeHistorico(e, agora));
  const { lista, faltam } = useFaltam(temas, (t) => !!t.medicoes.length);
  const n = fins.length;
  const naFrente = useIsFocused();
  /** Em qual mudança o passeio está. Depois da última, acabou. */
  const [passeio, setPasseio] = useState(0);
  const [apareceu, setApareceu] = useState(false);
  if (vista && !apareceu) setApareceu(true);
  const passeando = !!escolher && mover && apareceu && mudancas.length > 1 && passeio < mudancas.length;
  useEffect(() => {
    if (!passeando) return;
    if (!naFrente) return setPasseio(Infinity);
    const t = setTimeout(() => setPasseio(passeio + 1), config.passeioMs + (passeio ? 0 : config.graficoDoTempoMs));
    return () => clearTimeout(t);
  }, [passeando, passeio, naFrente]);
  const [colunaDeAntes, setColunaDeAntes] = useState(coluna);
  if (coluna !== colunaDeAntes) { setColunaDeAntes(coluna); setPasseio(Infinity); }
  const k0 = passeando ? mudancas[passeio].k : coluna;
  /** A data do nível escrito em cada tema. Sem ela, “Alinhados” em cima de “Hoje: …” não dizia quando foi. */
  const naData = mudancas.find((x) => x.k === k0);
  const legenda = passeando ? periodoDe(mudancas[passeio].em) : periodo;
  const [subir] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!mover) return subir.setValue(1);
    if (!vista) return;
    subir.setValue(0);
    const a = Animated.timing(subir, { toValue: 1, duration: config.graficoDoTempoMs, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' });
    a.start();
    return () => a.stop();
  }, [mover, vista, subir]);
  const crescer = fins.map((_, k) => subir.interpolate({ inputRange: [(k / n) * 0.7, (k / n) * 0.7 + 0.3], outputRange: [0, 1], extrapolate: 'clamp' }));
  const datas = (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', flex: 1 }}>
      <T tipo="pequeno" style={{ fontSize: 12 }}>{diaMes(inicio)}</T>
      {n > 6 ? <T tipo="pequeno" style={{ fontSize: 12 }}>{diaMes((inicio + agora) / 2)}</T> : null}
      <T tipo="pequeno" style={{ fontSize: 12 }}>{diaMes(agora)}</T>
    </View>
  );
  /** A mesma linha de datas fica antes do primeiro tema e depois do último, porque o gráfico é mais alto que a tela. */
  const tocar = escolher && mudancas.length ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <T tipo="pequeno" style={{ flex: 2, color: cor.tinta }}>{legenda}</T>
      <View accessibilityRole="radiogroup" style={{ flex: 3, flexDirection: 'row', gap: 2 }}>
        {fins.map((_, k) => {
          const mudou = mudancas.find((x) => x.k === k);
          // Só dá para tocar onde algum tema mudou.
          return !mudou ? <View key={k} style={{ flex: 1 }} /> : (
            <Toque key={k} accessibilityRole="radio" aria-checked={k === k0} accessibilityLabel={`Ver o que mudou de ${dataCurta(mudou.em)} até agora`} hitSlop={{ left: 8, right: 8 }} onPress={() => { setPasseio(Infinity); escolher(k); }} style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: cor.tinta, backgroundColor: k === k0 ? cor.sol : cor.branco }} />
            </Toque>
          );
        })}
      </View>
    </View>
  ) : null;
  return (
    <View ref={caixa} onLayout={(x) => setLargura(x.nativeEvent.layout.width)} style={{ gap: 4 }}>
      <View accessible accessibilityLabel="Quanto mais alta a barra, mais alinhados." style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 6, marginBottom: 8 }}>
        {FAIXAS.map((f) => (
          <View key={f.id} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: largura >= 335 ? 4 : 2 }}>
            <Barrinha passo={f.id} />
            <T tipo="pequeno" style={{ color: cor.tinta, fontSize: largura >= 335 ? 13 : 10, lineHeight: 18 }}>{f.nome}</T>
          </View>
        ))}
      </View>
      {temas.some((t) => t.medicoes.length) ? <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 2 }} /><View style={{ flex: 3 }}>{datas}</View></View> : null}
      {tocar ? <T tipo="pequeno">Toque em uma bolinha para ver o nível de cada tema naquela data.</T> : null}
      {tocar}
      {lista.map((t) => {
        const passos = fins.map((fim) => t.medicoes.findLast((m) => m.em <= fim)?.passo);
        const mediu = fins.map((fim, k) => t.medicoes.some((m) => m.em <= fim && (k ? m.em > fins[k - 1] : m.em >= inicio)));
        const hoje = passos.at(-1);
        const antes = passos.findLast((x) => x && x !== hoje);
        const naquela = k0 === undefined ? hoje : passos[k0];
        const mudou = !!hoje && naquela !== hoje;
        return (
          <Toque key={t.grupo} tipo="link" accessibilityRole="button" onPress={() => abrir(t.grupo)}
            accessibilityLabel={`${t.nome}: ${hoje ? `${NOME_NIVEL[hoje]}${mudou && coluna !== undefined && !passeando ? `. ${periodo}: ${naquela ? NOME_NIVEL[naquela] : 'sem retrato'}` : antes ? `, antes ${NOME_NIVEL[antes]}` : ''}` : 'ainda sem retrato'}. Abrir o tema`}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingVertical: 7, opacity: pressed ? 0.6 : 1 })}>
            <View style={{ flex: 2 }}>
              <T tipo="forte" style={{ fontSize: 14, lineHeight: 17 }}>{t.nome}</T>
              <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 17, color: mudou ? cor.tinta : cor.texto2 }}>{tocar && hoje && naData ? `${diaMes(naData.em)}: ` : ''}{naquela ? NOME_NIVEL[naquela] : 'Sem retrato'}</T>
              {/* O espaço fica guardado, para as linhas não pularem quando a data muda. */}
              {tocar && hoje ? <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 17 }}>{mudou ? `Hoje: ${NOME_NIVEL[hoje]}` : ' '}</T> : null}
            </View>
            <View style={{ flex: 3, height: ALTURA, flexDirection: 'row', alignItems: 'flex-end', gap: 2, borderBottomWidth: 1, borderBottomColor: cor.neutro }}>
              {passos.map((p, k) => (
                <View key={k} style={{ flex: 1, height: '100%', justifyContent: 'flex-end', opacity: k0 !== undefined && k < k0 ? 0.4 : 1 }}>
                  {p ? <Animated.View style={{ height: ALTURA * BARRA[p].alto - 1, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: mediu[k] ? BARRA[p].tom : BARRA[p].claro, transformOrigin: 'bottom', transform: [{ scaleY: crescer[k] }] }} /> : null}
                  {k === k0 ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, backgroundColor: cor.tinta }} /> : null}
                </View>
              ))}
            </View>
          </Toque>
        );
      })}
      {faltam}
      {tocar}
      {temas.some((t) => t.medicoes.length) ? <T tipo="pequeno">Cor cheia: vocês responderam nesses dias. Cor clara: continua valendo.</T> : null}
    </View>
  );
}

/** A barra de uma posição, no tamanho da legenda. */
export function Barrinha({ passo }: { passo: Passo }) {
  return <View style={{ width: 10, height: 22 * BARRA[passo].alto, marginBottom: 2, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: BARRA[passo].tom }} />;
}

/** O caminho de um tema, com o período de cada medição do casal. */
export function GraficoNiveis({ medicoes, agora, nome, atual, vazio = 'Ainda sem retrato', botao }: { medicoes: { em: number; passo: Passo }[]; agora: number; nome: string; atual?: Passo; vazio?: string; /** Só aparece sem nenhuma medição, para não cobrir o caminho. */ botao?: ReactNode }) {
  const { e } = useLoja();
  const dias = diasDeHistorico(e, agora);
  const janela = agora - dias * DIA;
  const plano = planoDoCasal(e, agora);
  const tudo = !!plano && planos().find((x) => x.id === plano.plano)!.historicoDias === null;
  const lista = naJanela(medicoes, janela);
  return (
    <Caminho
      colunas={FAIXAS}
      lugar={lugarDoPasso}
      alcance={tudo ? 'desde o começo' : `dos últimos ${dias} dias`}
      pontos={lista.map((m, i) => ({ quando: quando(m.em, lista[i + 1]?.em, agora, janela), id: m.passo, chave: String(m.em) }))}
      atual={atual}
      leitura={`${nome}: ${lista.length ? lista.map((m) => `${NOME_NIVEL[m.passo]} em ${dataCurta(m.em)}`).join(', ') : vazio}`}
      botao={botao}
    />
  );
}

const EQUILIBRIOS = (['sente_mais', 'perto', 'pratica_mais'] as const).map((id) => ({ id, nome: SENTIR_FAZER_NOME[id][0] }));

/** O que quer dizer cada nome. Com `tons`, vale também como legenda das cores. Os exemplos ficam no quadro do alto do relatório, uma vez só. */
export function LegendaSentirFazer({ tons }: { tons?: Record<Equilibrio, string> }) {
  return (
    <View style={{ gap: 8 }}>
      {EQUILIBRIOS.map(({ id, nome }) => (
        <View key={id} accessible style={{ flexDirection: 'row', gap: 8 }}>
          {tons ? <View style={{ width: 12, height: 12, borderRadius: 6, marginTop: 5, backgroundColor: tons[id] }} /> : null}
          <T style={{ flex: 1, fontSize: 15, lineHeight: 21 }}><T tipo="forte" style={{ fontSize: 15, lineHeight: 21 }}>{nome}: </T>{SENTIR_FAZER_LEGENDA[id][0]}</T>
        </View>
      ))}
    </View>
  );
}

/** Os temas da própria pessoa, entre o que ela sente e o que ela faz. */
export function MinhasPistas({ temas, faltam, acao, quadro }: { temas: { grupo: number; nome: string; hoje: Equilibrio; antes?: Equilibrio; lugar: number; vinha?: number; em: number }[]; faltam: { grupo: number; nome: string }[]; acao: (g: number) => Pista['acao']; quadro: (g: number) => ReactNode }) {
  return (
    <Pistas
      colunas={EQUILIBRIOS}
      quadro={quadro}
      pistas={[
        ...temas.map((t) => ({ grupo: t.grupo, nome: t.nome, nota: diaMes(t.em), id: t.hoje, lugar: t.lugar, de: t.vinha, leitura: `${SENTIR_FAZER_NOME[t.hoje][1]}, ${diaMes(t.em)}` })),
        ...faltam.map((t) => ({ ...t, nota: '', leitura: 'ainda sem retrato', acao: acao(t.grupo) })),
      ].sort(porNome)}
    />
  );
}

/** De um lado, o sentimento está melhor que as atitudes; do outro, o contrário. */
export function GraficoMeu({ hoje, antes, lugar, vinha, em, agora, nome, botao }: { hoje?: Equilibrio; antes?: Equilibrio; lugar?: number; vinha?: number; em?: number; agora: number; nome: string; botao?: ReactNode }) {
  const pontos = !hoje ? [] : [...(antes ? [{ quando: 'antes', id: antes, chave: 'antes', onde: vinha }] : []), { quando: semanaOuMais(em ?? agora, agora), id: hoje, chave: `${em}${hoje}`, onde: lugar }];
  return <Caminho colunas={EQUILIBRIOS} lugar={(id) => EQUILIBRIOS.findIndex((c) => c.id === id) + 0.5} pontos={pontos} atual={hoje} leitura={`${nome}: ${hoje ? SENTIR_FAZER_NOME[hoje][1] : 'Ainda sem retrato'}${antes && antes !== hoje ? `, antes ${SENTIR_FAZER_NOME[antes][1]}` : antes ? ', e mudou um pouco desde a última posição' : ''}`} botao={botao} />;
}

/** Quantos temas em cada situação. O número vem escrito ao lado da barra. */
export function Contagem({ linhas, total }: { linhas: { nome: string; n: number; /** Quando existe, vem antes do número. */ pct?: number; detalhe?: string; /** O que o nome quer dizer e um exemplo. Aparece mesmo sem nenhum tema na situação. */ explica?: readonly [string, string]; neutra?: boolean }[]; total: number }) {
  return (
    <View style={{ gap: 12 }}>
      {linhas.map((l) => (
        <View key={l.nome} accessible accessibilityLabel={`${l.nome}: ${l.n} de ${total}${l.pct === undefined ? '' : `, ${l.pct}%`}. ${l.explica?.join(' ') ?? l.detalhe ?? ''}`} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 8 }}>
            <T tipo="forte" style={{ flex: 1 }}>{l.nome}</T>
            {l.pct === undefined ? <T tipo="forte">{l.n}</T> : <T tipo="forte">{l.pct}%<T tipo="pequeno">  {l.n} de {total}</T></T>}
          </View>
          <View style={{ height: 12, borderRadius: 4, backgroundColor: cor.branco }}>
            {l.n ? <View style={{ height: 12, borderRadius: 4, width: `${(l.n / total) * 100}%`, backgroundColor: l.neutra ? cor.neutro : cor.tinta }} /> : null}
          </View>
          {l.explica ? <View style={{ gap: 2 }}><T style={{ fontSize: 15, lineHeight: 21 }}>{l.explica[0]}</T><T tipo="pequeno">{l.explica[1]}</T></View> : null}
          {l.detalhe && l.n ? <T tipo="pequeno">{l.detalhe}</T> : null}
        </View>
      ))}
    </View>
  );
}
