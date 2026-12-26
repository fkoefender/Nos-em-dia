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
    expect(nomes('bom', a, b, c)).toEqual(['Risada e diversão 1', 'Conversa 1', 'Comer juntos 1', 'Calma 1']);
    expect(oQueAparece([a, b, c], 'ruim').total).toBe(2);
    expect(oQueAparece([a], 'ruim').itens[0].vezes[0].frases[0]).toBe('Vocês brigaram e ela gritou.');
  });
  it('não conta o que não houve nem o que a pessoa só quer lembrar', () => {
    expect(nomes('ruim', momento('ruim', 'Ninguém gritou. Ele falou sem gritar.', 'Não teve grito', 'Quero lembrar de não gritar, porque gritos machucam'))).toEqual([]);
    expect(nomes('ruim', momento('ruim', 'Ela não me ouviu', '', ''))).toEqual(['Não ouvir 1']);
  });
  it('acha as coisas boas escritas de vários jeitos', () => {
    const bom = (t: string) => oQueAparece([momento('bom', t, '', '')], 'bom').itens.map((x) => x.id);
    expect(bom('Nunca rimos tanto.')).toEqual(['risada']);
    expect(bom('Nunca rimos juntos.')).toEqual([]);
    expect(bom('Vimos um filme e dançamos na sala.')).toEqual(['filme', 'musica']);
    expect(bom('Ele me elogiou na festa, com os nossos amigos.')).toEqual(['elogio', 'festa', 'amigos']);
    expect(bom('Um amigo contaria que os dois ficaram bem.')).toEqual([]);
    expect(bom('Ficamos só nós dois, e ela disse que me ama.')).toEqual(['carinho', 'sos']);
  });
  it('um texto sem assunto conhecido entra em outros, e nenhum momento some da conta', () => {
    const l = [momento('bom', 'Foi um domingo lindo. Ninguém queria ir embora.', '', ''), momento('bom', 'Rimos no carro.', '', ''), momento('ruim', '', '', 'Lembrar de respirar.')];
    const bons = oQueAparece(l, 'bom');
    expect([bons.total, bons.itens.length, bons.outros.length]).toEqual([2, 1, 1]);
    expect(bons.outros[0].frases).toEqual(['Foi um domingo lindo.']);
    expect(oQueAparece(l, 'ruim')).toMatchObject({ total: 1, itens: [], outros: [{ frases: ['Lembrar de respirar.'] }] });
    // Mais assuntos do que cabem: quem ficou sem barra também aparece em outros.
    const cheio = Array.from({ length: 8 }, (_, i) => momento('bom', ['Rimos.', 'Um abraço.', 'O jantar.', 'Vimos um filme.', 'A praia.', 'Uma festa.', 'Dançamos.', 'Ele me elogiou.'][i], '', ''));
    const c = oQueAparece(cheio, 'bom');
    expect(new Set([...c.itens.flatMap((x) => x.vezes.map((v) => v.id)), ...c.outros.map((v) => v.id)]).size).toBe(8);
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
