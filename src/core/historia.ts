import { GRUPOS } from '../content/grupos';
import { medidasDe, NOME_NIVEL, suspenso, visaoDoGrupo } from './casal';
import { precisaAssinar } from './assinatura';
import { combinados } from './descobertas';
import { montarRelatorio } from './relatorio';
import type { Estado, Passo, Quem } from './tipos';

/** `apagar`: o que a pessoa pode tirar da história ali mesmo. */
export type Marco = { em: number; texto: string; apagar?: { tipo: 'combinado' | 'frase'; id: string; nome: string } };
const recentes = (l: Marco[]) => l.sort((a, b) => b.em - a.em);

const passagem = (antes: Passo | undefined, hoje: Passo, revisao?: boolean) =>
  !antes ? `primeiro retrato de vocês, em ${NOME_NIVEL[hoje]}.`
  : antes === hoje ? `${revisao ? 'respostas revistas' : 'vocês responderam de novo'}, e continua em ${NOME_NIVEL[hoje]}.`
  : `${revisao ? 'com as respostas revistas, ' : ''}de ${NOME_NIVEL[antes]} para ${NOME_NIVEL[hoje]}.`;

/** O caminho da própria pessoa, desde o primeiro dia. Só ela vê. Os sonhos têm lugar próprio na tela. */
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
  const inicio = p.desde ?? Math.min(...l.map((x) => x.em), ...p.desejos.map((d) => d.em), ...Object.values(p.grupos).flatMap((x) => x.rodadas.map((r) => r.inicio)));
  if (Number.isFinite(inicio)) l.push({ em: inicio, texto: 'Você começou a usar o app.' });
  return recentes(l);
}

/** Só o que os dois já podem ver. Tudo o que o casal viveu fica nesta linha, sem outra lista embaixo; os relatórios guardados ficam no Relatório. */
export function nossaLinha(e: Estado, q: Quem, agora: number): Marco[] {
  if (!e.casal.ativo || suspenso(e)) return [];
  const l: Marco[] = [];
  for (const g of GRUPOS) {
    if (visaoDoGrupo(e, g.id, agora).situacao !== 'nivel') continue;
    medidasDe(e, g.id).forEach((h, i, todas) => l.push({ em: h.em, texto: `${g.nome}: ${passagem(todas[i - 1]?.passo, h.passo, h.revisao)}` }));
  }
  // Enquanto vale, o combinado está no Relatório, e é lá que se apaga. Aqui, só depois que ele termina ou se o Relatório estiver fechado.
  const noRelatorio = precisaAssinar(e, agora) ? [] : (montarRelatorio(e, agora)?.tarefas ?? []).map((t) => t.id);
  for (const x of combinados(e)) l.push({ em: x.em, texto: `Vocês combinaram: “${x.proposta ?? x.texto}”`, apagar: noRelatorio.includes(x.id) ? undefined : { tipo: 'combinado', id: x.id, nome: x.proposta ?? x.texto } });
  for (const f of e.casal.frases) l.push({ em: f.em, texto: `${e.pessoas[f.de].apelido || 'Uma pessoa'} trouxe uma frase: “${f.texto}”`, apagar: f.de === q ? { tipo: 'frase', id: f.id, nome: f.texto } : undefined });
  for (const de of ['A', 'B'] as const) for (const d of e.pessoas[de].desejos) if (d.doCasal) l.push({ em: d.situacao === 'realizado' && d.mudouEm ? d.mudouEm : d.em, texto: `${d.situacao === 'realizado' ? 'Sonho realizado' : 'Sonho'} de ${e.pessoas[de].apelido || 'uma pessoa'}: “${d.texto}”` });
  const inicio = e.casal.desde ?? Math.min(...l.map((x) => x.em));
  if (Number.isFinite(inicio)) l.push({ em: inicio, texto: 'Vocês passaram a usar o app como casal.' });
  return recentes(l);
}
