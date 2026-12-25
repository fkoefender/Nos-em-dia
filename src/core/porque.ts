import { grupo } from '../content/grupos';
import { config } from './config';
import { medidasDe, rodadaPronta, type VisaoGrupo } from './casal';
import type { Estado, Quem } from './tipos';

/** Uma faixa de 0 a 100 na régua, com os cortes que separam os níveis. */
export type Faixa = { de: number; ate: number; cortes: [number, number]; numero: string };
export type Porque = {
  perto: Faixa;
  diferenca: Faixa;
  /** Em Desalinhados basta uma das duas; nos outros níveis valem as duas. */
  liga: 'e' | 'ou';
  /** O que falta para Alinhados, só no meio do caminho. */
  falta?: { perto: number; diferenca: number; queda?: number };
  subiu?: boolean;
  desceu?: boolean;
  /** Veio de um tema em dúvida, fechado pelas perguntas de marcar: os cortes valem por perto. */
  cercaDe: boolean;
};

/**
 * Os números que explicam o nível. São sempre as faixas da regra, iguais para qualquer casal no mesmo nível:
 * o número exato do casal deixaria cada um calcular o do par a partir das próprias respostas.
 */
export function porqueDoNivel(e: Estado, q: Quem, g: number, v: VisaoGrupo): Porque | null {
  // Carinho e intimidade é o tema mais sensível: ali não há número nenhum.
  if (v.situacao !== 'nivel' || !v.nivel || grupo(g).opcional) return null;
  const c = config.cortes;
  const perto = (de: number, ate: number, numero: string): Faixa => ({ de, ate, numero, cortes: [c.baixo, c.alto] });
  const diferenca = (de: number, ate: number, numero: string): Faixa => ({ de, ate, numero, cortes: [c.distanciaAlinhados, c.distanciaDesalinhados] });
  // Só a própria marcação entra aqui: nada conta o que o par fez.
  const cercaDe = !!rodadaPronta(e.pessoas[q].grupos[g])?.lado;
  if (v.nivel === 'alinhados') return { perto: perto(c.alto, 100, `${c.alto}% ou mais`), diferenca: diferenca(0, c.distanciaAlinhados, `até ${c.distanciaAlinhados}%`), liga: 'e', cercaDe };
  if (v.nivel === 'desalinhados') return { perto: perto(0, c.baixo, `menos de ${c.baixo}%`), diferenca: diferenca(c.distanciaDesalinhados, 100, `${c.distanciaDesalinhados}% ou mais`), liga: 'ou', cercaDe };
  const l = medidasDe(e, g);
  const rumo = l.at(-1)?.rumo ?? 0;
  return {
    perto: perto(c.baixo, 100, `${c.baixo}% ou mais`),
    diferenca: diferenca(0, c.distanciaDesalinhados, `menos de ${c.distanciaDesalinhados}%`),
    liga: 'e',
    falta: { perto: c.alto, diferenca: c.distanciaAlinhados, ...(l.at(-2)?.nivel === 'alinhados' ? { queda: config.quedaTendencia } : {}) },
    subiu: rumo > 0,
    desceu: rumo < 0,
    cercaDe,
  };
}
