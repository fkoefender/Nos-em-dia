import lua from '../../scripts/casal-13-semanas.json';
import { describe, expect, it } from 'vitest';
import { grupo, GRUPOS } from '../content/grupos';
import * as A from './acoes';
import { medidasDe, visaoDoGrupo } from './casal';
import { visaoPara } from './visao';
import { assinar } from './assinatura';
import { rodar } from './comandos';
import { podeRelatorio } from './conversas';
import { medirCasal } from './medicao';
import { seguidasSemResposta } from './momentos';
import { guardarDeDomingo, proximoDeDomingo, relatorioDeDomingo } from './plano';
import { COMECO, compararCom, datasParaComparar, montarRelatorio, mudouPorUltimo, oQueMudou, semNovidade, temaParaRefazer } from './relatorio';
import { DIA } from './seguranca';
import type { Cena, Estado } from './tipos';

// Segunda, 5 de janeiro de 2026, 12h no aparelho.
const T0 = new Date(2026, 0, 5, 12).getTime();
const domingo = (n: number, h = 18) => new Date(2026, 0, 11 + 7 * n, h).getTime();
const casal = (): Estado => {
  const e = A.casalDeExemplo(T0);
  e.casal.historico = [];
  e.casal.niveis = {};
  e.casal.pedidos = [];
  e.casal.frases = [];
  e.casal.relatorios = [];
  for (const q of ['A', 'B'] as const) e.pessoas[q].grupos = {};
  return e;
};
const osDois = (e: Estado, g: number, perfil: A.Perfil, em: number) => {
  for (const q of ['A', 'B'] as const) A.preencherExemplo(e, q, g, perfil, em);
};

describe('o que mudou de uma semana para a outra', () => {
  it('compara com o relatório anterior, e não com o que acabou de ser guardado', () => {
    const e = casal();
    osDois(e, 2, 'desalinhados', T0);
    e.casal.relatorios = [T0 + DIA];
    osDois(e, 2, 'alinhados', T0 + 3 * DIA);
    osDois(e, 5, 'alinhados', T0 + 4 * DIA);
    const hoje = T0 + 8 * DIA;
    e.casal.relatorios.push(hoje - 60_000);
    const m = oQueMudou(e, hoje)!;
    expect(m.desde).toBe(T0 + DIA);
    expect(m.temas.map((x) => [x.grupo, x.direcao, x.de])).toEqual([[2, 'perto', 'desalinhados'], [5, 'primeira', undefined]]);
    expect(oQueMudou(e, T0 + 15 * DIA)!.temas).toEqual([]);
  });
  it('rever respostas não vira melhora', () => {
    const e = casal();
    osDois(e, 2, 'desalinhados', T0);
    e.casal.relatorios = [T0 + DIA];
    e.casal.historico.push({ ...e.casal.historico[0], nivel: 'alinhados', em: T0 + 3 * DIA, revisao: true });
    expect(oQueMudou(e, T0 + 8 * DIA)!.temas[0].direcao).toBe('revista');
  });
  it('some quando o resultado está fora do ar', () => {
    const e = casal();
    osDois(e, 2, 'alinhados', T0);
    A.alternarPausa(e, 'B');
    expect(oQueMudou(e, T0 + DIA)).toBeNull();
  });
  it('compara com o começo de cada tema e deixa o relatório de hoje fora das datas', () => {
    const e = casal();
    osDois(e, 2, 'desalinhados', T0);
    osDois(e, 2, 'alinhados', T0 + 40 * DIA);
    const hoje = T0 + 41 * DIA;
    e.casal.relatorios = [T0 + DIA, hoje];
    assinar(e, 'A', 'juntos', 'mes', T0 + 2 * DIA);
    const todos = compararCom(e, COMECO, hoje);
    expect(todos).toHaveLength(15);
    expect(todos.filter((x) => x.hoje)).toEqual([expect.objectContaining({ grupo: 2, antes: 'desalinhados', antesEm: T0, hoje: 'alinhados', hojeEm: T0 + 40 * DIA })]);
    expect(todos[0].rotulo).toBe('Ainda sem retrato');
    expect(datasParaComparar(e, hoje)).not.toContain(hoje);
  });
  it('a pergunta do relatório muda a cada semana', () => {
    const e = casal();
    osDois(e, 3, 'desalinhados', T0);
    const l = Array.from({ length: 13 }, (_, n) => n).map((n) => medirCasal(e, T0 + n * 7 * DIA)!.foco!.pergunta);
    expect(new Set(l.slice(0, 12)).size).toBe(12);
    expect(l[12]).toBe(l[0]);
  });
});

