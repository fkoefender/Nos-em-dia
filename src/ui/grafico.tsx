import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Dimensions, Pressable, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Svg, { Circle, G, Path, Rect, Text as Texto } from 'react-native-svg';
import { NOME_NIVEL } from '../core/casal';
import { config } from '../core/config';
import type { Direcao, Equilibrio } from '../core/medicao';
import type { Nivel } from '../core/tipos';
import { T } from './base';
import { useMovimento } from './prazer';
import { dataCurta } from './tempo';
import { cor, fonte } from './tema';

/** Da esquerda para a direita, do mais distante ao mais próximo. */
const FAIXAS: { id: Nivel; nome: string }[] = (['desalinhados', 'afastando', 'alinhados'] as const).map((id) => ({ id, nome: NOME_NIVEL[id] }));
export const NOME_DIRECAO: Record<Direcao, string> = { primeira: 'Primeira medição', revista: 'Mesma medição, com as respostas novas', perto: 'Mais perto que na anterior', igual: 'Igual à anterior', longe: 'Mais longe que na anterior' };
const curta = (em: number, agora: number) => { const [d, h] = [new Date(em), new Date(agora)]; return d.toDateString() === h.toDateString() ? 'hoje' : `${d.getDate()}/${d.getMonth() + 1}`; };
/** Duas medições no mesmo dia: a primeira leva a hora, para as linhas não ficarem iguais. */
const quando = (em: number, proxima: number | undefined, agora: number) => {
  const d = new Date(em);
  return proxima && new Date(proxima).toDateString() === d.toDateString() ? `${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}` : curta(em, agora);
};

/**
 * Em que ponto do caminho a bolinha está, de 0 ao último. Ela só anda com o gráfico na tela: na primeira vez, desde
 * o começo; depois de uma medição nova, do lugar em que estava.
 */
function useCaminhada(passos: number, chave: string) {
  const mover = useMovimento();
  const naFrente = useIsFocused();
  const fim = Math.max(0, passos - 1);
  const [onde, setOnde] = useState(0);
  const [vez, setVez] = useState(0);
  const parada = useRef(0);
  const feita = useRef('');
  const caixa = useRef<ComponentRef<typeof Pressable>>(null);
  useEffect(() => {
    const id = `${chave}#${vez}`;
    if (!naFrente || feita.current === id) return;
    const chegar = () => { feita.current = id; parada.current = fim; setOnde(fim); };
    if (!mover || !fim) return chegar();
    let quadro = 0;
    const de = parada.current < fim ? parada.current : 0;
    const andar = () => {
      const t0 = Date.now();
      const passo = () => {
        const t = (Date.now() - t0) / config.bolinhaMs;
        if (t >= fim - de) return chegar();
        // Sai e chega devagar em cada medição.
        const [inteiro, resto] = [Math.floor(t), t % 1];
        setOnde(de + inteiro + resto * resto * (3 - 2 * resto));
        quadro = requestAnimationFrame(passo);
      };
      passo();
    };
    const olhar = setInterval(() => caixa.current?.measureInWindow((_x, y, _l, h) => {
      if (!h || y < 0 || y + h > Dimensions.get('window').height || quadro) return;
      clearInterval(olhar);
      andar();
    }), 250);
    return () => { clearInterval(olhar); cancelAnimationFrame(quadro); };
  }, [mover, naFrente, fim, chave, vez]);
  return { onde: Math.min(onde, fim), caixa, repetir: fim ? () => { parada.current = 0; setVez((v) => v + 1); } : undefined };
}

