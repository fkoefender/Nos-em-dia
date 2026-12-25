import { describe, expect, it } from 'vitest';
import { DADOS } from '../content/dados';
import { GRUPOS } from '../content/grupos';
import * as A from './acoes';
import { conferirLinha } from './linha';
import { meusDados } from './meusDados';
import { emLetras, emLinhas, larguraDe, montarPdf, SIMBOLO } from './pdf';
import type { Estado } from './tipos';

const QUARTA = new Date(2027, 0, 13, 15, 0).getTime();
const tudo = (e: Estado, completo = false) => meusDados(e, 'A', QUARTA, completo).map((x) => x.texto).join('\n');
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
    expect(DADOS.fora).toMatch(/segurança.*intimidade.*conversas.*contestações/);
  });
  it('com o resultado fora do ar, a parte do casal inteira some, e igual para qualquer motivo', () => {
    const fora = (mudar: (e: Estado) => void) => { const e = comMarcas(); mudar(e); return meusDados(e, 'A', QUARTA); };
    const pausa = fora((e) => A.alternarPausa(e, 'B'));
    const risco = fora((e) => { e.pessoas.A.checagens.push({ em: QUARTA, risco: true }); });
    expect(risco).toEqual(pausa);
    expect(pausa.filter((x) => x.texto === 'Não disponível agora')).toHaveLength(1);
    expect(pausa.some((x) => ['Combinados', 'Os temas de vocês dois hoje', 'Frases que você trouxe'].includes(x.texto))).toBe(false);
  });
  it('quem ainda não guardou nada recebe um aviso, e não um arquivo vazio', () => {
    const e = A.casalDeExemplo(QUARTA);
    A.apagarTudo(e, 'A');
    expect(tudo(e)).toBe(DADOS.vazio);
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
    const l = emLinhas(t, 10.5, false, 200);
    expect(l.every((x) => larguraDe(x, 10.5, false) <= 200)).toBe(true);
    expect(l.join('').replace(/ /g, '')).toBe(t.replace(/ /g, ''));
  });
  it('cada objeto está onde a tabela diz, e o texto escrito não quebra o arquivo', () => {
    const b = montarPdf({ titulo: 'T (1)', sob: 's', rodape: 'r', trechos: Array.from({ length: 300 }, () => ({ tipo: 'texto' as const, texto: 'a) \\ ( endstream' })) });
    const s = Array.from(b, (x) => String.fromCharCode(x)).join('');
    const inicio = +/startxref\n(\d+)/.exec(s)![1];
    expect(s.slice(inicio, inicio + 4)).toBe('xref');
    [...s.slice(inicio).matchAll(/(\d{10}) 00000 n/g)].forEach((m, i) => expect(s.slice(+m[1]).startsWith(`${i + 1} 0 obj`)).toBe(true));
    expect(s).toContain('(a\\) \\\\ \\( endstream)');
  });
});
