import { limparTexto } from './acoes';
import { rodadaPronta } from './casal';
import { lerSinais } from './seguranca';
import type { CursoContestar, CursoConversa, Estado, Pessoa, Quem } from './tipos';

/** Quem escreve só "não" no campo do texto está respondendo à pergunta, e não ditando uma frase para o par. */
export const disseNao = (t: string) => /^(n|nao|nada|nenhum|nenhuma|agora nao|nao quero|nao,? obrigad[oa]|melhor nao)$/.test(t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.!\s]+$/, '').trim());

/**
 * A conversa pela metade fica no aparelho, passo a passo, para a pessoa sair e voltar ao mesmo ponto.
 * Ela some com a conversa, em 30 dias, e só vale para a rodada em que começou.
 */
type Cursos = { curso: CursoConversa; contestar: CursoContestar };

/** Texto com sinal de violência ou de risco nunca fica guardado, nem como rascunho. */
function limpo<T>(e: Estado, q: Quem, x: T): T {
  if (typeof x === 'string') {
    const s = lerSinais(x);
    return (s.violencia || s.vida ? '' : /\s$/.test(x) ? `${limparTexto(e, q, x)} ` : limparTexto(e, q, x)) as T;
  }
  if (Array.isArray(x)) return x.map((y) => limpo(e, q, y)) as T;
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, limpo(e, q, y)])) as T;
  return x;
}

export function guardarCurso<K extends keyof Cursos>(e: Estado, q: Quem, g: number, qual: K, x: Cursos[K] | null, agora: number) {
  const p = e.pessoas[q];
  if (!x) {
    delete p.conversas[g]?.[qual];
    return;
  }
  // Se a pessoa apagou ou refez o tema enquanto a tela estava aberta, o rascunho não volta.
  if (rodadaPronta(p.grupos[g])?.fim !== x.rodada) return;
  const c = (p.conversas[g] ??= { em: agora, falas: [] });
  c.em = agora;
  Object.assign(c, { [qual]: limpo(e, q, x) });
}

export function lerCurso<K extends keyof Cursos>(p: Pessoa, g: number, qual: K): Cursos[K] | undefined {
  const x = p.conversas[g]?.[qual] as Cursos[K] | undefined;
  return x && x.rodada === rodadaPronta(p.grupos[g])?.fim ? x : undefined;
}
