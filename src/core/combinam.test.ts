import { describe, expect, it } from 'vitest';
import { COMBINADOS } from '../content/juntos';
import * as A from './acoes';
import { ASSUNTOS, combinadoNaoEIsso, oQueCombinam } from './combinam';
import { conferirLinha } from './linha';
import type { Estado } from './tipos';
import { minhasParaEnviar } from './visao';

let n = 0;
const com = (...textos: string[]): Estado => {
  const e = A.estadoInicial();
  e.casal.pedidos = textos.map((texto) => ({ id: `p${++n}`, de: n % 2 ? 'A' : 'B', texto, em: n, situacao: 'aceito', tipo: 'tarefa' }));
  return e;
};
const nomes = (e: Estado) => oQueCombinam(e, e.pessoas.A).itens.map((x) => `${x.nome} ${x.n}`);

describe('o que vocês mais combinam', () => {
  it('junta por sentido parecido, uma vez por combinado, e um combinado pode entrar em duas barras', () => {
    const e = com('Jantar sem celular na quarta', 'Almoço no domingo', 'Uma hora sem telas no sábado', 'Café da manhã sem pressa', 'Regar as plantas');
    expect(nomes(e)).toEqual(['Comer juntos 3', 'Ficar longe das telas 2', 'Descansar 1']);
    expect(oQueCombinam(e, e.pessoas.A)).toMatchObject({ total: 5, outros: 1 });
  });
  it('conversar antes de dormir não é descansar', () => {
    expect(nomes(com('Conversa antes de dormir', 'Dez minutos de papo', 'Contar como foi o dia'))).toEqual(['Conversar 3']);
  });
  it('vale o texto aceito, e só o que os dois aceitaram conta', () => {
    const e = com('Olhar as contas', 'Passear no parque', 'Ver um filme', 'Correr cedo');
    e.casal.pedidos[0].proposta = 'Fazer uma caminhada';
    e.casal.pedidos[1].situacao = 'recusado';
    expect(nomes(e)).toEqual(['Se mexer 2', 'Filme, série ou jogo 1']);
  });
  it('não aparece com menos de 3 combinados', () => expect(nomes(com('Jantar', 'Almoçar'))).toEqual([]));
  it('cada um tira o que foi lido errado só para si, e isso não sai do aparelho', () => {
    const e = com('Jantar fora', 'Jantar em casa', 'Pizza na sexta');
    combinadoNaoEIsso(e.pessoas.A, e.casal.pedidos[0].id, 'comida');
    expect(oQueCombinam(e, e.pessoas.A).itens[0].n).toBe(2);
    expect(oQueCombinam(e, e.pessoas.B).itens[0].n).toBe(3);
    expect(e.casal.pedidos).toHaveLength(3);
    expect(JSON.stringify(minhasParaEnviar(e.pessoas.A))).not.toContain('foraDosCombinados');
  });
  it('nenhum texto cruza a linha nem sugere causa', () => {
    const t = JSON.stringify([ASSUNTOS.map((a) => a.nome), COMBINADOS.grafico, COMBINADOS.grafico.em(3), COMBINADOS.grafico.outros(2)]);
    expect(conferirLinha(t)).toEqual({ ok: true });
    expect(t).not.toMatch(/por causa|graças|ajud|melhor|cumpr|feit/i);
    expect(new Set(ASSUNTOS.map((a) => a.nome)).size).toBe(ASSUNTOS.length);
  });
});
