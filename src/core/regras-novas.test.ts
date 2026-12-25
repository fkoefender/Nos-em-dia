import { describe, expect, it } from 'vitest';
import PERGUNTAS from '../content/perguntasRetrato.json';
import { GRUPOS } from '../content/grupos';
import { RODADAS } from '../content/quem';
import { ACEITE_CURTO, VERSAO_ACEITE, VERSAO_CURTA } from '../content/textos';
import * as A from './acoes';
import { assinar, limitesJuntos, planoAcabou } from './assinatura';
import { config } from './config';
import { comecarConversa, contarFala, falasQueRestam } from './conversas';
import { conferirLinha } from './linha';
import { primeiroDia } from './meusDados';
import { conversaSobreAvisos, inicioDoDia } from './momentos';
import { maisMeses } from './pagar';
import { perguntaDoCasal, perguntaParaVoce, sortearOrdem } from './perguntasRetrato';
import { daSemana } from './relatorio';
import { DIA } from './seguranca';
import { usoDe } from './uso';
import { minhasParaEnviar, visaoPara } from './visao';

const T0 = new Date(2027, 0, 13, 15, 0).getTime();
const depois = (dias = 30) => { const e = A.casalDeExemplo(T0); e.casal.comecou = T0 - dias * DIA; return e; };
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
  it('uma conversa cabe em mais de um tema, até as falas acabarem', () => {
    const e = depois();
    assinar(e, 'A', 'essencial', 'mes', T0);
    comecarConversa(e, 'A', 'separada', 'c1', T0);
    const c = e.pessoas.A.uso!.at(-1)!;
    for (let i = 0; i < config.conversas.falasMaximo; i++) contarFala(e, 'A', 'separada', 'c1');
    expect(falasQueRestam(c)).toBe(0);
    expect(usoDe(e, 'A', T0 + DIA).find((x) => x.qual === 'separada')).toMatchObject({ usou: 1, total: 2, acabou: false });
  });
  it('quando o anual acaba, os dois veem o mesmo aviso por alguns dias', () => {
    const e = depois();
    assinar(e, 'A', 'juntos', 'ano', T0);
    const fim = T0 + 365 * DIA;
    expect(planoAcabou(e, fim - 1)).toBeNull();
    expect(planoAcabou(e, fim + DIA)).toEqual({ plano: 'juntos', fim });
    expect(planoAcabou(e, fim + 40 * DIA)).toBeNull();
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
    expect([ACEITE_CURTO.percurso, ACEITE_CURTO.ia(config.ia)].every((t) => conferirLinha(t).ok)).toBe(true);
  });
});
