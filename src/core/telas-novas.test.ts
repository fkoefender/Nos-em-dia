import { beforeEach, describe, expect, it } from 'vitest';
import { AVISOS_JUNTOS, JUNTOS, O_QUE_MARCAR, PERGUNTAS_JUNTOS, TEMAS_DO_CARTAO, VIRA_CONVITE } from '../content/juntos';
import * as A from './acoes';
import { chaveDoDia, quadroDoAno } from './ano';
import { assinar } from './assinatura';
import { PASSOS } from './analise';
import { cartoesDoRelatorio, destaquesMeus } from './cartoes';
import { PedidoInvalido, rodar } from './comandos';
import { aplicarConfig, config } from './config';
import { abertos, abrirJunto, completo, conviteDe, emAberto, juntoDa, marcarNaSemana, prontos, vezDe } from './juntos';
import { conferirLinha } from './linha';
import { medirCasal, medirPessoa } from './medicao';
import { sonhosDoPar, suspenso } from './casal';
import { fraseDiscreta, inicioDoDia } from './momentos';
import { guardarRascunho, lerRascunho } from './rascunhos';
import { montarRelatorio } from './relatorio';
import { diaDe } from './inicioJuntos';
import { lembrancaDosDois, retrospectiva } from './retrospectiva';
import { DIA } from './seguranca';
import type { Estado, Quem } from './tipos';
import { minhasParaEnviar, visaoPara } from './visao';

const QUARTA = new Date(2027, 0, 13, 15, 0).getTime();
const AMBOS: Quem[] = ['A', 'B'];
const exemplo = (em = QUARTA) => {
  const e = A.casalDeExemplo(em);
  e.casal.juntos = [];
  for (const q of AMBOS) { delete e.pessoas[q].juntosAbertos; delete e.pessoas[q].contagens; }
  return e;
};
const responder = (e: Estado, q: Quem, texto: string, em = QUARTA, vez = vezDe(e, 'pergunta', em)) => rodar(e, q, 'guardarJunto', { id: 'abcd', tipo: 'pergunta', vez, texto }, em);

beforeEach(() => aplicarConfig({}));

