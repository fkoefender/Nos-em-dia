import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { rodar } from './comandos';
import { config } from './config';
import { inicioDoDia, perguntaAberta, proximaPergunta } from './momentos';
import { DIA } from './seguranca';
import type { Estado, Lembrar } from './tipos';
import { aplicarVisao, minhasParaEnviar, visaoPara } from './visao';

const H = 3_600_000;
const T0 = new Date(2026, 5, 10, 15, 0).getTime();
const hoje = inicioDoDia(T0);
const l = (x: Partial<Lembrar> = {}): Lembrar => ({ avisar: true, calendario: false, dia: 1, hora: 18, semanal: false, ...x });

describe('horário de um combinado', () => {
  const comPedido = () => {
    const e = A.casalDeExemplo(T0);
    e.casal.pedidos = [];
    for (const q of ['A', 'B'] as const) e.pessoas[q].lembretes = [];
    A.pedir(e, 'A', 'Café juntos', 'tarefa', T0, undefined, false, 'pedido');
    return e;
  };
  const meus = (e: Estado) => A.lembretesVisiveis(e, 'A');

  it('só vale depois do aceite, só para quem marcou, e com o texto que foi aceito', () => {
    const e = comPedido();
    A.lembrarDoCombinado(e, 'A', 'pedido', l(), T0);
    expect(meus(e)).toEqual([]);
    A.responderPedido(e, 'B', 'pedido', 'outra_proposta', T0 + H, 'Chá juntos');
    A.responderPedido(e, 'A', 'pedido', 'aceito', T0 + 2 * H);
    A.atualizarAgenda(e, 'A', T0 + 2 * H);
    expect(meus(e)).toMatchObject([{ texto: 'Chá juntos', quando: hoje + DIA + 18 * H }]);
    expect(A.horariosDoLembrete(e, meus(e)[0], T0 + 2 * H)).toEqual([hoje + DIA + 18 * H]);
    expect(e.pessoas.B.lembretes).toEqual([]);
  });
  it('se o dia passou antes do aceite, vale o mesmo dia da semana seguinte', () => {
    const e = comPedido();
    A.lembrarDoCombinado(e, 'A', 'pedido', l(), T0);
    A.responderPedido(e, 'B', 'pedido', 'aceito', T0 + 3 * DIA);
    A.atualizarAgenda(e, 'A', T0 + 3 * DIA);
    expect(meus(e)[0].quando).toBe(hoje + 8 * DIA + 18 * H);
  });
  it('o que se repete para junto com o combinado, e depois some', () => {
    const e = comPedido();
    A.responderPedido(e, 'B', 'pedido', 'aceito', T0);
    A.lembrarDoCombinado(e, 'B', 'pedido', l({ semanal: true }), T0);
    const [x] = A.lembretesVisiveis(e, 'B');
    expect(A.horariosDoLembrete(e, x, T0)).toEqual([hoje + DIA + 18 * H, hoje + 8 * DIA + 18 * H]);
    A.atualizarAgenda(e, 'B', T0 + config.combinadoDias * DIA);
    expect(A.lembretesVisiveis(e, 'B')).toEqual([]);
  });
  it('só com o calendário, o celular não avisa; sem nenhum dos dois, o horário sai', () => {
    const e = comPedido();
    A.responderPedido(e, 'B', 'pedido', 'aceito', T0);
    A.lembrarDoCombinado(e, 'A', 'pedido', l({ avisar: false, calendario: true }), T0);
    expect(A.horariosDoLembrete(e, meus(e)[0], T0)).toEqual([]);
    expect(A.podeIrAoCalendario(e, meus(e)[0])).toBe(true);
    A.lembrarDoCombinado(e, 'A', 'pedido', l({ avisar: false }), T0);
    expect(meus(e)).toEqual([]);
  });
  it('recusado, cancelado ou apagado, o horário vai junto; em pausa, ele se esconde', () => {
    for (const fim of ['recusado', 'cancelado', 'apagado'] as const) {
      const e = comPedido();
      A.lembrarDoCombinado(e, 'A', 'pedido', l(), T0);
      if (fim === 'cancelado') A.cancelarPedido(e, 'A', 'pedido');
      else A.responderPedido(e, 'B', 'pedido', fim === 'recusado' ? 'recusado' : 'aceito', T0);
      if (fim === 'apagado') A.apagarItem(e, 'B', 'combinado', 'pedido');
      A.atualizarAgenda(e, 'A', T0);
      expect(e.pessoas.A.lembretes).toEqual([]);
    }
    const e = comPedido();
    A.responderPedido(e, 'B', 'pedido', 'aceito', T0);
    A.lembrarDoCombinado(e, 'A', 'pedido', l(), T0);
    A.alternarPausa(e, 'B');
    expect(meus(e)).toEqual([]);
  });
  it('não sai do aparelho e continua nele quando o par aceita pelo servidor', () => {
    const e = comPedido();
    A.lembrarDoCombinado(e, 'A', 'pedido', l(), T0);
    expect(JSON.stringify(minhasParaEnviar(e.pessoas.A))).not.toContain('tarefa');
    const servidor = comPedido();
    A.responderPedido(servidor, 'B', 'pedido', 'aceito', T0);
    A.lembrarDoCombinado(servidor, 'B', 'pedido', l({ hora: 8 }), T0);
    const v = visaoPara(servidor, 'A', T0);
    expect(v.eu.lembretes).toEqual([]);
    aplicarVisao(e, v);
    expect(meus(e)).toHaveLength(1);
  });
  it('o pedido da conversa a três leva o número que o aparelho criou', () => {
    const e = comPedido();
    e.casal.trio = { grupo: 1, convidou: 'A', em: T0, aceito: true, passo: 8, falas: [] };
    expect(rodar(e, 'A', 'trioFalar', { id: 'do-aparelho', texto: 'Andar no parque' }, T0)).toBe('ok');
    expect(e.casal.pedidos.at(-1)).toMatchObject({ id: 'do-aparelho', texto: 'Andar no parque' });
  });
});

