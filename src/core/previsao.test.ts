import { describe, expect, it } from 'vitest';
import { PREVISAO } from '../content/textos';
import * as A from './acoes';
import { config } from './config';
import { abrirRetrato } from './descobertas';
import { conferirLinha } from './linha';
import { horariosDaPrevisao, retratoParaVer } from './previsao';
import { DIA } from './seguranca';
import type { Quem } from './tipos';

const T0 = new Date(2027, 0, 13, 21, 30).getTime();
/** Um tema novo, com as respostas dos dois, às 21h30. */
function casal() {
  const e = A.estadoInicial();
  for (const q of ['A', 'B'] as Quem[]) {
    A.entrar(e, q, { estatisticas: false, percurso: false }, T0 - DIA);
    A.salvarChecagem(e, q, [], T0 - DIA);
    e.pessoas[q].logada = true;
    Object.assign(e.pessoas[q].avisos, { ligados: true, desde: T0 - DIA });
  }
  A.criarConvite(e, 'A', T0 - DIA);
  for (const q of ['A', 'B'] as Quem[]) A.confirmarVinculo(e, q, T0 - DIA);
  for (const q of ['A', 'B'] as Quem[]) A.preencherExemplo(e, q, 1, 'alinhados', T0);
  return e;
}
const marcados = (e: ReturnType<typeof casal>, q: Quem, agora = T0) => {
  A.atualizarAgenda(e, q, agora);
  return e.pessoas[q].agenda.filter((a) => a.tipo === 'previsao').map((a) => a.em);
};

describe('o lembrete da previsão', () => {
  it('sai no primeiro meio-dia, uma vez mais depois, e igual para os dois', () => {
    const e = casal();
    const esperado = [new Date(2027, 0, 14, 12).getTime(), new Date(2027, 0, 16, 12).getTime()];
    expect(horariosDaPrevisao(T0)).toEqual(esperado);
    expect(horariosDaPrevisao(new Date(2027, 0, 13, 9).getTime())[0]).toBe(new Date(2027, 0, 13, 12).getTime());
    expect(marcados(e, 'A')).toEqual(esperado);
    expect(marcados(e, 'B')).toEqual(esperado);
  });
  it('para quando a pessoa abre o retrato, e só para ela', () => {
    const e = casal();
    abrirRetrato(e.pessoas.A, 1, retratoParaVer(e, 'A', T0)!.em);
    expect(marcados(e, 'A')).toEqual([]);
    expect(marcados(e, 'B')).toHaveLength(2);
  });
  it('não existe com o resultado fora do ar, sem as respostas dos dois ou se a pessoa desligou', () => {
    const fora = casal();
    A.alternarPausa(fora, 'B');
    expect(marcados(fora, 'A')).toEqual([]);
    const um = casal();
    A.preencherExemplo(um, 'A', 2, 'alinhados', T0 + 1);
    expect(retratoParaVer(um, 'B', T0 + 1)!.g).toBe(1);
    um.pessoas.B.avisos.previsao = false;
    expect(marcados(um, 'B')).toEqual([]);
  });
  it('conta no limite de notificações do dia', () => {
    const e = casal();
    A.mudarPermissao(e, 'A', 'momentos', true, T0);
    A.atualizarAgenda(e, 'A', T0);
    const dia = e.pessoas.A.agenda.filter((a) => new Date(a.em).getDate() === 14);
    expect(dia.some((a) => a.tipo === 'previsao')).toBe(true);
    expect(dia.length).toBeLessThanOrEqual(e.pessoas.A.avisos.porDia);
  });
  it('o texto é o combinado, não promete nada e não diz como está', () => {
    expect(PREVISAO.titulo).toBe('Veja a previsão do teu amor');
    expect(conferirLinha(JSON.stringify(PREVISAO))).toEqual({ ok: true });
    expect(JSON.stringify([PREVISAO.titulo, PREVISAO.opcao])).not.toMatch(/sol|nuvem|respondeu|atras|esque/i);
    expect(config.previsao.vezes).toBeLessThanOrEqual(2);
  });
});