describe('perguntas para abrir juntos', () => {
  it('são 104 por ano, sem repetir, e nenhuma cruza a linha', () => {
    expect(new Set(PERGUNTAS_JUNTOS).size).toBe(312);
    expect([...PERGUNTAS_JUNTOS, ...TEMAS_DO_CARTAO, ...O_QUE_MARCAR.map((x) => x.vale)].filter((t) => !conferirLinha(t).ok)).toEqual([]);
  });
  it('toda pergunta que vira convite está na lista', () => {
    expect(Object.keys(VIRA_CONVITE).filter((x) => !PERGUNTAS_JUNTOS.includes(x))).toEqual([]);
  });
  it('cada tema do cartão diz o que marcar, no singular e no plural', () => {
    expect(O_QUE_MARCAR).toHaveLength(TEMAS_DO_CARTAO.length);
    expect(O_QUE_MARCAR.every((x) => /^uma? /.test(x.uma))).toBe(true);
    const historia = O_QUE_MARCAR[TEMAS_DO_CARTAO.indexOf('As histórias que contamos')];
    expect([1, 6].map((n) => JUNTOS.cartao.quantas(n, historia))).toEqual(['1 história', '6 histórias']);
  });
  it('o convite nasce da pergunta, espera o sim do par e some se a resposta for apagada', () => {
    const e = exemplo();
    AMBOS.forEach((q) => responder(e, q, `lugar ${q}`));
    const x = e.casal.juntos[0];
    const convidar = (fim: string) => rodar(e, 'A', 'pedir', { id: `${x.id}-${fim}`, texto: 'Conhecer juntos: lugar A', tipo: 'tarefa' }, QUARTA);
    convidar('abcd');
    expect(conviteDe(e, x, QUARTA)).toMatchObject({ de: 'A', situacao: 'enviado' });
    rodar(e, 'B', 'responderPedido', { id: `${x.id}-abcd`, r: 'recusado' }, QUARTA);
    expect(conviteDe(e, x, QUARTA)).toBeUndefined();
    convidar('efgh');
    rodar(e, 'A', 'apagarDoCasal', { tipo: 'junto', id: x.id }, QUARTA);
    expect(JSON.stringify(e.casal)).not.toContain('lugar A');
  });
  it('o aviso só vem para quem ligou, no máximo um por dia, e para quando a parte está feita', () => {
    const e = exemplo();
    const a = e.pessoas.A;
    a.logada = true;
    Object.assign(a.avisos, { ligados: true, desde: QUARTA, conferido: QUARTA, porDia: 2 });
    const marcados = () => { A.atualizarAgenda(e, 'A', QUARTA); return a.agenda.filter((x) => x.tipo === 'junto').map((x) => `${new Date(x.em).getDay()} ${new Date(x.em).getHours()}h ${x.junto}`); };
    expect(marcados()).toEqual([]);
    a.avisos.juntos = ['pergunta', 'cartao'];
    expect(marcados()).toEqual(['3 20h marcar', '6 20h marcar', '0 18h marcar', '1 19h pergunta']);
    const vez = vezDe(e, 'cartao', QUARTA);
    marcarNaSemana(e, 'A', vez, 1, QUARTA);
    expect(marcados()).toContain('0 18h fechar');
    rodar(e, 'A', 'guardarJunto', { tipo: 'cartao', vez, n: 1 }, QUARTA);
    expect(marcados()).toEqual(['1 19h pergunta']);
    // No plano com seis por semana, a pergunta dá lugar à brincadeira quando as duas cairiam no mesmo dia.
    e.casal.comecou = QUARTA - 30 * DIA;
    assinar(e, 'A', 'completo', 'ano', QUARTA);
    expect(marcados()).toEqual(['3 19h pergunta', '4 19h pergunta', '5 19h pergunta', '6 19h pergunta', '1 19h pergunta', '2 19h pergunta']);
    delete a.contagens;
    e.casal.juntos = [];
    expect(marcados().filter((x) => /^[360]/.test(x))).toEqual(['3 20h marcar', '6 20h marcar', '0 18h marcar']);
    marcarNaSemana(e, 'A', vez, 1, QUARTA);
    expect(a.contagens?.[vez]).toBe(1);
    e.pessoas.B.checagemPendente = true;
    expect(marcados().length === 0).toBe(suspenso(e));
  });
  it('o aviso não entrega o assunto na tela bloqueada', () => {
    expect(Object.values(AVISOS_JUNTOS.titulos).every((t) => fraseDiscreta(t, 'Teo'))).toBe(true);
  });
  it('a pergunta troca nos dias do plano, e o cartão, na segunda', () => {
    const e = exemplo();
    const vezes = Array.from({ length: 14 }, (_, i) => new Date(2027, 0, 11 + i, 0, 5).getTime());
    const mudou = (tipo: 'pergunta' | 'cartao') => vezes.flatMap((em, i) => (i && vezDe(e, tipo, em) !== vezDe(e, tipo, vezes[i - 1]) ? [new Date(em).getDay()] : []));
    expect([mudou('pergunta'), mudou('cartao')]).toEqual([[1], [1]]);
    for (const [plano, dias] of [['essencial', [4, 1, 4]], ['juntos', [2, 4, 5, 1, 2, 4, 5]], ['completo', [2, 3, 4, 5, 6, 1, 2, 3, 4, 5, 6]]] as const) {
      e.casal.comecou = vezes[0] - 30 * DIA;
      assinar(e, 'A', plano, 'ano', vezes[0] - DIA);
      expect(mudou('pergunta')).toEqual(dias);
    }
  });
  it('a resposta do par não chega antes de as duas existirem, e só diz que existe', () => {
    const e = exemplo();
    responder(e, 'A', 'O quintal da minha avó');
    const teo = visaoPara(e, 'B', QUARTA);
    expect(JSON.stringify(teo)).not.toContain('quintal');
    expect(teo.casal.juntos[0].partes).toEqual({ A: { em: 0 } });
    expect(completo(teo.casal.juntos[0])).toBe(false);
    // No aparelho de Teo, o item continua aberto para ele responder.
    expect(emAberto({ ...e, casal: { ...e.casal, juntos: teo.casal.juntos } }, 'pergunta', QUARTA)[0].partes.A).toBeTruthy();
    responder(e, 'B', 'A praça');
    expect(JSON.stringify(visaoPara(e, 'B', QUARTA))).toContain('quintal');
  });
  it('o cartão da semana também espera os dois', () => {
    const e = exemplo();
    rodar(e, 'A', 'guardarJunto', { id: 'abcd', tipo: 'cartao', vez: vezDe(e, 'cartao', QUARTA), n: 11 }, QUARTA);
    expect(visaoPara(e, 'B', QUARTA).casal.juntos[0].partes.A).toEqual({ em: 0 });
  });
  it('depois das duas, nenhuma muda; cada um abre quando quiser', () => {
    const e = exemplo();
    AMBOS.forEach((q) => responder(e, q, q));
    responder(e, 'A', 'outra coisa');
    expect(e.casal.juntos[0].partes.A!.texto).toBe('A');
    expect([prontos(e, 'A').length, abertos(e, 'A', 'pergunta').length]).toEqual([1, 0]);
    abrirJunto(e, 'A', e.casal.juntos[0].id);
    expect([prontos(e, 'A').length, prontos(e, 'B').length, abertos(e, 'A', 'pergunta').length]).toEqual([0, 1, 1]);
  });
  it('quem retira some com a resposta para os dois, e só com a própria', () => {
    const e = exemplo();
    AMBOS.forEach((q) => responder(e, q, `resposta ${q}`));
    rodar(e, 'A', 'apagarDoCasal', { tipo: 'junto', id: e.casal.juntos[0].id }, QUARTA);
    expect(JSON.stringify(e.casal.juntos)).not.toContain('resposta A');
    expect(visaoPara(e, 'A', QUARTA).casal.juntos[0].partes.B).toEqual({ em: 0 });
    rodar(e, 'B', 'apagarDoCasal', { tipo: 'junto', id: e.casal.juntos[0].id }, QUARTA);
    expect(e.casal.juntos).toEqual([]);
  });
  it('quem responde de novo fecha as duas outra vez', () => {
    const e = exemplo();
    AMBOS.forEach((q) => responder(e, q, q));
    const { id } = e.casal.juntos[0];
    abrirJunto(e, 'A', id);
    rodar(e, 'A', 'apagarDoCasal', { tipo: 'junto', id }, QUARTA);
    responder(e, 'A', 'nova', QUARTA + 60_000);
    expect(prontos(e, 'A')).toHaveLength(1);
  });
  it('texto com sinal de violência nunca segue, e pedido estranho é recusado', () => {
    const e = exemplo();
    responder(e, 'A', 'ontem ele me empurrou');
    expect(e.casal.juntos).toEqual([]);
    guardarRascunho(e, 'A', 'x', 'ontem ele me empurrou', QUARTA);
    expect(lerRascunho(e.pessoas.A, 'x')).toBe('');
    responder(e, 'A', 'daqui a um ano', QUARTA, vezDe(e, 'pergunta', QUARTA) + 50);
    responder(e, 'A', 'do ano passado', QUARTA, vezDe(e, 'pergunta', QUARTA) - 50);
    expect(e.casal.juntos).toEqual([]);
    for (const n of [-1, 41, 1.5, '3']) expect(() => rodar(e, 'A', 'guardarJunto', { id: 'abcd', tipo: 'cartao', vez: vezDe(e, 'cartao', QUARTA), n }, QUARTA)).toThrow(PedidoInvalido);
  });
  it('com o resultado suspenso, nada aparece para nenhum dos dois', () => {
    const e = exemplo();
    AMBOS.forEach((q) => responder(e, q, q));
    A.alternarPausa(e, 'A');
    expect(AMBOS.map((q) => visaoPara(e, q, QUARTA).casal.juntos)).toEqual([[], []]);
    expect(emAberto(e, 'pergunta', QUARTA)).toEqual([]);
  });
  it('o que ficou pela metade sai depois da semana seguinte; o que os dois abriram fica', () => {
    const e = exemplo();
    responder(e, 'A', 'só eu');
    const antes = vezDe(e, 'pergunta', QUARTA - 7 * DIA);
    AMBOS.forEach((q) => responder(e, q, 'os dois', QUARTA, antes));
    A.limparVencidos(e, QUARTA + 7 * DIA);
    expect(e.casal.juntos).toHaveLength(2);
    A.limparVencidos(e, QUARTA + 14 * DIA);
    expect(e.casal.juntos.map((x) => x.vez)).toEqual([antes]);
  });
  it('mudar de plano não muda a pergunta do dia, e a lista inteira aparece antes de repetir', () => {
    const e = exemplo();
    const temas = (dias: number) => Array.from({ length: dias }, (_, i) => vezDe(e, 'pergunta', QUARTA + (i - 2) * DIA)).filter((v, i, l) => l.indexOf(v) === i).map((v) => juntoDa(e, 'pergunta', v).tema);
    const semanas = Math.floor(PERGUNTAS_JUNTOS.length / 6);
    const uma = temas(semanas * 7 * 2);
    expect(new Set(uma.slice(0, semanas * 2)).size).toBe(semanas * 2);
    for (const [q, em] of [['A', QUARTA - 3 * DIA], ['B', QUARTA + 360 * DIA]] as const) assinar(e, q, 'completo', 'ano', em);
    const seis = temas(semanas * 7);
    expect(seis).toHaveLength(312);
    expect(new Set(seis).size).toBe(seis.length);
    expect(seis).toContain(uma[1]);
    // A conta de quando eram duas por semana continua valendo para o que já estava guardado.
    expect(juntoDa(e, 'pergunta', 209).tema).toBe(1);
  });
  it('de dias passados aparecem só as duas mais novas que ainda dá para completar, também depois de trocar de plano', () => {
    const e = exemplo();
    e.casal.comecou = QUARTA - 30 * DIA;
    assinar(e, 'A', 'completo', 'mes', QUARTA - 5 * DIA);
    const sexta = QUARTA + 2 * DIA;
    for (const d of [-2, -1, 0, 1]) responder(e, 'A', `dia ${d}`, QUARTA + d * DIA);
    const vistas = emAberto(e, 'pergunta', sexta);
    expect(vistas.slice(1).map((x) => x.partes.A!.texto)).toEqual(['dia 1', 'dia 0']);
    delete e.pessoas.A.assinatura;
    const semPlano = emAberto(e, 'pergunta', sexta);
    expect(new Set(semPlano.map((x) => x.id)).size).toBe(3);
    responder(e, 'B', 'agora eu', sexta, semPlano[1].vez);
    expect(completo(e.casal.juntos.find((x) => x.id === semPlano[1].id)!)).toBe(true);
  });
});

