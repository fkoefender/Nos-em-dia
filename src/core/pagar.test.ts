import { describe, expect, it } from 'vitest';
import { DIVIDIDO, FIM, PAGAR, PARA_QUEM, PRESENTE, TROCA } from '../content/pagar';
import * as A from './acoes';
import { assinar, diasDeHistorico, manterPlano, planoDoCasal, precisaAssinar, trocaPara, trocarPlano } from './assinatura';
import { config } from './config';
import { acessoAo } from './gratis';
import { conferirLinha } from './linha';
import { cancelarPresente, chegadaDoPar, comecoDoPresente, darPresente, desistirDaParte, fimDoPresente, maisMeses, parteDe, pagarParte, pararDividido, responderPresente, situacaoDividido, situacaoPresente } from './pagar';
import { rodar } from './comandos';
import { contarParado } from './parado';
import { DIA } from './seguranca';
import type { Estado } from './tipos';
import { visaoPara } from './visao';

const T0 = new Date(2027, 0, 31, 15, 0).getTime();
/** Conectados, com os dias grátis já terminados e sem plano. */
function casal() {
  const e = A.casalDeExemplo(T0 - 60 * DIA);
  e.casal.comecou = T0 - 40 * DIA;
  return e;
}

describe('as formas de pagar', () => {
  it('as duas partes somam o total exato, e o mês curto não pula dia', () => {
    for (const p of config.assinatura.planos) for (const c of ['mes', 'ano'] as const) expect(Math.round(parteDe(p.id, c) * 200)).toBe(Math.round(p[c] * 100));
    expect(new Date(maisMeses(T0, 1)).getDate()).toBe(28);
    expect(new Date(maisMeses(T0, 2)).getDate()).toBe(31);
  });
  it('dividido só abre com as duas partes, e o par não fica sabendo quem pagou', () => {
    const e = casal();
    expect(precisaAssinar(e, T0)).toBe(true);
    pagarParte(e, 'A', 'juntos', 'mes', T0);
    expect(planoDoCasal(e, T0)).toBeNull();
    expect(visaoPara(e, 'B', T0).casal.dividido!.pagou).toEqual({});
    expect(visaoPara(e, 'A', T0).casal.dividido!.pagou).toEqual({ A: T0 });
    // Quem paga depois entra no mesmo plano, mesmo que tenha marcado outro.
    pagarParte(e, 'B', 'completo', 'ano', T0 + DIA);
    expect(planoDoCasal(e, T0 + DIA)).toMatchObject({ plano: 'juntos', ciclo: 'mes', fim: null });
  });
  it('sem a segunda parte no prazo, o valor volta e o plano não abre', () => {
    const e = casal();
    pagarParte(e, 'A', 'juntos', 'mes', T0);
    expect(situacaoDividido(e, T0 + 3 * DIA)).toBe('voltou');
    expect(planoDoCasal(e, T0 + 3 * DIA)).toBeNull();
    pagarParte(e, 'B', 'essencial', 'mes', T0 + 4 * DIA);
    expect(e.casal.dividido!.pagou.A).toBeUndefined();
    desistirDaParte(e, 'B');
    expect(e.casal.dividido).toBeUndefined();
  });
  it('se uma parte para, vale até o fim do mês pago, para os dois', () => {
    const e = casal();
    pagarParte(e, 'A', 'juntos', 'mes', T0);
    pagarParte(e, 'B', 'juntos', 'mes', T0);
    const quando = maisMeses(T0, 1) + DIA;
    pararDividido(e, quando);
    expect(e.casal.dividido!.ate).toBe(maisMeses(T0, 2));
    expect(JSON.stringify(visaoPara(e, 'A', quando).casal.dividido)).toBe(JSON.stringify(visaoPara(e, 'B', quando).casal.dividido));
    expect(planoDoCasal(e, maisMeses(T0, 2) - 1)).not.toBeNull();
    expect(planoDoCasal(e, maisMeses(T0, 2))).toBeNull();
  });
  it('quem convida pode pagar a sua parte antes, e o plano só abre com os dois conectados', () => {
    const e = casal();
    A.desfazerVinculo(e);
    expect(pagarParte(e, 'A', 'juntos', 'mes', T0)).toBe(true);
    expect(e.casal.dividido).toMatchObject({ noConvite: true });
    expect(pagarParte(e, 'B', 'juntos', 'mes', T0)).toBe(false);
    expect(planoDoCasal(e, T0)).toBeNull();
    // Tem 7 dias para o par chegar e completar, e não 3.
    expect(situacaoDividido(e, T0 + 6 * DIA)).toBe('espera');
    expect(situacaoDividido(e, T0 + 8 * DIA)).not.toBe('espera');
    desistirDaParte(e, 'A');
    expect(e.casal.dividido).toBeUndefined();
  });
  it('o presente só conta depois do aceite, e só quem recebe responde', () => {
    const e = casal();
    darPresente(e, 'A', 'essencial', 'mes', T0);
    responderPresente(e, 'A', true, T0);
    expect(situacaoPresente(e, T0)).toBe('enviado');
    expect(planoDoCasal(e, T0)).toBeNull();
    const permissoes = JSON.stringify(e.pessoas.B.permissoes);
    responderPresente(e, 'B', true, T0 + 2 * DIA);
    expect(JSON.stringify(e.pessoas.B.permissoes)).toBe(permissoes);
    expect(comecoDoPresente(e)).toBe(T0 + 2 * DIA);
    expect(planoDoCasal(e, T0 + 2 * DIA)).toMatchObject({ plano: 'essencial', fim: fimDoPresente(e) });
    expect(planoDoCasal(e, fimDoPresente(e)!)).toBeNull();
  });
  it('quem deu pode desistir antes do aceite, e só ele', () => {
    const e = casal();
    darPresente(e, 'A', 'essencial', 'mes', T0);
    cancelarPresente(e, 'B', T0);
    expect(situacaoPresente(e, T0)).toBe('enviado');
    cancelarPresente(e, 'A', T0);
    expect(e.casal.presente).toBeUndefined();
    darPresente(e, 'A', 'essencial', 'mes', T0);
    responderPresente(e, 'B', true, T0);
    cancelarPresente(e, 'A', T0);
    expect(e.casal.presente).toBeDefined();
  });
  it('o par é quem entrou pelo convite e teve o sim de quem convidou', () => {
    const e = casal();
    expect(chegadaDoPar(e, 'A', T0)).toBe('conectados');
    A.desfazerVinculo(e);
    A.cancelarConvite(e);
    expect(chegadaDoPar(e, 'A', T0)).toBe('convidar');
    const codigo = A.criarConvite(e, 'A', T0);
    expect(chegadaDoPar(e, 'A', T0)).toBe('convidado');
    A.conectar(e, 'B', codigo, T0);
    expect(chegadaDoPar(e, 'A', T0)).toBe('confirmar');
    // Antes do sim de quem convidou, o presente não chega a ninguém.
    darPresente(e, 'A', 'essencial', 'mes', T0);
    rodar(e, 'B', 'responderPresente', { valor: true }, T0);
    expect(situacaoPresente(e, T0)).toBe('enviado');
    A.confirmarConexao(e, 'A');
    expect(chegadaDoPar(e, 'A', T0)).toBe('conectados');
    // Aceita sem precisar permitir os níveis.
    expect(e.casal.ativo).toBe(false);
    rodar(e, 'B', 'responderPresente', { valor: true }, T0);
    expect(e.casal.presente!.aceito).toBe(T0);
    expect(e.casal.confirmou).toEqual({ A: false, B: false });
  });
  it('recusado e sem resposta ficam iguais para quem deu', () => {
    const recusou = casal();
    const calou = casal();
    for (const e of [recusou, calou]) darPresente(e, 'A', 'essencial', 'mes', T0);
    responderPresente(recusou, 'B', false, T0 + DIA);
    expect(situacaoPresente(recusou, T0 + 8 * DIA)).toBe('nao_ativado');
    expect(situacaoPresente(calou, T0 + 8 * DIA)).toBe('nao_ativado');
    expect(darPresente(recusou, 'A', 'essencial', 'mes', T0 + 8 * DIA)).toBe(true);
  });
  it('o presente espera o fim dos dias grátis e do plano que já existe', () => {
    const e = casal();
    e.casal.comecou = T0;
    darPresente(e, 'B', 'juntos', 'ano', T0, T0 + 30 * DIA);
    responderPresente(e, 'A', true, T0);
    expect(situacaoPresente(e, T0)).toBe('vai_comecar');
    expect(comecoDoPresente(e)).toBe(T0 + 30 * DIA);
  });
  it('aceito nos dias grátis, o presente abre os temas na hora e só gasta o tempo depois deles', () => {
    const e = casal();
    e.casal.comecou = T0 - DIA;
    expect(acessoAo(e, 'A', 5, T0)).toBe('plano');
    darPresente(e, 'A', 'essencial', 'ano', T0);
    expect(acessoAo(e, 'A', 5, T0)).toBe('plano');
    responderPresente(e, 'B', true, T0);
    for (const q of ['A', 'B'] as const) expect(acessoAo(e, q, 5, T0)).toBe('aberto');
    expect(comecoDoPresente(e)).toBe(T0 + 6 * DIA);
    expect(fimDoPresente(e)).toBe(maisMeses(T0 + 6 * DIA, 12));
    // Nada diminui: o gráfico continua com os dias do começo até eles acabarem.
    expect(diasDeHistorico(e, T0)).toBe(60);
    expect(diasDeHistorico(e, T0 + 6 * DIA)).toBe(15);
  });
  it('aceito antes do primeiro tema dos dois, abre os temas e ainda não tem data para acabar', () => {
    const e = casal();
    Object.assign(e.casal, { comecou: undefined, historico: [], relatorios: [] });
    darPresente(e, 'A', 'juntos', 'mes', T0);
    responderPresente(e, 'B', true, T0);
    expect(situacaoPresente(e, T0)).toBe('valendo');
    expect(planoDoCasal(e, T0 + 90 * DIA)).toMatchObject({ plano: 'juntos', fim: null });
  });
  it('um que assina tudo tira do caminho a divisão que não abriu', () => {
    const e = casal();
    pagarParte(e, 'A', 'juntos', 'mes', T0);
    assinar(e, 'B', 'essencial', 'mes', T0);
    expect(e.casal.dividido).toBeUndefined();
    expect(planoDoCasal(e, T0)!.de).toBe('B');
  });
  it('subir de plano começa na hora em qualquer dia, cobra a diferença dos dias que faltam, e a data não muda', () => {
    const e = casal();
    assinar(e, 'A', 'essencial', 'mes', T0);
    expect(trocaPara(e, 'B', 'juntos', 'mes', T0)).toBeNull();
    expect(trocaPara(e, 'A', 'juntos', 'mes', T0 + 7 * DIA - 1)).toMatchObject({ como: 'proporcional', fim: maisMeses(T0, 1) });
    expect(trocaPara(e, 'A', 'juntos', 'mes', T0)).toMatchObject({ como: 'proporcional', paga: 15 });
    expect(trocarPlano(e, 'A', 'juntos', 'mes', T0 + 2 * DIA)).toBe(true);
    expect(e.pessoas.A.assinatura).toEqual({ plano: 'juntos', ciclo: 'mes', em: T0 });
    expect(trocaPara(e, 'A', 'completo', 'mes', T0 + 8 * DIA)!.como).toBe('proporcional');
  });
  it('no meio do mês, subir custa metade da diferença', () => {
    const e = casal();
    const em = new Date(2027, 3, 1, 12).getTime();
    assinar(e, 'A', 'essencial', 'mes', em);
    expect(trocaPara(e, 'A', 'juntos', 'mes', em + 15 * DIA)).toEqual({ como: 'proporcional', paga: 7.5, fim: maisMeses(em, 1) });
    expect(trocaPara(e, 'A', 'juntos', 'mes', maisMeses(em, 1) + 1)).toMatchObject({ paga: 15 });
  });
  it('ir para o anual cobra o preço inteiro, e o que sobrou vira dias a mais', () => {
    const e = casal();
    assinar(e, 'A', 'essencial', 'mes', T0);
    // R$ 19,90 inteiros valem 39 dias do Essencial anual e 22 do Juntos.
    expect(trocaPara(e, 'A', 'essencial', 'ano', T0)).toEqual({ como: 'inteiro', paga: 190.9, mais: 39, fim: T0 + (365 + 39) * DIA });
    expect(trocarPlano(e, 'A', 'juntos', 'ano', T0)).toBe(true);
    expect(planoDoCasal(e, T0)).toMatchObject({ plano: 'juntos', ciclo: 'ano', fim: T0 + (365 + 22) * DIA });
    // O par faz a mesma conta.
    expect(planoDoCasal(e, T0)!.fim).toBe(T0 + (365 + visaoPara(e, 'B', T0).par.assinatura!.mais!) * DIA);
    // Os dias a mais também valem na próxima troca: nada do que foi pago se perde.
    expect(trocaPara(e, 'A', 'completo', 'ano', T0)).toMatchObject({ paga: 670.9, mais: Math.ceil((334.9 * 387) / 670.9) });
    expect(trocaPara(e, 'A', 'completo', 'ano', T0 + 386 * DIA)).toMatchObject({ mais: 1 });
  });
  it('resultado fora do ar por mais de 7 dias soma os dias ao plano, sem dizer desde quando nem por quê', () => {
    const parar = (e: Estado, de: number, dias: number) => {
      e.casal.pausas.push('A');
      contarParado(e, de);
      contarParado(e, de + DIA);
      expect(JSON.stringify(visaoPara(e, 'B', de + DIA))).not.toContain('paradoDesde');
      e.casal.pausas = [];
      contarParado(e, de + dias * DIA);
      expect(e.casal.paradoDesde).toBeUndefined();
    };
    const mensal = casal();
    assinar(mensal, 'A', 'juntos', 'mes', T0);
    parar(mensal, T0 + 2 * DIA, 7);
    expect(mensal.casal.somou).toBeUndefined();
    expect(trocaPara(mensal, 'A', 'essencial', 'mes', T0 + 10 * DIA)).toEqual({ como: 'depois', em: maisMeses(T0, 1) });
    parar(mensal, T0 + 10 * DIA, 8);
    expect(mensal.casal.somou).toEqual({ dias: 8, em: T0 + 18 * DIA });
    expect(trocaPara(mensal, 'A', 'essencial', 'mes', T0 + 18 * DIA)).toEqual({ como: 'depois', em: maisMeses(T0 + 8 * DIA, 1) });

    const anual = casal();
    assinar(anual, 'A', 'juntos', 'ano', T0);
    parar(anual, T0 + 360 * DIA, 20);
    // O plano terminou no meio da parada: voltam só os 5 dias pagos, contados de agora.
    expect(anual.casal.somou).toMatchObject({ dias: 5 });
    expect(planoDoCasal(anual, T0 + 380 * DIA)!.fim).toBe(T0 + 385 * DIA);

    const dividido = casal();
    pagarParte(dividido, 'A', 'juntos', 'mes', T0);
    pagarParte(dividido, 'B', 'juntos', 'mes', T0);
    pararDividido(dividido, T0 + DIA);
    parar(dividido, T0 + 2 * DIA, 10);
    expect(planoDoCasal(dividido, T0 + 12 * DIA)!.fim).toBe(maisMeses(T0, 1) + 10 * DIA);

    const presente = casal();
    darPresente(presente, 'A', 'juntos', 'mes', T0);
    responderPresente(presente, 'B', true, T0);
    const fim = fimDoPresente(presente)!;
    parar(presente, T0 + DIA, 9);
    expect(fimDoPresente(presente)).toBe(fim + 9 * DIA);

    const semPlano = casal();
    parar(semPlano, T0, 30);
    expect(semPlano.casal.somou).toBeUndefined();
  });
  it('descer de plano espera o mês pago acabar, não devolve nada e pode ser desfeito', () => {
    const e = casal();
    assinar(e, 'A', 'completo', 'mes', T0);
    const fim = maisMeses(T0, 1);
    expect(trocarPlano(e, 'A', 'essencial', 'mes', T0 + DIA)).toBe(true);
    expect(planoDoCasal(e, fim - 1)!.plano).toBe('completo');
    expect(planoDoCasal(e, fim)).toMatchObject({ plano: 'essencial', em: fim, de: 'A' });
    // O celular do par faz a mesma conta.
    expect(visaoPara(e, 'B', T0 + DIA).par.assinatura!.depois).toEqual({ plano: 'essencial', em: fim });
    manterPlano(e, 'A');
    expect(planoDoCasal(e, fim)!.plano).toBe('completo');
    const anual = casal();
    assinar(anual, 'A', 'juntos', 'ano', T0);
    expect(trocaPara(anual, 'A', 'essencial', 'ano', T0)!.como).toBe('espera');
    expect(trocarPlano(anual, 'A', 'essencial', 'ano', T0)).toBe(false);
  });
  it('os textos não cruzam a linha, não dizem metade do preço e não expõem o par', () => {
    const t = (x: unknown): string[] => (typeof x === 'string' ? [x] : typeof x === 'function' ? [x('Juntos', 'um mês', 'R$ 10,00') as string] : Object.values(x as object).flatMap(t));
    const todos = t([PAGAR, TROCA, DIVIDIDO, PRESENTE, PARA_QUEM, FIM]);
    expect(todos.filter((x) => !conferirLinha(x).ok)).toEqual([]);
    expect(todos.filter((x) => /metade|50%|por apenas|só hoje|não pagou|recusou|falta pagar/i.test(x))).toEqual([]);
  });
});
