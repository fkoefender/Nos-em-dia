import { describe, expect, it } from 'vitest';
import { DIAS } from '../content/dias';
import * as A from './acoes';
import { rodar } from './comandos';
import { caminhoDaBarra, cancelarInicio, comBarras, confirmarInicio, diasJuntos, lerDia, proporInicio, proximaConta, proximasDatas, tirarInicio } from './inicioJuntos';
import { conferirLinha } from './linha';
import { visaoPara } from './visao';

const HOJE = new Date(2026, 11, 25, 23, 50).getTime();
const casal = () => {
  const e = A.casalDeExemplo(HOJE);
  delete e.casal.inicioJuntos;
  return e;
};

describe('dias juntos', () => {
  it('conta dias do calendário, a qualquer hora, e nunca fica negativo', () => {
    expect(diasJuntos('2026-12-24', HOJE)).toBe(1);
    expect(diasJuntos('2026-12-24', new Date(2026, 11, 25, 0, 1).getTime())).toBe(1);
    expect(diasJuntos('2021-03-14', HOJE)).toBe(2112);
    expect(diasJuntos('2026-12-26', HOJE)).toBe(0);
  });
  it('lê a data digitada e recusa o que não existe ou ainda não chegou', () => {
    expect(lerDia('14/03/2021', HOJE)).toBe('2021-03-14');
    expect(lerDia('14032021', HOJE)).toBe('2021-03-14');
    for (const x of ['31/02/2021', '14/13/2021', '26/12/2026', '14/03/21', '14/03/1800', '']) expect(lerDia(x, HOJE)).toBeNull();
    expect(['1', '140', '14032', '140320219'].map(comBarras)).toEqual(['1', '14/0', '14/03/2', '14/03/2021']);
  });
  it('mostra o próximo aniversário e a próxima conta redonda, também no próprio dia', () => {
    expect(proximasDatas('2021-03-14', HOJE)).toEqual([
      { tipo: 'anos', n: 6, dia: '2027-03-14', faltam: 79 },
      { tipo: 'dias', n: 2500, dia: '2028-01-17', faltam: 388 },
    ]);
    expect(proximasDatas('2024-12-25', HOJE)[0]).toMatchObject({ tipo: 'anos', n: 2, faltam: 0 });
    expect(proximasDatas('2024-02-29', HOJE).find((x) => x.tipo === 'anos')).toMatchObject({ n: 3, dia: '2027-02-28' });
    expect(proximasDatas('2020-02-29', new Date(2023, 5, 1).getTime()).find((x) => x.tipo === 'anos')!.dia).toBe('2024-02-29');
    expect(proximasDatas('2025-12-31', HOJE).find((x) => x.tipo === 'anos')!.dia).toBe('2026-12-31');
  });
  it('a barra se completa a cada sete dias', () => {
    // No dia em que uma conta fecha, a ponta já mostra a seguinte, e nunca o número de hoje.
    expect(proximaConta(1442)).toEqual({ alvo: 1449, parte: 0, faltam: 7 });
    expect(proximaConta(1443)).toEqual({ alvo: 1449, parte: 1 / 7, faltam: 6 });
    expect(proximaConta(0)).toEqual({ alvo: 7, parte: 0, faltam: 7 });
  });
  it('a barra anda do último dia em que a pessoa abriu até hoje', () => {
    expect(caminhoDaBarra(1443, 1446)).toEqual([{ alvo: 1449, de: 1 / 7, ate: 4 / 7 }]);
    // Já abriu hoje, nunca abriu ou a data mudou: sai de ontem.
    for (const antes of [1446, undefined, 5000]) expect(caminhoDaBarra(antes, 1446)).toEqual([{ alvo: 1449, de: 3 / 7, ate: 4 / 7 }]);
    // Uma conta fechou no caminho: completa essa e começa a nova. As mais antigas não voltam.
    expect(caminhoDaBarra(1440, 1444)).toEqual([{ alvo: 1442, de: 5 / 7, ate: 1 }, { alvo: 1449, de: 0, ate: 2 / 7 }]);
    expect(caminhoDaBarra(900, 1444)).toEqual([{ alvo: 1442, de: 0, ate: 1 }, { alvo: 1449, de: 0, ate: 2 / 7 }]);
    expect(caminhoDaBarra(1442, 1443)).toEqual([{ alvo: 1449, de: 0, ate: 1 / 7 }]);
    expect(caminhoDaBarra(1441, 1442)).toEqual([{ alvo: 1442, de: 6 / 7, ate: 1 }, { alvo: 1449, de: 0, ate: 0 }]);
    for (let n = 0; n < 30; n++) expect(caminhoDaBarra(undefined, n).at(-1)!.alvo).toBeGreaterThan(n);
    expect(caminhoDaBarra(undefined, 0)).toEqual([{ alvo: 7, de: 0, ate: 0 }]);
  });
  it('um marca, e só vale com o sim do outro', () => {
    const e = casal();
    proporInicio(e, 'A', '2021-03-14', HOJE);
    confirmarInicio(e, 'A', '2021-03-14');
    expect(e.casal.inicioJuntos).toBeUndefined();
    confirmarInicio(e, 'B', '2020-01-01');
    expect(e.casal.inicioJuntos).toBeUndefined();
    confirmarInicio(e, 'B', '2021-03-14');
    expect(e.casal).toMatchObject({ inicioJuntos: '2021-03-14' });
    expect(e.casal.inicioProposto).toBeUndefined();
    // Uma troca não apaga a data que vale até o outro confirmar.
    proporInicio(e, 'B', '2020-03-14', HOJE);
    expect(e.casal.inicioJuntos).toBe('2021-03-14');
    cancelarInicio(e, 'A');
    expect(e.casal.inicioProposto).toBeDefined();
    cancelarInicio(e, 'B');
    expect(e.casal.inicioProposto).toBeUndefined();
    tirarInicio(e);
    expect(e.casal.inicioJuntos).toBeUndefined();
  });
  it('some com o vínculo e recusa um dia inválido que venha de fora', () => {
    const e = casal();
    expect(() => rodar(e, 'A', 'proporInicio', { dia: '2030-01-01' }, HOJE)).toThrow();
    rodar(e, 'A', 'proporInicio', { dia: '2021-03-14' }, HOJE);
    rodar(e, 'B', 'confirmarInicio', { dia: '2021-03-14' }, HOJE);
    expect(visaoPara(e, 'A', HOJE).casal.inicioJuntos).toBe('2021-03-14');
    A.desfazerVinculo(e);
    expect(e.casal.inicioJuntos).toBeUndefined();
  });
  it('os textos não cruzam a linha nem cobram uso', () => {
    const t = JSON.stringify([DIAS, DIAS.espera('x'), DIAS.confirme('Lua', 'x'), [0, 1, 2112].map((n) => [DIAS.numero(n), DIAS.embaixo(n), DIAS.faltam(n), DIAS.resumo(n)])]);
    expect(conferirLinha(t)).toEqual({ ok: true });
    expect(t).not.toMatch(/sequência|seguidos|não perca|parabéns/i);
    expect(DIAS.numero(2112)).toBe('2.112');
  });
});
