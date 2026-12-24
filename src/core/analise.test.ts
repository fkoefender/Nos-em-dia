import { describe, expect, it } from 'vitest';
import lua from '../../scripts/casal-13-semanas.json';
import { GRUPOS } from '../content/grupos';
import * as A from './acoes';
import { analisarCasal, analisarPessoa, AREAS, percentuais } from './analise';
import { medirCasal, medirPessoa } from './medicao';
import type { Estado } from './tipos';

const casal = () => structuredClone(lua.estado) as unknown as Estado;
const soma = (l: number[]) => l.reduce((a, b) => a + b, 0);

describe('números do relatório', () => {
  it('percentuais inteiros somam 100', () => {
    expect(percentuais([1, 1, 1])).toEqual([34, 33, 33]);
    expect(percentuais([0, 0])).toEqual([0, 0]);
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let c = 1; c < 8; c++) expect(soma(percentuais([a, b, c]))).toBe(100);
  });
  it('cada tema está em uma área só', () => {
    expect(AREAS.flatMap((a) => a.temas).sort((a, b) => a - b)).toEqual(GRUPOS.map((g) => g.id).sort((a, b) => a - b));
  });
  it('conta o que a tela já mostra e compara os mesmos temas nas duas datas', () => {
    const e = casal();
    const m = medirCasal(e, lua.em)!;
    const a = analisarCasal(e, m, lua.em);
    expect(a.partes).toEqual([m.contagem.desalinhados, m.contagem.desalinhando, m.contagem.alinhando, m.contagem.alinhados]);
    expect(soma(a.areas.map((x) => x.total))).toBe(a.comNivel);
    expect(a.antes).toMatchObject({ total: 14, antes: 5, hoje: 8 });
    expect(a.destaque).toEqual({ mais: ['Confiar e respeitar', 'Carinho e tempo juntos'], menos: ['Dia a dia'] });
  });
  it('conta as respostas dadas de novo e deixa fora a área com quase nada', () => {
    const p = casal().pessoas.A;
    const a = analisarPessoa(p, medirPessoa(p)!);
    expect(a.respostas).toEqual({ total: 49, partes: [24, 9, 16] });
    expect(soma(a.areas.map((x) => x.total))).toBe(15);
  });
  it('com poucos temas, não mostra percentual', () => {
    const e = A.estadoInicial();
    for (const q of ['A', 'B'] as const) A.entrar(e, q, { estatisticas: false, percurso: false }, lua.em);
    const m = medirCasal(A.casalDeExemplo(lua.em), lua.em)!;
    const poucos = { ...m, temas: m.temas.map((t) => (t.grupo === 1 || t.passo === undefined ? t : { ...t, passo: undefined })) };
    expect(analisarCasal(e, poucos, lua.em)).toMatchObject({ comNivel: 1, percentual: false, areas: [], destaque: null, antes: null });
  });
});
