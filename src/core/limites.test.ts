import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { assinar } from './assinatura';
import { mesDoPlano, podeRelatorio } from './limites';
import { DIA } from './seguranca';
import type { Estado } from './tipos';

const HORA = 3_600_000;
const T0 = Date.UTC(2026, 0, 10, 12);
const casal = () => A.casalDeExemplo(T0);
/** Assina depois dos dias grátis: durante eles, o plano espera. */
const assinarDepois = (e: Estado, plano: Parameters<typeof assinar>[2]) => { e.casal.comecou = T0 - 30 * DIA; assinar(e, 'A', plano, 'mes', T0); };
describe('mês do plano', () => {
  it('o mês do plano assinado no dia 31 respeita os meses curtos', () => {
    const em = Date.UTC(2026, 0, 31, 12);
    expect(mesDoPlano(em, Date.UTC(2026, 1, 28, 13))).toEqual({ desde: Date.UTC(2026, 1, 28, 12), ate: Date.UTC(2026, 2, 31, 12) });
  });
});

describe('retratos do plano', () => {
  it('Essencial tem um por semana; Juntos tem mais 4 por mês', () => {
    for (const [plano, extras] of [['essencial', 0], ['juntos', 4]] as const) {
      const e = casal();
      assinarDepois(e, plano);
      e.casal.relatorios = [T0];
      for (let i = 1; i <= extras; i++) {
        expect(podeRelatorio(e, T0 + i * HORA).pode).toBe(true);
        e.casal.relatorios.push(T0 + i * HORA);
      }
      expect(podeRelatorio(e, T0 + DIA)).toEqual({ pode: false, motivo: 'total', quando: T0 + 7 * DIA });
      expect(podeRelatorio(e, T0 + 7 * DIA).pode).toBe(true);
    }
  });
});