describe('relatório de domingo', () => {
  const comPlano = () => {
    const e = casal();
    osDois(e, 2, 'alinhados', T0);
    e.casal.relatorios = [T0 + DIA];
    assinar(e, 'A', 'juntos', 'mes', T0 + 2 * DIA);
    return e;
  };
  it('a data do próximo que a tela promete é a do domingo em que ele entra mesmo', () => {
    const e = comPlano();
    for (const ultimo of [domingo(1), domingo(1) + 3 * DIA, domingo(1) + 5 * DIA + 1]) {
      e.casal.relatorios = [ultimo];
      const prometido = proximoDeDomingo(e, ultimo)!;
      expect(new Date(prometido).getDay()).toBe(0);
      expect(relatorioDeDomingo(e, prometido - 1)).toBeNull();
      expect(relatorioDeDomingo(e, prometido + 1)).toBe(prometido);
    }
    delete e.pessoas.A.assinatura;
    expect(proximoDeDomingo(e, domingo(2))).toBeNull();
  });
  it('entra sozinho com a data do domingo, uma vez, e só com plano', () => {
    const e = comPlano();
    expect(relatorioDeDomingo(e, domingo(1, 17))).toBeNull();
    const agora = domingo(1) + 2 * DIA;
    expect(relatorioDeDomingo(e, agora)).toBe(domingo(1));
    rodar(e, 'B', 'relatorioDeDomingo', { em: domingo(1) }, agora);
    rodar(e, 'A', 'relatorioDeDomingo', { em: domingo(1) }, agora);
    expect(e.casal.relatorios).toEqual([T0 + DIA, domingo(1)]);
    expect(relatorioDeDomingo(e, agora)).toBeNull();
    const semPlano = casal();
    osDois(semPlano, 2, 'alinhados', T0);
    expect(relatorioDeDomingo(semPlano, agora)).toBeNull();
    semPlano.casal.relatorios = [T0];
    expect(relatorioDeDomingo(semPlano, agora)).toBeNull();
  });
  it('com o resultado fora do ar, nada é guardado nem anunciado', () => {
    const e = comPlano();
    A.alternarPausa(e, 'B');
    const agora = domingo(1) + 60_000;
    expect(relatorioDeDomingo(e, agora)).toBeNull();
    rodar(e, 'A', 'relatorioDeDomingo', { em: domingo(1) }, agora);
    expect(e.casal.relatorios).toEqual([T0 + DIA]);
  });
  it('não repete a semana que alguém já guardou, nem aceita data do futuro ou antiga', () => {
    const e = comPlano();
    e.casal.relatorios.push(domingo(1) - 2 * DIA);
    expect(relatorioDeDomingo(e, domingo(1) + 1)).toBeNull();
    const antes = [...e.casal.relatorios];
    guardarDeDomingo(e, domingo(3), domingo(2));
    guardarDeDomingo(e, domingo(3), domingo(4) + DIA);
    expect(e.casal.relatorios).toEqual(antes);
  });
  it('vale como o semanal: 11 domingos não gastam nenhum extra', () => {
    const e = comPlano();
    for (let n = 1; n <= 11; n++) guardarDeDomingo(e, domingo(n), domingo(n) + 60_000);
    expect(e.casal.relatorios).toHaveLength(12);
    for (let i = 1; i <= 4; i++) {
      const em = domingo(11) + i * DIA;
      expect(podeRelatorio(e, em).pode).toBe(true);
      e.casal.relatorios.push(em);
    }
    expect(podeRelatorio(e, domingo(11) + 5 * DIA).pode).toBe(false);
  });
});

