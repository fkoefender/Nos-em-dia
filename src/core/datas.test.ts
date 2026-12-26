import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { config } from './config';
import { agendaDeDatas, alternarAviso, avisoDaData, diaQueExiste, escolherDoCalendario, esconderComemorativa, guardarDatas, lerData, maisPerto, pascoa, proximaComemorativa, proximaVez, quandoAvisar } from './datas';
import type { Dia } from './inicioJuntos';
import { meusDados } from './meusDados';
import { minhasParaEnviar } from './visao';

const em = (ano: number, mes: number, dia: number, hora = 12) => new Date(ano, mes - 1, dia, hora).getTime();
const AGORA = em(2026, 12, 26);
const casal = () => {
  const e = A.estadoInicial();
  e.casal.ativo = true;
  return e;
};

describe('datas importantes', () => {
  it('acerta as comemorativas que mudam de dia', () => {
    expect([2024, 2025, 2026, 2027, 2028, 2038].map(pascoa)).toEqual(['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2028-04-16', '2038-04-25']);
    expect(proximaComemorativa('maes', AGORA)).toBe('2027-05-09');
    expect(proximaComemorativa('pais', AGORA)).toBe('2027-08-08');
    expect(proximaComemorativa('maes', em(2026, 1, 1))).toBe('2026-05-10');
    expect(proximaComemorativa('natal', em(2026, 12, 25, 23))).toBe('2026-12-25');
    expect(proximaComemorativa('natal', AGORA)).toBe('2027-12-25');
  });
  it('acha a próxima vez, também de 29 de fevereiro', () => {
    expect(proximaVez({ dia: '1990-03-14', todoAno: true }, AGORA)).toBe('2027-03-14');
    expect(proximaVez({ dia: '2020-02-29', todoAno: true }, AGORA)).toBe('2027-02-28');
    expect(proximaVez({ dia: '2020-02-29', todoAno: true }, em(2028, 1, 5))).toBe('2028-02-29');
    expect(proximaVez({ dia: '2026-12-26', todoAno: false }, AGORA)).toBe('2026-12-26');
    expect(proximaVez({ dia: '2026-12-25', todoAno: false }, AGORA)).toBeNull();
  });
  it('lê o que a pessoa escreve', () => {
    expect(lerData('14/03', true, AGORA)).toBe('2027-03-14');
    expect(lerData('29/02', true, AGORA)).toBe('2024-02-29');
    expect(lerData('14/03/1990', true, AGORA)).toBe('1990-03-14');
    expect(lerData('14/03/1990', false, AGORA)).toBeNull();
    for (const t of ['', '14', '31/02', '14/13', '14/03/19']) expect(lerData(t, true, AGORA), t).toBeNull();
    expect(diaQueExiste('2027-02-30')).toBe(false);
  });
  it('29 de fevereiro sem o ano continua voltando ao dia certo', () => {
    const dia = lerData('29/02', true, AGORA)!;
    expect(proximaVez({ dia, todoAno: true }, em(2028, 1, 5))).toBe('2028-02-29');
  });
  it('junta tudo em ordem, com as do casal só enquanto ele está no ar', () => {
    const e = casal();
    e.casal.inicioJuntos = '2023-01-10';
    guardarDatas(e, 'A', [{ nome: ' Aniversário da Bia ', dia: '1992-01-05', todoAno: true }], AGORA);
    guardarDatas(e, 'B', [{ nome: 'Segredo do Teo', dia: '2027-01-08', todoAno: false }, { nome: 'Formatura', dia: '2027-01-07', todoAno: false }], AGORA);
    e.pessoas.B.datas![1].doCasal = true;
    const nomes = agendaDeDatas(e, 'A', AGORA).map((x) => x.nome);
    expect(nomes.slice(0, 4)).toEqual(['Ano-Novo', 'Aniversário da Bia', 'Formatura', '4 anos juntos']);
    expect(nomes).not.toContain('Segredo do Teo');
    const faltam = agendaDeDatas(e, 'A', AGORA).map((x) => x.faltam);
    expect(faltam).toEqual([...faltam].sort((a, b) => a - b));
    e.casal.ativo = false;
    expect(agendaDeDatas(e, 'A', AGORA).map((x) => x.nome)).not.toContain('Formatura');
    expect(agendaDeDatas(e, 'A', AGORA).some((x) => x.tipo === 'casal')).toBe(false);
  });
  it('do calendário, só oferece o que parece data para lembrar, sem repetir', () => {
    const e = casal();
    guardarDatas(e, 'A', [{ nome: 'Aniversário da mãe', dia: '2027-01-14', todoAno: true }], AGORA);
    const ev = (nome: string, dia: Dia, todoAno = false) => ({ nome, dia, todoAno });
    expect(escolherDoCalendario(e, 'A', [
      ev('Dentista', '2027-01-02'), ev('Reunião', '2027-01-03'), ev('', '2027-01-03', true), ev('Natal', '2027-12-25', true),
      ev('Casamento da Bia', '2027-02-18'), ev('ANIVERSÁRIO DA MÃE', '2027-01-14'), ev('Niver do Teo', '2027-05-15'), ev('Niver do Teo', '2027-05-15'), ev('Nosso dia', '2027-03-24', true),
    ])).toEqual([ev('Casamento da Bia', '2027-02-18'), ev('Nosso dia', '2027-03-24', true), ev('Niver do Teo', '2027-05-15', true)]);
  });
  it('respeita o limite e corta nome comprido', () => {
    const e = casal();
    const muitas = Array.from({ length: config.datas.maximo + 5 }, () => ({ nome: 'x'.repeat(200), dia: '2027-01-01' as Dia, todoAno: true }));
    expect(guardarDatas(e, 'A', muitas, AGORA)).toBe(config.datas.maximo);
    expect(guardarDatas(e, 'A', muitas, AGORA)).toBe(0);
    expect(e.pessoas.A.datas![0].nome).toHaveLength(config.datas.letras);
    expect(new Set(e.pessoas.A.datas!.map((d) => d.id)).size).toBe(config.datas.maximo);
  });
  it('o aviso sai 7 dias antes ou no dia, liga e desliga, e some com a data', () => {
    const e = casal();
    guardarDatas(e, 'A', [{ nome: 'Aniversário da Bia', dia: '2027-01-20', todoAno: true }, { nome: 'Perto', dia: '2026-12-28', todoAno: false }], AGORA);
    const [perto, longe] = ['Perto', 'Aniversário da Bia'].map((n) => agendaDeDatas(e, 'A', AGORA).find((x) => x.nome === n)!);
    expect(quandoAvisar(longe, AGORA)).toEqual({ em: em(2027, 1, 13, 9), antes: true });
    expect(quandoAvisar(perto, AGORA)).toEqual({ em: em(2026, 12, 28, 9), antes: false });
    expect(quandoAvisar({ dia: '2026-12-26' }, AGORA)).toBeNull();
    expect(alternarAviso(e, 'A', longe, AGORA)).toBe(true);
    expect(A.lembretesVisiveis(e, 'A')).toHaveLength(1);
    expect(avisoDaData(e, 'A', longe.chave, em(2027, 1, 14))).toBeUndefined();
    expect(alternarAviso(e, 'A', longe, AGORA)).toBe(false);
    expect(e.pessoas.A.lembretes).toEqual([]);
    alternarAviso(e, 'A', longe, AGORA);
    A.apagarItem(e, 'A', 'data', longe.chave);
    expect([e.pessoas.A.lembretes.length, e.pessoas.A.datas!.length]).toEqual([0, 1]);
  });
  it('na lista do Início, uma comemorativa só aparece quando está perto', () => {
    const e = casal();
    expect(maisPerto(e, 'A', AGORA)?.nome).toBe('Ano-Novo');
    esconderComemorativa(e, 'A', 'anoNovo');
    expect(maisPerto(e, 'A', AGORA)).toBeUndefined();
    esconderComemorativa(e, 'A', 'naoExiste');
    expect(e.pessoas.A.datasFora).toEqual(['anoNovo']);
  });
  it('só vai para o par o que foi dividido, e volta a ser só de quem escreveu quando o vínculo acaba', () => {
    const e = casal();
    guardarDatas(e, 'A', [{ nome: 'Só minha', dia: '2027-01-20', todoAno: true }, { nome: 'Nossa', dia: '2027-01-21', todoAno: true }], AGORA);
    e.pessoas.A.datas![1].doCasal = true;
    esconderComemorativa(e, 'A', 'beijo');
    const vai = JSON.stringify(minhasParaEnviar(e.pessoas.A));
    expect(vai).toContain('Nossa');
    expect(vai).not.toMatch(/Só minha|beijo/);
    expect(JSON.stringify(meusDados(e, 'A', AGORA, { tudo: true }))).toContain('Só minha');
    A.desfazerVinculo(e);
    expect(e.pessoas.A.datas!.map((d) => d.doCasal)).toEqual([false, false]);
  });
});
