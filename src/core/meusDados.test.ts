// @ts-expect-error: o app não usa os tipos do Node, só este teste lê arquivos.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DADOS } from '../content/dados';
import { GRUPOS } from '../content/grupos';
import * as A from './acoes';
import { assinar, diasDoPlano } from './assinatura';
import { lerLetra } from './letras';
import { conferirLinha } from './linha';
import { desdeQuando, meusDados } from './meusDados';
import { emLetras, emLinhas, larguraDe, LETRAS_DE_TODOS, montarPdf, SIMBOLO, type Bloco } from './pdf';
import { DIA } from './seguranca';
import type { Estado } from './tipos';

const QUARTA = new Date(2027, 0, 13, 15, 0).getTime();
const tudo = (e: Estado, completo = false) => JSON.stringify(meusDados(e, 'A', QUARTA, { tudo: completo }).secoes);
const intimidade = GRUPOS.find((g) => g.opcional)!;
/** Marca cada texto do par, para achar se algum escapar. */
function comMarcas() {
  const e = A.casalDeExemplo(QUARTA);
  const [a, b] = [e.pessoas.A, e.pessoas.B];
  b.apelido = 'APELIDODOPAR';
  b.desejos.push({ id: 'dpar', texto: 'SONHODOPAR', em: QUARTA, situacao: 'aberto', doCasal: true });
  b.olhares = [{ id: 'olha', em: QUARTA, textos: ['TEXTODOPAR', '', ''], tipo: 'ruim' }];
  e.casal.frases.push({ id: 'fpar', de: 'B', texto: 'FRASEDOPAR', em: QUARTA, grupo: 1 }, { id: 'fint', de: 'A', texto: 'FRASEINTIMA', em: QUARTA, grupo: intimidade.id }, { id: 'fmin', de: 'A', texto: 'FRASEMINHA', em: QUARTA, grupo: 1 });
  e.casal.juntos = [{ id: 'junt', tipo: 'pergunta', vez: 1, tema: 0, partes: { A: { em: QUARTA, texto: 'PARTEMINHA' }, B: { em: QUARTA, texto: 'PARTEDOPAR' } } }];
  e.casal.pedidos.push({ id: 'pend', de: 'B', texto: 'PEDIDOABERTO', em: QUARTA, situacao: 'enviado', tipo: 'tarefa' }, { id: 'acei', de: 'B', texto: 'PEDIDOACEITO', em: QUARTA, situacao: 'aceito', tipo: 'tarefa' });
  a.lembretes.push({ id: 'lpar', texto: 'LEMBRETEDOPAR', quando: QUARTA, origem: 'par' }, { id: 'lmeu', texto: 'LEMBRETEMEU', quando: QUARTA, origem: 'proprio' });
  a.conversas[1] = { em: QUARTA, falas: [{ de: 'pessoa', texto: 'CONVERSAMINHA', em: QUARTA }] };
  a.conversas[intimidade.id] = { em: QUARTA, falas: [{ de: 'pessoa', texto: 'CONVERSAINTIMA', em: QUARTA }] };
  a.visoes = { 1: { texto: 'MINHAVISAO', em: QUARTA } };
  a.conferencias = [{ grupo: 1, texto: 'CONTESTEI', em: QUARTA }];
  return e;
}