describe('três meses sem beco sem saída', () => {
  it('depois de responder tudo, o tema da vez é o mais antigo do casal, igual para os dois', () => {
    const e = casal();
    expect(temaParaRefazer(e, 'A', T0)).toBeNull();
    e.pessoas.B.assinatura = { plano: 'essencial', ciclo: 'mes', em: T0 };
    const ambos = (g: number, em: number) => { for (const q of ['A', 'B'] as const) A.preencherExemplo(e, q, g, 'alinhados', em); for (const q of ['A', 'B'] as const) e.pessoas[q].abertos = { ...e.pessoas[q].abertos, [g]: visaoDoGrupo(e, g, em).em! }; };
    ambos(4, T0);
    ambos(2, T0 + DIA);
    for (const d of [7, 8, 40]) expect(temaParaRefazer(e, 'B', T0 + d * DIA)).toEqual(temaParaRefazer(e, 'A', T0 + d * DIA));
    expect(temaParaRefazer(e, 'A', T0 + 7 * DIA)).toMatchObject({ grupo: 4, vale: false });
    expect(temaParaRefazer(e, 'A', T0 + 8 * DIA)).toMatchObject({ grupo: 4, vale: true });
    expect(temaParaRefazer(e, 'A', T0 + 40 * DIA)).toMatchObject({ grupo: 4, vale: true, dias: 40 });
    ambos(4, T0 + 40 * DIA);
    expect(temaParaRefazer(e, 'A', T0 + 41 * DIA)).toMatchObject({ grupo: 2, vale: true });
  });
  it('sugere sempre o tema há mais tempo sem atualizar no Início, e o seguinte para quem já respondeu', () => {
    const e = { ...A.estadoInicial(), ...(structuredClone(lua.estado) as unknown as Parameters<typeof oQueMudou>[0]) };
    const agora = Math.max(...e.casal.relatorios) + 10 * DIA;
    const datas = () => GRUPOS.flatMap((g) => { const v = visaoDoGrupo(e, g.id, agora); return v.situacao === 'nivel' ? [{ g: g.id, em: v.em! }] : []; }).sort((a, b) => a.em - b.em);
    const [velho, seguinte] = datas();
    expect(temaParaRefazer(e, 'A', agora)).toMatchObject({ grupo: velho.g, vale: true });
    // Um atualizou: o tema continua o mesmo para os dois, até o par terminar também.
    A.preencherExemplo(e, 'A', velho.g, 'alinhados', agora + 1);
    expect(temaParaRefazer(e, 'A', agora + 1)).toMatchObject({ grupo: velho.g, feita: true });
    expect(temaParaRefazer(e, 'B', agora + 1)).toMatchObject({ grupo: velho.g, feita: false });
    A.preencherExemplo(e, 'B', velho.g, 'alinhados', agora + 2);
    e.casal.relatorios.push(agora + 3);
    for (const q of ['A', 'B'] as const) expect(temaParaRefazer(e, q, agora + 4)!.grupo).toBe(seguinte.g);
  });
  it('quem marca sol ou nuvem dentro do app não é tratado como ausente', () => {
    const sem = Array.from({ length: 7 }, (_, i) => ({ em: T0 + i, valor: 'sem_resposta' as const, origem: 'notificacao' as const }));
    expect(seguidasSemResposta(sem)).toBe(7);
    expect(seguidasSemResposta([...sem, { em: T0 + 4.5, valor: 'sol', origem: 'app' }])).toBe(2);
  });
  it('o combinado sai da lista depois do prazo, mas continua contado', () => {
    const e = casal();
    osDois(e, 2, 'alinhados', T0);
    A.pedir(e, 'A', 'Café juntos', 'tarefa', T0);
    A.responderPedido(e, 'B', e.casal.pedidos[0].id, 'aceito', T0 + 3 * DIA);
    // O combinado conta do aceite: pedido antes do relatório e aceito depois ainda é novidade da semana.
    e.casal.relatorios = [T0 + DIA];
    expect(oQueMudou(e, T0 + 8 * DIA)!.combinados).toEqual(['Café juntos']);
    expect(montarRelatorio(e, T0 + 16 * DIA)!.tarefas).toHaveLength(1);
    expect(montarRelatorio(e, T0 + 20 * DIA)!.tarefas).toHaveLength(0);
  });
});

