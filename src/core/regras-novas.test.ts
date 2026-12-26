import { describe, expect, it } from 'vitest';
import PERGUNTAS from '../content/perguntasRetrato.json';
import { GRUPOS } from '../content/grupos';
import { RODADAS } from '../content/quem';
import { ACEITE_CURTO, VERSAO_ACEITE, VERSAO_CURTA } from '../content/textos';
import * as A from './acoes';
import { assinar, gratisAcabou, limitesJuntos, planoAcabou, planoDoCasal, trocarPlano } from './assinatura';
import { fimDoGratis } from './casal';
import { config } from './config';
import { conferirLinha } from './linha';
import { primeiroDia } from './meusDados';
import { conversaSobreAvisos, inicioDoDia } from './momentos';
import { maisMeses } from './pagar';
import { perguntaDoCasal, perguntaParaVoce, sortearOrdem } from './perguntasRetrato';
import { daSemana } from './relatorio';
import { DIA } from './seguranca';
import { usoDe } from './uso';
import type { Estado, Quem } from './tipos';
import { aplicarVisao, minhasParaEnviar, visaoPara } from './visao';

const T0 = new Date(2027, 0, 13, 15, 0).getTime();
const depois = (dias = 30) => { const e = A.casalDeExemplo(T0); e.casal.comecou = T0 - dias * DIA; return e; };
/** O celular de `q`: o que é da própria pessoa e o que o servidor manda. */
const celularDe = (e: Estado, q: Quem, agora: number) => { const c = structuredClone(e); c.ativa = q; aplicarVisao(c, structuredClone(visaoPara(e, q, agora))); return c; };
const semanas = (n: number) => Array.from({ length: n }, (_, i) => T0 + i * 7 * DIA);

describe('a pergunta da semana no Retrato', () => {
  it('não repete em 24 semanas, em nenhum tema e em nenhuma ordem', () => {
    for (let k = 0; k < 20; k++) {
      const p = { ...A.novaPessoa(), ordemPerguntas: sortearOrdem() };
      for (const g of GRUPOS) expect(new Set(semanas(24).map((t) => perguntaParaVoce(p, g.id, t))).size).toBe(24);
    }
  });
  it('com sinal de risco, só sai o que puxa para perto do par, e as gerais aparecem para todo mundo', () => {
    const p = { ...A.novaPessoa(), ordemPerguntas: sortearOrdem() };
    const risco = { ...p, checagemPendente: true };
    for (const g of GRUPOS) {
      const [sem, com] = [p, risco].map((x) => semanas(24).map((t) => perguntaParaVoce(x, g.id, t)));
      expect(sem.filter((x) => PERGUNTAS.calma.includes(x))).toHaveLength(12);
      com.forEach((x, i) => expect(x === sem[i] ? PERGUNTAS.calma.includes(x) || PERGUNTAS.neutras.includes(x) : PERGUNTAS.calma.includes(x)).toBe(true));
    }
  });
  it('a dos dois troca toda semana, e a da vida íntima não aparece', () => {
    expect(new Set(semanas(12).map((t) => perguntaDoCasal(3, t))).size).toBe(12);
    expect(perguntaDoCasal(9, T0)).toBeUndefined();
  });
  it('a ordem de cada um não sai do aparelho', () => {
    const e = depois();
    A.completar(e);
    expect(e.pessoas.A.ordemPerguntas).toHaveLength(24);
    expect(JSON.stringify([minhasParaEnviar(e.pessoas.A), visaoPara(e, 'B', T0)])).not.toContain('ordemPerguntas');
  });
});

