import type { Quem } from '../core/tipos';

/** Quem já viu as cinco perguntas nesta abertura. Vive só na memória: fechar o app zera. */
const viu = new Set<Quem>();

export const novaAbertura = () => viu.clear();

/** Verdadeiro uma vez por abertura, para cada pessoa. */
export function abreComPerguntas(q: Quem): boolean {
  if (viu.has(q)) return false;
  viu.add(q);
  return true;
}
