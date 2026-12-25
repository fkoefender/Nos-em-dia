import { describe, expect, it } from 'vitest';
import { RODADAS } from '../content/quem';
import * as A from './acoes';
import { PedidoInvalido, rodar } from './comandos';
import { abertos, abrirJunto, iguais, juntoDa, limparJuntos, prontos, rodadaAtual } from './juntos';
import { DIA } from './seguranca';
import type { Estado, Quem } from './tipos';
import { aplicarVisao, visaoPara } from './visao';

const AGORA = new Date(2026, 9, 14, 20).getTime();
const novo = () => {
  const e = A.casalDeExemplo(AGORA);
  e.casal.juntos = [];
  return e;
};
const jogar = (e: Estado, q: Quem, vez: number, cartas: unknown, em = AGORA) => rodar(e, q, 'guardarJunto', { tipo: 'jogo', vez, cartas }, em);

describe('Quem de nós dois?', () => {
  it('toda rodada tem cinco cartas, e nenhuma se repete', () => {
    expect(RODADAS.every((r) => r.cartas.length === 5)).toBe(true);
    const todas = RODADAS.flatMap((r) => r.cartas);
    expect(new Set(todas).size).toBe(todas.length);
  });
  it('as marcas do par só chegam depois que os dois jogam', () => {
    const e = novo();
    jogar(e, 'A', 1, [0, 1, 2, 0, 1]);
    const noTeo = visaoPara(e, 'B', AGORA);
    expect(noTeo.casal.juntos[0].partes).toEqual({ A: { em: 0 } });
    const aparelho = structuredClone(e);
    aplicarVisao(aparelho, noTeo);
    expect([rodadaAtual(aparelho), prontos(aparelho, 'B')]).toEqual([1, []]);
    jogar(e, 'B', 1, [0, 1, 1, 0, 0]);
    const x = visaoPara(e, 'B', AGORA).casal.juntos[0];
    expect(iguais(x)).toBe(3);
    expect(prontos(e, 'A').map((y) => y.id)).toEqual(['jogo-1']);
    abrirJunto(e, 'A', 'jogo-1');
    expect([abertos(e, 'A', 'jogo').length, abertos(e, 'B', 'jogo').length]).toEqual([1, 0]);
  });
  it('a rodada seguinte só abre quando os dois terminam, e a antiga não vence', () => {
    const e = novo();
    jogar(e, 'A', 1, [0, 0, 0, 0, 0]);
    jogar(e, 'A', 2, [0, 0, 0, 0, 0]);
    expect(e.casal.juntos).toHaveLength(1);
    limparJuntos(e, AGORA + 60 * DIA);
    jogar(e, 'B', 1, [0, 0, 0, 0, 0], AGORA + 60 * DIA);
    expect(rodadaAtual(e)).toBe(2);
    // Depois que as duas existem, nenhuma muda.
    jogar(e, 'B', 1, [1, 1, 1, 1, 1], AGORA + 60 * DIA);
    expect(iguais(e.casal.juntos[0])).toBe(5);
  });
  it('dá para refazer antes de o par jogar, e quem tira a parte reabre a rodada', () => {
    const e = novo();
    jogar(e, 'A', 1, [0, 0, 0, 0, 0]);
    rodar(e, 'A', 'apagarDoCasal', { tipo: 'junto', id: 'jogo-1' }, AGORA);
    expect(e.casal.juntos).toEqual([]);
    for (const q of ['A', 'B'] as Quem[]) jogar(e, q, 1, [0, 0, 0, 0, 0]);
    for (const q of ['A', 'B'] as Quem[]) jogar(e, q, 2, [0, 0, 0, 0, 0]);
    rodar(e, 'A', 'apagarDoCasal', { tipo: 'junto', id: 'jogo-1' }, AGORA);
    expect(rodadaAtual(e)).toBe(1);
  });
  it('recusa marcas que não existem, e as rodadas voltam ao começo depois da última', () => {
    const e = novo();
    for (const c of [[0, 1], [0, 1, 2, 3, 0], ['0', 1, 1, 1, 1], 'x', undefined, [0, 1, 2, 0, 1, 1]]) expect(() => jogar(e, 'A', 1, c)).toThrow(PedidoInvalido);
    expect(juntoDa(e, 'jogo', RODADAS.length + 1).tema).toBe(0);
  });
});
