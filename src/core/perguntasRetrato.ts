import PERGUNTAS from '../content/perguntasRetrato.json';
import { embaralhar } from './acaso';
import { inicioDaSemana } from './momentos';
import { DIA, emRisco } from './seguranca';
import type { Pessoa } from './tipos';

const porTema = (l: Record<string, string[]>, g: number) => l[String(g)];
const N = PERGUNTAS.calma.length;
const semanaDe = (agora: number) => Math.round(inicioDaSemana(agora) / (7 * DIA));

/** A mesma para os dois, trocada a cada semana. A de Carinho e intimidade não aparece. */
export const perguntaDoCasal = (g: number, agora: number): string | undefined => (g === 9 ? undefined : porTema(PERGUNTAS.casal, g)[semanaDe(agora) % N]);

/** Cada pessoa tem a sua ordem, sorteada uma vez e guardada só no aparelho: comparar as duas telas não diz nada. */
export const sortearOrdem = () => embaralhar(Array.from({ length: 2 * N }, (_, i) => i), Math.floor(Math.random() * 2 ** 32));

/**
 * Metade do tema, metade geral, sem repetir em 24 semanas. As gerais aparecem para todo mundo de propósito:
 * se só surgissem com sinal de risco, ver uma delas entregaria a pessoa. Com sinal, a conta é a mesma, e só sai a pergunta que puxa para perto do par.
 */
export function perguntaParaVoce(p: Pessoa, g: number, agora: number): string {
  const s = (p.ordemPerguntas ?? Array.from({ length: 2 * N }, (_, i) => i))[semanaDe(agora) % (2 * N)];
  if (s >= N) return PERGUNTAS.calma[s - N];
  const x = porTema(PERGUNTAS.voce, g)[s];
  return (emRisco(p) || p.checagemPendente) && !PERGUNTAS.neutras.includes(x) ? PERGUNTAS.calma[s] : x;
}
