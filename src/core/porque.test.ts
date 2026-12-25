import { afterEach, describe, expect, it } from 'vitest';
import lua from '../../scripts/casal-13-semanas.json';
import { GRUPOS } from '../content/grupos';
import { PASSINHO } from '../content/juntos';
import * as A from './acoes';
import { medidasDe, visaoDoGrupo } from './casal';
import { aplicarConfig, config, CONFIG_PADRAO } from './config';
import { abrirPassinho, desceu } from './descobertas';
import { distancia, nota, pontos } from './niveis';
import { porqueDoNivel } from './porque';
import { DIA } from './seguranca';
import type { Estado } from './tipos';
import { minhasParaEnviar } from './visao';

const T0 = Date.UTC(2026, 0, 10, 12);
const casal = () => {
  const e = A.estadoInicial();
  for (const q of ['A', 'B'] as const) {
    A.entrar(e, q, { estatisticas: false, percurso: false }, T0);
    A.salvarChecagem(e, q, [], T0);
  }
  for (const q of ['A', 'B'] as const) A.confirmarVinculo(e, q, T0);
  return e;
};
const osDois = (e: Estado, perfil: A.Perfil, em: number) => (['A', 'B'] as const).forEach((q) => A.preencherExemplo(e, q, 2, perfil, em));
const porque = (e: Estado, q: 'A' | 'B' = 'A', g = 2) => porqueDoNivel(e, q, g, visaoDoGrupo(e, g, T0 + 90 * DIA));

afterEach(() => aplicarConfig({ cortes: { ...CONFIG_PADRAO.cortes } }));

describe('o número que explica o nível', () => {
  it('mostra a faixa da regra, igual para os dois e sem o número de ninguém', () => {
    for (const perfil of ['alinhados', 'desalinhados'] as const) {
      const e = casal();
      osDois(e, perfil, T0);
      expect(porque(e, 'A')).toEqual(porque(e, 'B'));
    }
    const e = casal();
    osDois(e, 'alinhados', T0);
    expect(porque(e)).toMatchObject({ liga: 'e', perto: { numero: '65% ou mais', de: 65, ate: 100 }, diferenca: { numero: 'até 30%', de: 0, ate: 30 } });
    const f = casal();
    osDois(f, 'desalinhados', T0);
    expect(porque(f)).toMatchObject({ liga: 'ou', perto: { numero: 'menos de 40%' }, diferenca: { numero: '45% ou mais' } });
  });
  it('acompanha os cortes da configuração', () => {
    aplicarConfig({ cortes: { alto: 60 } });
    const e = casal();
    osDois(e, 'alinhados', T0);
    expect(porque(e)!.perto.numero).toBe('60% ou mais');
  });
  it('no meio do caminho, diz o que falta e por que o nome é Desalinhando', () => {
    const e = casal();
    osDois(e, 'alinhados', T0);
    osDois(e, 'desalinhando', T0 + DIA);
    expect(porque(e)).toMatchObject({ falta: { perto: 65, diferenca: 30, queda: 15 }, desceu: true, subiu: false });
  });
  it('em Carinho e intimidade, não há número nem ideia', () => {
    const e = structuredClone(lua.estado) as unknown as Estado;
    expect(visaoDoGrupo(e, 9, lua.em).situacao).toBe('nivel');
    expect(porqueDoNivel(e, 'A', 9, visaoDoGrupo(e, 9, lua.em))).toBeNull();
    expect(PASSINHO.ideias[9]).toBeUndefined();
  });
  it('sem nível ou com o resultado suspenso, não há número', () => {
    const e = casal();
    expect(porque(e)).toBeNull();
    osDois(e, 'alinhados', T0);
    e.pessoas.B.checagens = [{ em: T0, risco: true }];
    expect(porque(e)).toBeNull();
  });
  it('em Lua e Teo, as respostas dos dois cabem mesmo na faixa mostrada', () => {
    const e = structuredClone(lua.estado) as unknown as Estado;
    let vistos = 0;
    for (const g of GRUPOS) {
      const x = porqueDoNivel(e, 'A', g.id, visaoDoGrupo(e, g.id, lua.em));
      if (!x || (['A', 'B'] as const).some((q) => e.pessoas[q].grupos[g.id].rodadas.at(-1)!.lado)) continue;
      const [a, b] = (['A', 'B'] as const).map((q) => pontos(e.pessoas[q].grupos[g.id].rodadas.filter((r) => r.fim).at(-1)!));
      const perto = [nota(a), nota(b)].every((n) => n >= x.perto.de - 1e-6 && n <= x.perto.ate);
      const diferenca = distancia(a, b) >= x.diferenca.de && distancia(a, b) <= x.diferenca.ate + 1e-6;
      expect([g.nome, perto && diferenca]).toEqual([g.nome, true]);
      vistos++;
    }
    expect(vistos).toBeGreaterThan(9);
  });
});

describe('a ideia leve quando o tema desce', () => {
  it('só aparece em queda dos dois refazendo o tema', () => {
    const e = casal();
    osDois(e, 'alinhados', T0);
    expect(desceu(medidasDe(e, 2))).toBe(false);
    osDois(e, 'desalinhando', T0 + DIA);
    expect(desceu(medidasDe(e, 2))).toBe(true);
    osDois(e, 'alinhados', T0 + 2 * DIA);
    expect(desceu(medidasDe(e, 2))).toBe(false);
  });
  it('a primeira é a mesma para os dois, a outra vem no toque, e nada sai do aparelho', () => {
    const e = casal();
    for (const q of ['A', 'B'] as const) abrirPassinho(e.pessoas[q], 2, T0);
    const antes = e.pessoas.A.passinhos![2].i;
    expect(e.pessoas.B.passinhos![2].i).toBe(antes);
    abrirPassinho(e.pessoas.A, 2, T0);
    expect(e.pessoas.A.passinhos![2].i).toBe(1 - antes);
    expect(JSON.stringify(minhasParaEnviar(e.pessoas.A))).not.toContain('passinhos');
    expect(config.cortes.alto).toBe(65);
  });
  it('todo tema, menos o opcional, tem duas ideias, e nenhuma fala de dinheiro em conta, senha, celular do outro ou toque', () => {
    expect(GRUPOS.map((g) => PASSINHO.ideias[g.id]?.length)).toEqual(GRUPOS.map((g) => (g.opcional ? undefined : 2)));
    expect(Object.values(PASSINHO.ideias).flat().filter((t) => !/^Vale /.test(t) || /\bsenha|conta do banco|extrato|abraç|beij|toque|carícia|precisa mudar|tem que/i.test(t))).toEqual([]);
  });
});
