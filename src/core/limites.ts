import { planoDoCasal, planos } from './assinatura';
import { nosDiasGratis } from './casal';
import { config } from './config';
import { DIA } from './seguranca';
import type { Estado } from './tipos';

/** `quando` é a hora em que volta sozinho. Sem hora, falta um plano. */
export type Vez = { pode: true } | { pode: false; motivo: 'total'; quando: number } | { pode: false; motivo: 'plano' };

export const TODO_DIA = 7;

/** O retrato que abre a semana do casal e quantos já saíram nela. O de domingo sempre abre uma semana nova. */
export function semanaDeRetratos(e: Estado, agora: number): { desde: number; tirados: number } {
  let desde = -Infinity;
  for (const r of e.casal.relatorios) if (r - desde >= 7 * DIA || e.casal.relatoriosDeDomingo?.includes(r)) desde = r;
  return agora - desde >= 7 * DIA ? { desde: agora, tirados: 0 } : { desde, tirados: e.casal.relatorios.filter((r) => r >= desde).length };
}

/** Quantos retratos por semana o plano deixa tirar. No período grátis, pedir antes é livre. */
export function podeRelatorio(e: Estado, agora: number): Vez {
  const plano = planoDoCasal(e, agora);
  // O primeiro retrato é grátis, mesmo que o casal só peça depois.
  if (!config.assinatura.ligada || !e.casal.relatorios.length || nosDiasGratis(e, agora)) return { pode: true };
  if (!plano) return { pode: false, motivo: 'plano' };
  const { retratosPorSemana } = planos().find((x) => x.id === plano.plano)!;
  const { desde, tirados } = semanaDeRetratos(e, agora);
  // Um por dia: quem segura é a tela, que sabe quando o dia vira no aparelho.
  if (retratosPorSemana >= TODO_DIA || tirados < retratosPorSemana) return { pode: true };
  return { pode: false, motivo: 'total', quando: desde + 7 * DIA };
}