/** Os nomes em cima e uma linha por medição. A bolinha desce de medição em medição, para o lado em que o resultado foi. */
function Caminho<K extends string>({ colunas, pontos, atual, leitura, botao }: { colunas: { id: K; nome: string }[]; pontos: { quando: string; id: K; chave: string; /** Continua na linha do ponto anterior. */ mesma?: boolean }[]; atual?: K; leitura: string; botao?: ReactNode }) {
  const [L, esq, topo, alt] = [320, pontos.length ? 40 : 0, 24, 32];
  const larg = (L - esq) / 3;
  // Cada medição tem a sua linha. Respostas revistas movem a bolinha na mesma linha.
  const linhas = pontos.reduce<number[]>((l, p, k) => [...l, k ? l[k - 1] + (p.mesma ? 0 : 1) : 0], []);
  const corpo = pontos.length ? (linhas.at(-1)! + 1) * alt : 60;
  const x = (id: K) => esq + larg * colunas.findIndex((c) => c.id === id) + larg / 2;
  const y = (i: number) => topo + alt * linhas[i] + alt / 2;
  const { onde, caixa, repetir } = useCaminhada(pontos.length, pontos.map((p) => p.chave).join());
  const [i, resto] = [Math.floor(onde), onde % 1];
  const [a, b] = [pontos[i], pontos[Math.min(i + 1, pontos.length - 1)]];
  const bola = a && { x: x(a.id) + (x(b.id) - x(a.id)) * resto, y: y(i) + (y(Math.min(i + 1, pontos.length - 1)) - y(i)) * resto };
  const aqui = resto > 0.5 ? b?.id : a?.id;
  const chegou = onde === pontos.length - 1;
  return (
    <View>
      <Pressable ref={caixa} accessible accessibilityRole="image" accessibilityLabel={leitura} onPress={repetir} disabled={!repetir} style={{ width: '100%', aspectRatio: L / (topo + corpo) }}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${L} ${topo + corpo}`}>
          {colunas.map((c, k) => {
            const forte = pontos.length > 0 && c.id === aqui && (!!atual || !chegou);
            return (
              <G key={c.id}>
                <Rect x={esq + k * larg + 1} y={topo} width={larg - 2} height={corpo} rx={8} fill={forte ? cor.solClaro : cor.cinza} />
                <Texto x={esq + k * larg + larg / 2} y={15} fontSize={13} fontFamily={forte ? fonte.forte : fonte.corpo} fill={forte ? cor.tinta : cor.texto2} textAnchor="middle">{c.nome}</Texto>
              </G>
            );
          })}
          {pontos.map((p, k) => (k <= onde && !(pontos[k + 1]?.mesma && k + 1 <= onde) ? <Texto key={p.chave} x={0} y={y(k) + 4} fontSize={12} fontFamily={fonte.corpo} fill={cor.texto2}>{p.quando}</Texto> : null))}
          {bola ? <Path d={`${pontos.slice(0, i + 1).map((p, k) => `${k ? 'L' : 'M'}${x(p.id)} ${y(k)}`).join('')}L${bola.x} ${bola.y}`} stroke={cor.tinta} strokeWidth={2} strokeLinejoin="round" fill="none" /> : null}
          {pontos.map((p, k) => (k < onde ? <Circle key={p.chave} cx={x(p.id)} cy={y(k)} r={5} fill={cor.branco} stroke={cor.tinta} strokeWidth={2} /> : null))}
          {bola ? <Circle cx={bola.x} cy={bola.y} r={9} fill={chegou && !atual ? cor.branco : cor.coral} stroke={cor.tinta} strokeWidth={2} /> : null}
        </Svg>
      </Pressable>
      {botao && !pontos.length ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${(corpo / (topo + corpo)) * 100}%`, alignItems: 'center', justifyContent: 'center' }}>{botao}</View> : null}
    </View>
  );
}

/** Os três níveis de um tema, com uma parada para cada medição do casal. */
export function GraficoNiveis({ medicoes, agora, nome, atual, vazio = 'Ainda sem medição', botao, ultimas = config.medicoesNoGrafico }: { medicoes: { em: number; nivel: Nivel; revisao?: boolean }[]; agora: number; nome: string; atual?: Nivel; vazio?: string; /** Só aparece sem nenhuma medição, para não cobrir o caminho. */ botao?: ReactNode; ultimas?: number }) {
  const lista = medicoes.slice(-ultimas);
  return (
    <Caminho
      colunas={FAIXAS}
      pontos={lista.map((m, i) => ({ mesma: i > 0 && m.revisao, quando: quando(m.em, lista[i + 1]?.em, agora), id: m.nivel, chave: String(m.em) }))}
      atual={atual}
      leitura={`${nome}: ${lista.length ? lista.map((m) => `${NOME_NIVEL[m.nivel]} em ${dataCurta(m.em)}`).join(', ') : vazio}`}
      botao={botao}
    />
  );
}

const NOME_EQUILIBRIO: Record<Equilibrio, string> = { sente_mais: 'Sente mais', perto: 'Juntos', pratica_mais: 'Faz mais' };
const EQUILIBRIOS = (['sente_mais', 'perto', 'pratica_mais'] as const).map((id) => ({ id, nome: NOME_EQUILIBRIO[id] }));

/** De um lado, sentir mais do que demonstra; do outro, fazer mais do que sente. */
export function GraficoMeu({ hoje, antes, em, agora, nome, botao }: { hoje?: Equilibrio; antes?: Equilibrio; em?: number; agora: number; nome: string; botao?: ReactNode }) {
  const pontos = !hoje ? [] : [...(antes ? [{ quando: 'antes', id: antes, chave: 'antes' }] : []), { quando: em ? curta(em, agora) : 'hoje', id: hoje, chave: `${em}${hoje}` }];
  return <Caminho colunas={EQUILIBRIOS} pontos={pontos} atual={hoje} leitura={`${nome}: ${hoje ? NOME_EQUILIBRIO[hoje] : 'Ainda sem medição'}${antes && antes !== hoje ? `, antes ${NOME_EQUILIBRIO[antes]}` : ''}`} botao={botao} />;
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
