import { config } from './config';
import { marcaDasTelas, resumoDoCasal, resumoMeu, type ResumoCasal, type ResumoMeu } from './resumo';
import { retrospectiva, type Retro } from './retrospectiva';
import type { Estado, Pessoa, Quem } from './tipos';

/** Os três conjuntos de telas curtas: o retrato do casal, o de cada um e a retrospectiva. */
export type Telas = 'nosso' | 'meu' | 'retro';
const ORDEM: Telas[] = ['nosso', 'meu', 'retro'];

/** Só o que muda quando há resultado novo. Datas e dias juntos ficam de fora: mudam todo dia, e o convite diria "Novo" sem ter nada novo. */
export const marcas = {
  nosso: (r: ResumoCasal) => marcaDasTelas([r.alinhados, r.total, r.tema?.nome, r.tema?.para, r.respostas?.pergunta, r.frase?.texto, r.combinado?.texto, r.pergunta?.texto]),
  meu: (r: ResumoMeu) => marcaDasTelas([r.parecidos, r.total, r.mais, r.respostas?.partes, r.andou, r.escrito?.texto, r.pergunta?.texto]),
  retro: (r: Retro) => marcaDasTelas([r.titulo, r.semanas, r.combinados, r.sonhos, r.tema?.nome, r.tema?.para]),
};

/** O número do resultado de agora, ou nada quando aquelas telas não existem para esta pessoa. */
export function marcaDe(x: Telas, e: Estado, q: Quem, agora: number): number | undefined {
  if (x === 'retro') {
    const r = retrospectiva(e, agora, config.previa);
    return r ? marcas.retro(r) : undefined;
  }
  if (x === 'meu') {
    const r = resumoMeu(e, q, agora);
    return r ? marcas.meu(r) : undefined;
  }
  const r = resumoDoCasal(e, q, agora);
  return r ? marcas.nosso(r) : undefined;
}

export const telasNovas = (p: Pessoa, x: Telas, marca: number) => p.telasVistas?.[x] !== marca;
export const marcarTelas = (p: Pessoa, x: Telas, marca: number) => void ((p.telasVistas ??= {})[x] = marca);

/** O que oferecer no fim: a seguinte na ordem ou uma que a pessoa ainda não viu. Depois da última já vista, nada: as telas têm fim. */
export function telasASeguir(e: Estado, q: Quem, de: Telas, agora: number): Telas | undefined {
  const i = ORDEM.indexOf(de);
  const marca = (x: Telas) => marcaDe(x, e, q, agora);
  const seguintes = ORDEM.slice(i + 1).filter((x) => marca(x) !== undefined);
  return seguintes[0] ?? ORDEM.slice(0, i).find((x) => { const m = marca(x); return m !== undefined && telasNovas(e.pessoas[q], x, m); });
}
