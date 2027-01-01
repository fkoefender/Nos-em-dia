import { describe, expect, it } from 'vitest';
import { DIAS } from '../content/dias';
import * as A from './acoes';
import { rodar } from './comandos';
import { alemDe, cancelarInicio, comBarras, confirmarInicio, diaDe, diasJuntos, FORMATOS, lerDia, proporInicio, proximaConta, proximasDatas, proximoFormato, tempoJuntos, tirarInicio, type Dia } from './inicioJuntos';
import { conferirLinha } from './linha';
import { minhasParaEnviar, visaoPara } from './visao';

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
  it('a barra recomeça a cada sete dias, e a ponta mostra sempre o próximo número', () => {
    // O dia em que uma conta fecha é o primeiro da seguinte: a barra fica no começo.
    expect(proximaConta(1442)).toEqual({ alvo: 1449, andou: 0, faltam: 7 });
    expect(proximaConta(1444)).toEqual({ alvo: 1449, andou: 2, faltam: 5 });
    expect(proximaConta(1448)).toEqual({ alvo: 1449, andou: 6, faltam: 1 });
    expect(proximaConta(0)).toEqual({ alvo: 7, andou: 0, faltam: 7 });
    for (let n = 0; n < 30; n++) expect(proximaConta(n).alvo).toBeGreaterThan(n);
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
    const t = JSON.stringify([DIAS, DIAS.espera('x'), DIAS.confirme('Lua', 'x'), [0, 1, 2112].map((n) => [DIAS.faltam(n), FORMATOS.map((f) => [DIAS.resumo(n, f), DIAS.proxima(2, n + 1, f), DIAS.trocar(f, proximoFormato(f)), DIAS.eMais(alemDe('2021-03-14', f, HOJE))])])]);
    expect(conferirLinha(t)).toEqual({ ok: true });
    expect(t).not.toMatch(/sequência|seguidos|não perca|parabéns/i);
    expect(DIAS.numero(2112)).toBe('2.112');
  });
});

describe('o tempo em dias, meses, horas ou minutos', () => {
  const em = (ano: number, mes: number, dia: number, h = 0, min = 0, seg = 0) => new Date(ano, mes - 1, dia, h, min, seg).getTime();
  it('cada mês se completa no mesmo dia do começo, ou no último dos meses mais curtos', () => {
    expect(tempoJuntos('2023-06-22', 'meses', em(2026, 12, 21, 23, 59)).n).toBe(41);
    expect(tempoJuntos('2023-06-22', 'meses', em(2026, 12, 22))).toEqual({ n: 42, alvo: 43, andou: 0, passo: 31 });
    expect(tempoJuntos('2023-06-22', 'meses', em(2026, 12, 27, 10))).toEqual({ n: 42, alvo: 43, andou: 5, passo: 31 });
    // Começou no dia 31: fecha em 28 de fevereiro e volta ao 31 em março.
    expect([em(2027, 2, 27), em(2027, 2, 28), em(2027, 3, 30), em(2027, 3, 31)].map((x) => tempoJuntos('2027-01-31', 'meses', x).n)).toEqual([0, 1, 1, 2]);
    expect(tempoJuntos('2024-02-29', 'meses', em(2025, 2, 28)).n).toBe(12);
    expect(tempoJuntos('2026-12-25', 'meses', HOJE)).toEqual({ n: 0, alvo: 1, andou: 0, passo: 31 });
  });
  it('em meses, a conta do widget do Android dá o mesmo número todos os dias', () => {
    // A conta de DiasJuntosWidget.kt, escrita aqui para as duas não se separarem.
    const noWidget = (dia: Dia, x: number) => {
      const [[ano, mes, d], hoje] = [dia.split('-').map(Number), new Date(x)];
      const fecha = Math.min(d, new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate());
      return Math.max(0, (hoje.getFullYear() - ano) * 12 + hoje.getMonth() + 1 - mes - (hoje.getDate() < fecha ? 1 : 0));
    };
    for (const dia of ['2023-06-22', '2024-02-29', '2024-01-31', '2025-08-30'] as Dia[]) {
      for (let k = 0; k < 1200; k++) {
        const x = em(2025, 9, 1 + k, 12);
        expect(tempoJuntos(dia, 'meses', x).n, `${dia} em ${diaDe(x)}`).toBe(noWidget(dia, x));
      }
    }
  });
  it('horas e minutos contam da meia-noite do primeiro dia e batem sempre com os dias', () => {
    expect(tempoJuntos('2026-12-24', 'horas', HOJE)).toEqual({ n: 47, alvo: 48, andou: 50, passo: 60 });
    expect(tempoJuntos('2026-12-24', 'minutos', HOJE + 12_500)).toEqual({ n: 47 * 60 + 50, alvo: 47 * 60 + 51, andou: 12.5, passo: 60 });
    // De 37 em 37 minutos, por um ano inteiro, com mudança de horário de verão onde houver.
    for (let x = em(2026, 1, 1); x < em(2027, 1, 2); x += 37 * 60_000 + 1234) {
      const [dias, meses, horas, minutos] = FORMATOS.map((f) => tempoJuntos('2023-06-22', f, x));
      expect([Math.floor(horas.n / 24), Math.floor(minutos.n / 60)]).toEqual([dias.n, horas.n]);
      for (const t of [dias, meses, horas, minutos]) expect(t.alvo > t.n && t.andou >= 0 && t.andou < t.passo).toBe(true);
    }
  });
  it('diz o que sobra do número cheio, e quanto falta para o próximo', () => {
    const x = em(2026, 12, 27, 14, 5, 9);
    expect(FORMATOS.map((f) => DIAS.eMais(alemDe('2023-06-22', f, x)))).toEqual(['e mais 14 horas e 5 minutos', 'e mais 5 dias, 14 horas e 5 minutos', 'e mais 5 minutos', 'e mais 9 segundos']);
    expect(FORMATOS.map((f) => DIAS.eMais(alemDe('2023-06-22', f, em(2026, 12, 23))))).toEqual(['', 'e mais 1 dia', '', 'e mais 0 segundos']);
    expect(DIAS.eMais(alemDe('2023-06-22', 'meses', em(2026, 12, 23, 1, 1)))).toBe('e mais 1 dia, 1 hora e 1 minuto');
    expect([DIAS.proxima(3, 1288), DIAS.proxima(1, 43, 'meses'), DIAS.proxima(18, 30_831, 'horas')]).toEqual(['Faltam 3 dias para 1.288', 'Falta 1 dia para 43 meses', 'Faltam 18 minutos para 30.831 horas']);
  });
  it('lê cada número por inteiro, do primeiro ao maior', () => {
    expect(FORMATOS.map((f) => DIAS.resumo(0, f))).toEqual(['Hoje é o primeiro dia', '1º mês juntos', '1ª hora juntos', '1º minuto juntos']);
    expect(FORMATOS.map((f) => DIAS.resumo(1, f))).toEqual(['1 dia juntos', '1 mês juntos', '1 hora juntos', '1 minuto juntos']);
    expect(DIAS.resumo(1_850_146, 'minutos')).toBe('1.850.146 minutos juntos');
  });
  it('cada toque leva ao próximo formato, e a escolha de cada um não sai do aparelho', () => {
    expect(FORMATOS.map(proximoFormato)).toEqual(['meses', 'horas', 'minutos', 'dias']);
    const e = casal();
    e.pessoas.A.formatoDosDias = 'minutos';
    expect(JSON.stringify([minhasParaEnviar(e.pessoas.A), visaoPara(e, 'A', HOJE), visaoPara(e, 'B', HOJE)])).not.toContain('formatoDosDias');
  });
});
