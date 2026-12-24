import { describe, expect, it } from 'vitest';
import { grupo } from '../content/grupos';
import * as A from './acoes';
import { assinar } from './assinatura';
import { antesEHoje, compararCom, datasParaComparar, fotoDoCasal, montarRelatorio, montarRelatorioMeu, semanasDeMomentos } from './relatorio';
import { DIA } from './seguranca';

const T0 = Date.UTC(2026, 0, 20, 12);
const casal = () => A.casalDeExemplo(T0);

describe('relatório do casal', () => {
  it('diz o que mudou desde o último guardado, o que merece atenção e até quando valem os combinados', () => {
    const r = montarRelatorio(casal(), T0)!;
    expect(r.mudou.map((x) => [x.nome, x.antes, x.hoje])).toContainEqual(['Comunicação', 'afastando', 'alinhados']);
    expect(r.atencao.map((x) => x.grupo)).toContain(11);
    expect(r.atencao.map((x) => x.grupo)).not.toContain(1);
    expect(r.tarefas.length).toBeGreaterThan(0);
    for (const t of r.tarefas) expect(t.ate).toBeGreaterThan(t.em);
    expect(r.importantes[0].tema).toBe(grupo(10).nome);
  });
  it('sem relatório guardado, não inventa mudança', () => {
    const e = casal();
    e.casal.relatorios = [];
    expect(montarRelatorio(e, T0)).toMatchObject({ mudou: [], desde: undefined });
  });
  it('um relatório guardado mostra o nível daquele dia, não o de hoje, e some com a suspensão', () => {
    const e = casal();
    const em = e.casal.relatorios[0];
    expect(fotoDoCasal(e, em)!.niveis.find((n) => n.grupo === 2)!.nivel).toBe('afastando');
    expect(compararCom(e, em, T0).find((x) => x.grupo === 2)).toMatchObject({ antes: 'afastando', hoje: 'alinhados' });
    e.casal.frases = [];
    expect(fotoDoCasal(e, em)!.frases).toEqual([]);
    A.alternarPausa(e, 'B');
    expect(fotoDoCasal(e, em)).toBeNull();
    expect(compararCom(e, em, T0)).toEqual([]);
  });
  it('comparar com qualquer data depende do plano', () => {
    const e = casal();
    e.casal.relatorios = [T0 - 6 * DIA, T0 - 5 * DIA];
    expect(datasParaComparar(e, T0).length).toBeGreaterThan(1);
    const depois = T0 + 20 * DIA;
    expect(datasParaComparar(e, depois)).toEqual([]);
    assinar(e, 'A', 'essencial', 'mes', depois);
    expect(datasParaComparar(e, depois)).toEqual([T0 - 5 * DIA]);
    assinar(e, 'A', 'juntos', 'mes', depois);
    expect(datasParaComparar(e, depois).length).toBeGreaterThan(1);
  });
});

describe('relatório de uma pessoa só', () => {
  it('existe depois do primeiro tema, sem par e com o casal suspenso', () => {
    const e = A.estadoInicial();
    A.entrar(e, 'A', { estatisticas: false, percurso: false }, T0);
    expect(montarRelatorioMeu(e, 'A', T0)).toBeNull();
    A.preencherExemplo(e, 'A', 1, 'afastando', T0);
    expect(montarRelatorioMeu(e, 'A', T0)).toMatchObject({ respondidos: 1, mudou: [] });
    const c = casal();
    A.alternarPausa(c, 'B');
    const r = montarRelatorioMeu(c, 'A', T0)!;
    expect(r.respondidos).toBe(6);
    expect(r.combinados).toBeUndefined();
  });
  it('compara as duas últimas rodadas, só na mesma versão e nunca as perguntas de segurança', () => {
    const e = A.estadoInicial();
    A.entrar(e, 'B', { estatisticas: false, percurso: false }, T0);
    const g = [7, 9, 11].find((x) => grupo(x).perguntas.some((q) => q.seguranca))!;
    A.preencherExemplo(e, 'B', g, 'desalinhados', T0);
    A.preencherExemplo(e, 'B', g, 'alinhados', T0 + DIA);
    const r = e.pessoas.B.grupos[g].rodadas;
    const s = grupo(g).perguntas.find((q) => q.seguranca)!;
    r[0].respostas[s.id].cena = 0;
    const l = antesEHoje(e.pessoas.B);
    expect(l.length).toBeGreaterThan(3);
    expect(l.map((x) => x.pergunta)).not.toContain(s.tela);
    for (const q of grupo(g).perguntas) r[0].respostas[q.id].versao = 99;
    expect(antesEHoje(e.pessoas.B)).toEqual([]);
  });
  it('soma sol e nuvem por semana', () => {
    const p = casal().pessoas.A;
    const s = semanasDeMomentos(p);
    expect(s.reduce((n, x) => n + x.sol + x.nuvem, 0)).toBe(10);
    expect(s[0].de).toBeGreaterThan(s.at(-1)!.de);
  });
  it('não traz nada do par', () => {
    const e = casal();
    const antes = JSON.stringify(montarRelatorioMeu(e, 'A', T0));
    A.preencherExemplo(e, 'B', 3, 'desalinhados', T0);
    A.podeLevar(e, 'B', 'frase do par', 3, T0);
    expect(JSON.stringify(montarRelatorioMeu(e, 'A', T0))).toBe(antes);
  });
});
