import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { guardarRascunho } from './rascunhos';
import { acompanharPreenchidos, combinadosEmNumeros, contarAcao, oQuePreenchi } from './preencher';
import { inicioDaSemana } from './momentos';
import { DIA } from './seguranca';

const T0 = new Date(2026, 8, 16, 12).getTime();
/** B pede, A aceita, a não ser que `de` seja A. */
function combinar(e: ReturnType<typeof A.casalDeExemplo>, id: string, de: 'A' | 'B', em: number) {
  A.pedir(e, de, `coisa ${id}`, 'tarefa', em, undefined, false, id);
  A.responderPedido(e, de === 'A' ? 'B' : 'A', id, 'aceito', em);
}
function casal() {
  const e = A.casalDeExemplo(T0);
  e.casal.pedidos = [];
  for (const q of ['A', 'B'] as const) Object.assign(e.pessoas[q], { lembretes: [], desejos: [], guardados: [], rascunhos: {} });
  delete e.contador;
  return e;
}
const contados = (e: ReturnType<typeof casal>, q: 'A' | 'B', de: string) => Object.keys(e.contador?.[q] ?? {}).filter((k) => k.startsWith(`${de}:`)).map((k) => k.split(':')[1]).sort();

describe('o que cada um preenche', () => {
  it('conta os combinados dos últimos 30 dias, e o que cada um marcou só aparece para quem marcou', () => {
    const e = casal();
    combinar(e, 'velho', 'B', T0 - 40 * DIA);
    combinar(e, 'fim', 'B', T0 - 20 * DIA);
    combinar(e, 'feito', 'B', T0 - 18 * DIA);
    combinar(e, 'vale', 'A', T0 - 2 * DIA);
    A.marcarTarefa(e, 'A', 'feito', T0 - 10 * DIA);
    A.lembrarDoCombinado(e, 'A', 'vale', { avisar: false, calendario: true, dia: 2, hora: 18, semanal: false }, T0);
    const { semanas, ...a } = combinadosEmNumeros(e, 'A', T0);
    expect(a).toEqual({ total: 3, valendo: 1, terminaram: 2, comHorario: 1, calendario: 1, comigo: 2, feitos: 1, semMarca: 1 });
    // Um por combinado, na semana do sim, da mais antiga para a de hoje. É do casal: os dois veem o mesmo.
    expect(semanas.flatMap((s) => s.valem)).toEqual([false, false, true]);
    expect(semanas[0].de).toBeLessThanOrEqual(T0 - 30 * DIA);
    expect(semanas.at(-1)!.de).toBe(inicioDaSemana(T0));
    for (let i = 1; i < semanas.length; i++) expect(semanas[i].de).toBeGreaterThan(semanas[i - 1].de);
    expect(combinadosEmNumeros(e, 'B', T0).semanas).toEqual(semanas);
    // Para B, nada do que A marcou muda a conta.
    const b = combinadosEmNumeros(e, 'B', T0);
    expect([b.comHorario, b.calendario, b.comigo, b.feitos, b.semMarca]).toEqual([0, 0, 1, 0, 0]);
  });

  it('mostra o que ficou pela metade e some depois de terminar', () => {
    const e = casal();
    expect(oQuePreenchi(e, 'A', T0).sonhos).toEqual({ n: 0, meio: false, feitos: 0 });
    guardarRascunho(e, 'A', 'sonho', 'morar perto do mar', T0);
    expect(oQuePreenchi(e, 'A', T0).sonhos.meio).toBe(true);
    expect(oQuePreenchi(e, 'B', T0).sonhos.meio).toBe(false);
    guardarRascunho(e, 'A', 'sonho', null, T0);
    expect(oQuePreenchi(e, 'A', T0).sonhos.meio).toBe(false);
  });

  it('com o resultado fora do ar, não mostra nada do casal nem conta nada', () => {
    const e = casal();
    combinar(e, 'x', 'B', T0 - DIA);
    e.casal.pausas = ['B'];
    const t = oQuePreenchi(e, 'A', T0);
    expect([t.combinados.n, t.perguntas.n, t.brincadeira.n, t.jogo.n]).toEqual([0, 0, 0, 0]);
    acompanharPreenchidos(e, 'A', T0);
    contarAcao(e, 'A', 'combinados:apagou');
    expect(e.contador).toBeUndefined();
  });
});

describe('contador do que o casal faz', () => {
  it('anota 1 por ação, só para quem fez, sem texto nem data', () => {
    const e = casal();
    combinar(e, 'fim', 'B', T0 - 20 * DIA);
    combinar(e, 'vale', 'B', T0 - 2 * DIA);
    A.pedir(e, 'A', 'sem resposta', 'tarefa', T0 - 9 * DIA, undefined, false, 'calado');
    A.lembrarDoCombinado(e, 'A', 'vale', { avisar: false, calendario: true, dia: 2, hora: 18, semanal: false }, T0);
    for (const q of ['A', 'B'] as const) acompanharPreenchidos(e, q, T0);
    expect(contados(e, 'A', 'combinados')).toEqual(['calendario', 'comecou', 'de_novo', 'ficou', 'horario', 'pediu', 'sem_marca', 'sem_resposta', 'terminou', 'teve_pedido']);
    expect(contados(e, 'B', 'combinados')).toEqual(['comecou', 'de_novo', 'pediu', 'terminou', 'teve_pedido']);
    expect([e.contador!.A.par_ligado, e.contador!.B.par_ligado]).toEqual([1, 1]);
    contarAcao(e, 'A', 'combinados:apagou');
    A.apagarItem(e, 'A', 'combinado', 'fim');
    expect(contados(e, 'A', 'combinados')).toContain('apagou');
    expect(contados(e, 'B', 'combinados')).not.toContain('apagou');
    expect(new Set(Object.values(e.contador!.A))).toEqual(new Set([1]));
    expect(JSON.stringify(e.contador)).not.toMatch(/coisa|sem resposta/);
  });

  it('pela metade só conta como parado depois de 3 dias', () => {
    const e = casal();
    guardarRascunho(e, 'A', 'sonho', 'morar perto do mar', T0);
    acompanharPreenchidos(e, 'A', T0 + 2 * DIA);
    expect(contados(e, 'A', 'sonhos')).toEqual(['comecou']);
    acompanharPreenchidos(e, 'A', T0 + 4 * DIA);
    expect(contados(e, 'A', 'sonhos')).toEqual(['comecou', 'parou']);
  });
});
