import { describe, expect, it } from 'vitest';
import lua from '../../scripts/casal-13-semanas.json';
import { GRUPOS } from '../content/grupos';
import * as A from './acoes';
import { analisarCasal, analisarPessoa, AREAS, mudaramDeNivel, percentuais } from './analise';
import { medirCasal, medirPessoa } from './medicao';
import type { Estado } from './tipos';

/** Com o Juntos, que mostra 30 dias. */
const casal = () => {
  const e = structuredClone(lua.estado) as unknown as Estado;
  e.pessoas.A.assinatura!.plano = 'juntos';
  return e;
};
const soma = (l: number[]) => l.reduce((a, b) => a + b, 0);

describe('números do relatório', () => {
  it('quantidades iguais têm sempre o mesmo percentual', () => {
    expect(percentuais([1, 1, 1])).toEqual([33, 33, 33]);
    expect(percentuais([0, 0])).toEqual([0, 0]);
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let c = 1; c < 8; c++) expect(Math.abs(soma(percentuais([a, b, c])) - 100)).toBeLessThanOrEqual(1);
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
    // Os 15 aparecem pelo nome, e cada um conta no lugar em que está.
    expect(a.areas.flatMap((x) => x.temas.map((t) => t.nome)).sort()).toEqual(GRUPOS.map((g) => g.nome).sort());
    for (const x of a.areas) expect(x.partes).toEqual([0, 1, 2, 3].map((i) => x.temas.filter((t) => t.lugar === i).length));
    expect(a.movimento!.temas.map((l) => l.length)).toEqual(a.movimento!.partes);
    for (const t of a.movimento!.temas.flat()) expect(t.para).toBe(m.temas.find((x) => x.grupo === t.grupo)!.passo);
  });
  it('na História, conta quem trocou de nível só nos dias que o plano mostra', () => {
    const e = casal();
    const conta = () => mudaramDeNivel(e, medirCasal(e, lua.em)!, lua.em)!;
    const juntos = conta();
    e.pessoas.A.assinatura!.plano = 'completo';
    const tudo = conta();
    expect(juntos.total).toBe(15);
    expect(tudo.desde).toBeLessThan(juntos.desde);
    expect(tudo.n).toBeGreaterThanOrEqual(juntos.n);
    e.casal.historico = e.casal.historico.filter((h, i, l) => l.findIndex((x) => x.grupo === h.grupo) === i);
    expect(mudaramDeNivel(e, medirCasal(e, lua.em)!, lua.em)).toBeNull();
  });
  it('conta as respostas dadas de novo e deixa fora a área com quase nada', () => {
    const p = casal().pessoas.A;
    const a = analisarPessoa(p, medirPessoa(p, lua.em)!);
    expect(a.respostas).toEqual({ total: 49, partes: [24, 9, 16] });
    expect(soma(a.areas.map((x) => x.total))).toBe(15);
  });
  it('com poucos temas, não mostra percentual', () => {
    const e = A.estadoInicial();
    for (const q of ['A', 'B'] as const) A.entrar(e, q, { estatisticas: false, percurso: false }, lua.em);
    const m = medirCasal(A.casalDeExemplo(lua.em), lua.em)!;
    const poucos = { ...m, temas: m.temas.map((t) => (t.grupo === 1 || t.passo === undefined ? t : { ...t, passo: undefined })) };
    expect(analisarCasal(e, poucos, lua.em)).toMatchObject({ comNivel: 1, percentual: false, areas: [], antes: null });
  });
});
