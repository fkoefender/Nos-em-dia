import { expect, it } from 'vitest';
import { periodo, semanaOuMais } from './tempo';

const dia = (a: number, m: number, d: number) => new Date(a, m - 1, d, 12).getTime();
it('o período de hoje vai até o fim da semana, e o mais antigo vai até hoje', () => {
  expect(semanaOuMais(dia(2026, 12, 24), dia(2026, 12, 24))).toBe('24 dez a 31 dez');
  expect(semanaOuMais(dia(2026, 12, 24), dia(2026, 12, 27))).toBe('24 dez a 31 dez');
  expect(semanaOuMais(dia(2026, 11, 3), dia(2026, 12, 24))).toBe('3 nov a 24 dez');
  expect(semanaOuMais(dia(2026, 12, 28), dia(2026, 12, 28))).toBe('28 dez a 4 jan');
  expect(periodo(dia(2026, 10, 1), dia(2026, 10, 9))).toBe('1º out a 9 out');
});
