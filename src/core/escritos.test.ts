import { describe, expect, it } from 'vitest';
import { TEMAS } from '../content/grupos';
import { SOL_E_NUVEM } from '../content/textos';
import * as A from './acoes';
import { escritos } from './escritos';
import { conferirLinha } from './linha';
import { visaoPara } from './visao';

const DIA = 86_400_000;
const HOJE = new Date(2026, 11, 25, 15).getTime();

describe('meus escritos', () => {
  it('cada texto leva o que a própria pessoa marcou e respondeu no mesmo dia', () => {
    const e = A.casalDeExemplo(HOJE);
    const p = e.pessoas.A;
    const em = HOJE - 2 * DIA;
    Object.assign(p, { guardados: [{ id: 'a', texto: 'um', em }, { id: 'b', texto: 'dois', em: HOJE }], diaNoEscrito: true });
    p.momentos = [{ em: em - 3_600_000, valor: 'nuvem', origem: 'app' }, { em, valor: 'nuvem', origem: 'app' }, { em: em + 1, valor: 'sol', origem: 'app' }, { em: em + 2, valor: 'pulou', origem: 'app' }];
    p.grupos = { 3: { versao: 1, rodadas: [{ inicio: em - 1000, fim: em, respostas: {}, revistas: {} }, { inicio: em, pulada: true, fim: em, respostas: {}, revistas: {} }] } } as unknown as typeof p.grupos;
    const [novo, velho] = escritos(p, HOJE);
    expect([novo.id, velho.id]).toEqual(['b', 'a']);
    expect(velho.dia).toMatchObject({ valor: 'nuvem', sol: 1, nuvem: 2 });
    expect(velho.dia.temas).toHaveLength(1);
    expect(novo.dia).toEqual({ valor: undefined, sol: 0, nuvem: 0, temas: [] });
    // Carinho e intimidade não aparece entre os temas respondidos.
    p.grupos = { [TEMAS.find((g) => g.opcional)!.id]: p.grupos[3] };
    expect(escritos(p, HOJE)[1].dia.temas).toEqual([]);
    // Quem aceitou só o texto antigo não vê o sol e a nuvem ao lado do texto.
    Object.assign(p, { quadroDoAno: true, diaNoEscrito: undefined });
    expect(escritos(p, HOJE)[1].dia).toMatchObject({ valor: undefined, sol: 0, nuvem: 0 });
    expect(JSON.stringify(visaoPara(e, 'B', HOJE))).not.toContain('"um"');
  });
  it('os textos da página não cruzam a linha nem dizem que uma coisa causou a outra', () => {
    const E = SOL_E_NUVEM.escrito;
    const t = JSON.stringify([E, E.marcas(2), E.respondeu(['x']), E.conversa('x'), E.conversa(), E.mes('dezembro', 2026, 2)]);
    expect(conferirLinha(t)).toEqual({ ok: true });
    expect(t).not.toMatch(/porque|por causa|causou/i);
  });
});
