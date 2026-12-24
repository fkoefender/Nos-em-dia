import { GRUPOS, grupo } from '../content/grupos';
import { suspenso, visaoDoGrupo } from './casal';
import { combinados } from './descobertas';
import type { Estado, Quem } from './tipos';

export type Marco = { em: number; texto: string };
const recentes = (l: Marco[]) => l.sort((a, b) => b.em - a.em);

/** O caminho da própria pessoa, desde o primeiro dia. Só ela vê. */
export function minhaLinha(e: Estado, q: Quem): Marco[] {
  const p = e.pessoas[q];
  const l: Marco[] = [];
  for (const g of GRUPOS) {
    const prontas = (p.grupos[g.id]?.rodadas ?? []).filter((r) => r.fim && !r.pulada);
    prontas.forEach((r, i) => {
      l.push({ em: r.fim!, texto: `${g.nome}: ${i ? 'você respondeu de novo.' : 'você respondeu às 10 perguntas.'}` });
      if (r.revisadoEm) l.push({ em: r.revisadoEm, texto: `${g.nome}: você reviu suas respostas em uma conversa.` });
    });
  }
  for (const d of p.desejos) l.push({ em: d.em, texto: `Você guardou um sonho: “${d.texto}”` });
  const inicio = p.desde ?? Math.min(...l.map((x) => x.em), ...Object.values(p.grupos).flatMap((x) => x.rodadas.map((r) => r.inicio)));
  if (Number.isFinite(inicio)) l.push({ em: inicio, texto: 'Você começou a usar o app.' });
  return recentes(l);
}

/** Só o que os dois já podem ver. O nível fica de fora: quem ainda não abriu um retrato não o descobre aqui. */
export function nossaLinha(e: Estado, agora: number): Marco[] {
  if (!e.casal.ativo || suspenso(e)) return [];
  const l: Marco[] = [];
  const vistos = new Set<number>();
  for (const h of [...e.casal.historico].sort((a, b) => a.em - b.em)) {
    if (visaoDoGrupo(e, h.grupo, agora).situacao !== 'nivel') continue;
    l.push({ em: h.em, texto: `${grupo(h.grupo).nome}: ${vistos.has(h.grupo) ? 'o retrato de vocês foi atualizado.' : 'primeiro retrato de vocês.'}` });
    vistos.add(h.grupo);
  }
  for (const em of e.casal.relatorios) l.push({ em, texto: 'Vocês guardaram um relatório.' });
  for (const x of combinados(e)) l.push({ em: x.em, texto: `Vocês combinaram: “${x.proposta ?? x.texto}”` });
  for (const f of e.casal.frases) l.push({ em: f.em, texto: `${e.pessoas[f.de].apelido || 'Uma pessoa'} trouxe uma frase: “${f.texto}”` });
  const inicio = e.casal.desde ?? Math.min(...l.map((x) => x.em));
  if (Number.isFinite(inicio)) l.push({ em: inicio, texto: 'Vocês passaram a usar o app como casal.' });
  return recentes(l);
}
