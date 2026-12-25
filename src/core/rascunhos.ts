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

export function guardarCurso(e: Estado, q: Quem, g: number, x: CursoConversa | null, agora: number) {
  const p = e.pessoas[q];
  if (!x) {
    delete p.conversas[g]?.curso;
    return;
  }
  // Se a pessoa apagou ou refez o tema enquanto a tela estava aberta, o rascunho não volta.
  if (rodadaPronta(p.grupos[g])?.fim !== x.rodada) return;
  const c = (p.conversas[g] ??= { em: agora, falas: [] });
  c.em = agora;
  c.curso = limpo(e, q, x);
}

export function lerCurso(p: Pessoa, g: number): CursoConversa | undefined {
  const x = p.conversas[g]?.curso;
  return x && x.rodada === rodadaPronta(p.grupos[g])?.fim ? x : undefined;
}

/** Texto pela metade das outras telas. Some em 30 dias. */
export function guardarRascunho(e: Estado, q: Quem, chave: string, valor: unknown, agora: number) {
  const p = e.pessoas[q];
  if (valor === null) delete p.rascunhos?.[chave];
  else (p.rascunhos ??= {})[chave] = { em: agora, valor: limpo(e, q, valor) };
}
export const lerRascunho = <V>(p: Pessoa, chave: string) => p.rascunhos?.[chave]?.valor as V | undefined;

export function guardarContestacao(e: Estado, q: Quem, x: Omit<CursoContestar, 'em'> | null, agora: number) {
  if (x) e.pessoas[q].contestando = limpo(e, q, { ...x, em: agora });
  else delete e.pessoas[q].contestando;
}

/** Se o tema escolhido foi apagado depois, a escolha recomeça. */
export function lerContestacao(p: Pessoa): CursoContestar | undefined {
  const x = p.contestando;
  return x && (!x.g || rodadaPronta(p.grupos[x.g])?.fim) ? x : undefined;
}
