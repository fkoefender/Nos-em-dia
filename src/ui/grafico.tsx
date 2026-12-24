import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Dimensions, Easing, Platform, Pressable, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { diasDeHistorico, naJanela } from '../core/assinatura';
import { NOME_NIVEL } from '../core/casal';
import { config } from '../core/config';
import type { Direcao, Equilibrio } from '../core/medicao';
import { DIA } from '../core/seguranca';
import type { Passo } from '../core/tipos';
import { Botao, T } from './base';
import { useMovimento } from './prazer';
import { dataCurta } from './tempo';
import { useLoja } from './loja';
import { cor } from './tema';

/** Da esquerda para a direita, do mais distante ao mais próximo. O meio tem duas metades: quem cai fica na da esquerda, e quem sobe, na da direita. */
const FAIXAS: { id: Passo; nome: string }[] = (['desalinhados', 'desalinhando', 'alinhando', 'alinhados'] as const).map((id) => ({ id, nome: NOME_NIVEL[id] }));
/** Em que ponto da pista, contado em colunas. Sem direção ainda, a bolinha fica na divisa das duas metades. */
const lugarDoPasso = (p: Passo) => (p === 'afastando' ? 2 : FAIXAS.findIndex((c) => c.id === p) + 0.5);
export const NOME_DIRECAO: Record<Direcao, string> = { primeira: 'Primeira medição', revista: 'Mesma medição, com as respostas novas', perto: 'Mais perto que na anterior', igual: 'Quase igual à anterior', longe: 'Mais longe que na anterior' };
const curta = (em: number, agora: number) => { const [d, h] = [new Date(em), new Date(agora)]; return d.toDateString() === h.toDateString() ? 'hoje' : `${d.getDate()}/${d.getMonth() + 1}`; };
/** Duas medições no mesmo dia: a primeira leva a hora, para as datas não ficarem iguais. */
const quando = (em: number, proxima: number | undefined, agora: number) => {
  const d = new Date(em);
  return proxima && new Date(proxima).toDateString() === d.toDateString() ? `${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}` : curta(em, agora);
};

/** Diz se o meio do gráfico está à vista. Fora da tela nada se mexe. */
function useNaTela() {
  const naFrente = useIsFocused();
  const caixa = useRef<ComponentRef<typeof Pressable>>(null);
  const [vista, setVista] = useState(false);
  useEffect(() => {
    if (!naFrente) return setVista(false);
    const olhar = setInterval(() => caixa.current?.measureInWindow((_x, y, _l, h) => {
      const meio = y + Math.min(h, 300) / 2;
      setVista(!!h && meio > 0 && meio < Dimensions.get('window').height - 40);
    }), 300);
    return () => clearInterval(olhar);
  }, [naFrente]);
  return { caixa, vista };
}

/** Anda de parada em parada cada vez que o gráfico entra na tela. Devolve -1 antes da primeira. */
function useParadas(total: number, ms: number, vista: boolean) {
  const mover = useMovimento();
  const [passo, setPasso] = useState(-1);
  const [vez, setVez] = useState(0);
  useEffect(() => {
    if (!mover) return;
    if (!vista) return;
    setPasso(-1);
    let k = 0;
    const primeira = setTimeout(() => setPasso(0), 150);
    const relogio = setInterval(() => {
      k++;
      if (k >= total) return clearInterval(relogio);
      setPasso(k);
    }, ms);
    return () => { clearTimeout(primeira); clearInterval(relogio); };
  }, [mover, vista, total, ms, vez]);
  return { passo: mover ? Math.min(passo, total - 1) : total - 1, mover, repetir: () => setVez((v) => v + 1) };
}

