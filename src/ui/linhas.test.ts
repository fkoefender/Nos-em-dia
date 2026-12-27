import { expect, test } from 'vitest';
import { larguraDe, linhasParelhas, nomeEmLinhas } from './linhas';

const juntas = (t: string, limite: number) => linhasParelhas(t, limite).map((l) => l.join(' '));

test('as linhas ficam parecidas, sem uma palavra sozinha embaixo', () => {
  expect(juntas('3 meses cuidando de nós', 10)).toEqual(['3 meses', 'cuidando de nós']);
  expect(juntas('O retrato de vocês', 8)).toEqual(['O retrato', 'de vocês']);
});
test('o que cabe em uma linha não é repartido, e nada se perde', () => {
  expect(juntas('O seu retrato', 20)).toEqual(['O seu retrato']);
  const t = 'E antes, quantos temas estavam alinhados?';
  for (const limite of [4, 6, 9, 12, 30]) expect(juntas(t, limite).join(' ')).toBe(t);
});
test('uma palavra maior que a linha fica inteira, em uma linha só dela', () => {
  expect(juntas('Reparação e perdão', 3)).toContain('Reparação');
});
test('um nome composto vai em duas linhas, e o simples fica em uma', () => {
  expect(nomeEmLinhas('Lua')).toEqual(['Lua']);
  expect(nomeEmLinhas('Maria Eduarda')).toEqual(['Maria', 'Eduarda']);
  expect(nomeEmLinhas(' Ana Clara de Souza ')).toEqual(['Ana Clara', 'de Souza']);
  expect(larguraDe('mm')).toBeGreaterThan(larguraDe('ll'));
});
