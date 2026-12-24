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
export function TodosAndando({ temas, agora }: { temas: { nome: string; medicoes: { em: number; passo: Passo }[] }[]; agora: number }) {
  const { e } = useLoja();
  const { caixa, vista, largura, setLargura } = useNaTela();
  const janela = agora - diasDeHistorico(e, agora) * DIA;
  const linhas = temas.filter((t) => t.medicoes.length).map((t) => {
    const lista = naJanela(t.medicoes, janela);
    const n = lista.at(-1)!.passo;
    const k = lista.findLastIndex((m) => m.passo !== n);
    const chegou = lista[k + 1].em;
    return { nome: t.nome, n, de: lista[k]?.passo, em: lista[0].em, chegou: chegou < janela ? undefined : chegou };
  });
  const vazias = temas.filter((t) => !t.medicoes.length).map((t) => ({ nome: t.nome, n: undefined, de: undefined, chegou: undefined }));
  const x = (p: Passo) => (largura / FAIXAS.length) * lugarDoPasso(p);
  const inicio = Math.max(janela, Math.min(...linhas.map((t) => t.em)));
  return (
    <View ref={caixa} accessible accessibilityRole="image" style={{ gap: 6 }}
      accessibilityLabel={`Onde cada tema está. ${linhas.map((t) => `${t.nome}: ${NOME_NIVEL[t.n]}${t.de ? `, antes ${NOME_NIVEL[t.de]}` : ''}`).concat(vazias.map((t) => `${t.nome}: ainda sem medição`)).join('. ')}`}>
      {linhas.length ? <T tipo="titulo">{semanaOuMais(inicio, agora)}</T> : null}
      {vazias.length ? <T tipo="pequeno">Sem bolinha, o tema ainda não tem medição.</T> : null}
      <Nomes colunas={FAIXAS} largura={largura} />
      {[...linhas, ...vazias].map((t, k) => (
        <View key={t.nome} style={{ gap: 3, paddingTop: 5 }}>
          <T tipo="forte" style={{ textAlign: 'center', fontSize: 14, lineHeight: 18 }}>{t.nome}{t.chegou && diaMes(t.chegou) !== diaMes(inicio) ? <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 18 }}> desde {diaMes(t.chegou)}</T> : null}</T>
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
