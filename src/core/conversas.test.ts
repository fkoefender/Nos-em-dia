import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { assinar } from './assinatura';
import { rodar } from './comandos';
import { config } from './config';
import { comecarConversa, comprarCreditos, contarFala, encerrarConversa, limiteDeUso, mesDoPlano, podeComprar, podeConversar, podeRelatorio, saldo } from './conversas';
import { DIA } from './seguranca';
import type { Estado } from './tipos';

const HORA = 3_600_000;
const T0 = Date.UTC(2026, 0, 10, 12);
const casal = () => A.casalDeExemplo(T0);
/** Assina depois dos dias grátis: durante eles, o plano espera. */
const assinarDepois = (e: Estado, plano: Parameters<typeof assinar>[2]) => { e.casal.comecou = T0 - 30 * DIA; assinar(e, 'A', plano, 'mes', T0); };
/** Uma conversa inteira, que conta no total. */
const inteira = (e: Estado, id: string, em: number, credito = false) => {
  const r = comecarConversa(e, 'A', 'separada', id, em, credito);
  encerrarConversa(e, 'A', 'separada', id, 'completa', em + HORA);
  return r;
};

describe('limite das conversas com IA', () => {
  it('espera 5 horas entre conversas e volta sem crédito', () => {
    const e = casal();
    assinarDepois(e, 'juntos');
    inteira(e, 'c1', T0);
    expect(podeConversar(e, 'A', 'separada', T0 + 2 * HORA)).toEqual({ pode: false, motivo: 'intervalo', quando: T0 + 5 * HORA });
    expect(podeConversar(e, 'A', 'separada', T0 + 5 * HORA).pode).toBe(true);
  });
  it('cada pessoa e cada tipo têm a própria conta', () => {
    const e = casal();
    assinarDepois(e, 'essencial');
    inteira(e, 'c1', T0);
    expect(podeConversar(e, 'B', 'separada', T0 + HORA).pode).toBe(true);
    expect(podeConversar(e, 'A', 'aTres', T0 + HORA).pode).toBe(true);
  });
  it('fecha o total do mês do plano e abre no mês seguinte', () => {
    const e = casal();
    assinarDepois(e, 'essencial');
    inteira(e, 'c1', T0);
    inteira(e, 'c2', T0 + DIA);
    const vez = podeConversar(e, 'A', 'separada', T0 + 3 * DIA);
    expect(vez).toEqual({ pode: false, motivo: 'total', quando: Date.UTC(2026, 1, 10, 12) });
  });
  it('assinar nos dias grátis não muda nada até eles acabarem, e aí o plano abre as suas', () => {
    const e = casal();
    e.casal.comecou = T0;
    e.pessoas.A.semanaExtra = { dias: 7 };
    assinar(e, 'A', 'essencial', 'mes', T0);
    inteira(e, 'c1', T0);
    inteira(e, 'c2', T0 + 6 * HORA);
    expect(podeConversar(e, 'A', 'separada', T0 + 6 * DIA).pode).toBe(false);
    expect(podeConversar(e, 'A', 'separada', T0 + 7 * DIA).pode).toBe(true);
    inteira(e, 'c3', T0 + 7 * DIA);
    inteira(e, 'c4', T0 + 8 * DIA);
    expect(podeConversar(e, 'A', 'separada', T0 + 13 * DIA).pode).toBe(false);
    expect(podeConversar(e, 'A', 'separada', T0 + 15 * DIA).pode).toBe(true);
  });
  it('no período grátis, valem 2 a cada 7 dias; depois dele, falta um plano', () => {
    const e = casal();
    const inicio = e.casal.relatorios[0];
    inteira(e, 'c1', inicio);
    inteira(e, 'c2', inicio + 6 * HORA);
    expect(podeConversar(e, 'A', 'separada', inicio + DIA)).toMatchObject({ pode: false, motivo: 'plano' });
    expect(podeConversar(e, 'B', 'separada', inicio + DIA).pode).toBe(true);
    expect(podeConversar(e, 'B', 'separada', inicio + 30 * DIA)).toEqual({ pode: false, motivo: 'plano' });
  });
  it('não conta a conversa que o app encerrou, e as 5 horas não correm', () => {
    const e = casal();
    comecarConversa(e, 'A', 'separada', 'c1', T0);
    encerrarConversa(e, 'A', 'separada', 'c1', 'app', T0 + HORA);
    expect(podeConversar(e, 'A', 'separada', T0 + HORA).pode).toBe(true);
  });
  it('quem sai só gasta uma conversa depois de 10 falas', () => {
    for (const [falas, conta] of [[9, false], [10, true]] as const) {
      const e = casal();
      assinarDepois(e, 'essencial');
      inteira(e, 'c1', T0);
      comecarConversa(e, 'A', 'separada', 'c2', T0 + DIA);
      for (let i = 0; i < falas; i++) contarFala(e, 'A', 'separada', 'c2');
      encerrarConversa(e, 'A', 'separada', 'c2', 'pessoa', T0 + DIA + HORA);
      expect(podeConversar(e, 'A', 'separada', T0 + 2 * DIA).pode).toBe(!conta);
    }
  });
  it('o mês do plano assinado no dia 31 respeita os meses curtos', () => {
    const em = Date.UTC(2026, 0, 31, 12);
    expect(mesDoPlano(em, Date.UTC(2026, 1, 28, 13))).toEqual({ desde: Date.UTC(2026, 1, 28, 12), ate: Date.UTC(2026, 2, 31, 12) });
  });
  it('a conversa a três sem saldo acontece com as perguntas prontas', () => {
    const e = casal();
    assinarDepois(e, 'essencial');
    for (const q of ['A', 'B'] as const) rodar(e, q, 'permitirIA', { valor: true }, T0);
    comecarConversa(e, 'A', 'aTres', 'c1', T0);
    encerrarConversa(e, 'A', 'aTres', 'c1', 'completa', T0);
    rodar(e, 'A', 'trioConvidar', { g: 1 }, T0 + HORA);
    expect(rodar(e, 'B', 'trioAceitar', { id: 'conv2' }, T0 + HORA)).toBe(true);
    expect(e.casal.trio).toMatchObject({ aceito: true });
    expect(e.casal.trio!.conversa).toBeUndefined();
  });
});

