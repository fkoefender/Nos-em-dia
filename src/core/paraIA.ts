import { grupo } from '../content/grupos';
import { rodadaPronta } from './casal';
import type { Cena, Pessoa } from './tipos';

/**
 * O que a IA recebe das respostas: só as da própria pessoa, no tema da conversa.
 * As perguntas de segurança e as de Carinho e intimidade nunca vão, e as do par não existem neste aparelho.
 */
export function respostasParaIA(p: Pessoa, g: number, agora: Record<number, Cena> = {}): Record<number, Cena> {
  const r = rodadaPronta(p.grupos[g]);
  const G = grupo(g);
  if (!r || G.opcional) return {};
  return Object.fromEntries(G.perguntas.flatMap((q): [number, Cena][] => {
    // Uma resposta de marcar é de outra pergunta: ao lado do texto desta, vale a original.
    const v = agora[q.id] ?? (r.revistas[q.id] !== undefined && !r.marcadas?.includes(q.id) ? r.revistas[q.id] : r.respostas[q.id]?.cena);
    return q.seguranca || v == null ? [] : [[q.id, v]];
  }));
}
