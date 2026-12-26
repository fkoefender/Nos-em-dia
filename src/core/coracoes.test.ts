import { describe, expect, it } from 'vitest';
import { coracaoEmPalavras, estadoDoCoracao } from './coracoes';

describe('o coração da barra', () => {
  it('pega fogo inteiro acima de 90%, pulsa a partir de 75%, tem fogo a partir de 50% e fica roxo abaixo de 25%', () => {
    expect(estadoDoCoracao(1)).toEqual({ todo: true, pulsa: true, fogo: 1, frio: 0, racha: 0, aberto: 0 });
    expect(estadoDoCoracao(0)).toEqual({ todo: false, pulsa: false, fogo: 0, frio: 1, racha: 1, aberto: 1 });
    expect([0.91, 0.9, 0.75].map((x) => estadoDoCoracao(x).todo)).toEqual([true, false, false]);
    expect(coracaoEmPalavras(0.95)).toBe('Coração inteiro em chamas, pulsando');
    const l = [0.75, 0.74, 0.5, 0.49, 0.25, 0.24].map(estadoDoCoracao);
    expect(l.map((x) => x.pulsa)).toEqual([true, false, false, false, false, false]);
    expect(l.map((x) => x.fogo > 0)).toEqual([true, true, true, false, false, false]);
    expect(l.map((x) => x.frio > 0)).toEqual([false, false, false, false, false, true]);
    expect([0.75, 0.6, 0.3, 0.1].map(coracaoEmPalavras)).toEqual(['Coração em chamas, pulsando', 'Coração parado, com fogo dentro', 'Coração parado e sem fogo', 'Coração roxo, partido e sem fogo']);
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