describe('meu ano', () => {
  const marcar = (e: Estado, dias: number, ...valores: ('sol' | 'nuvem' | 'pulou')[]) =>
    valores.forEach((valor, i) => e.pessoas.A.momentos.push({ em: inicioDoDia(QUARTA - dias * DIA) + (9 + i) * 3_600_000, valor, origem: 'app' }));
  it('depois de 90 dias fica só o dia; depois de um ano, nada', () => {
    const e = exemplo();
    e.pessoas.A.momentos = [];
    marcar(e, 100, 'sol', 'nuvem');
    marcar(e, 99, 'sol', 'sol', 'nuvem');
    marcar(e, 98, 'pulou');
    marcar(e, 10, 'nuvem');
    A.limparVencidos(e, QUARTA);
    const p = e.pessoas.A;
    expect(p.momentos).toHaveLength(1);
    expect(p.ano).toEqual({ [chaveDoDia(QUARTA - 100 * DIA)]: 'empate', [chaveDoDia(QUARTA - 99 * DIA)]: 'sol' });
    const l = quadroDoAno(p, QUARTA);
    expect(l).toHaveLength(365);
    expect([l.at(-11)!.valor, l.at(-11)!.marcas.length, l.at(-101)!.valor, l.at(-101)!.marcas.length]).toEqual(['nuvem', 1, 'empate', 0]);
    A.limparVencidos(e, QUARTA + 400 * DIA);
    expect(e.pessoas.A.ano).toEqual({});
  });
  it('quem não aceitou o quadro não guarda o dia, e quem retira apaga tudo', () => {
    const e = exemplo();
    e.pessoas.A.quadroDoAno = false;
    marcar(e, 100, 'sol');
    A.limparVencidos(e, QUARTA);
    expect(e.pessoas.A.ano).toBeUndefined();
    A.mudarPermissao(e, 'A', 'momentos', true, QUARTA);
    marcar(e, 100, 'sol');
    A.limparVencidos(e, QUARTA);
    expect(Object.keys(e.pessoas.A.ano!)).toHaveLength(1);
    A.retirarMomentos(e, 'A', QUARTA);
    expect([e.pessoas.A.ano, e.pessoas.A.quadroDoAno, e.pessoas.A.momentos]).toEqual([undefined, false, []]);
  });
  it('nada do que é só da pessoa sai do aparelho', () => {
    const e = exemplo();
    Object.assign(e.pessoas.A, { ano: { '2026-10-01': 'sol' }, olhares: [{ id: 'o', em: 1, textos: ['segredo'] }], parece: { 1: { em: 1, valor: 'nada' } }, contagens: { 1: 3 }, rascunhos: { x: { em: 1, valor: 'segredo' } } });
    for (const t of [JSON.stringify(minhasParaEnviar(e.pessoas.A)), JSON.stringify(visaoPara(e, 'B', QUARTA))]) expect(t).not.toMatch(/segredo|momentos"|"ano"|olhares|parece|contagens|rascunhos/);
  });
});

describe('relatório em cartões e retrospectiva', () => {
  it('começa pelo que está bom, termina na pergunta e não tem cartão vazio', () => {
    const e = exemplo();
    const l = cartoesDoRelatorio(e, 'A', medirCasal(e, QUARTA)!, montarRelatorio(e, QUARTA)!, QUARTA);
    expect(l.map((c) => c.tipo)).toEqual(['bom', 'dividiram', 'combinado', 'juntos', 'olhar', 'pergunta']);
    expect(l.every((c) => c.titulo && c.detalhe?.texto !== '' && conferirLinha(c.titulo).ok)).toBe(true);
  });
  it('sem nada alinhado, o cartão do que está bom não aparece', () => {
    const e = exemplo();
    const m = medirCasal(e, QUARTA)!;
    m.temas = m.temas.filter((t) => t.passo !== 'alinhados' && t.passo !== 'alinhando');
    expect(cartoesDoRelatorio(e, 'A', m, montarRelatorio(e, QUARTA)!, QUARTA).map((c) => c.tipo)).not.toContain('bom');
  });
  it('em Só meu, os destaques saem das respostas da pessoa e somem com sinal de risco', () => {
    const e = exemplo();
    const p = e.pessoas.A;
    const m = medirPessoa(p, QUARTA)!;
    m.temas = [{ ...m.temas[0], antes: 'sente_mais', hoje: 'perto' }];
    expect(destaquesMeus(p, m, QUARTA).andou?.nome).toBe(m.temas[0].nome);
    expect(destaquesMeus({ ...p, checagemPendente: true }, m, QUARTA)).toEqual({});
  });
  it('do par, só aparecem os sonhos que ele dividiu, e nenhum enquanto o casal está fora do ar', () => {
    const e = exemplo();
    e.pessoas.B.desejos = [{ id: '1', texto: 'x', em: 1, situacao: 'aberto', doCasal: true }, { id: '2', texto: 'y', em: 2, situacao: 'aberto', doCasal: false }, { id: '3', texto: 'z', em: 3, situacao: 'realizado', doCasal: true }];
    expect(sonhosDoPar(e, 'A')!.map((d) => d.id)).toEqual(['3', '1']);
    e.casal.pausas = ['A'];
    expect([sonhosDoPar(e, 'A'), sonhosDoPar(e, 'B')]).toEqual([null, null]);
    e.casal.pausas = [];
    e.casal.ativo = false;
    expect(sonhosDoPar(e, 'A')).toBeNull();
  });
  it('a retrospectiva pede 90 dias e o plano, e não leva nome, tema nem sonho privado', () => {
    const e = exemplo();
    const em = QUARTA + 80 * DIA;
    expect([retrospectiva(e, QUARTA, true), retrospectiva(e, em)]).toEqual([null, null]);
    assinar(e, 'A', config.retrospectiva.plano as 'completo', 'mes', em);
    e.pessoas.A.desejos = [{ id: '1', texto: 'x', em: 1, situacao: 'realizado', doCasal: true }, { id: '2', texto: 'y', em: 1, situacao: 'realizado', doCasal: false }];
    const r = retrospectiva(e, em)!;
    expect(r).toMatchObject({ titulo: '3 meses', combinados: 2, sonhos: 1 });
    expect(r.semanas).toBeGreaterThan(1);
    expect(r.semanas).toBeLessThanOrEqual(r.totalSemanas);
    if (r.dia) expect(r.dia.vezes[r.dia.qual]).toBe(Math.max(...r.dia.vezes));
    if (r.tema) expect(PASSOS.indexOf(r.tema.para)).toBeGreaterThan(PASSOS.indexOf(r.tema.de));
    expect(retrospectiva(e, QUARTA + 380 * DIA, true)!.titulo).toBe('Um ano');
    // Pelo nome, só o sonho que a pessoa dividiu. Os dias juntos, só com a data que os dois confirmaram.
    expect(r.nomesDosSonhos).toEqual(['x']);
    expect(r.nomesDosCombinados).toHaveLength(2);
    e.pessoas.A.desejos[0].texto = 'x'.repeat(config.telas.letras.sonho + 1);
    expect(retrospectiva(e, em)).toMatchObject({ sonhos: 1, nomesDosSonhos: [] });
    delete e.casal.inicioJuntos;
    expect(retrospectiva(e, em)!.juntos).toBeUndefined();
    e.casal.inicioProposto = { dia: '2020-01-01', de: 'A', em };
    expect(retrospectiva(e, em)!.juntos).toBeUndefined();
    e.casal.inicioJuntos = diaDe(em - 100 * DIA);
    expect(retrospectiva(e, em)!.juntos).toEqual({ dias: 100, desde: diaDe(em - 100 * DIA) });
    if (r.dia) expect(r.dia.palpite).toContain(r.dia.qual);
  });
  it('a lembrança dos dois nunca mostra o que a pessoa ainda não abriu', () => {
    const e = exemplo();
    e.casal.juntos = [];
    expect(lembrancaDosDois(e, 'A')).toEqual({});
    const jogo = { id: 'jogo-1', tipo: 'jogo' as const, vez: 1, tema: 0, partes: { A: { em: 1, cartas: [0, 1, 0, 2, 1] }, B: { em: 2, cartas: [0, 1, 1, 2, 1] } } };
    e.casal.juntos.push(jogo as never);
    expect(lembrancaDosDois(e, 'A')).toEqual({});
    e.pessoas.A.juntosAbertos = ['jogo-1:2'];
    expect(lembrancaDosDois(e, 'A')).toEqual({ jogo: { iguais: 4, total: 5 } });
    expect(lembrancaDosDois(e, 'B')).toEqual({});
  });
});
