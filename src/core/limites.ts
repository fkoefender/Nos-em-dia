import { planoDoCasal, planos } from './assinatura';
import { nosDiasGratis } from './casal';
import { config } from './config';
import { DIA } from './seguranca';
import type { Estado } from './tipos';

/** O mês do plano começa no dia em que ele foi assinado. */
export function mesDoPlano(em: number, agora: number): { desde: number; ate: number } {
  const noMes = (n: number) => {
    const d = new Date(em);
    const dia = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + n);
    d.setUTCDate(Math.min(dia, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
    return d.getTime();
  };
  let n = 0;
  while (noMes(n + 1) <= agora) n++;
  return { desde: noMes(n), ate: noMes(n + 1) };
}

/** `quando` é a hora em que volta sozinho. Sem hora, falta um plano. */
export type Vez = { pode: true } | { pode: false; motivo: 'total'; quando: number } | { pode: false; motivo: 'plano' };

/** Um por semana em qualquer plano, mais os extras do mês. No período grátis, pedir antes é livre. */
export function podeRelatorio(e: Estado, agora: number): Vez {
  const plano = planoDoCasal(e, agora);
  // O primeiro retrato é grátis, mesmo que o casal só peça depois.
  if (!config.assinatura.ligada || !e.casal.relatorios.length || nosDiasGratis(e, agora)) return { pode: true };
  if (!plano) return { pode: false, motivo: 'plano' };
  const mes = mesDoPlano(plano.em, agora);
  let semanal = -Infinity;
  let extras = 0;
  for (const r of e.casal.relatorios) {
    if (r - semanal >= 7 * DIA || e.casal.relatoriosDeDomingo?.includes(r)) semanal = r;
    else if (r >= mes.desde) extras++;
  }
  if (agora - semanal >= 7 * DIA || extras < planos().find((x) => x.id === plano.plano)!.relatoriosExtras) return { pode: true };
  return { pode: false, motivo: 'total', quando: Math.min(semanal + 7 * DIA, planos().find((x) => x.id === plano.plano)!.relatoriosExtras ? mes.ate : Infinity) };
}
