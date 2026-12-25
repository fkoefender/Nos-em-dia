import { planoDoCasal } from './assinatura';
import { config } from './config';
import { diasGratis, rodadaPronta, suspenso } from './casal';
import { noGratis } from './gratis';
import { inicioDoDia } from './momentos';
import { DIA } from './seguranca';
import { GRUPOS } from '../content/grupos';
import type { Estado, Quem } from './tipos';

export type EtapaPlano = 'tema2' | 'bom' | 'relatorio' | 'tema3' | 'balanco';
export type PlanoGratis = { dia: number; total: number; ate: number; etapas: { id: EtapaPlano; em: number; feita: boolean }[]; atual?: EtapaPlano };

/**
 * Os dias grátis contam do primeiro relatório. O plano dá um motivo de volta por vez e
 * espera quem se atrasa: a etapa atual é sempre a primeira que falta, entre as que já chegaram.
 */
export function planoGratis(e: Estado, q: Quem, agora: number): PlanoGratis | null {
  const inicio = e.casal.relatorios[0];
  if (!e.casal.ativo || inicio === undefined || suspenso(e)) return null;
  const total = diasGratis(e);
  const zero = inicioDoDia(inicio);
  const noDia = (n: number) => {
    const d = new Date(zero);
    d.setDate(d.getDate() + n - 1);
    return d.getTime();
  };
  const dia = Math.round((inicioDoDia(agora) - zero) / DIA) + 1;
  if (dia > total) return null;
  const p = e.pessoas[q];
  const temas = GRUPOS.filter((g) => !g.opcional && rodadaPronta(p.grupos[g.id])).length;
  const base = p.plano?.temasNoInicio ?? 1;
  // No grátis, os temas acabam: quem já fez todos não fica com uma etapa que não dá para cumprir.
  const teto = noGratis(e, agora) ? config.gratis.temas : GRUPOS.length - 1;
  const feitas: Record<EtapaPlano, boolean> = {
    tema2: temas >= Math.min(base + 1, teto),
    bom: !!p.plano?.feitas.includes('bom'),
    relatorio: !!p.plano?.feitas.includes('relatorio') || e.casal.relatorios.length > 1,
    tema3: temas >= Math.min(base + 2, teto),
    balanco: !!p.plano?.feitas.includes('balanco'),
  };
  const c = config.plano;
  const etapas = (
    [
      ['tema2', noDia(c.segundoTema)],
      ['bom', noDia(c.fraseBoa)],
      ['relatorio', noDia(c.relatorio)],
      ['tema3', noDia(c.terceiroTema)],
      ['balanco', noDia(total - c.balancoAntesDoFim)],
    ] as [EtapaPlano, number][]
  )
    .filter(([, em]) => em <= noDia(total))
    .map(([id, em]) => ({ id, em, feita: feitas[id] }))
    .sort((a, b) => a.em - b.em);
  return { dia, total, ate: noDia(total), etapas, atual: etapas.find((x) => !x.feita && x.em <= agora)?.id };
}

export function marcarEtapa(e: Estado, q: Quem, id: EtapaPlano) {
  const p = e.pessoas[q];
  const plano = (p.plano ??= { feitas: [], temasNoInicio: 1, semResposta: 0 });
  if (!plano.feitas.includes(id)) plano.feitas.push(id);
}

/** No primeiro relatório, guarda quantos temas cada pessoa já tinha, para o plano contar só os novos. */
export function guardarRelatorio(e: Estado, agora: number, comCredito = false) {
  if (!e.casal.relatorios.length) {
    for (const q of ['A', 'B'] as Quem[]) {
      const p = e.pessoas[q];
      p.plano = { feitas: [], semResposta: 0, temasNoInicio: GRUPOS.filter((g) => !g.opcional && rodadaPronta(p.grupos[g.id])).length };
    }
  }
  e.casal.relatorios.push(agora);
  if (comCredito) (e.casal.relatoriosComCredito ??= []).push(agora);
}

/**
 * O relatório da semana chega sozinho aos domingos: se ninguém guardou nada naquela semana, ele entra com a data do domingo.
 * Só vale com plano. O primeiro de todos continua sendo um toque, porque é ele que começa os dias grátis.
 */
export function relatorioDeDomingo(e: Estado, agora: number): number | null {
  if (!e.casal.ativo || suspenso(e) || !e.casal.relatorios.length || !planoDoCasal(e, agora)) return null;
  const d = new Date(agora);
  d.setDate(d.getDate() - d.getDay());
  d.setHours(config.plano.domingoHora, 0, 0, 0);
  if (d.getTime() > agora) d.setDate(d.getDate() - 7);
  const domingo = d.getTime();
  return Math.max(...e.casal.relatorios) < domingo - 6 * DIA ? domingo : null;
}

/** O domingo em que o próximo sai sozinho. Um retrato tirado no meio da semana vale por ela, então o seguinte pula um domingo. */
export function proximoDeDomingo(e: Estado, agora: number): number | null {
  if (!e.casal.relatorios.length || !planoDoCasal(e, agora)) return null;
  const ultimo = Math.max(...e.casal.relatorios);
  const d = new Date(agora);
  d.setDate(d.getDate() - d.getDay());
  d.setHours(config.plano.domingoHora, 0, 0, 0);
  while (d.getTime() <= agora || ultimo >= d.getTime() - 6 * DIA) d.setDate(d.getDate() + 7);
  return d.getTime();
}

export function guardarDeDomingo(e: Estado, domingo: number, agora: number) {
  if (domingo > agora || agora - domingo >= 7 * DIA || !planoDoCasal(e, agora) || !e.casal.relatorios.length || Math.max(...e.casal.relatorios) >= domingo - 6 * DIA) return;
  e.casal.relatorios.push(domingo);
  (e.casal.relatoriosDeDomingo ??= []).push(domingo);
}
