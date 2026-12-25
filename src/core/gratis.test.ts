import { describe, expect, it } from 'vitest';
import { COMECO, ESCOLHER, FECHADO } from '../content/gratis';
import { GRUPOS } from '../content/grupos';
import * as A from './acoes';
import { assinar } from './assinatura';
import { config } from './config';
import { acessoAo, escolherTemas, faltaEscolher, iguaisNoGratis, paraEscolher, podeTrocar, proximoTema, temasDoGratis } from './gratis';
import { conferirLinha } from './linha';
import { planoGratis } from './plano';
import { DIA } from './seguranca';
import type { Quem } from './tipos';
import { aplicarVisao, minhasParaEnviar, visaoPara } from './visao';

const T0 = new Date(2027, 0, 13, 15, 0).getTime();
function casal(conectado = true) {
  const e = A.estadoInicial();
  for (const q of ['A', 'B'] as Quem[]) { A.entrar(e, q, { estatisticas: false, percurso: false }, T0); A.salvarChecagem(e, q, [], T0); }
  if (conectado) { A.criarConvite(e, 'A', T0); A.confirmarVinculo(e, 'A', T0); A.confirmarVinculo(e, 'B', T0); }
  return e;
}
const abertos = (e: ReturnType<typeof casal>, q: Quem) => GRUPOS.filter((g) => acessoAo(e, q, g.id, T0) === 'aberto').map((g) => g.id);

describe('os temas do grátis', () => {
  it('são 8 livres, 7 fechados, e a intimidade nunca fica entre os livres', () => {
    const e = casal();
    expect(paraEscolher(e, 'A')).toHaveLength(8);
    expect(GRUPOS.filter((g) => acessoAo(e, 'A', g.id, T0) === 'plano')).toHaveLength(7);
    expect(GRUPOS.filter((g) => g.opcional).every((g) => !config.gratis.livres.includes(g.id))).toBe(true);
  });
  it('cada um escolhe 2, e os dois ficam com os mesmos 4', () => {
    const e = casal();
    expect(escolherTemas(e, 'A', [1], T0)).toBe(false);
    expect(escolherTemas(e, 'A', [1, 4], T0)).toBe(false);
    expect(escolherTemas(e, 'A', [11, 2], T0)).toBe(true);
    // Antes de o par escolher, a pessoa já pode responder aos seus, e não vê nada do par.
    expect(abertos(e, 'A')).toEqual([2, 11]);
    expect(proximoTema(e, 'A', T0)).toBe(11);
    expect(visaoPara(e, 'B', T0).par.escolhidos).toBeUndefined();
    expect(escolherTemas(e, 'B', [13, 3], T0 + 1)).toBe(true);
    expect(abertos(e, 'A')).toEqual([2, 3, 11, 13]);
    expect(abertos(e, 'B')).toEqual([2, 3, 11, 13]);
    expect([faltaEscolher(e, 'A'), faltaEscolher(e, 'B')]).toEqual([0, 0]);
    expect(acessoAo(e, 'A', 1, T0)).toBe('plano');
    expect(visaoPara(e, 'B', T0).par.escolhidos?.temas).toEqual([11, 2]);
  });
  it.each([[[1, 2], [2, 3], 1], [[1, 2], [1, 2], 2]])('com temas iguais, %j e %j, completa os 4 sem travar', (a, b, extras) => {
    const e = casal();
    escolherTemas(e, 'A', a, T0);
    escolherTemas(e, 'B', b, T0 + 1);
    expect(temasDoGratis(e, 'A')[0]).toBe(iguaisNoGratis(e)[0]);
    let n = 0;
    while (temasDoGratis(e, 'A').length < 4) {
      const vez = (['A', 'B'] as Quem[]).filter((q) => faltaEscolher(e, q));
      expect(vez).toHaveLength(1);
      expect(escolherTemas(e, vez[0], [a[0]], T0)).toBe(false);
      expect(escolherTemas(e, vez[0], [paraEscolher(e, vez[0])[0].id], T0 + 2)).toBe(true);
      n++;
    }
    expect(n).toBe(extras);
    expect(new Set(temasDoGratis(e, 'B'))).toEqual(new Set(temasDoGratis(e, 'A')));
  });
  it('dá para trocar até os dois escolherem, menos o tema já começado', () => {
    const e = casal();
    escolherTemas(e, 'A', [1, 2], T0);
    A.abrirRodada(e, 'A', 1, T0);
    expect(escolherTemas(e, 'A', [2, 3], T0)).toBe(false);
    expect(podeTrocar(e, 'A')).toBe(true);
    expect(escolherTemas(e, 'A', [1, 3], T0)).toBe(true);
    escolherTemas(e, 'B', [5, 8], T0);
    expect(podeTrocar(e, 'A')).toBe(false);
  });
  it('o plano abre os 15; quando acaba, nada do que foi salvo some', () => {
    const e = casal();
    escolherTemas(e, 'A', [1, 2], T0);
    escolherTemas(e, 'B', [3, 5], T0);
    // Durante os dias grátis, o plano espera: continuam os 4.
    e.casal.comecou = T0 - DIA;
    assinar(e, 'A', 'juntos', 'ano', T0);
    expect(abertos(e, 'B')).toHaveLength(4);
    delete e.pessoas.A.assinatura;
    e.casal.comecou = T0 - 30 * DIA;
    assinar(e, 'A', 'juntos', 'ano', T0);
    expect(abertos(e, 'B')).toHaveLength(15);
    for (const q of ['A', 'B'] as Quem[]) A.preencherExemplo(e, q, 4, 'alinhados', T0);
    const depois = T0 + 400 * DIA;
    expect(acessoAo(e, 'A', 4, depois)).toBe('ver');
    expect(e.casal.niveis[4]).toBeDefined();
    expect(acessoAo(e, 'A', 6, depois)).toBe('plano');
    expect(acessoAo(e, 'A', 1, depois)).toBe('aberto');
  });
  it('a escolha vai e volta pelo servidor', () => {
    const e = casal();
    escolherTemas(e, 'A', [1, 2], T0);
    escolherTemas(e, 'B', [3, 5], T0);
    expect(minhasParaEnviar(e.pessoas.A).escolhidos?.temas).toEqual([1, 2]);
    const celular = structuredClone(e);
    delete celular.pessoas.B.escolhidos;
    aplicarVisao(celular, visaoPara(e, 'A', T0));
    expect(temasDoGratis(celular, 'A')).toEqual([1, 2, 3, 5]);
  });
  it('quem já fez os 4 não recebe convite para um tema que não dá para abrir', () => {
    const e = A.casalDeExemplo(T0);
    expect(planoGratis(e, 'A', T0)!.atual).not.toMatch(/tema/);
    expect(proximoTema(e, 'A', T0)).toBeUndefined();
  });
  it('os textos não cruzam a linha, nem falam de segurança, pressa ou do par', () => {
    const t = [...Object.values(FECHADO).map((x) => (typeof x === 'function' ? x('R$ 19,90 por mês') : x)), ESCOLHER.como, ESCOLHER.igual('Dinheiro'), ESCOLHER.retrato(4), COMECO.oferta(7)];
    expect(t.filter((x) => !conferirLinha(x).ok)).toEqual([]);
    expect(t.filter((x) => /segurança|agora mesmo|última chance|só hoje|precisam/i.test(x))).toEqual([]);
  });
});