describe('gerar PDF dos seus dados', () => {
  it('traz o que é da pessoa e nada do par', () => {
    const t = tudo(comMarcas());
    for (const x of ['FRASEMINHA', 'PARTEMINHA', 'PEDIDOACEITO', 'LEMBRETEMEU', 'Suas respostas']) expect(t).toContain(x);
    for (const x of ['APELIDODOPAR', 'SONHODOPAR', 'TEXTODOPAR', 'FRASEDOPAR', 'PARTEDOPAR', 'PEDIDOABERTO', 'LEMBRETEDOPAR']) expect(t).not.toContain(x);
  });
  it('segurança, intimidade, conversas e contestações ficam fora, e a tela diz isso', () => {
    const e = comMarcas();
    for (const t of [tudo(e), tudo(e, true)]) {
      for (const q of [...GRUPOS.flatMap((g) => g.perguntas.filter((x) => x.seguranca)), ...intimidade.perguntas]) expect(t).not.toContain(q.tela);
      for (const x of [intimidade.nome, 'FRASEINTIMA', 'CONVERSAINTIMA', 'CONTESTEI']) expect(t).not.toContain(x);
    }
    for (const x of ['CONVERSAMINHA', 'MINHAVISAO']) { expect(tudo(e)).not.toContain(x); expect(tudo(e, true)).toContain(x); }
    expect(DADOS.fora).toMatch(/par.*segurança.*intimidade.*conversas.*contestações/);
  });
  it('com o resultado fora do ar, a parte do casal inteira some, e igual para qualquer motivo', () => {
    const fora = (mudar: (e: Estado) => void) => { const e = comMarcas(); mudar(e); return meusDados(e, 'A', QUARTA); };
    const pausa = fora((e) => A.alternarPausa(e, 'B'));
    const risco = fora((e) => { e.pessoas.A.checagens.push({ em: QUARTA, risco: true }); });
    expect(risco).toEqual(pausa);
    expect(JSON.stringify(pausa).match(/Não disponível agora/g)).toHaveLength(1);
    expect(pausa.secoes.some((x) => ['Combinados', 'Os temas de vocês dois hoje', 'Frases que você trouxe'].includes(x.nome))).toBe(false);
    expect(pausa.combinados).toBe(0);
  });
  it('quem ainda não guardou nada recebe um aviso, e não um arquivo vazio', () => {
    const e = A.casalDeExemplo(QUARTA);
    A.apagarTudo(e, 'A');
    expect(meusDados(e, 'A', QUARTA).secoes).toEqual([]);
  });
  it('no PDF, só entra o que tem data nos dias do plano, e o nível de hoje fica', () => {
    const e = comMarcas();
    const velho = QUARTA - 40 * DIA;
    for (const l of [e.casal.frases, e.casal.pedidos, e.pessoas.A.desejos, e.pessoas.A.guardados]) for (const x of l) x.em = velho;
    e.pessoas.A.desejos.push({ id: 'novo', texto: 'SONHONOVO', em: QUARTA, situacao: 'aberto', doCasal: false });
    for (const g of Object.values(e.pessoas.A.grupos)) for (const x of g.rodadas) if (x.fim) { x.fim = velho; delete x.revisadoEm; }
    const de = (dias: number | null) => meusDados(e, 'A', QUARTA, { desde: desdeQuando(dias, QUARTA) });
    const dez = JSON.stringify(de(10).secoes);
    for (const x of ['FRASEMINHA', 'PEDIDOACEITO', 'Suas respostas']) { expect(dez).not.toContain(x); expect(JSON.stringify(de(null).secoes)).toContain(x); }
    for (const x of ['SONHONOVO', 'PARTEMINHA', 'Os temas de vocês dois hoje']) expect(dez).toContain(x);
    expect(de(10)).toMatchObject({ temas: 0, combinados: 0 });
    expect(de(null).temas).toBeGreaterThan(0);
    e.casal.comecou = QUARTA - 30 * DIA;
    for (const [plano, dias] of [['essencial', 15], ['juntos', 30], ['completo', null]] as const) {
      assinar(e, 'A', plano, 'mes', QUARTA);
      expect(diasDoPlano(e, QUARTA)).toBe(dias);
    }
  });
  it('o nome diz quantos dias aparecem, e nenhum texto vende o plano como acesso aos dados', () => {
    expect(DADOS.titulo(10)).toBe('Seus últimos 10 dias');
    for (const d of [10, null]) expect(`${DADOS.noPlano(d, 'Juntos')} ${DADOS.pedir}`).not.toMatch(/assin|baixar tudo|libera/i);
    expect(DADOS.copia.detalhe).toContain('sem limite de dias');
  });
  it('os textos não cruzam a linha', () => {
    const { rodape: _limite, ...resto } = DADOS;
    const textos = JSON.stringify(resto).split('"').filter((x) => x.length > 12);
    expect(textos.filter((x) => !conferirLinha(x).ok)).toEqual([]);
  });
});

