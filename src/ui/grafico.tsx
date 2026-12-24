import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Dimensions, Easing, Platform, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { SENTIR_FAZER_NOME } from '../content/textos';
import { diasDeHistorico, naJanela } from '../core/assinatura';
import { NOME_NIVEL } from '../core/casal';
import { config } from '../core/config';
import type { Direcao, Equilibrio } from '../core/medicao';
import { DIA } from '../core/seguranca';
import type { Passo } from '../core/tipos';
import { T } from './base';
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
function useNaTela() {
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
/** Em tela estreita, a letra diminui para um nome não encostar no outro. */
const Nomes = ({ colunas, aqui, largura }: { colunas: { id: string; nome: string }[]; aqui?: string; largura: number }) => {
  const tamanho = largura ? Math.max(9.5, Math.min(12.5, largura / colunas.length / (Math.max(...colunas.map((c) => c.nome.length)) * 0.51))) : 12.5;
  return (
  <View style={{ flexDirection: 'row' }}>
    {colunas.map((c) => <T key={c.id} tipo={c.id === aqui ? 'forte' : 'pequeno'} style={{ flex: 1, textAlign: 'center', fontSize: tamanho, lineHeight: tamanho + 6 }}>{c.nome}</T>)}
  </View>
  );
};

/** Os nomes em cima e uma pista só, com a bolinha indo da última posição até a atual. */
function Caminho<K extends string>({ colunas, lugar, pontos, atual, leitura, botao, dias }: { /** Mostra as datas embaixo, com os dias que o plano alcança. */ dias?: number; /** Em que ponto da pista cada marca fica, contado em colunas. */ lugar: (id: K) => number; colunas: { id: string; nome: string }[]; pontos: Ponto<K>[]; atual?: K; leitura: string; botao?: ReactNode }) {
  const { caixa, vista, largura, setLargura } = useNaTela();
  const x = (id: K) => (largura / colunas.length) * lugar(id);
  const p = pontos.at(-1);
  const xDe = (m: Ponto<K>) => (m.onde === undefined ? x(m.id) : (largura / colunas.length) * m.onde);
  const antes = pontos.findLast((m) => p && xDe(m) !== xDe(p));
  /** A data cabe dentro da coluna dela, menos em tela muito estreita. */
  const larguraDaData = Math.max(76, largura / colunas.length);
  const aqui = atual && p?.id;
  const historico = !!dias && pontos.length > 1;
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
              {historico ? null : (antes && antes.id !== p.id ? [antes, p] : [p]).map((m) => <T key={m.chave} tipo="pequeno" style={{ ...naPista(m.id, larguraDaData), top: 35, fontSize: larguraDaData < 90 ? 11 : 12, lineHeight: 16 }}>{m.quando}</T>)}
              <Bola de={antes && xDe(antes)} x={xDe(p)} y={21} viva={vista} vazia={!atual} />
            </>
          ) : null}
        </View>
        {historico ? (
          <View style={{ gap: 2, marginTop: 6 }}>
            <T tipo="pequeno">Histórico dos últimos {dias} dias</T>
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

/**
 * Os 15 temas ao mesmo tempo, os medidos antes; quem ainda não tem medição fica com a pista vazia. Cada bolinha indo da última posição até a atual. O limite de dias do plano vale aqui também.
 * A posição já está nos nomes de cima. Cada tema só diz desde quando está ali se for depois do começo do período do título.
 */
export function TodosAndando({ temas, agora }: { temas: { nome: string; medicoes: { em: number; passo: Passo; revisao?: boolean }[] }[]; agora: number }) {
  const { e } = useLoja();
  const { caixa, vista, largura, setLargura } = useNaTela();
  const dias = diasDeHistorico(e, agora);
  const janela = agora - dias * DIA;
  const linhas = temas.filter((t) => t.medicoes.length).map((t) => {
    const lista = naJanela(t.medicoes, janela);
    const n = lista.at(-1)!.passo;
    const k = lista.findLastIndex((m) => m.passo !== n);
    const chegou = lista[k + 1].em;
    return { nome: t.nome, n, de: lista[k]?.passo, em: lista[0].em, chegou: chegou < janela ? undefined : chegou, vezes: t.medicoes.filter((m) => !m.revisao).length, primeira: t.medicoes[0].em, mudouAntes: t.medicoes.some((m) => m.passo !== n) };
  });
  const vazias = temas.filter((t) => !t.medicoes.length).map((t) => ({ nome: t.nome, n: undefined, de: undefined, chegou: undefined, vezes: 0, primeira: 0, mudouAntes: false }));
  const x = (p: Passo) => (largura / FAIXAS.length) * lugarDoPasso(p);
  const inicio = Math.max(janela, Math.min(...linhas.map((t) => t.em)));
  /** Sem caminho, a bolinha parada poderia parecer "sempre foi assim". Por isso, diz quantas vezes o tema foi medido. */
  const nota = (t: { de?: Passo; chegou?: number; vezes: number; primeira: number; mudouAntes: boolean }) => {
    const outroDia = (em?: number) => !!em && diaMes(em) !== diaMes(inicio);
    if (t.de) return outroDia(t.chegou) ? `desde ${diaMes(t.chegou!)}` : '';
    if (t.mudouAntes) return `há mais de ${dias} dias`;
    if (t.vezes === 1) return outroDia(t.primeira) ? `1 medição, ${diaMes(t.primeira)}` : '1 medição';
    return t.vezes ? `igual em ${t.vezes} medições` : '';
  };
  return (
    <View ref={caixa} accessible accessibilityRole="image" style={{ gap: 6 }}
      accessibilityLabel={`Onde cada tema está. ${linhas.map((t) => `${t.nome}: ${NOME_NIVEL[t.n]}${t.de ? `, antes ${NOME_NIVEL[t.de]}` : ''}${nota(t) ? `, ${nota(t)}` : ''}`).concat(vazias.map((t) => `${t.nome}: ainda sem medição`)).join('. ')}`}>
      {linhas.length ? <T tipo="titulo">{semanaOuMais(inicio, agora)}</T> : null}
      {vazias.length ? <T tipo="pequeno">Sem bolinha, o tema ainda não tem medição.</T> : null}
      <Nomes colunas={FAIXAS} largura={largura} />
      {[...linhas, ...vazias].map((t, k) => (
        <View key={t.nome} style={{ gap: 3, paddingTop: 5 }}>
          <T tipo="forte" style={{ textAlign: 'center', fontSize: 14, lineHeight: 18 }}>{t.nome}{nota(t) ? <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 18 }}> {nota(t)}</T> : null}</T>
          <View onLayout={k ? undefined : (q) => setLargura(q.nativeEvent.layout.width)} style={{ height: 26, flexDirection: 'row', gap: 2 }}>
            {FAIXAS.map((c) => <View key={c.id} style={{ flex: 1, borderRadius: 8, backgroundColor: t.n === c.id ? cor.solClaro : cor.cinza }} />)}
            {largura && t.n && t.de ? <Rastro de={x(t.de)} x={x(t.n)} y={13} /> : null}
            {largura && t.n ? <Bola t={18} de={t.de && x(t.de)} x={x(t.n)} y={13} viva={vista} /> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

/** Quanto mais alta a barra, mais alinhados. A cor repete a altura, e o nome da posição de agora vem escrito em cada tema. */
const BARRA: Record<Passo, { alto: number; tom: string }> = {
  desalinhados: { alto: 0.25, tom: '#E8503F' },
  desalinhando: { alto: 0.5, tom: '#F59A8D' },
  alinhando: { alto: 0.75, tom: '#7CC0F1' },
  alinhados: { alto: 1, tom: '#1F78BF' },
};
const ALTURA = 40;

/** As colunas do gráfico: do primeiro dia que o plano mostra até agora. */
export function colunasDoTempo(temas: { medicoes: { em: number }[] }[], agora: number, dias: number) {
  const primeira = Math.min(agora, ...temas.flatMap((t) => t.medicoes.map((m) => m.em)));
  const inicio = Math.max(agora - dias * DIA, primeira);
  const n = Math.max(1, Math.min(config.colunasDoTempo, Math.ceil((agora - inicio) / DIA)));
  return { inicio, doComeco: inicio === primeira, fins: Array.from({ length: n }, (_, k) => (k === n - 1 ? agora : inicio + ((agora - inicio) * (k + 1)) / n)) };
}

type TemaNoTempo = { grupo: number; nome: string; medicoes: { em: number; passo: Passo }[] };
/**
 * Os 15 temas ao longo do tempo, em um gráfico só: uma linha por tema, da medição mais antiga que o plano mostra até hoje.
 * Antes da primeira medição a linha fica vazia. As barras crescem da esquerda para a direita quando o gráfico entra na tela. `escolher` liga as datas de baixo: a pessoa toca numa coluna e ela fica marcada em todos os temas. */
export function GraficoDoTempo({ temas, agora, abrir, coluna, escolher }: { temas: TemaNoTempo[]; agora: number; abrir: (g: number) => void; coluna?: number; escolher?: (k: number) => void }) {
  const { e } = useLoja();
  const { caixa, vista, largura, setLargura } = useNaTela();
  const mover = useMovimento();
  const { inicio, fins } = colunasDoTempo(temas, agora, diasDeHistorico(e, agora));
  const n = fins.length;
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
  return (
    <View ref={caixa} onLayout={(x) => setLargura(x.nativeEvent.layout.width)} style={{ gap: 4 }}>
      <View accessible accessibilityLabel="Quanto mais alta a barra, mais alinhados." style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 6, marginBottom: 8 }}>
        {FAIXAS.map((f) => (
          <View key={f.id} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
            <Barrinha passo={f.id} />
            <T tipo="pequeno" style={{ color: cor.tinta, fontSize: largura >= 335 ? 13 : 11, lineHeight: 18 }}>{f.nome}</T>
          </View>
        ))}
      </View>
      {temas.some((t) => t.medicoes.length) ? <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 2 }} /><View style={{ flex: 3 }}>{datas}</View></View> : null}
      {temas.map((t) => {
        const passos = fins.map((fim) => t.medicoes.findLast((m) => m.em <= fim)?.passo);
        const hoje = passos.at(-1);
        const antes = passos.findLast((x) => x && x !== hoje);
        return (
          <Toque key={t.grupo} tipo="link" accessibilityRole="button" onPress={() => abrir(t.grupo)}
            accessibilityLabel={`${t.nome}: ${hoje ? `${NOME_NIVEL[hoje]}${antes ? `, antes ${NOME_NIVEL[antes]}` : ''}` : 'ainda sem medição'}. Abrir o tema`}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingVertical: 7, opacity: pressed ? 0.6 : 1 })}>
            <View style={{ flex: 2 }}>
              <T tipo="forte" style={{ fontSize: 14, lineHeight: 17 }}>{t.nome}</T>
              <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 17 }}>{hoje ? NOME_NIVEL[hoje] : 'Sem medição'}</T>
            </View>
            <View style={{ flex: 3, height: ALTURA, flexDirection: 'row', alignItems: 'flex-end', gap: 2, borderBottomWidth: 1, borderBottomColor: cor.neutro }}>
              {passos.map((p, k) => (
                <View key={k} style={{ flex: 1, height: '100%', justifyContent: 'flex-end', backgroundColor: k === coluna ? cor.solClaro : undefined }}>
                  {p ? <Animated.View style={{ height: ALTURA * BARRA[p].alto - 1, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: BARRA[p].tom, transformOrigin: 'bottom', transform: [{ scaleY: crescer[k] }] }} /> : null}
                </View>
              ))}
            </View>
          </Toque>
        );
      })}
      {escolher && n > 1 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T tipo="pequeno" style={{ flex: 2, color: cor.tinta }}>Toque numa data</T>
          <View accessibilityRole="radiogroup" style={{ flex: 3, flexDirection: 'row', gap: 2 }}>
            {fins.slice(0, -1).map((fim, k) => (
              <Toque key={k} accessibilityRole="radio" aria-checked={k === coluna} accessibilityLabel={`Comparar ${dataCurta(k ? fim : inicio)} com agora`} onPress={() => escolher(k)} style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: k === coluna ? 16 : 10, height: k === coluna ? 16 : 10, borderRadius: 8, borderWidth: 2, borderColor: cor.tinta, backgroundColor: k === coluna ? cor.sol : cor.branco }} />
              </Toque>
            ))}
            <View style={{ flex: 1 }} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** A barra de uma posição, no tamanho da legenda. */
