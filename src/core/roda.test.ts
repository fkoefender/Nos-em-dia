import { describe, expect, it } from 'vitest';
import { COMBINADOS } from '../content/juntos';
import { SEMANA_CONVITE, SOL_E_NUVEM, TRIO_AVISO } from '../content/textos';
import { quandoFoi } from '../ui/tempo';
import * as A from './acoes';
import { conferirLinha } from './linha';
import { marcasDoSol, meusDados } from './meusDados';

const AGORA = new Date(2026, 11, 25, 17, 48).getTime();
const DIA = 86_400_000;
const em = (...x: [number, number, number, number, number]) => new Date(...x).getTime();

describe('dia, hora e minuto, e os avisos do Início', () => {
  it('a hora quebrada vira minutos, sem mudar o dia', () => {
    expect(A.quandoLembrar({ dia: 1, hora: 18.5 }, AGORA)).toBe(em(2026, 11, 26, 18, 30));
    // Todos os minutos da roda voltam inteiros.
    for (let m = 0; m < 60; m += 5) expect(A.quandoLembrar({ dia: 0, hora: 23 + m / 60 }, AGORA)).toBe(em(2026, 11, 25, 23, m));
  });
  it('conta os dias pelo calendário', () => {
    expect([em(2026, 11, 25, 0, 5), em(2026, 11, 26, 0, 0), em(2027, 0, 8, 23, 59)].map((x) => A.diaDe(x, AGORA))).toEqual([0, 1, 14]);
  });
  it('diz quando foi', () => {
    expect([em(2026, 11, 25, 14, 5), em(2026, 11, 24, 20, 0), em(2026, 11, 1, 9, 0)].map((x) => quandoFoi(x, AGORA))).toEqual(['hoje, às 14h05', 'ontem, às 20h', '1º dez, às 9h']);
  });
  it('as nuvens seguidas dizem quantas e desde quando, e um sol recomeça a conta', () => {
    const e = A.estadoInicial();
    const p = e.pessoas.A;
    p.permissoes.momentos = true;
    const marcar = (dias: number, valor: 'sol' | 'nuvem') => p.momentos.push({ em: AGORA - dias * DIA, valor } as (typeof p.momentos)[number]);
    marcar(9, 'nuvem'); marcar(8, 'sol'); marcar(5, 'nuvem'); marcar(4, 'nuvem'); marcar(3, 'nuvem');
    expect(A.muitasNuvens(p)).toBeNull();
    marcar(1, 'nuvem');
    expect(A.muitasNuvens(p)).toEqual({ n: 4, de: AGORA - 5 * DIA, ate: AGORA - DIA });
    expect(marcasDoSol(p, AGORA, AGORA - 6 * DIA).map((m) => m.valor)).toEqual(['nuvem', 'nuvem', 'nuvem', 'nuvem']);
    // O resumo abre os dados da pessoa, e os dias, um a um, vêm no fim.
    const nomes = meusDados(e, 'A', AGORA).secoes.map((s) => s.nome);
    expect([nomes[0], nomes.at(-1)]).toEqual([SOL_E_NUVEM.meu, SOL_E_NUVEM.diaADia]);
    marcar(0, 'sol');
    expect(A.muitasNuvens(p)).toBeNull();
  });
  it('os textos respeitam a linha e nunca cobram', () => {
    const N = COMBINADOS.aviso;
    const textos = [N.pediu('Lua', 'x'), N.propos('Lua', 'x'), N.chegou('hoje'), N.responder('8 jan'), N.aceitar('8 jan'), N.irResponder, N.novo('x'), N.vale('hoje', '8 jan'), N.marcar, N.irMarcar, N.agradeceu('Lua', 'x'),
      TRIO_AVISO.convite('Lua', 'Dinheiro'), TRIO_AVISO.como('26 dez'), TRIO_AVISO.andamento('Dinheiro'), SEMANA_CONVITE.ate('8 jan'), SOL_E_NUVEM.nuvens(4), SOL_E_NUVEM.escrever, SOL_E_NUVEM.noInicio, SOL_E_NUVEM.perguntaDe('hoje')];
    for (const t of textos) {
      expect(conferirLinha(t), t).toEqual({ ok: true });
      expect(t).not.toMatch(/esquec|atrasad|pendente/i);
    }
  });
});