describe('o meio do caminho tem dois lados', () => {
  const cenas = (e: Estado, g: number, a: string, b: string, em: number) => {
    for (const [q, l] of [['A', a], ['B', b]] as const) {
      grupo(g).perguntas.forEach((x, i) => A.responder(e, q, g, x.id, { cena: +l[i] as Cena, tipo: 'cena', posicao: 0, ms: 5000 }, em));
      A.concluirRodada(e, q, g, em);
    }
  };
  const passos = (e: Estado, g: number) => medidasDe(e, g).map((m) => m.passo);
  it('quem vem de baixo está Alinhando, e quem vem de cima, Desalinhando', () => {
    const e = casal();
    (['desalinhados', 'desalinhando', 'alinhados', 'alinhando', 'desalinhados'] as const).forEach((n, i) => osDois(e, 2, n, T0 + i * DIA));
    expect(passos(e, 2)).toEqual(['desalinhados', 'alinhando', 'alinhados', 'desalinhando', 'desalinhados']);
    expect(visaoDoGrupo(e, 2, T0 + 9 * DIA).rotulo).toBe('Desalinhados');
  });
  it('na primeira medição do meio, vale o lado de que o tema está mais perto, sem dizer que subiu ou caiu', () => {
    const e = casal();
    osDois(e, 1, 'alinhando', T0);
    osDois(e, 2, 'desalinhando', T0);
    expect([1, 2].map((g) => e.casal.niveis[g].nivel)).toEqual(['afastando', 'afastando']);
    expect([1, 2].map((g) => visaoDoGrupo(e, g, T0).rotulo)).toEqual(['Alinhando', 'Desalinhando']);
    expect([1, 2].map((g) => medidasDe(e, g)[0].rumo)).toEqual([0, 0]);
  });
  it('medições antigas, sem lado, ganham o lado das respostas guardadas', () => {
    const e = casal();
    osDois(e, 1, 'alinhando', T0);
    e.casal.historico.forEach((h) => delete h.lado);
    A.completar(e);
    expect(passos(e, 1)).toEqual(['alinhando']);
  });
  it('no mesmo nível, o lado muda quando o alinhamento sobe ou cai de verdade', () => {
    const e = casal();
    // As notas ficam parecidas; muda quanto os dois respondem diferente.
    const [a, longe, quaseLonge, quase] = ['2222211111', '1112222222', '1122222222', '2222111111'];
    cenas(e, 1, a, a, T0);
    cenas(e, 1, a, longe, T0 + DIA);
    cenas(e, 1, a, quaseLonge, T0 + 2 * DIA);
    cenas(e, 1, a, a, T0 + 3 * DIA);
    cenas(e, 1, a, quase, T0 + 4 * DIA);
    expect(e.casal.historico.map((h) => h.nivel)).toEqual(Array(5).fill('afastando'));
    expect(e.casal.historico.map((h) => h.rumo)).toEqual([undefined, -1, undefined, 1, undefined]);
    expect(passos(e, 1)).toEqual(['desalinhando', 'desalinhando', 'desalinhando', 'alinhando', 'alinhando']);
  });
  it('rever respostas não conta como subida, mas quem vem de Desalinhados chega em Alinhando', () => {
    const e = casal();
    osDois(e, 2, 'desalinhados', T0);
    e.casal.historico.push({ ...e.casal.historico[0], nivel: 'afastando', em: T0 + DIA, revisao: true, rumo: 1 });
    expect(passos(e, 2)).toEqual(['desalinhados', 'alinhando']);
    expect(medidasDe(e, 2).map((m) => m.rumo)).toEqual([0, 0]);
  });
  it('o número do alinhamento não chega a ninguém', () => {
    const e = casal();
    osDois(e, 2, 'desalinhando', T0);
    expect(e.casal.niveis[2].alinhamento).toBeTypeOf('number');
    expect(JSON.stringify(visaoPara(e, 'A', T0))).not.toMatch(/alinhamento/);
  });
});

describe('o que mudou por último', () => {
  it('a mudança não some quando o relatório de domingo se guarda sozinho', () => {
    const e = structuredClone(lua.estado) as unknown as Parameters<typeof oQueMudou>[0];
    const domingo = Math.max(...e.casal.relatorios);
    const agora = domingo + 3 * DIA;
    expect(semNovidade(oQueMudou(e, agora)!)).toBe(true);
    const m = mudouPorUltimo(e, agora)!;
    expect(m.desde).toBe(domingo - 7 * DIA);
    expect(m.temas).toMatchObject([{ grupo: 1, de: 'alinhando', para: 'alinhados', direcao: 'perto' }]);
    expect(mudouPorUltimo(e, domingo + 29 * DIA)).toBeNull();
  });
});

describe('dados guardados por uma versão antiga', () => {
  it('um campo que não existia ganha o valor do começo, e o resto fica como estava', () => {
    const e = A.estadoInicial();
    e.pessoas.A.apelido = 'Lua';
    e.casal.confirmou = { A: true, B: false };
    const velho = JSON.parse(JSON.stringify(e));
    delete velho.pessoas.A.lembretes;
    delete velho.pessoas.B.momentos;
    delete velho.casal.frases;
    delete velho.casal.conectou;
    A.completar(velho);
    expect(velho.pessoas.A).toMatchObject({ apelido: 'Lua', lembretes: [] });
    expect(velho.pessoas.B.momentos).toEqual([]);
    expect(velho.casal).toMatchObject({ frases: [], conectou: { A: true, B: false } });
  });
});
