import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { atualizacaoPara, medidasDe, visaoDoGrupo } from './casal';
import { abrirSurpresa, seguidasEmAlinhados, temSurpresa } from './descobertas';
import { diasDesde, haDias, tomDosDias } from './dias';
import { DIA } from './seguranca';
import type { Estado } from './tipos';
import { minhasParaEnviar } from './visao';

const T0 = new Date(2026, 0, 5, 22).getTime();
const casal = (): Estado => {
  const e = A.casalDeExemplo(T0);
  Object.assign(e.casal, { historico: [], niveis: {}, relatorios: [] });
  for (const q of ['A', 'B'] as const) e.pessoas[q].grupos = {};
  return e;
};
const osDois = (e: Estado, perfil: A.Perfil, em: number) => (['A', 'B'] as const).forEach((q) => A.preencherExemplo(e, q, 2, perfil, em));

describe('há quantos dias o tema não é atualizado', () => {
  it('conta dias de calendário e muda de cor depois de 7, 9 e 12', () => {
    expect(diasDesde(T0, T0 + 3 * 3_600_000)).toBe(1);
    expect([0, 1, 2].map(haDias)).toEqual(['hoje', 'ontem', 'há 2 dias']);
    expect([7, 8, 9, 10, 12, 13].map(tomDosDias)).toEqual([undefined, 'amarelo', 'amarelo', 'laranja', 'laranja', 'vermelho']);
  });
  it('quem já respondeu de novo vê a própria resposta, e o par segue vendo a medição', () => {
    const e = casal();
    osDois(e, 'alinhados', T0);
    const agora = T0 + 14 * DIA;
    const ver = (q: 'A' | 'B', em = agora) => atualizacaoPara(e, q, 2, visaoDoGrupo(e, 2, em), em);
    expect(ver('A')).toMatchObject({ texto: 'Atualizado há 14 dias', tom: 'vermelho' });
    A.preencherExemplo(e, 'A', 2, 'alinhados', agora);
    expect(ver('A')).toEqual({ texto: 'Você respondeu hoje', em: agora, tom: undefined, medido: false });
    expect(ver('B')).toMatchObject({ texto: 'Atualizado há 14 dias', tom: 'vermelho' });
    A.preencherExemplo(e, 'B', 2, 'alinhados', agora + DIA);
    expect(ver('A', agora + DIA)).toEqual({ texto: 'Atualizado hoje', em: agora + DIA, tom: undefined, medido: true });
  });
  it('quem respondeu há muito tempo vê a data das próprias respostas, mesmo com um retrato novo do casal', () => {
    const e = casal();
    osDois(e, 'alinhados', T0);
    A.preencherExemplo(e, 'B', 2, 'alinhados', T0 + DIA);
    const agora = T0 + 120 * DIA;
    A.preencherExemplo(e, 'A', 2, 'alinhados', agora);
    const ver = (q: 'A' | 'B', em = agora) => atualizacaoPara(e, q, 2, visaoDoGrupo(e, 2, em), em);
    expect(e.casal.niveis[2]?.em).toBe(agora);
    expect(ver('A')).toEqual({ texto: 'Atualizado hoje', em: agora, tom: undefined, medido: true });
    expect(ver('B')).toEqual({ texto: 'Você respondeu há 119 dias', em: T0 + DIA, tom: 'vermelho', medido: false });
    // Depois de responder, a cobrança some, e nada conta que agora falta o outro.
    A.preencherExemplo(e, 'B', 2, 'alinhados', agora + DIA);
    expect(ver('B', agora + DIA)).toMatchObject({ texto: 'Você respondeu hoje', tom: undefined });
  });
  it('sem medição do casal ou com o resultado suspenso, não há prazo nem cor', () => {
    const e = casal();
    const ver = () => atualizacaoPara(e, 'A', 2, visaoDoGrupo(e, 2, T0 + 20 * DIA), T0 + 20 * DIA);
    A.preencherExemplo(e, 'A', 2, 'alinhados', T0);
    expect(ver()).toBeUndefined();
    A.preencherExemplo(e, 'B', 2, 'alinhados', T0);
    expect(ver()?.tom).toBe('vermelho');
    e.pessoas.B.checagens = [{ em: T0, risco: true }];
    expect(ver()).toBeUndefined();
  });
});

describe('recompensa do tema Alinhado', () => {
  it('conta só as medições seguidas em Alinhados', () => {
    const e = casal();
    const contar = () => seguidasEmAlinhados(medidasDe(e, 2));
    osDois(e, 'desalinhados', T0);
    expect(contar()).toEqual({ vezes: 0, desde: undefined, chegou: false });
    osDois(e, 'alinhados', T0 + DIA);
    osDois(e, 'alinhados', T0 + 8 * DIA);
    expect(contar()).toEqual({ vezes: 2, desde: T0 + DIA, chegou: true });
  });
  it('a festa falta por sorteio para qualquer pessoa, e o mesmo resultado dá sempre a mesma resposta', () => {
    const l = Array.from({ length: 600 }, (_, i) => temSurpresa(i % 2 ? 'A' : 'B', (i % 15) + 1, T0 + i * 1000));
    const vieram = l.filter(Boolean).length / l.length;
    expect(vieram).toBeGreaterThan(0.68);
    expect(vieram).toBeLessThan(0.82);
    expect(temSurpresa('A', 3, T0)).toBe(temSurpresa('A', 3, T0));
  });
  it('a surpresa é uma por medição, não repete e não sai do aparelho', () => {
    const p = casal().pessoas.A;
    for (let g = 1; g <= 15; g++) abrirSurpresa(p, g, T0, 0.5);
    expect(new Set(Object.values(p.surpresas!).map((x) => x.i)).size).toBe(15);
    const antes = p.surpresas![3].i;
    abrirSurpresa(p, 3, T0, 0);
    expect(p.surpresas![3].i).toBe(antes);
    abrirSurpresa(p, 3, T0 + DIA, 0);
    expect(p.surpresas![3].i).not.toBe(antes);
    expect(JSON.stringify(minhasParaEnviar(p))).not.toContain('surpresas');
  });
});
