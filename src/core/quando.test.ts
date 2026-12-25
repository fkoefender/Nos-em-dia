import { describe, expect, it } from 'vitest';
import { EXEMPLO, QUANDO } from '../content/textos';
import * as A from './acoes';
import { nasPrimeirasSemanas } from './casal';
import { config } from './config';
import { momentoDe, quandoAparecem, rotinaPadrao } from './momentos';
import { classificar, distancia, nota } from './niveis';
import { DIA } from './seguranca';
import type { Momento } from './tipos';

const SEG = new Date(2026, 9, 5).getTime(); // segunda-feira
const pessoa = (valor: (dia: number, momento: string, semana: number) => Momento['valor'] | null, semanas = 6) => {
  const p = A.novaPessoa();
  p.permissoes.momentos = true;
  Object.assign(p.avisos, { porDia: 4, rotina: rotinaPadrao() });
  for (let s = 0; s < semanas; s++) for (let d = 0; d < 7; d++) for (const r of p.avisos.rotina) {
    const v = valor(d, r.id, s);
    const em = new Date(SEG);
    em.setDate(em.getDate() + s * 7 + d);
    em.setHours(r.hora);
    if (v) p.momentos.push({ em: em.getTime(), valor: v, origem: 'notificacao', momento: r.id });
  }
  return p;
};
const fim = SEG + 6 * 7 * DIA;

describe('sol e nuvem por horário e dia', () => {
  it('mostra a manhã com mais nuvem e o fim de semana com mais sol', () => {
    const manha = quandoAparecem(pessoa((d, m) => (m === 'acordar' ? 'nuvem' : 'sol')), fim);
    expect(manha.destaques[0]).toMatchObject({ onde: { hora: { id: 'acordar' } }, valor: 'nuvem', vezes: 42, de: 42, foraVezes: 0, foraDe: 126 });
    expect(QUANDO.frase(manha.destaques[0]).titulo).toBe('Ao acordar, mais nuvem');
    const folga = quandoAparecem(pessoa((d) => (d >= 5 ? 'sol' : 'nuvem')), fim);
    expect(folga.destaques).toHaveLength(1);
    expect(folga.destaques[0]).toMatchObject({ onde: { dia: 'fimDeSemana' }, valor: 'sol' });
    expect(folga.dias[5]).toEqual({ sol: 24, nuvem: 0 });
    expect(folga.linhas[0]).toMatchObject({ semana: { sol: 0, nuvem: 30 }, fimDeSemana: { sol: 12, nuvem: 0 } });
  });
  it('junta horário e dia quando só a junção se repete, sem dizer a mesma coisa duas vezes', () => {
    const r = quandoAparecem(pessoa((d, m, s) => (m === 'acordar' && d < 5 ? 'nuvem' : (d + s) % 5 ? 'sol' : 'nuvem')), fim).destaques;
    expect(r.filter((x) => x.valor === 'nuvem')).toHaveLength(1);
    const so = quandoAparecem(pessoa((d, m, s) => (m === 'acordar' ? (d < 5 ? 'nuvem' : 'sol') : (d + s) % 5 ? 'sol' : 'nuvem')), fim).destaques.find((x) => x.valor === 'nuvem')!;
    expect(QUANDO.frase(so).titulo).toMatch(/^Ao acordar/);
  });
  it('não destaca nada se é tudo igual, se há pouca resposta ou se só uma semana foi assim', () => {
    expect(quandoAparecem(pessoa(() => 'nuvem'), fim).destaques).toEqual([]);
    expect(quandoAparecem(pessoa((d, m, s) => (s ? null : m === 'acordar' ? 'nuvem' : 'sol')), fim).destaques).toEqual([]);
    const pouco = quandoAparecem(pessoa((d, m, s) => (s || d ? null : 'sol')), fim);
    expect(pouco).toMatchObject({ total: 4, mostra: false, destaques: [] });
  });
  it('sem resposta e pulou não contam, e o que passou do prazo sai', () => {
    expect(quandoAparecem(pessoa((d) => (d % 2 ? 'pulou' : 'sem_resposta')), fim).total).toBe(0);
    expect(quandoAparecem(pessoa(() => 'sol'), fim + config.quando.dias * DIA).total).toBe(0);
  });
  it('raramente vê um hábito onde só há acaso', () => {
    let x = 7;
    const r = () => (x = (x * 48271) % 2147483647) / 2147483647;
    let falsos = 0;
    for (let i = 0; i < 400; i++) falsos += quandoAparecem(pessoa(() => (r() < 0.45 ? null : r() < 0.65 ? 'sol' : 'nuvem')), fim).destaques.length ? 1 : 0;
    expect(falsos / 400).toBeLessThan(0.05);
  });
  it('quem aceitou só o texto antigo não vê o cruzamento até aceitar o novo', () => {
    const e = A.estadoInicial();
    e.pessoas.A.permissoes.momentos = true;
    A.completar(e);
    expect(e.pessoas.A.horarios).toBeFalsy();
    A.mudarPermissao(e, 'A', 'momentos', true, SEG);
    expect(e.pessoas.A.horarios).toBe(true);
    A.retirarMomentos(e, 'A', SEG);
    expect(e.pessoas.A.horarios).toBe(false);
  });
  it('uma da manhã conta como antes de dormir', () => {
    const p = A.novaPessoa();
    expect(momentoDe({ em: new Date(2026, 9, 6, 1).getTime(), valor: 'sol', origem: 'app' }, p.avisos.rotina)).toBe('dormir');
  });
});

describe('exemplo embaixo das perguntas', () => {
  it('diz o que a conta dos níveis diria se todas as respostas fossem assim', () => {
    for (const c of EXEMPLO.casos.slice(0, 3)) {
      const [a, b] = c.pontos.map((v) => Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, v]))) as Record<number, 0 | 3>[];
      const nome = { alinhados: 'Alinhados', desalinhados: 'Desalinhados', afastando: '?' }[classificar(nota(a), nota(b), distancia(a, b))];
      expect(c.conta).toContain(`puxa para ${nome}.`);
    }
    // No quarto, metade das respostas é assim e o resto é igual e perto.
    const a = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, 3])) as Record<number, 3>;
    const b = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, i % 2 ? 3 : EXEMPLO.casos[3].pontos[1]])) as Record<number, 2 | 3>;
    expect(classificar(nota(a), nota(b), distancia(a, b))).toBe('alinhados');
  });
  it('aparece só nas primeiras semanas', () => {
    const p = { ...A.novaPessoa(), desde: 0 };
    expect(nasPrimeirasSemanas(p, config.exemploDias * DIA - 1)).toBe(true);
    expect(nasPrimeirasSemanas(p, config.exemploDias * DIA)).toBe(false);
  });
});