/** A bolinha: cai no lugar na primeira medição, desliza a cada medição nova e, parada, balança de leve. */
function Bola({ x, y, ms, mover, viva, vazia, t = 20 }: { x: number | null; y: number; ms: number; mover: boolean; viva: boolean; vazia?: boolean; t?: number }) {
  const [v] = useState(() => ({ x: new Animated.Value(x ?? 0), queda: new Animated.Value(0), balanco: new Animated.Value(0) }));
  const estava = useRef<number | null>(null);
  const nativo = Platform.OS !== 'web';
  useEffect(() => {
    const antes = estava.current;
    estava.current = x;
    if (x === null) return v.queda.setValue(0);
    if (!mover) { v.x.setValue(x); return v.queda.setValue(1); }
    if (antes === null) {
      v.x.setValue(x);
      Animated.spring(v.queda, { toValue: 1, friction: 5, tension: 60, useNativeDriver: nativo }).start();
    } else Animated.timing(v.x, { toValue: x, duration: ms, easing: Easing.inOut(Easing.cubic), useNativeDriver: nativo }).start();
  }, [x, ms, mover, v, nativo]);
  const balanca = mover && viva && x !== null;
  useEffect(() => {
    if (!balanca) return v.balanco.setValue(0);
    const ir = (toValue: number, duration: number) => Animated.timing(v.balanco, { toValue, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: nativo });
    const a = Animated.loop(Animated.sequence([ir(1, 700), ir(-1, 1400), ir(0, 700)]));
    a.start();
    return () => a.stop();
  }, [balanca, v, nativo]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', left: -t / 2, top: y - t / 2, width: t, height: t, borderRadius: t / 2, borderWidth: 2, borderColor: cor.tinta, backgroundColor: vazia ? cor.branco : cor.coral,
        opacity: v.queda.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
        transform: [{ translateX: Animated.add(v.x, v.balanco.interpolate({ inputRange: [-1, 1], outputRange: [-5, 5] })) }, { translateY: v.queda.interpolate({ inputRange: [0, 1], outputRange: [-26, 0] }) }],
      }}
    />
  );
}

type Ponto<K extends string> = { quando: string; id: K; chave: string };
const Nomes = ({ colunas, aqui, tamanho = 12.5 }: { colunas: { id: string; nome: string }[]; aqui?: string; tamanho?: number }) => (
  <View style={{ flexDirection: 'row' }}>
    {colunas.map((c) => <T key={c.id} tipo={c.id === aqui ? 'forte' : 'pequeno'} style={{ flex: 1, textAlign: 'center', fontSize: tamanho, lineHeight: tamanho + 6 }}>{c.nome}</T>)}
  </View>
);

/** Os nomes em cima e uma pista só. A bolinha anda por ela a cada medição e deixa a marca de onde esteve. */
function Caminho<K extends string>({ colunas, lugar, pontos, atual, leitura, botao, dias }: { /** Mostra as datas embaixo, com os dias que o plano alcança. */ dias?: number; /** Em que ponto da pista cada marca fica, contado em colunas. */ lugar: (id: K) => number; colunas: { id: string; nome: string }[]; pontos: Ponto<K>[]; atual?: K; leitura: string; botao?: ReactNode }) {
  const { caixa, vista } = useNaTela();
  const { passo, mover, repetir } = useParadas(pontos.length, config.bolinhaMs + 350, vista);
  const [largura, setLargura] = useState(0);
  const larg = largura / colunas.length;
  const x = (id: K) => larg * lugar(id);
  const p = pontos[passo];
  const fim = passo === pontos.length - 1;
  // Uma marca por coluna em que o tema já esteve.
  const marcas = pontos.slice(0, Math.max(0, passo)).filter((m, k, l) => m.id !== p?.id && !l.slice(k + 1).some((n) => n.id === m.id));
  const antes = pontos.slice(0, Math.max(0, passo)).findLast((m) => m.id !== p?.id);
  const historico = !!dias && pontos.length > 1;
  const alt = historico ? 42 : pontos.length ? 56 : 60;
  return (
    <View>
      <Pressable ref={caixa} accessible accessibilityRole="image" accessibilityLabel={leitura} onPress={repetir} disabled={!pontos.length} style={{ width: '100%', gap: 4 }}>
        <Nomes colunas={colunas} aqui={p && (!fim || atual) ? p.id : undefined} />
        <View onLayout={(q) => setLargura(q.nativeEvent.layout.width)} style={{ height: alt, flexDirection: 'row', gap: 2 }}>
          {colunas.map((c) => <View key={c.id} style={{ flex: 1, borderRadius: 10, backgroundColor: p && (!fim || atual) && (p.id === c.id || (p.id === 'afastando' && c.id.endsWith('ando'))) ? cor.solClaro : cor.cinza }} />)}
          {largura && p ? (
            <>
              {antes ? <View style={{ position: 'absolute', top: 20, height: 2, left: Math.min(x(antes.id), x(p.id)), width: Math.abs(x(p.id) - x(antes.id)), backgroundColor: cor.neutro }} /> : null}
              {marcas.map((m) => <View key={m.id} style={{ position: 'absolute', top: 15, left: x(m.id) - 6, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: cor.neutro, backgroundColor: cor.branco }} />)}
              {historico ? null : [...marcas, p].map((m) => <T key={m.id} tipo="pequeno" style={{ position: 'absolute', top: 35, left: x(m.id) - larg / 2, width: larg, textAlign: 'center', fontSize: 12, lineHeight: 16 }}>{m.quando}</T>)}
            </>
          ) : null}
          {largura && pontos.length ? <Bola x={p ? x(p.id) : null} y={21} ms={config.bolinhaMs} mover={mover} viva={vista && fim} vazia={fim && !atual} /> : null}
        </View>
        {historico ? (
          <View style={{ gap: 2, marginTop: 6 }}>
            <T tipo="pequeno">Histórico dos últimos {dias} dias</T>
            {pontos.map((m, k) => (
              <View key={m.chave} style={{ height: 26, opacity: k <= passo ? 1 : 0 }}>
                {largura ? <T tipo={k === passo ? 'forte' : 'pequeno'} style={{ position: 'absolute', top: 1, left: x(m.id) - 38, width: 76, textAlign: 'center', fontSize: 13, lineHeight: 24, borderRadius: 12, overflow: 'hidden', backgroundColor: k === passo ? cor.solClaro : cor.cinza }}>{m.quando}</T> : null}
              </View>
            ))}
          </View>
        ) : null}
      </Pressable>
      {botao && !pontos.length ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: alt, alignItems: 'center', justifyContent: 'center' }}>{botao}</View> : null}
    </View>
  );
}

