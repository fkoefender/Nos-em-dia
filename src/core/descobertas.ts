import { DESCOBERTAS, type Ocasiao } from '../content/descobertas';
import { grupo, RETOMADA } from '../content/grupos';
import { rodadaPronta } from './casal';
import { DIA, emRisco, lerSinais } from './seguranca';
import type { Cena, Estado, Guardado, Pessoa, Quem } from './tipos';

export type Dados = Record<string, string | undefined>;

const preencher = (t: string, d: Dados) => t.replace(/\{(\w+)\}/g, (_, k) => d[k]!);
const cabe = (t: string, d: Dados) => [...t.matchAll(/\{(\w+)\}/g)].every(([, k]) => !!d[k]);

/** Sorteia um texto e só repete depois de usar todos os outros que têm dados. */
export function sortear(p: Pessoa, o: Ocasiao, d: Dados = {}, acaso = Math.random()): { i: number; texto: string } | null {
  const vistos = p.vistos?.[o] ?? [];
  const possiveis = DESCOBERTAS[o].map((t, i) => ({ t, i })).filter(({ t }) => cabe(t, d));
  if (!possiveis.length) return null;
  const novos = possiveis.filter(({ i }) => !vistos.includes(i));
  // Todos já vistos: recomeça, sem repetir logo o último.
  const lista = novos.length ? novos : possiveis.length > 1 ? possiveis.filter(({ i }) => i !== vistos.at(-1)) : possiveis;
  const x = lista[Math.min(lista.length - 1, Math.floor(acaso * lista.length))];
  return { i: x.i, texto: preencher(x.t, d) };
}

export function marcarVisto(p: Pessoa, o: Ocasiao, i: number) {
  const v = (p.vistos ??= {});
  const antes = v[o] ?? [];
  v[o] = antes.includes(i) ? [i] : [...antes, i];
}

// Fica só na memória: um relato de sofrimento não deixa marca guardada no aparelho.
const relatos: Partial<Record<Quem, number>> = {};
export const anotarRelato = (q: Quem, agora: number) => void (relatos[q] = agora);
export const esquecerRelato = (q: Quem) => void delete relatos[q];

/** Há resposta ou relato de violência ou de sofrimento: nada de escrever sobre uma briga agora. */
export const pedeCuidado = (e: Estado, q: Quem, agora: number): boolean =>
  e.pessoas[q].checagemPendente || emRisco(e.pessoas[q]) || Math.abs(agora - (relatos[q] ?? -Infinity)) < DIA;

/** Em relato de sofrimento ou violência, nenhuma descoberta nem celebração aparece. */
export function semFesta(e: Estado, q: Quem, agora: number): boolean {
  const p = e.pessoas[q];
  const nuvens = p.momentos.filter((m) => m.valor === 'sol' || m.valor === 'nuvem').slice(-4);
  return pedeCuidado(e, q, agora) || (nuvens.length === 4 && nuvens.every((m) => m.valor === 'nuvem'));
}

/** Cenas que podem voltar no resumo. Uma cena de 0 ou 1 só entra nos textos que fazem uma pergunta. */
export function dadosDoResumo(p: Pessoa, g: number, acaso: () => number = Math.random): Dados {
  const r = rodadaPronta(p.grupos[g]);
  const lista = grupo(g)
    .perguntas.filter((q) => !q.seguranca)
    .map((q) => ({ mede: q.mede, c: r?.revistas[q.id] ?? r?.respostas[q.id]?.cena, cenas: r?.marcadas?.includes(q.id) ? RETOMADA[q.id].cenas : q.cenas }))
    .filter((x): x is { mede: typeof x.mede; c: Cena; cenas: string[] } => x.c != null);
  const uma = (l: typeof lista) => {
    const x = l[Math.floor(acaso() * l.length)];
    return x && x.cenas[x.c];
  };
  return {
    tema: grupo(g).nome,
    cena: uma(lista),
    cenaProxima: uma(lista.filter((x) => x.c === 3)),
    cenaBoa: uma(lista.filter((x) => x.c >= 2)),
    cenaSente: uma(lista.filter((x) => x.mede === 'sentimento')),
    cenaFaz: uma(lista.filter((x) => x.mede === 'pratica')),
  };
}

/** Lembranças de pelo menos 7 dias, sem as escondidas e sem relatos de sofrimento ou violência. */
export const lembrancas = (p: Pessoa, agora: number): Guardado[] =>
  p.guardados.filter((g) => {
    const s = lerSinais(g.texto);
    return !g.escondido && agora - g.em >= 7 * DIA && !s.violencia && !s.vida;
  });

/** Combinados aceitos pelos dois. "Feito" é privado e nunca entra nesta conta. */
export const combinados = (e: Estado) => e.casal.pedidos.filter((p) => p.tipo === 'tarefa' && p.situacao === 'aceito');
export const contar = (n: number, um: string, varios: string) => (n ? `${n} ${n === 1 ? um : varios}` : undefined);
export const seloNovo = (e: Estado, q: Quem) => combinados(e).find((x) => !e.pessoas[q].selos?.includes(x.id));

/** O retrato de um tema abre uma vez para cada pessoa, igual para os três níveis. */
export const retratoFechado = (p: Pessoa, g: number, v: { situacao: string; em?: number }) => v.situacao === 'nivel' && p.abertos?.[g] !== v.em;
export function abrirRetrato(p: Pessoa, g: number, em?: number) {
  if (em) (p.abertos ??= {})[g] = em;
}

/** Quem pediu pode agradecer quando quiser. O app não sugere isso por causa do "Feito" do par. */
export function agradecer(e: Estado, q: Quem, pedido: string, texto: string, agora: number) {
  const x = combinados(e).find((y) => y.id === pedido);
  if (!x || x.de !== q || x.obrigado) return;
  x.obrigado = { texto, em: agora };
}
