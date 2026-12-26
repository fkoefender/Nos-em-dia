import { GRUPOS } from '../content/grupos';
import { medidasDe, NOME_NIVEL, suspenso, visaoDoGrupo } from './casal';
import { precisaAssinar } from './assinatura';
import { combinados } from './descobertas';
import { abertos, textoDo } from './juntos';
import { medirCasal } from './medicao';
import { montarRelatorio } from './relatorio';
import type { Estado, Passo, Quem } from './tipos';

/** `apagar`: o que a pessoa pode tirar da história ali mesmo. */
export type Marco = { em: number; texto: string; apagar?: { tipo: 'combinado' | 'frase'; id: string; nome: string } };
const recentes = (l: Marco[]) => l.sort((a, b) => b.em - a.em);

const passagem = (antes: Passo | undefined, hoje: Passo, revisao?: boolean) =>
  !antes ? `primeiro retrato de vocês, em ${NOME_NIVEL[hoje]}.`
  : antes === hoje ? `${revisao ? 'respostas revistas' : 'vocês responderam de novo'}, e continua em ${NOME_NIVEL[hoje]}.`
  : `${revisao ? 'com as respostas revistas, ' : ''}de ${NOME_NIVEL[antes]} para ${NOME_NIVEL[hoje]}.`;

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

export type TipoDoCasal = 'retrato' | 'combinados' | 'frases' | 'sonhos' | 'pergunta' | 'cartao' | 'jogo';
export type VividoNoDia = { em: number; tipo: TipoDoCasal; /** De quem é a frase ou o sonho. */ de?: Quem; texto?: string; realizado?: true };
/**
 * O que os dois fizeram, para o calendário. Só o que os dois já veem em outra página: das perguntas, da brincadeira e do jogo,
 * entra o assunto do que os dois já abriram, no dia em que ficou pronto, sem resposta nem quem respondeu antes.
 */
export function nossosDias(e: Estado, q: Quem, agora: number): VividoNoDia[] {
  if (!e.casal.ativo || suspenso(e)) return [];
  const l: VividoNoDia[] = [];
  for (const t of medirCasal(e, agora)?.temas ?? []) for (const m of t.medicoes) l.push({ em: m.em, tipo: 'retrato' });
  for (const x of combinados(e)) l.push({ em: x.em, tipo: 'combinados', texto: x.proposta ?? x.texto });
  for (const f of e.casal.frases) l.push({ em: f.em, tipo: 'frases', de: f.de, texto: f.texto });
  for (const de of ['A', 'B'] as const) for (const d of e.pessoas[de].desejos) {
    if (!d.doCasal) continue;
    const feito = d.situacao === 'realizado' && !!d.mudouEm;
    l.push({ em: feito ? d.mudouEm! : d.em, tipo: 'sonhos', de, texto: d.texto, realizado: feito || undefined });
  }
  for (const tipo of ['pergunta', 'cartao', 'jogo'] as const) for (const x of abertos(e, q, tipo)) l.push({ em: Math.max(x.partes.A!.em, x.partes.B!.em), tipo, texto: textoDo(x) });
  return l.sort((a, b) => b.em - a.em);
}