/**
 * O caminho de todos os temas ao mesmo tempo. As datas passam e, em cada uma, as bolinhas dos temas medidos naquele dia
 * andam para o novo nível. Com `desde`, ou no limite de dias do plano, começa de onde o casal estava naquele momento.
 */
export function Filme({ temas, desde: pedido = 0, agora }: { temas: { nome: string; medicoes: { em: number; passo: Passo }[] }[]; desde?: number; agora: number }) {
  const { e } = useLoja();
  const janela = agora - diasDeHistorico(e, agora) * DIA;
  const desde = Math.max(pedido, temas.some((t) => t.medicoes.some((m) => m.em < janela)) ? janela : 0);
  const dia = (em: number) => new Date(em).setHours(23, 59, 59, 999);
  const dias = [...new Set(temas.flatMap((t) => t.medicoes.filter((m) => m.em > desde).map((m) => dia(m.em))))].sort((a, b) => a - b);
  const quadros = desde ? [desde, ...dias] : dias;
  const { caixa, vista } = useNaTela();
  // O filme inteiro cabe em poucos segundos, por mais longa que seja a história.
  const ms = Math.min(config.bolinhaMs + 350, Math.max(450, config.filmeMs / Math.max(1, quadros.length)));
  const { passo, mover, repetir } = useParadas(quadros.length, ms, vista);
  const [largura, setLargura] = useState(0);
  if (!quadros.length) return null;
  const ate = quadros[passo];
  const fim = passo === quadros.length - 1;
  const nivelEm = (t: (typeof temas)[number], em?: number) => (em === undefined ? undefined : t.medicoes.filter((m) => m.em <= em).at(-1)?.passo);
  const data = ate === undefined ? quadros[0] : ate;
  return (
    <View style={{ gap: 10 }}>
      <Pressable ref={caixa} accessible accessibilityRole="image" onPress={repetir} style={{ gap: 6 }}
        accessibilityLabel={`Caminho dos temas até hoje. ${temas.map((t) => `${t.nome}: ${t.medicoes.map((m) => `${NOME_NIVEL[m.passo]} em ${dataCurta(m.em)}`).join(', ')}`).join('. ')}`}>
        <T tipo="titulo">{fim ? 'Hoje' : dataCurta(data)}</T>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: cor.cinza }}>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: cor.coral, width: `${(Math.max(0, passo + 1) / quadros.length) * 100}%` }} />
        </View>
        <Nomes colunas={FAIXAS} />
        {temas.map((t, k) => {
          const n = nivelEm(t, ate);
          const mudou = passo > 0 && !fim && !!n && t.medicoes.some((m) => m.em > quadros[passo - 1] && m.em <= ate!);
          return (
            <View key={t.nome} style={{ gap: 3, paddingTop: 5 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <T tipo={mudou ? 'forte' : 'pequeno'} style={{ flex: 1, fontSize: 14, lineHeight: 18 }}>{t.nome}</T>
                <T tipo="forte" style={{ fontSize: 14, lineHeight: 18 }}>{n ? NOME_NIVEL[n] : ''}</T>
              </View>
              <View onLayout={k ? undefined : (q) => setLargura(q.nativeEvent.layout.width)} style={{ height: 26, flexDirection: 'row', gap: 2 }}>
                {FAIXAS.map((c) => <View key={c.id} style={{ flex: 1, borderRadius: 8, backgroundColor: n === c.id || (n === 'afastando' && c.id.endsWith('ando')) ? cor.solClaro : cor.cinza }} />)}
                {largura ? <Bola t={18} x={n ? (largura / FAIXAS.length) * lugarDoPasso(n) : null} y={13} ms={Math.min(config.bolinhaMs, ms * 0.8)} mover={mover} viva={vista && fim} /> : null}
              </View>
            </View>
          );
        })}
      </Pressable>
      {mover ? <Botao jeito="contorno" texto="Ver a bolinha andar de novo" onPress={repetir} /> : null}
    </View>
  );
}