describe('o arquivo', () => {
  it('guarda os acentos e troca só o que as letras não têm', () => {
    expect(emLetras('São João “já” – ok')).toBe('S\xe3o Jo\xe3o \x93j\xe1\x94 \x96 ok');
    expect(emLetras('Sao Joa\u0303o')).toBe('Sao Jo\xe3o');
    expect(emLetras('oi 👩‍❤️‍👨!')).toBe(`oi ${SIMBOLO}!`);
    expect(emLetras('a\nb')).toBe('a b');
  });
  it('nenhuma linha passa da largura, nem com uma palavra enorme, e nada se perde', () => {
    const t = emLetras(`Uma frase comum e depois ${'x'.repeat(400)} fim`);
    const l = emLinhas(t, 10.5, LETRAS_DE_TODOS.normal, 200);
    expect(l.every((x) => larguraDe(x, 10.5, LETRAS_DE_TODOS.normal) <= 200)).toBe(true);
    expect(l.join('').replace(/ /g, '')).toBe(t.replace(/ /g, ''));
  });
  const letra = (nome: string, arquivo: string) => lerLetra(nome, new Uint8Array(readFileSync(`node_modules/@expo-google-fonts/${arquivo}.ttf`)));
  const DO_APP = { normal: letra('Figtree-Regular', 'figtree/400Regular/Figtree_400Regular'), forte: letra('Figtree-SemiBold', 'figtree/600SemiBold/Figtree_600SemiBold'), titulo: letra('Outfit-SemiBold', 'outfit/600SemiBold/Outfit_600SemiBold') };
  const folha = (blocos: Bloco[]) => ({ titulo: 'T (1)', sob: 's', dias: 'd', numeros: [[1, 'n']] as [number, string][], recado: 'r', rodape: 'r', blocos });
  it('cada objeto está onde a tabela diz, com as letras do app e sem elas, e o texto escrito não quebra o arquivo', () => {
    for (const letras of [LETRAS_DE_TODOS, DO_APP]) {
      const b = montarPdf(folha([{ tipo: 'secao', texto: 'S' }, { tipo: 'cartoes', itens: Array.from({ length: 300 }, () => ({ texto: 'a) \\ ( endstream' })) }]), letras);
      let s = '';
      for (const x of b) s += String.fromCharCode(x);
      const inicio = +/startxref\n(\d+)/.exec(s)![1];
      expect(s.slice(inicio, inicio + 4)).toBe('xref');
      [...s.slice(inicio).matchAll(/(\d{10}) 00000 n/g)].forEach((m, i) => expect(s.slice(+m[1], +m[1] + 12).startsWith(`${i + 1} 0 obj`)).toBe(true));
      expect(s).toContain('(a\\) \\\\ \\( endstream)');
    }
  });
  it('lê a largura de cada letra do app, com acento, e um texto maior que a página continua no cartão seguinte', () => {
    const l = DO_APP.normal.larguras;
    expect(l).toHaveLength(224);
    expect(Math.abs(l[emLetras('ã').charCodeAt(0) - 32] - l['a'.charCodeAt(0) - 32])).toBeLessThan(5);
    expect(l[emLetras('“').charCodeAt(0) - 32]).toBeGreaterThan(200);
    const s = Array.from(montarPdf(folha([{ tipo: 'cartoes', itens: [{ texto: 'palavra '.repeat(3000) }] }])), (x) => String.fromCharCode(x)).join('');
    expect(s.match(/palavra/g)).toHaveLength(3000);
    for (const [, y] of s.matchAll(/ ([-\d.]+) Td/g)) expect(+y).toBeGreaterThan(8);
  });
});
