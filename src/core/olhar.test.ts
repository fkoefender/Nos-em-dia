import { describe, expect, it } from 'vitest';
import { conferirLinha } from './linha';
import { naoFoiIsso, oQueAparece, SINAIS, type MomentoRevisto, type TipoDeMomento } from './olhar';

let n = 0;
const momento = (tipo: TipoDeMomento | undefined, ...textos: string[]): MomentoRevisto => ({ id: `m${++n}`, em: 1, textos, tipo });
const nomes = (tipo: TipoDeMomento, ...l: MomentoRevisto[]) => oQueAparece(l, tipo).itens.map((x) => `${x.nome} ${x.n}`);

describe('o que mais aparece nos momentos', () => {
  it('conta em quantos momentos cada coisa aparece, uma vez por momento', () => {
    // Sem tipo: é um texto antigo, de quando a página só falava de discussões.
    const a = momento(undefined, 'Vocês brigaram e ela gritou. Depois gritou de novo.', 'Fico travado ao receber gritos', '');
    const b = momento('ruim', 'Os dois chegaram cansados, e ele falou alto.', '', '');
    const c = momento('bom', 'Rimos muito no jantar.', 'A conversa sem pressa', '');
    expect(nomes('ruim', a, b, c)).toEqual(['Gritos 2', 'Travar 1', 'Cansaço 1']);
    expect(nomes('bom', a, b, c)).toEqual(['Risada 1', 'Conversa 1', 'Comer juntos 1', 'Calma 1']);
    expect(oQueAparece([a, b, c], 'ruim').total).toBe(2);
    expect(oQueAparece([a], 'ruim').itens[0].vezes[0].frases[0]).toBe('Vocês brigaram e ela gritou.');
  });
  it('não conta o que não houve nem o que a pessoa só quer lembrar', () => {
    expect(nomes('ruim', momento('ruim', 'Ninguém gritou. Ele falou sem gritar.', 'Não teve grito', 'Quero lembrar de não gritar, porque gritos machucam'))).toEqual([]);
    expect(nomes('ruim', momento('ruim', 'Ela não me ouviu', '', ''))).toEqual(['Não ouvir 1']);
  });
  it('a pessoa tira o que foi lido errado, só daquele texto', () => {
    const l = [momento('ruim', 'A louça ficou na pia e ele gritou gol', '', ''), momento('ruim', 'Ela gritou', '', '')];
    naoFoiIsso(l, l[0].id, 'gritos');
    expect(nomes('ruim', ...l)).toEqual(['Gritos 1', 'Tarefas da casa 1']);
    expect(l[0].textos[0]).toContain('gritou gol');
  });
  it('nenhum nome cruza a linha nem se repete', () => {
    expect(SINAIS.filter((s) => !conferirLinha(s.nome).ok)).toEqual([]);
    expect(new Set(SINAIS.map((s) => s.id)).size).toBe(SINAIS.length);
  });
});