export function Barrinha({ passo }: { passo: Passo }) {
  return <View style={{ width: 10, height: 22 * BARRA[passo].alto, marginBottom: 2, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: BARRA[passo].tom }} />;
}

/** O caminho de um tema, com o período de cada medição do casal. */
export function GraficoNiveis({ medicoes, agora, nome, atual, vazio = 'Ainda sem medição', botao }: { medicoes: { em: number; passo: Passo }[]; agora: number; nome: string; atual?: Passo; vazio?: string; /** Só aparece sem nenhuma medição, para não cobrir o caminho. */ botao?: ReactNode }) {
  const { e } = useLoja();
  const dias = diasDeHistorico(e, agora);
  const janela = agora - dias * DIA;
  const lista = naJanela(medicoes, janela);
  return (
    <Caminho
      colunas={FAIXAS}
      lugar={lugarDoPasso}
      dias={dias}
      pontos={lista.map((m, i) => ({ quando: quando(m.em, lista[i + 1]?.em, agora, janela), id: m.passo, chave: String(m.em) }))}
      atual={atual}
      leitura={`${nome}: ${lista.length ? lista.map((m) => `${NOME_NIVEL[m.passo]} em ${dataCurta(m.em)}`).join(', ') : vazio}`}
      botao={botao}
    />
  );
}