describe('créditos', () => {
  const comCreditos = () => {
    const e = casal();
    assinarDepois(e, 'juntos');
    comprarCreditos(e.pessoas.A, 5, 'loja1', T0);
    inteira(e, 'c0', T0);
    return e;
  };
  it('abre uma conversa na hora, sem gastar a do plano', () => {
    const e = comCreditos();
    expect(comecarConversa(e, 'A', 'separada', 'c1', T0 + 2 * HORA)).toBe('espera');
    expect(inteira(e, 'c1', T0 + 2 * HORA, true)).toBe('ok');
    expect(saldo(e.pessoas.A)).toBe(4);
    expect(e.pessoas.A.uso!.filter((c) => !c.credito)).toHaveLength(1);
  });
  it('não gasta crédito quando a conversa já estava aberta para a pessoa', () => {
    const e = comCreditos();
    inteira(e, 'c1', T0 + 6 * HORA, true);
    expect(saldo(e.pessoas.A)).toBe(5);
  });
  it('usa no máximo 1 por dia e 3 por semana', () => {
    const e = comCreditos();
    inteira(e, 'c1', T0 + 2 * HORA, true);
    expect(limiteDeUso(e.pessoas.A, T0 + 3 * HORA)).toEqual({ qual: 'dia', quando: T0 + 2 * HORA + DIA });
    expect(comecarConversa(e, 'A', 'separada', 'c2', T0 + 3 * HORA, true)).toBe('sem_credito');
    e.pessoas.A.creditos!.usos = [0, 2, 4].map((d) => ({ em: T0 + d * DIA, compra: 'loja1' }));
    expect(limiteDeUso(e.pessoas.A, T0 + 5.5 * DIA)).toEqual({ qual: 'semana', quando: T0 + 7 * DIA });
  });
  it('devolve o crédito quando o app encerra', () => {
    const e = comCreditos();
    comecarConversa(e, 'A', 'separada', 'c1', T0 + 2 * HORA, true);
    encerrarConversa(e, 'A', 'separada', 'c1', 'app', T0 + 3 * HORA);
    expect(saldo(e.pessoas.A)).toBe(5);
    expect(limiteDeUso(e.pessoas.A, T0 + 3 * HORA)).toBeNull();
  });
  it('compra até 10 em 30 dias e não repete a mesma compra da loja', () => {
    const p = casal().pessoas.A;
    expect(comprarCreditos(p, 5, 'l1', T0)).toBe(true);
    expect(comprarCreditos(p, 5, 'l1', T0)).toBe(true);
    expect(saldo(p)).toBe(5);
    comprarCreditos(p, 5, 'l2', T0 + DIA);
    expect(podeComprar(p, 1, T0 + 2 * DIA)).toBe(false);
    expect(podeComprar(p, 5, T0 + 30 * DIA)).toBe(true);
    expect(comprarCreditos(p, 3, 'l3', T0 + 60 * DIA)).toBe(false);
  });
});

describe('relatórios do plano', () => {
  it('Essencial tem um por semana; Juntos tem mais 4 por mês', () => {
    for (const [plano, extras] of [['essencial', 0], ['juntos', 4]] as const) {
      const e = casal();
      assinarDepois(e, plano);
      e.casal.relatorios = [T0];
      for (let i = 1; i <= extras; i++) {
        expect(podeRelatorio(e, T0 + i * HORA).pode).toBe(true);
        e.casal.relatorios.push(T0 + i * HORA);
      }
      expect(podeRelatorio(e, T0 + DIA)).toEqual({ pode: false, motivo: 'total', quando: T0 + 7 * DIA });
      expect(podeRelatorio(e, T0 + 7 * DIA).pode).toBe(true);
    }
  });
  it('a comparação usa os valores da configuração', () => expect(config.assinatura.planos.map((p) => p.separadas)).toEqual([2, 4, 8]));
});
