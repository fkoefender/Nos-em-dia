import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as Texto } from 'react-native-svg';
import { NOME_NIVEL } from '../core/casal';
import type { Direcao, Equilibrio } from '../core/medicao';
import type { Nivel } from '../core/tipos';
import { T } from './base';
import { dataCurta } from './tempo';
import { cor, fonte } from './tema';

/** De cima para baixo, do mais próximo ao mais distante. */
const FAIXAS: Nivel[] = ['alinhados', 'afastando', 'desalinhados'];
export const NOME_DIRECAO: Record<Direcao, string> = { primeira: 'Primeira medição', perto: 'Mais perto que na anterior', igual: 'Igual à anterior', longe: 'Mais longe que na anterior' };
const curta = (em: number) => { const d = new Date(em); return `${d.getDate()}/${d.getMonth() + 1}`; };

/** O botão que ocupa o meio de um gráfico ainda vazio: o que falta para ele ganhar o primeiro ponto. */
function NoMeio({ esquerda, altura, children }: { esquerda: number; altura: number; children: ReactNode }) {
  return <View style={{ position: 'absolute', left: `${esquerda}%`, right: 0, top: 0, height: `${altura}%`, alignItems: 'center', justifyContent: 'center' }}>{children}</View>;
}

/** Os três níveis de um tema ao longo do tempo. O eixo é o mesmo nos 15 temas, para dar para comparar. */
export function GraficoNiveis({ medicoes, inicio, agora, nome, atual, vazio = 'Ainda sem medição', botao }: { medicoes: { em: number; nivel: Nivel }[]; inicio: number; agora: number; nome: string; atual?: Nivel; vazio?: string; /** Só aparece sem nenhuma medição, para não cobrir a linha. */ botao?: ReactNode }) {
  const [L, esq, dir, alt] = [320, 100, 10, 26];
  const x = (em: number) => esq + 12 + ((em - inicio) / Math.max(1, agora - inicio)) * (L - esq - dir - 24);
  const y = (n: Nivel) => 4 + FAIXAS.indexOf(n) * alt + alt / 2;
  const base = 4 + alt * 3;
  const ultima = medicoes.at(-1);
  const caminho = medicoes.map((m, i) => (i ? `H${x(m.em)}V${y(m.nivel)}` : `M${x(m.em)} ${y(m.nivel)}`)).join('');
  const leitura = medicoes.length ? `${nome}: ${medicoes.map((m) => `${NOME_NIVEL[m.nivel]} em ${dataCurta(m.em)}`).join(', ')}` : `${nome}: ${vazio}`;
  return (
    <View>
      <View accessible accessibilityRole="image" accessibilityLabel={leitura} style={{ width: '100%', aspectRatio: L / (base + 20) }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${L} ${base + 20}`}>
        {FAIXAS.map((n, i) => (
          <Rect key={n} x={esq} y={4 + i * alt + 1} width={L - esq - dir} height={alt - 2} rx={6} fill={atual === n ? cor.solClaro : cor.cinza} />
        ))}
        {FAIXAS.map((n) => (
          <Texto key={n} x={0} y={y(n) + 4.5} fontSize={13} fontFamily={atual === n ? fonte.forte : fonte.corpo} fill={atual === n ? cor.tinta : cor.texto2}>{NOME_NIVEL[n]}</Texto>
        ))}
        {medicoes.length ? <Path d={caminho} stroke={cor.tinta} strokeWidth={2} strokeLinejoin="round" fill="none" /> : null}
        {ultima && atual ? <Line x1={x(ultima.em)} x2={x(agora)} y1={y(ultima.nivel)} y2={y(ultima.nivel)} stroke={cor.tinta} strokeWidth={2} strokeDasharray="2 4" /> : null}
        {medicoes.map((m) => (
          <Circle key={m.em} cx={x(m.em)} cy={y(m.nivel)} r={m === ultima ? 7 : 4.5} fill={m === ultima ? cor.coral : cor.tinta} stroke={m === ultima ? cor.tinta : cor.branco} strokeWidth={2} />
        ))}
        <Texto x={esq} y={base + 15} fontSize={12} fontFamily={fonte.corpo} fill={cor.texto2}>{curta(inicio)}</Texto>
        <Texto x={L - dir} y={base + 15} fontSize={12} fontFamily={fonte.corpo} fill={cor.texto2} textAnchor="end">hoje</Texto>
      </Svg>
      </View>
      {botao && !medicoes.length ? <NoMeio esquerda={(esq / L) * 100} altura={(base / (base + 20)) * 100}>{botao}</NoMeio> : null}
    </View>
  );
}

const PASSOS: Equilibrio[] = ['sente_mais', 'perto', 'pratica_mais'];
export const NOME_EQUILIBRIO: Record<Equilibrio, string> = { sente_mais: 'Sente mais', perto: 'Juntos', pratica_mais: 'Faz mais' };

/** De um lado, sentir mais do que demonstra; do outro, fazer mais do que sente. O contorno é a medição anterior. */
export function GraficoMeu({ hoje, antes, nome, botao }: { hoje?: Equilibrio; antes?: Equilibrio; nome: string; botao?: ReactNode }) {
  const [L, alt] = [320, hoje ? 34 : 60];
  const larg = L / 3;
  const x = (q: Equilibrio) => larg * PASSOS.indexOf(q) + larg / 2;
  const mudou = !!antes && !!hoje && antes !== hoje;
  return (
    <View>
      <View accessible accessibilityRole="image" accessibilityLabel={`${nome}: ${hoje ? NOME_EQUILIBRIO[hoje] : 'Ainda sem medição'}${mudou ? `, antes ${NOME_EQUILIBRIO[antes]}` : ''}`} style={{ width: '100%', aspectRatio: L / (alt + 20) }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${L} ${alt + 20}`}>
        {PASSOS.map((q, i) => <Rect key={q} x={i * larg + 1} y={3} width={larg - 2} height={alt - 6} rx={6} fill={q === hoje ? cor.solClaro : cor.cinza} />)}
        {mudou ? <Line x1={x(antes)} x2={x(hoje)} y1={alt / 2} y2={alt / 2} stroke={cor.tinta} strokeWidth={2} /> : null}
        {mudou ? <Circle cx={x(antes)} cy={alt / 2} r={5} fill={cor.branco} stroke={cor.tinta} strokeWidth={2} /> : null}
        {hoje ? <Circle cx={x(hoje)} cy={alt / 2} r={7} fill={cor.coral} stroke={cor.tinta} strokeWidth={2} /> : null}
        {PASSOS.map((q) => <Texto key={q} x={x(q)} y={alt + 14} fontSize={13} fontFamily={q === hoje ? fonte.forte : fonte.corpo} fill={q === hoje ? cor.tinta : cor.texto2} textAnchor="middle">{NOME_EQUILIBRIO[q]}</Texto>)}
      </Svg>
      </View>
      {botao && !hoje ? <NoMeio esquerda={0} altura={(alt / (alt + 20)) * 100}>{botao}</NoMeio> : null}
    </View>
  );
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
