import { describe, expect, it } from 'vitest';
import { coracaoEmPalavras, estadoDoCoracao } from './coracoes';

describe('o coração da barra', () => {
  it('queima com mais sol, fica inteiro no meio, racha e parte com mais nuvem', () => {
    expect(estadoDoCoracao(1)).toEqual({ fogo: 1, frio: 0, racha: 0, aberto: 0 });
    expect(estadoDoCoracao(0.5)).toEqual({ fogo: 0, frio: 0, racha: 0, aberto: 0 });
    expect(estadoDoCoracao(0)).toEqual({ fogo: 0, frio: 1, racha: 1, aberto: 1 });
    expect([1, 0.68, 0.6, 0.5, 0.4, 0.2].map(coracaoEmPalavras)).toEqual(['Coração em chamas', 'Coração em chamas', 'Coração com fogo baixo', 'Coração inteiro', 'Coração rachando', 'Coração partido']);
  });
  it('o fogo nunca cresce quando o sol cai', () => {
    const l = Array.from({ length: 101 }, (_, i) => estadoDoCoracao(i / 100));
    for (let i = 1; i < l.length; i++) {
      expect(l[i].fogo).toBeGreaterThanOrEqual(l[i - 1].fogo);
      expect(l[i].racha).toBeLessThanOrEqual(l[i - 1].racha);
      expect(l[i].aberto).toBeLessThanOrEqual(l[i - 1].aberto);
    }
  });
});
