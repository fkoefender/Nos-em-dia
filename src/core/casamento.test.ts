import { describe, expect, it } from 'vitest';
import { BODAS, CARTOES_DO_ANO, porExtenso } from '../content/bodas';
import * as A from './acoes';
import { cartoesAbertos, CARTOES, diasDosCartoes, dizerCasamento, tirarCasamento } from './casamento';
import { rodar } from './comandos';
import { conferirLinha } from './linha';
import { visaoPara } from './visao';

const DIA = 86_400_000;
const HOJE = new Date(2026, 11, 25, 15).getTime();
const casal = () => A.casalDeExemplo(HOJE);

describe('o primeiro ano dos recém-casados', () => {
  it('as datas iguais abrem os cartões, com os meses que já passaram', () => {
    const e = casal();
    dizerCasamento(e, 'A', '09-10', HOJE);
    expect(e.casal.casamento!.data).toBeUndefined();
    dizerCasamento(e, 'B', '09-10', HOJE);
    const c = e.casal.casamento!;
    expect(c).toMatchObject({ data: '09-10', partes: {} });
    expect(cartoesAbertos(c, HOJE)).toBe(3);
    expect(diasDosCartoes(c)).toHaveLength(CARTOES);
    expect(diasDosCartoes(c)[3]).toBe('2027-01-10');
    expect(cartoesAbertos(c, new Date(2027, 0, 10).getTime())).toBe(4);
    expect(cartoesAbertos(c, new Date(2027, 8, 10, 9).getTime())).toBe(12);
  });
  it('nos meses curtos, o cartão abre no último dia, e o 31 volta depois', () => {
    const e = casal();
    for (const q of ['A', 'B'] as const) dizerCasamento(e, q, '10-31', HOJE);
    expect(diasDosCartoes(e.casal.casamento!).slice(0, 5)).toEqual(['2026-11-30', '2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31']);
    const f = casal();
    for (const q of ['A', 'B'] as const) dizerCasamento(f, q, '02-29', HOJE);
    expect(diasDosCartoes(f.casal.casamento!)).toMatchObject({ 0: '2026-03-29', 11: '2027-02-28' });
    expect(cartoesAbertos(f.casal.casamento!, HOJE)).toBe(9);
  });
  it('quando não bate, as duas somem e ninguém vê a do outro', () => {
    const e = casal();
    dizerCasamento(e, 'A', '09-10', HOJE);
    expect(JSON.stringify(visaoPara(e, 'B', HOJE).casal.casamento)).not.toContain('09-10');
    expect(visaoPara(e, 'B', HOJE).casal.casamento!.partes).toEqual({ A: 'guardada' });
    expect(visaoPara(e, 'A', HOJE).casal.casamento!.partes).toEqual({ A: '09-10' });
    dizerCasamento(e, 'B', '09-11', HOJE);
    expect(e.casal.casamento).toBeUndefined();
    expect(JSON.stringify(e.casal)).not.toMatch(/09-1[01]/);
    // Os dois recebem a mesma coisa, sem nada que diga quem errou.
    for (const q of ['A', 'B'] as const) expect(visaoPara(e, q, HOJE).casal.uniao).toBe('diferentes');
    dizerCasamento(e, 'A', '09-11', HOJE);
    expect(e.casal.casamento).toBeUndefined();
  });
  it('é uma chance por pessoa: o que foi guardado não muda, nem depois de apagar', () => {
    const e = casal();
    dizerCasamento(e, 'A', '01-01', HOJE);
    dizerCasamento(e, 'A', '01-02', HOJE + DIA);
    expect(e.casal.casamento!.partes.A).toBe('01-01');
    // Quem ainda não respondeu não apaga a data do outro.
    tirarCasamento(e, 'B');
    expect(e.casal.casamento!.partes.A).toBe('01-01');
    tirarCasamento(e, 'A');
    dizerCasamento(e, 'A', '01-02', HOJE + DIA);
    expect(e.casal).toMatchObject({ uniao: 'fim' });
    expect(e.casal.casamento).toBeUndefined();
  });
  it('ao conectar, a pergunta não abre se um dos dois já respondeu nesta conta; depois de aberta, segue', () => {
    const conectar = (respondeu: 'A' | 'B' | null) => {
      const e = casal();
      A.desfazerVinculo(e);
      A.cancelarConvite(e);
      if (respondeu) e.pessoas[respondeu].uniaoRespondida = true;
      A.conectar(e, 'B', A.criarConvite(e, 'A', HOJE), HOJE);
      A.confirmarConexao(e, 'A');
      return e;
    };
    for (const q of ['A', 'B'] as const) expect(conectar(q).casal.uniao).toBe('fim');
    const e = conectar(null);
    expect(e.casal.uniao).toBeUndefined();
    dizerCasamento(e, 'A', '09-10', HOJE);
    for (const q of ['A', 'B'] as const) A.confirmarVinculo(e, q, HOJE);
    expect(e.casal.uniao).toBeUndefined();
    dizerCasamento(e, 'B', '09-10', HOJE);
    expect(e.casal.casamento!.data).toBe('09-10');
    // Desfeito o vínculo, a data sai e fica só a marca de quem respondeu.
    A.desfazerVinculo(e);
    expect(JSON.stringify(e)).not.toContain('09-10');
    expect(e.pessoas.A.uniaoRespondida).toBe(true);
  });
  it('a data sai para os dois, sozinha ou apagada, e com o vínculo', () => {
    const novo = () => { const e = casal(); for (const q of ['A', 'B'] as const) dizerCasamento(e, q, '09-10', HOJE); return e; };
    const e = novo();
    A.limparVencidos(e, new Date(2027, 9, 9).getTime());
    expect(e.casal.casamento).toBeDefined();
    A.limparVencidos(e, new Date(2027, 9, 11).getTime());
    expect(e.casal.casamento).toBeUndefined();
    expect(e.casal.uniao).toBe('cartoes');
    const f = novo();
    tirarCasamento(f, 'B');
    expect(JSON.stringify(f.casal)).not.toContain('09-10');
    const g = novo();
    A.desfazerVinculo(g);
    expect(g.casal.casamento).toBeUndefined();
    const h = casal();
    dizerCasamento(h, 'A', '09-10', HOJE);
    A.limparVencidos(h, HOJE + 31 * DIA);
    expect(h.casal.casamento).toBeUndefined();
    expect(h.casal.uniao).toBe('fim');
  });
  it('com o resultado fora do ar, some para os dois, e um dia inválido é recusado', () => {
    const e = casal();
    for (const x of ['02-30', '13-01', '00-10', '2020-01-01', 5]) expect(() => rodar(e, 'A', 'dizerCasamento', { dia: x }, HOJE)).toThrow();
    for (const q of ['A', 'B'] as const) rodar(e, q, 'dizerCasamento', { dia: '09-10' }, HOJE);
    rodar(e, 'A', 'pausar', { valor: true }, HOJE);
    for (const q of ['A', 'B'] as const) expect(visaoPara(e, q, HOJE).casal.casamento).toBeUndefined();
  });
  it('quem falta responder recebe até dois avisos, e nenhum se disse que não é o caso', () => {
    const e = casal();
    for (const q of ['A', 'B'] as const) { e.pessoas[q].logada = true; e.pessoas[q].avisos.ligados = true; }
    dizerCasamento(e, 'A', '09-10', HOJE);
    const avisos = (q: 'A' | 'B') => { A.atualizarAgenda(e, q, HOJE); return e.pessoas[q].agenda.filter((a) => a.tipo === 'uniao').map((a) => a.em); };
    expect(avisos('A')).toEqual([]);
    expect(avisos('B')).toEqual([new Date(2026, 11, 26, 12).getTime(), new Date(2026, 11, 28, 12).getTime()]);
    e.pessoas.B.avisosFechados = ['bodas-nao'];
    expect(avisos('B')).toEqual([]);
    e.pessoas.B.avisosFechados = [];
    dizerCasamento(e, 'B', '09-10', HOJE);
    expect(avisos('B')).toEqual([]);
  });
  it('vale assim que os dois se conectam, mesmo sem a permissão dos níveis, e nunca antes', () => {
    const e = casal();
    e.casal.ativo = false;
    e.casal.confirmou = { A: true, B: false };
    rodar(e, 'A', 'dizerCasamento', { dia: '09-10' }, HOJE);
    expect(visaoPara(e, 'B', HOJE).casal.casamento?.partes).toEqual({ A: 'guardada' });
    e.casal.conectou.B = false;
    rodar(e, 'B', 'dizerCasamento', { dia: '09-10' }, HOJE);
    expect(e.casal.casamento?.data).toBeUndefined();
    expect(visaoPara(e, 'B', HOJE).casal.casamento).toBeUndefined();
  });
  it('antes de bater, nenhum texto conta qual é a surpresa', () => {
    expect([BODAS.chamada, BODAS.presente, BODAS.falta, BODAS.faltaComo('Teo'), BODAS.como, BODAS.espera, BODAS.antes, BODAS.linha, BODAS.notificacao, BODAS.naoBateu, BODAS.fim, BODAS.certezaComo].join(' ')).not.toMatch(/cart(ão|ões)|bodas|por mês/i);
  });
  it('os textos não cruzam a linha, não prometem prêmio e não falam em rastrear', () => {
    const t = JSON.stringify([BODAS, CARTOES_DO_ANO, ...Array.from({ length: 13 }, (_, n) => [BODAS.abertos(n), BODAS.novo(n), BODAS.cartao(n, 'x')]), BODAS.espera, BODAS.certeza('1º de maio'), BODAS.faltaComo('Teo'), BODAS.bateuEm(porExtenso('09-01'))]);
    expect(conferirLinha(t)).toEqual({ ok: true });
    expect(t).not.toMatch(/prêmio|promoç|sorte|rastre|anônim|agradeç|desculp/i);
    expect(CARTOES_DO_ANO).toHaveLength(CARTOES);
    expect(porExtenso('09-01')).toBe('1º de setembro');
  });
});
