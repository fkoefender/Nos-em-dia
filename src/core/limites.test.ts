import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { assinar } from './assinatura';
import { podeRelatorio } from './limites';
import { DIA } from './seguranca';
import type { Estado } from './tipos';
import { usoDe } from './uso';

const HORA = 3_600_000;
const T0 = Date.UTC(2026, 0, 10, 12);
const casal = () => A.casalDeExemplo(T0);
/** Assina depois dos dias grátis: durante eles, o plano espera. */
const assinarDepois = (e: Estado, plano: Parameters<typeof assinar>[2]) => { e.casal.comecou = T0 - 30 * DIA; assinar(e, 'A', plano, 'mes', T0); };
describe('retratos do plano', () => {
  it('Essencial tem 1 por semana, e Juntos, 2; a semana conta do primeiro deles', () => {
    for (const [plano, n] of [['essencial', 1], ['juntos', 2]] as const) {
      const e = casal();
      assinarDepois(e, plano);
      e.casal.relatorios = [T0];
      for (let i = 1; i < n; i++) {
        expect(podeRelatorio(e, T0 + i * DIA).pode).toBe(true);
        e.casal.relatorios.push(T0 + i * DIA);
      }
      expect(podeRelatorio(e, T0 + 3 * DIA)).toEqual({ pode: false, motivo: 'total', quando: T0 + 7 * DIA });
      expect(podeRelatorio(e, T0 + 7 * DIA).pode).toBe(true);
    }
  });
  it('no Completo, todo dia', () => {
    const e = casal();
    assinarDepois(e, 'completo');
    e.casal.relatorios = [];
    for (let i = 0; i < 30; i++) {
      expect(podeRelatorio(e, T0 + i * DIA).pode).toBe(true);
      e.casal.relatorios.push(T0 + i * DIA);
    }
  });
  it('a página Uso conta do mesmo jeito que o limite', () => {
    const barra = (e: Estado, em: number) => usoDe(e, 'A', em).find((x) => x.qual === 'retrato')!;
    const e = casal();
    assinarDepois(e, 'juntos');
    e.casal.relatorios = [T0, T0 + DIA];
    expect(barra(e, T0 + 2 * DIA)).toMatchObject({ usou: 2, total: 2, cada: 'semana', acabou: true, volta: T0 + 7 * DIA, plano: 'completo' });
    expect(barra(e, T0 + 7 * DIA)).toMatchObject({ usou: 0, total: 2, acabou: false });
    const c = casal();
    assinarDepois(c, 'completo');
    c.casal.relatorios = [T0];
    expect(barra(c, T0 + HORA)).toMatchObject({ usou: 1, total: 1, cada: 'dia', acabou: false });
    expect(barra(c, T0 + 2 * DIA)).toMatchObject({ usou: 0, total: 1 });
  });
});