describe('o que cada plano abre', () => {
  it('as rodadas do jogo crescem por mês, e há para um ano no plano maior', () => {
    expect(RODADAS).toHaveLength(60);
    expect(RODADAS.flatMap((r) => r.cartas).every((c) => conferirLinha(c).ok)).toBe(true);
    for (const x of config.assinatura.planos) {
      const e = depois();
      assinar(e, 'A', x.id, 'ano', T0);
      expect(limitesJuntos(e, T0).jogo).toBe(x.jogo);
      expect(limitesJuntos(e, maisMeses(T0, 3)).jogo).toBe(x.jogo + 3 * x.jogoPorMes);
      expect(limitesJuntos(e, maisMeses(T0, 11)).jogo).toBeLessThanOrEqual(RODADAS.length);
    }
  });
  it('quando o anual acaba, os dois veem o mesmo aviso por alguns dias', () => {
    const e = depois();
    assinar(e, 'A', 'juntos', 'ano', T0);
    const fim = T0 + 365 * DIA;
    expect(planoAcabou(e, fim - 1)).toBeNull();
    expect(planoAcabou(e, fim + DIA)).toEqual({ plano: 'juntos', fim });
    expect(planoAcabou(e, fim + 40 * DIA)).toBeNull();
  });
  it('pago nos dias grátis ou trocado depois, o plano começa no mesmo dia e traz as mesmas rodadas nos dois celulares', () => {
    const e = depois(3);
    assinar(e, 'A', 'juntos', 'mes', T0);
    const fim = fimDoGratis(e)!;
    const iguais = (t: number) => { const c = celularDe(e, 'B', t); expect([planoDoCasal(c, t)?.plano, limitesJuntos(c, t)]).toEqual([planoDoCasal(e, t)?.plano, limitesJuntos(e, t)]); };
    expect(planoDoCasal(celularDe(e, 'B', T0), T0)).toBeNull();
    for (const t of [T0, fim - 1, fim, maisMeses(fim, 3)]) iguais(t);
    expect(trocarPlano(e, 'A', 'completo', 'ano', maisMeses(fim, 4))).toBe(true);
    for (const t of [maisMeses(fim, 4) + 1, maisMeses(fim, 6)]) iguais(t);
  });
  it('quando os dias grátis acabam sem plano, os dois são avisados por alguns dias, e com o resultado fora do ar ninguém', () => {
    const e = depois(0);
    const fim = fimDoGratis(e)!;
    expect(gratisAcabou(e, fim - 1)).toBeNull();
    for (const q of ['A', 'B'] as const) expect(gratisAcabou(celularDe(e, q, fim + DIA), fim + DIA)).toBe(fim);
    expect(gratisAcabou(e, fim + 40 * DIA)).toBeNull();
    const pago = structuredClone(e);
    assinar(pago, 'B', 'essencial', 'mes', fim + DIA);
    expect(gratisAcabou(pago, fim + 2 * DIA)).toBeNull();
    A.alternarPausa(e, 'B');
    for (const q of ['A', 'B'] as const) expect(gratisAcabou(celularDe(e, q, fim + DIA), fim + DIA)).toBeNull();
  });
});

describe('avisos, rodízio e datas', () => {
  it('"Quer receber menos notificações?" espera 22 dias para voltar', () => {
    const p = A.novaPessoa();
    p.avisos.ligados = p.permissoes.momentos = true;
    p.momentos = [0, 1, 2].map((i) => ({ em: T0 - i * DIA, valor: 'sem_resposta' as const, origem: 'notificacao' as const }));
    expect(conversaSobreAvisos(p, T0)).toBe('menos');
    p.avisos.perguntouMenos = T0;
    expect(conversaSobreAvisos(p, T0 + 21 * DIA)).toBeNull();
    expect(conversaSobreAvisos(p, T0 + 22 * DIA)).toBe('menos');
  });
  it('as respostas de antes giram entre todas, sem pular nenhuma', () => {
    const l = ['a', 'b', 'c', 'd', 'e'];
    expect(new Set(semanas(5).map((t) => daSemana(l, 1, t)[0])).size).toBe(5);
    expect(daSemana(['a'], 1, T0)).toEqual(['a']);
  });
  it('o PDF começa no primeiro dia de uso', () => {
    const e = A.estadoInicial();
    A.entrar(e, 'A', { estatisticas: false, percurso: false }, T0);
    expect(primeiroDia(e, 'A', T0 + 9 * DIA)).toBe(inicioDoDia(T0));
  });
});

describe('os aceites curtos', () => {
  it('guardam as duas versões e não cruzam a linha', () => {
    const e = A.estadoInicial();
    A.entrar(e, 'A', { estatisticas: true, percurso: true }, T0);
    const versao = (t: string) => e.aceites.find((x) => x.texto === t)?.versao;
    expect([versao('resultado'), versao('percurso')]).toEqual([VERSAO_ACEITE, VERSAO_CURTA]);
    expect(VERSAO_CURTA.length).toBeLessThanOrEqual(20);
    expect(conferirLinha(ACEITE_CURTO.percurso).ok).toBe(true);
  });
});
