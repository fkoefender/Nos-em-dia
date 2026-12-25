import { describe, expect, it } from 'vitest';
import lua from '../../scripts/casal-13-semanas.json';
import { medirCasal, medirPessoa } from '../core/medicao';
import { antesEHoje, compararCom, fotoDoCasal, montarRelatorio, oQueMudou } from '../core/relatorio';
import type { Estado } from '../core/tipos';
import { GRUPOS, TEMAS, temaEmPoucasPalavras } from './grupos';

describe('os temas na tela', () => {
  it('aparecem sempre em ordem alfabética', () => {
    const nomes = ['Afeto e admiração', 'Carinho e intimidade', 'Comunicação', 'Confiança e honestidade', 'Conflitos', 'Contar um com o outro', 'Dinheiro', 'Família, filhos e amizades', 'Futuro e compromisso', 'Momento do casal', 'Reparação e perdão', 'Respeito e liberdade', 'Rotina e tarefas', 'Tempo juntos e lazer', 'Vida de cada um'];
    expect(TEMAS.map((t) => t.nome)).toEqual(nomes);
    const e = structuredClone(lua.estado) as unknown as Estado;
    const p = medirPessoa(e.pessoas.A)!;
    const foto = e.casal.relatorios.at(-1)!;
    const mudou = antesEHoje(e.pessoas.A).map((x) => GRUPOS[x.grupo - 1]);
    const listas: Record<string, { nome: string }[]> = {
      casal: medirCasal(e, lua.em)!.temas, minha: p.temas, faltam: p.faltam, relatorio: montarRelatorio(e, lua.em)!.niveis, mudou: oQueMudou(e, lua.em, 1)!.temas,
      comparar: compararCom(e, foto, lua.em), foto: fotoDoCasal(e, foto)!.niveis, respostas: mudou.filter((x, i) => x !== mudou[i - 1]),
    };
    for (const [onde, l] of Object.entries(listas)) expect([onde, l.map((x) => x.nome)]).toEqual([onde, nomes.filter((n) => l.some((x) => x.nome === n))]);
    for (const onde of ['casal', 'relatorio', 'mudou', 'respostas']) expect(listas[onde].length).toBeGreaterThan(4);
  });
  it('cada um diz do que trata, em uma frase curta', () => {
    for (const g of GRUPOS) expect([g.nome, /^[A-Z].{40,110}\.$/.test(g.sobre)]).toEqual([g.nome, true]);
    expect(new Set(GRUPOS.map((g) => g.sobre)).size).toBe(GRUPOS.length);
    for (const g of GRUPOS) expect([g.nome, /^[A-Z][^:,]{15,40}\.$/.test(temaEmPoucasPalavras(g))]).toEqual([g.nome, true]);
  });
});
