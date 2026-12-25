import { describe, expect, it } from 'vitest';
import { DIVIDIDO, PAGAR, PRESENTE } from '../content/pagar';
import * as A from './acoes';
import { assinar, planoDoCasal, precisaAssinar } from './assinatura';
import { config } from './config';
import { conferirLinha } from './linha';
import { comecoDoPresente, darPresente, desistirDaParte, fimDoPresente, maisMeses, parteDe, pagarParte, pararDividido, responderPresente, situacaoDividido, situacaoPresente } from './pagar';
import { DIA } from './seguranca';
import { visaoPara } from './visao';

const T0 = new Date(2027, 0, 31, 15, 0).getTime();
/** Conectados, com os dias grátis já terminados e sem plano. */
function casal() {
  const e = A.casalDeExemplo(T0 - 60 * DIA);
  e.casal.relatorios = [T0 - 40 * DIA];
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
  it('quem não está conectado não divide', () => {
    const e = casal();
    A.desfazerVinculo(e);
    expect(pagarParte(e, 'A', 'juntos', 'mes', T0)).toBe(false);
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
    e.casal.relatorios = [T0];
    darPresente(e, 'B', 'juntos', 'ano', T0, T0 + 30 * DIA);
    responderPresente(e, 'A', true, T0);
    expect(situacaoPresente(e, T0)).toBe('vai_comecar');
    expect(comecoDoPresente(e)).toBe(T0 + 30 * DIA);
  });
  it('um que assina tudo tira do caminho a divisão que não abriu', () => {
    const e = casal();
    pagarParte(e, 'A', 'juntos', 'mes', T0);
    assinar(e, 'B', 'essencial', 'mes', T0);
    expect(e.casal.dividido).toBeUndefined();
    expect(planoDoCasal(e, T0)!.de).toBe('B');
  });
  it('os textos não cruzam a linha, não dizem metade do preço e não expõem o par', () => {
    const t = (x: unknown): string[] => (typeof x === 'string' ? [x] : typeof x === 'function' ? [x('Juntos', 'um mês') as string] : Object.values(x as object).flatMap(t));
    const todos = t([PAGAR, DIVIDIDO, PRESENTE]);
    expect(todos.filter((x) => !conferirLinha(x).ok)).toEqual([]);
    expect(todos.filter((x) => /metade|50%|por apenas|só hoje|não pagou|recusou|falta pagar/i.test(x))).toEqual([]);
  });
});
