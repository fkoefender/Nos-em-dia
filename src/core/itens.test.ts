import { describe, expect, it } from 'vitest';
import { GRADE, GRUPOS_DE_ITENS, ITENS, LISTA } from '../content/itens';
import { GRUPOS } from '../content/grupos';
import * as A from './acoes';
import { assinar, diasDoPlano, limitesJuntos } from './assinatura';
import { diasGratis } from './casal';
import { config } from './config';
import { colunas, marcadosEm, noGratisFica, planosDoItem, precisaDoPar, primeiroOsMeus, quandoAparece, TODOS_OS_ITENS, valorDoItem } from './itens';
import { comecarConversa, encerrarConversa, podeConversar, podeRelatorio } from './conversas';
import { acessoAo, escolherTemas, paraEscolher } from './gratis';
import { diasDaPergunta } from './juntos';
import { conferirLinha } from './linha';
import { meusDados } from './meusDados';
import { datasParaComparar } from './relatorio';
import { retrospectiva } from './retrospectiva';
import { DIA } from './seguranca';
import type { ItemId } from './tipos';
import { minhasParaEnviar } from './visao';

describe('a configuração inicial e a grade dos planos', () => {
  it('a lista tem todos os itens, uma vez cada', () => {
    expect([...TODOS_OS_ITENS].sort()).toEqual((Object.keys(ITENS) as ItemId[]).sort());
  });
  it('os textos respeitam a linha, não apressam e não ligam segurança a plano', () => {
    const textos = JSON.stringify([ITENS, GRUPOS_DE_ITENS, LISTA, GRADE, GRADE.livre(7), GRADE.comeco(7), GRADE.comecoComo(7), GRADE.em.comeco(7), GRADE.em.plano(['Juntos', 'Completo']), GRADE.tem('Juntos')]).match(/"[^"]+"/g)!;
    for (const t of textos) {
      expect(conferirLinha(t), t).toEqual({ ok: true });
      expect(t).not.toMatch(/segurança|risco|ajuda|aproveite|só hoje|últim[ao] chance|recomend|minuto|\bperde/i);
    }
  });
  it('o número de cada plano vem da configuração', () => {
    const [e, j, c] = config.assinatura.planos;
    expect(colunas()).toEqual(['gratis', e.id, j.id, c.id]);
    expect(colunas().map((x) => valorDoItem('jogo', x, 7))).toEqual([`${config.assinatura.semPlano.jogo} rodadas`, ...[e, j, c].map((x) => `${x.jogo} rodadas, mais ${x.jogoPorMes} por mês`)]);
    expect(colunas().map((x) => valorDoItem('combinam', x, 7))).toEqual([false, false, true, true]);
    expect(colunas().map((x) => valorDoItem('retro', x, 7))).toEqual([false, false, false, 'Depois de 3 meses']);
    expect(colunas().map((x) => valorDoItem('combinados', x, 7))).toEqual(Array(4).fill('Sem limite'));
  });
  it('diz de que plano é cada item', () => {
    expect(TODOS_OS_ITENS.filter((x) => noGratisFica(x) === 'plano')).toEqual(['combinam', 'retro']);
    expect(TODOS_OS_ITENS.filter((x) => noGratisFica(x) === 'comeco')).toEqual(['retrato', 'conversa', 'trio', 'datas']);
    expect(GRADE.em.plano(planosDoItem('combinam'))).toBe('Só nos planos Juntos e Completo');
    expect(GRADE.em.plano(planosDoItem('retro'))).toBe('Só no plano Completo');
  });
  it('o que a pessoa marcou muda a ordem para ela, aparece em Meus dados e some ao apagar tudo', () => {
    const e = A.estadoInicial();
    e.pessoas.A.quero = ['olhar', 'combinados'];
    expect(marcadosEm(e.pessoas.A.quero)).toEqual(['combinados', 'olhar']);
    expect(primeiroOsMeus(['combinados', 'jogo', 'olhar'], ['olhar'])).toEqual(['olhar', 'combinados', 'jogo']);
    expect(primeiroOsMeus(['combinados', 'jogo'], undefined)).toEqual(['combinados', 'jogo']);
    expect(JSON.stringify(meusDados(e, 'A', 1, { tudo: true }))).toContain(ITENS.olhar.nome);
    A.apagarTudo(e, 'A');
    expect(e.pessoas.A.quero).toBeUndefined();
  });
  it('o que a pessoa marcou não vai para o par', () => {
    const e = A.estadoInicial();
    e.pessoas.A.quero = ['olhar'];
    expect(JSON.stringify(minhasParaEnviar(e.pessoas.A))).not.toContain('quero');
  });

  it('toda quantidade da grade é a que o app aplica de verdade', () => {
    const T0 = new Date(2027, 0, 13, 9, 0).getTime();
    const HORAS = (config.assinatura.intervaloHoras + 1) * 3_600_000;
    for (const c of colunas()) {
      const e = A.casalDeExemplo(T0);
      const v = (x: ItemId) => valorDoItem(x, c, diasGratis(e));
      const n = (x: ItemId) => +String(v(x)).match(/\d+/)![0];
      // Com plano, a conta é a de depois dos dias grátis: durante eles, vale o que for maior.
      if (c !== 'gratis') { e.casal.comecou = T0 - 30 * DIA; assinar(e, 'A', c, 'mes', T0); for (const q of ['A', 'B'] as const) escolherTemas(e, q, paraEscolher(e, q, T0).map((g) => g.id).slice(q === 'A' ? 0 : 2, q === 'A' ? 2 : 4), T0); }
      e.pessoas.A.uso = []; e.casal.conversas = [];
      // Conversas seguidas, com o intervalo entre elas, até o app dizer que acabou.
      const seguidas = (tipo: 'separada' | 'aTres') => { let k = 0; while (k < 40 && podeConversar(e, 'A', tipo, T0 + k * HORAS).pode) { const id = `${tipo}${k}`; comecarConversa(e, 'A', tipo, id, T0 + k * HORAS); encerrarConversa(e, 'A', tipo, id, 'completa', T0 + k * HORAS + 1); k++; } return k; };
      expect(seguidas('separada'), `conversa ${c}`).toBe(n('conversa'));
      expect(seguidas('aTres'), `trio ${c}`).toBe(n('trio'));
      expect(limitesJuntos(e, T0).jogo, `jogo ${c}`).toBe(n('jogo'));
      expect(diasDaPergunta(e, T0), `pergunta ${c}`).toHaveLength(n('pergunta'));
      expect(limitesJuntos(e, T0).combinam, `combinam ${c}`).toBe(v('combinam'));
      expect(diasDoPlano(e, T0), `historia ${c}`).toBe(v('historia') === 'Desde o começo' ? null : n('historia'));
      expect(GRUPOS.filter((g) => ['aberto', 'escolher'].includes(acessoAo(e, 'A', g.id, T0))), `temas ${c}`).toHaveLength(n('temas'));
      // Os retratos: um da semana e os extras do mês, pedidos no mesmo dia.
      let k = 0; e.casal.relatorios = c === 'gratis' ? [T0 - DIA] : [];
      if (c !== 'gratis') { e.casal.relatorios = [T0 - 40 * DIA]; while (k < 40 && podeRelatorio(e, T0 + k * 60_000).pode) { e.casal.relatorios.push(T0 + k * 60_000); k++; } expect(k, `retrato ${c}`).toBe(1 + (config.assinatura.planos.find((p) => p.id === c)!.relatoriosExtras)); }
      else expect(podeRelatorio(e, T0).pode).toBe(true);
      // A retrospectiva, com 3 meses de casal.
      e.casal.desde = T0 - config.retrospectiva.diasMinimos * DIA;
      expect(!!retrospectiva(e, T0), `retro ${c}`).toBe(v('retro') !== false);
    }
    // No Grátis, depois dos primeiros dias, o gráfico encurta, e as conversas e os retratos pedem um plano.
    const e = A.casalDeExemplo(T0);
    const depois = T0 + 20 * DIA;
    expect(valorDoItem('historia', 'gratis', 7)).toContain(`depois ${diasDoPlano(e, depois)}`);
    expect([podeConversar(e, 'A', 'separada', depois).pode, podeConversar(e, 'A', 'aTres', depois).pode, podeRelatorio(e, depois).pode]).toEqual([false, false, false]);
    expect(datasParaComparar(e, depois)).toEqual([]);
  });
  it('diz quando cada item marcado aparece, sem contar nada quando o resultado está fora do ar', () => {
    const T0 = new Date(2027, 0, 13, 9, 0).getTime();
    const so = A.estadoInicial();
    for (const x of TODOS_OS_ITENS) {
      const falta = { conversa: 'tema', retrato: 'nivel', trio: 'nivel', historia: 'nivel', datas: 'nivel', combinam: 'plano', retro: 'plano' }[x as string];
      expect(quandoAparece(so, 'A', x, T0), x).toBe(falta ?? (precisaDoPar(x) ? 'par' : 'ja'));
    }
    const e = A.casalDeExemplo(T0);
    expect(TODOS_OS_ITENS.filter((x) => quandoAparece(e, 'A', x, T0) === 'plano')).toEqual(['combinam', 'retro']);
    expect(TODOS_OS_ITENS.filter((x) => quandoAparece(e, 'A', x, T0 + 20 * DIA) === 'plano')).toEqual(['retrato', 'conversa', 'trio', 'datas', 'combinam', 'retro']);
    e.casal.comecou = T0 - 30 * DIA;
    assinar(e, 'A', 'completo', 'mes', T0);
    expect(quandoAparece(e, 'A', 'retro', T0)).toBe('meses');
    e.casal.indisponivel = true;
    for (const x of TODOS_OS_ITENS) if (precisaDoPar(x)) expect(quandoAparece(e, 'A', x, T0), x).toBeUndefined();
  });
});
