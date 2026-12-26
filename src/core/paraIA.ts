import { grupo } from '../content/grupos';
import { rodadaPronta } from './casal';
import type { Cena, Pessoa } from './tipos';

/** Medo de cobrança (62) e o celular do par (68): pelo mesmo cuidado das de segurança, também não vão. */
const TAMBEM_FICAM = [62, 68];
/** Vale no aparelho, que não manda, e no servidor, que barra de novo. */
export const podeIrParaIA = (g: number, q: { id: number; seguranca: boolean }) => !grupo(g).opcional && !q.seguranca && !TAMBEM_FICAM.includes(q.id);

/**
 * O que a IA recebe das respostas: só as da própria pessoa, no tema da conversa.
 * As perguntas de segurança e as de Carinho e intimidade nunca vão, e as do par não existem neste aparelho.
 */
export function respostasParaIA(p: Pessoa, g: number, agora: Record<number, Cena> = {}): Record<number, Cena> {
  const r = rodadaPronta(p.grupos[g]);
  if (!r) return {};
  return Object.fromEntries(grupo(g).perguntas.flatMap((q): [number, Cena][] => {
    // Uma resposta de marcar é de outra pergunta: ao lado do texto desta, vale a original.
    const v = agora[q.id] ?? (r.revistas[q.id] !== undefined && !r.marcadas?.includes(q.id) ? r.revistas[q.id] : r.respostas[q.id]?.cena);
    return v == null || !podeIrParaIA(g, q) ? [] : [[q.id, v]];
  }));
}
