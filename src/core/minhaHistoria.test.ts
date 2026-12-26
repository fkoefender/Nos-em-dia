import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { TEMAS } from '../content/grupos';
import { MINHA_HISTORIA } from '../content/minhaHistoria';
import { config } from './config';
import { meusDias, meusNumeros, mudouPorTema, solPorMes } from './minhaHistoria';
import { antesEHoje } from './relatorio';
import { DIA } from './seguranca';

const T0 = new Date(2026, 0, 10, 12).getTime();

describe('História, lado Só meu', () => {
  it('junta os dias da pessoa, do mais novo ao mais antigo, e nada do que o par fez', () => {
    const e = A.casalDeExemplo(T0);
    e.pessoas.A.guardados = [{ id: 'g1', texto: 'só da Lua', em: T0 - DIA }];
    e.pessoas.B.guardados = [{ id: 'g2', texto: 'só do Teo', em: T0 - DIA }];
    e.casal.juntos = [{ id: 'j1', tipo: 'pergunta', vez: 1, tema: 0, partes: { A: { em: T0 - 2 * DIA, texto: 'da Lua' }, B: { em: T0 - 2 * DIA, texto: 'do Teo' } } }];
    const l = meusDias(e, 'A');
    expect(l.map((x) => x.em)).toEqual([...l.map((x) => x.em)].sort((a, b) => b - a));
    const textos = l.flatMap((x) => x.texto ?? []);
    expect(textos).toEqual(expect.arrayContaining(['só da Lua', 'da Lua']));
    expect(textos).not.toContain('só do Teo');
    expect(textos).not.toContain('do Teo');
    // Com o resultado fora do ar, o que é feito com o par sai, e o que é só dela fica.
    A.alternarPausa(e, 'B');
    expect(meusDias(e, 'A').some((x) => x.tipo === 'pergunta')).toBe(false);
    expect(meusDias(e, 'A').some((x) => x.texto === 'só da Lua')).toBe(true);
  });
  it('conta por tema só o que mudou, e Carinho e intimidade vai marcado para não mostrar número', () => {
    const { pessoas } = A.casalDeExemplo(T0);
    const l = mudouPorTema(pessoas.A);
    expect(l.reduce((s, x) => s + x.perto + x.longe, 0)).toBe(antesEHoje(pessoas.A).length);
    for (const x of l) expect(x.semConta).toBe(!!TEMAS.find((g) => g.id === x.grupo)!.opcional);
  });
  it('o resumo do que mudou fica certo com um lado só', () => {
    const { resumo } = MINHA_HISTORIA.mudou;
    expect([resumo(24, 16), resumo(1, 0), resumo(0, 3)]).toEqual(['24 respostas ficaram mais perto e 16 mais longe.', '1 resposta ficou mais perto.', '3 respostas ficaram mais longe.']);
  });
  it('separa o sol e a nuvem por mês, e o dia que já perdeu a hora vale uma marca', () => {
    const { A: p } = A.casalDeExemplo(T0).pessoas;
    p.momentos = [{ em: T0, valor: 'sol', origem: 'app' }, { em: T0 - 1000, valor: 'sol', origem: 'app' }, { em: T0 - 2000, valor: 'nuvem', origem: 'app' }, { em: T0 - 3000, valor: 'pulou', origem: 'app' }];
    p.ano = { '2025-09-02': 'nuvem', '2025-09-03': 'empate' };
    expect(solPorMes(p, T0)).toEqual([
      { em: new Date(2025, 8, 1).getTime(), sol: 1, nuvem: 2 },
      { em: new Date(2026, 0, 1).getTime(), sol: 2, nuvem: 1 },
    ]);
    expect(config.retencao.horarioMomentoDias).toBeLessThan(120);
  });
  it('quem ainda não fez nada não tem número nenhum', () => {
    const e = A.estadoInicial();
    A.entrar(e, 'A', { estatisticas: false, percurso: false }, T0);
    expect(meusNumeros(e, 'A', T0)).toEqual({ respostas: 0, temas: 0, itens: [], meio: [] });
    expect(meusDias(e, 'A')).toEqual([]);
    expect(mudouPorTema(e.pessoas.A)).toEqual([]);
  });
});