describe('quando o sol e a nuvem aparecem no Início', () => {
  const pessoa = () => {
    const e = A.estadoInicial();
    A.entrar(e, 'A', { estatisticas: false, percurso: false }, hoje);
    A.mudarPermissao(e, 'A', 'momentos', true, hoje);
    const p = e.pessoas.A;
    p.avisos.rotina = [{ id: 'acordar', nome: 'Ao acordar', hora: 7 }, { id: 'dormir', nome: 'Antes de dormir', hora: 22.5 }];
    p.avisos.porDia = 2;
    return { e, p };
  };
  it('sem permissão, nunca; com ela, só perto dos horários escolhidos', () => {
    const { e, p } = pessoa();
    const em = [6.9, 7, 9.9, 10, 15, 22.5, 24.9, 26].map((h) => !!perguntaAberta(p, hoje + h * H));
    expect(em).toEqual([false, true, true, false, false, true, true, false]);
    A.mudarPermissao(e, 'A', 'momentos', false, hoje);
    expect(perguntaAberta(p, hoje + 7 * H)).toBeNull();
  });
  it('some depois da resposta e respeita o número por dia', () => {
    const { p } = pessoa();
    p.momentos.push({ em: hoje + 7.5 * H, valor: 'sol', origem: 'app' });
    expect(perguntaAberta(p, hoje + 8 * H)).toBeNull();
    expect(perguntaAberta(p, hoje + 23 * H)).toEqual({ perto: hoje + 22.5 * H });
    p.avisos.porDia = 1;
    expect(perguntaAberta(p, hoje + 23 * H)).toBeNull();
  });
  it('com notificações, segue a que chegou no celular', () => {
    const { p } = pessoa();
    p.logada = true;
    p.avisos.ligados = true;
    p.agenda = [{ em: hoje + 8 * H, tipo: 'momento', porque: 'sorteio' }];
    expect(perguntaAberta(p, hoje + 7.5 * H)).toBeNull();
    expect(proximaPergunta(p, hoje + 7.5 * H)).toBe(hoje + 8 * H);
    expect(perguntaAberta(p, hoje + 8.5 * H)).toEqual({ enviadoEm: hoje + 8 * H });
    p.momentos.push({ em: hoje + 8.6 * H, valor: 'nuvem', origem: 'app', enviadoEm: hoje + 8 * H });
    expect(perguntaAberta(p, hoje + 8.7 * H)).toBeNull();
  });
});