const EQUILIBRIOS = (['sente_mais', 'perto', 'pratica_mais'] as const).map((id) => ({ id, nome: SENTIR_FAZER_NOME[id][0] }));

/** De um lado, o sentimento está melhor que as atitudes; do outro, o contrário. */
export function GraficoMeu({ hoje, antes, lugar, vinha, em, agora, nome, botao }: { hoje?: Equilibrio; antes?: Equilibrio; lugar?: number; vinha?: number; em?: number; agora: number; nome: string; botao?: ReactNode }) {
  const pontos = !hoje ? [] : [...(antes ? [{ quando: 'antes', id: antes, chave: 'antes', onde: vinha }] : []), { quando: semanaOuMais(em ?? agora, agora), id: hoje, chave: `${em}${hoje}`, onde: lugar }];
  return <Caminho colunas={EQUILIBRIOS} lugar={(id) => EQUILIBRIOS.findIndex((c) => c.id === id) + 0.5} pontos={pontos} atual={hoje} leitura={`${nome}: ${hoje ? SENTIR_FAZER_NOME[hoje][1] : 'Ainda sem medição'}${antes && antes !== hoje ? `, antes ${SENTIR_FAZER_NOME[antes][1]}` : antes ? ', e mudou um pouco desde a última posição' : ''}`} botao={botao} />;
}

/** Quantos temas em cada situação. O número vem escrito ao lado da barra. */
export function Contagem({ linhas, total }: { linhas: { nome: string; n: number; detalhe?: string; neutra?: boolean }[]; total: number }) {
  return (
    <View style={{ gap: 12 }}>
      {linhas.map((l) => (
        <View key={l.nome} accessible accessibilityLabel={`${l.nome}: ${l.n} de ${total}. ${l.detalhe ?? ''}`} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T tipo="forte">{l.nome}</T>
            <T tipo="forte">{l.n}</T>
          </View>
          <View style={{ height: 12, borderRadius: 4, backgroundColor: cor.branco }}>
            {l.n ? <View style={{ height: 12, borderRadius: 4, width: `${(l.n / total) * 100}%`, backgroundColor: l.neutra ? cor.neutro : cor.tinta }} /> : null}
          </View>
          {l.detalhe && l.n ? <T tipo="pequeno">{l.detalhe}</T> : null}
        </View>
      ))}
    </View>
  );
}
