import { describe, expect, it } from 'vitest';
import { grupo } from '../content/grupos';
import * as A from './acoes';
import { assinar, diasDeHistorico, naJanela } from './assinatura';
import { antesEHoje, compararCom, datasParaComparar, fotoDoCasal, montarRelatorio, semanasDeMomentos } from './relatorio';
import { DIA } from './seguranca';

const T0 = Date.UTC(2026, 0, 20, 12);
const casal = () => A.casalDeExemplo(T0);

describe('relatório do casal', () => {
  it('diz até quando valem os combinados e de que tema veio cada frase', () => {
    const r = montarRelatorio(casal(), T0)!;
    expect(r.tarefas.length).toBeGreaterThan(0);
    for (const t of r.tarefas) expect(t.ate).toBeGreaterThan(t.em);
    expect(r.importantes[0].tema).toBe(grupo(11).nome);
  });
  it('um relatório guardado mostra o nível daquele dia, não o de hoje, e some com a suspensão', () => {
    const e = casal();
    const em = e.casal.relatorios[0];
    expect(fotoDoCasal(e, em)!.niveis.find((n) => n.grupo === 2)!.passo).toBe('desalinhando');
    expect(compararCom(e, em, T0).find((x) => x.grupo === 2)).toMatchObject({ antes: 'desalinhando', hoje: 'alinhados' });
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
  it('o plano decide quantos dias o gráfico mostra, sem apagar nada', () => {
    const e = casal();
    e.casal.relatorios = [T0];
    const depois = T0 + 90 * DIA;
    const guardado = JSON.stringify(e.casal.historico);
    expect(diasDeHistorico(e, T0)).toBe(60);
    expect(diasDeHistorico(e, depois)).toBe(10);
    for (const [plano, dias] of [['essencial', 15], ['juntos', 30], ['completo', Math.ceil((depois - Math.min(...e.casal.historico.map((h) => h.em))) / DIA)]] as const) {
      assinar(e, 'A', plano, 'mes', depois);
      expect(diasDeHistorico(e, depois)).toBe(dias);
      expect(datasParaComparar(e, depois).every((d) => plano === 'essencial' || d >= depois - dias * DIA)).toBe(true);
    }
    expect(JSON.stringify(e.casal.historico)).toBe(guardado);
  });
  it('a janela traz o ponto de onde a bolinha saiu, e o nível atual nunca some', () => {
    const l = [1, 40, 50, 80].map((d) => ({ em: d * DIA }));
    expect(naJanela(l, 45 * DIA)).toEqual(l.slice(1));
    expect(naJanela(l, 0)).toEqual(l);
    expect(naJanela(l, 85 * DIA)).toEqual(l.slice(3));
    expect(naJanela([], 0)).toEqual([]);
  });
});

describe('o que mudou nas respostas da própria pessoa', () => {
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
});