/** O caminho de um tema, com uma parada para cada medição do casal. */
export function GraficoNiveis({ medicoes, agora, nome, atual, vazio = 'Ainda sem medição', botao }: { medicoes: { em: number; passo: Passo }[]; agora: number; nome: string; atual?: Passo; vazio?: string; /** Só aparece sem nenhuma medição, para não cobrir o caminho. */ botao?: ReactNode }) {
  const { e } = useLoja();
  const dias = diasDeHistorico(e, agora);
  const lista = naJanela(medicoes, agora - dias * DIA);
  return (
    <Caminho
      colunas={FAIXAS}
      lugar={lugarDoPasso}
      dias={dias}
      pontos={lista.map((m, i) => ({ quando: `${lista.length > 1 && m.em < agora - dias * DIA ? 'antes, ' : ''}${quando(m.em, lista[i + 1]?.em, agora)}`, id: m.passo, chave: String(m.em) }))}
      atual={atual}
      leitura={`${nome}: ${lista.length ? lista.map((m) => `${NOME_NIVEL[m.passo]} em ${dataCurta(m.em)}`).join(', ') : vazio}`}
      botao={botao}
    />
  );
}

const NOME_EQUILIBRIO: Record<Equilibrio, string> = { sente_mais: 'Sente mais', perto: 'Juntos', pratica_mais: 'Faz mais' };
const EQUILIBRIOS = (['sente_mais', 'perto', 'pratica_mais'] as const).map((id) => ({ id, nome: NOME_EQUILIBRIO[id] }));

/** De um lado, sentir mais do que demonstra; do outro, fazer mais do que sente. */
export function GraficoMeu({ hoje, antes, em, agora, nome, botao }: { hoje?: Equilibrio; antes?: Equilibrio; em?: number; agora: number; nome: string; botao?: ReactNode }) {
  const pontos = !hoje ? [] : [...(antes ? [{ quando: 'antes', id: antes, chave: 'antes' }] : []), { quando: em ? curta(em, agora) : 'hoje', id: hoje, chave: `${em}${hoje}` }];
  return <Caminho colunas={EQUILIBRIOS} lugar={(id) => EQUILIBRIOS.findIndex((c) => c.id === id) + 0.5} pontos={pontos} atual={hoje} leitura={`${nome}: ${hoje ? NOME_EQUILIBRIO[hoje] : 'Ainda sem medição'}${antes && antes !== hoje ? `, antes ${NOME_EQUILIBRIO[antes]}` : ''}`} botao={botao} />;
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
