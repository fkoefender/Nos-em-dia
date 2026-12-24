import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { abriuRelatorio, acompanharEtapas, contarEtapa, decidiuPlano } from './contador';
import { DIA } from './seguranca';
import { nomeDaTela, umaVez } from './toques';
import { visaoPara } from './visao';

// 12h no aparelho, para a troca de dia não depender do fuso.
const T0 = new Date(2026, 0, 5, 12).getTime();
const novo = (percurso = true) => {
  const e = A.estadoInicial();
  A.entrar(e, 'A', { estatisticas: false, percurso }, T0);
  return e;
};
const etapas = (e: ReturnType<typeof novo>, q: 'A' | 'B' = 'A') => Object.keys(e.contador?.[q] ?? {}).sort();
const eventos = (e: ReturnType<typeof novo>, q: 'A' | 'B' = 'A') => e.percurso[q].eventos.map((x) => `${x.etapa}/${x.evento}`);

describe('contador anônimo', () => {
  it('conta para todos, mesmo sem o aceite do percurso, e cada etapa vale 1', () => {
    const e = novo(false);
    acompanharEtapas(e, 'A', T0);
    A.preencherExemplo(e, 'A', 1, 'alinhados', T0);
    e.pessoas.A.logada = true;
    acompanharEtapas(e, 'A', T0);
    acompanharEtapas(e, 'A', T0);
    expect(etapas(e)).toEqual(['entrada', 'login', 'primeira_resposta', 'tema_1']);
    expect(Object.values(e.contador!.A)).toEqual([1, 1, 1, 1]);
    expect(eventos(e)).toEqual([]);
  });
  it('conta os dias pelo calendário do aparelho', () => {
    const e = novo();
    acompanharEtapas(e, 'A', T0 + 11 * 3_600_000);
    expect(etapas(e)).toEqual(['entrada']);
    for (const d of [1, 3, 8, 14, 30, 45]) acompanharEtapas(e, 'A', T0 + d * DIA);
    expect(etapas(e)).toEqual(['dia_1', 'dia_14', 'dia_3', 'dia_30', 'entrada', 'mes_2', 'outro_dia']);
  });
  it('o tema 1 do par soma só para quem entrou por convite', () => {
    const e = novo();
    A.entrar(e, 'B', { estatisticas: false, percurso: true }, T0);
    e.casal.convite = { ...A.casalDeExemplo(T0).casal.convite!, de: 'A' };
    e.casal.conectou = { A: true, B: true };
    for (const q of ['A', 'B'] as const) {
      A.preencherExemplo(e, q, 1, 'alinhados', T0);
      acompanharEtapas(e, q, T0);
    }
    expect(etapas(e, 'A')).not.toContain('par_tema_1');
    expect(etapas(e, 'B')).toContain('par_tema_1');
    expect(eventos(e, 'A')).not.toContain('convite/entrou');
    expect(eventos(e, 'B')).toContain('convite/entrou');
  });
  const doRelatorio = (e: ReturnType<typeof novo>) => etapas(e).filter((x) => x.startsWith('relatorio'));
  it('o relatório soma só quando a pessoa abre, mesmo sem o percurso, e nunca fora do ar', () => {
    const e = A.casalDeExemplo(T0);
    e.pessoas.A.permissoes.percurso = false;
    e.casal.relatorios = [T0 - 7 * DIA, T0];
    acompanharEtapas(e, 'A', T0);
    expect(doRelatorio(e)).toEqual([]);
    A.alternarPausa(e, 'B');
    abriuRelatorio(e, 'A', T0);
    expect(doRelatorio(e)).toEqual([]);
    A.alternarPausa(e, 'B');
    abriuRelatorio(e, 'A', T0);
    abriuRelatorio(e, 'A', T0);
    expect(doRelatorio(e)).toEqual(['relatorio_1']);
    expect(etapas(e, 'B')).toEqual([]);
    e.casal.relatorios.push(T0 + 7 * DIA);
    abriuRelatorio(e, 'A', T0 + 7 * DIA);
    expect(doRelatorio(e)).toEqual(['relatorio_1', 'relatorio_2']);
  });
  it('não sai do aparelho e some com Apagar tudo', () => {
    const e = A.casalDeExemplo(T0);
    contarEtapa(e, 'A', 'convite');
    expect(JSON.stringify(visaoPara(e, 'A', T0))).not.toMatch(/contador|tema_1/);
    A.apagarTudo(e, 'A');
    expect(etapas(e)).toEqual([]);
  });
});

describe('eventos do percurso', () => {
  it('cada um entra uma vez, só com o aceite, e sem dizer qual plano', () => {
    const e = novo();
    decidiuPlano(e, 'A', 'recusou', T0);
    decidiuPlano(e, 'A', 'recusou', T0 + 60 * DIA);
    expect(eventos(e)).toEqual(['entrada/aceite_concluido', 'plano/recusou']);
    A.mudarPermissao(e, 'A', 'percurso', false, T0);
    decidiuPlano(e, 'A', 'assinou', T0);
    expect(e.percurso.A).toMatchObject({ eventos: [], toques: [] });
    expect(e.percurso.A.marcos).toBeUndefined();
  });
  it('abrir o relatório exige o aceite dos dois', () => {
    const e = A.casalDeExemplo(T0);
    e.percurso.A.eventos = [];
    e.pessoas.A.permissoes.percurso = true;
    e.pessoas.B.permissoes.percurso = false;
    umaVez(e, 'A', 'relatorio', 'primeiro', T0, 'Relatorio');
    expect(eventos(e)).toEqual([]);
    e.pessoas.B.permissoes.percurso = true;
    umaVez(e, 'A', 'relatorio', 'primeiro', T0, 'Relatorio');
    expect(eventos(e)).toEqual(['relatorio/primeiro']);
  });
  it('quem abre quando já há dois relatórios começa pelo primeiro', () => {
    const e = A.casalDeExemplo(T0);
    e.percurso.A.eventos = [];
    e.pessoas.A.permissoes.percurso = e.pessoas.B.permissoes.percurso = true;
    e.casal.relatorios = [T0 - 7 * DIA, T0];
    abriuRelatorio(e, 'A', T0);
    abriuRelatorio(e, 'A', T0);
    expect(eventos(e)).toEqual(['relatorio/primeiro']);
    e.casal.relatorios.push(T0 + 7 * DIA);
    abriuRelatorio(e, 'A', T0 + 7 * DIA);
    expect(eventos(e)).toEqual(['relatorio/primeiro', 'relatorio/segundo']);
  });
  it('cada aba tem o próprio nome', () => {
    expect([undefined, 'relatorio', 'historia', 'voce'].map((aba) => nomeDaTela({ name: 'Casa', params: aba ? { aba } : undefined }))).toEqual(['Inicio', 'Relatorio', 'Historia', 'Voce']);
    expect(nomeDaTela({ name: 'Perguntas' })).toBe('Perguntas');
  });
});
