import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { analisarCasal, analisarPessoa } from './analise';
import { config } from './config';
import { GRUPOS } from '../content/grupos';
import { PERGUNTAS_JUNTOS } from '../content/juntos';
import { temFestaNasTelas } from './descobertas';
import { idDe, marcaDeAberto } from './juntos';
import { medirCasal, medirPessoa } from './medicao';
import { nossasRespostas, NOMES_NA_ROLETA, opcoesPara, resumoDoCasal, resumoMeu } from './resumo';
import { DIA } from './seguranca';
import { marcaDe, marcarTelas, telasASeguir, telasNovas } from './telasCurtas';

const T0 = new Date(2026, 5, 10, 15, 0).getTime();
const casal = () => A.casalDeExemplo(T0);

describe('relatório em telas', () => {
  it('repete os números do relatório, sem conta nova', () => {
    const e = casal();
    const m = medirCasal(e, T0)!;
    const a = analisarCasal(e, m, T0);
    const r = resumoDoCasal(e, 'A', T0)!;
    expect([r.alinhados, r.total]).toEqual([a.partes[3], a.comNivel]);
    expect(resumoDoCasal(e, 'B', T0)).toMatchObject({ alinhados: r.alinhados, total: r.total, pct: r.pct, tema: r.tema, combinado: r.combinado });
    const meu = resumoMeu(e, 'A', T0)!;
    const eu = medirPessoa(e.pessoas.A, T0)!;
    expect([meu.parecidos, meu.total, meu.respostas]).toEqual([eu.contagem.perto, eu.temas.length, analisarPessoa(e.pessoas.A, eu).respostas ?? undefined]);
  });
  it('mostra o último combinado que ainda vale', () => {
    const e = casal();
    e.casal.pedidos = [];
    expect(resumoDoCasal(e, 'A', T0)!.combinado).toBeUndefined();
    A.pedir(e, 'A', 'Café juntos', 'tarefa', T0, undefined, false, 'pedido');
    expect(resumoDoCasal(e, 'A', T0)!.combinado).toBeUndefined();
    A.responderPedido(e, 'B', 'pedido', 'aceito', T0);
    expect(resumoDoCasal(e, 'A', T0)!.combinado).toEqual({ texto: 'Café juntos', ate: T0 + config.combinadoDias * DIA, quantos: 1 });
  });
  it('some na pausa e em relato de risco, e a vida íntima nunca aparece', () => {
    const e = casal();
    e.pessoas.A.checagemPendente = true;
    expect([resumoDoCasal(e, 'A', T0), resumoDoCasal(e, 'B', T0), resumoMeu(e, 'A', T0)]).toEqual([null, null, null]);
    // O que é só de uma pessoa não muda as telas do casal: a diferença entre os aparelhos daria uma pista ao par.
    const n = casal();
    n.pessoas.A.momentos = [1, 2, 3, 4].map((k) => ({ em: T0 - k * DIA, valor: 'nuvem', origem: 'app' }));
    expect(resumoMeu(n, 'A', T0)).toBeNull();
    expect(resumoDoCasal(n, 'A', T0)).not.toBeNull();
    expect(resumoDoCasal(n, 'B', T0)).not.toBeNull();
    const f = casal();
    A.alternarPausa(f, 'B');
    expect(resumoDoCasal(f, 'A', T0)).toBeNull();
    expect(resumoMeu(f, 'A', T0)).not.toBeNull();
    const g = casal();
    for (const q of ['A', 'B'] as const) A.preencherExemplo(g, q, 9, 'desalinhados', T0);
    expect(JSON.stringify([resumoDoCasal(g, 'A', T0), resumoMeu(g, 'A', T0)])).not.toContain('ntimidade');
  });

  it('com um tema só, diz o nome dele, e mede o resto pelos temas que o casal tem abertos', () => {
    const novo = (perfil: A.Perfil) => {
      const e = A.estadoInicial();
      for (const q of ['A', 'B'] as const) {
        A.entrar(e, q, { estatisticas: false, percurso: false }, T0);
        A.salvarChecagem(e, q, [], T0);
      }
      A.criarConvite(e, 'A', T0);
      for (const q of ['A', 'B'] as const) A.confirmarVinculo(e, q, T0);
      for (const q of ['A', 'B'] as const) A.preencherExemplo(e, q, 2, perfil, T0);
      return e;
    };
    const nome = GRUPOS.find((g) => g.id === 2)!.nome;
    expect(resumoDoCasal(novo('alinhados'), 'A', T0)).toMatchObject({ alinhados: 1, total: 1, abertos: config.gratis.temas, quais: nome });
    expect(resumoDoCasal(novo('alinhados'), 'A', T0)!.pct).toBeUndefined();
    const longe = resumoDoCasal(novo('desalinhados'), 'A', T0)!;
    expect(longe).toMatchObject({ alinhados: 0, alinhando: 0, total: 1, abertos: config.gratis.temas });
    expect([longe.quais, longe.palpite, longe.tema]).toEqual([undefined, undefined, undefined]);
  });

  /** Uma pergunta que os dois responderam, já aberta por A. */
  const responder = (e: ReturnType<typeof casal>, vez: number, dias: number, A: string, B: string, abriu = true) => {
    const x = { id: idDe('pergunta', vez), tipo: 'pergunta' as const, vez, tema: vez % PERGUNTAS_JUNTOS.length, partes: { A: { em: T0 - dias * DIA, texto: A }, B: { em: T0 - dias * DIA, texto: B } } };
    e.casal.juntos.push(x);
    if (abriu) (e.pessoas.A.juntosAbertos ??= []).push(marcaDeAberto(x));
  };
  it('o palpite tem três opções, com a certa entre elas, e nunca o tema de intimidade', () => {
    const l = ['a', 'b', 'c', 'd', 'e'];
    for (const certa of l) {
      const x = opcoesPara(l, certa)!;
      expect([x.length, new Set(x).size, x.includes(certa)]).toEqual([3, 3, true]);
      expect(x).toEqual([...x].sort());
      expect(opcoesPara(l, certa)).toEqual(x);
    }
    expect(opcoesPara(['a', 'b'], 'a')).toBeUndefined();
    expect(NOMES_NA_ROLETA).toHaveLength(GRUPOS.length - 1);
    expect(NOMES_NA_ROLETA).not.toContain(GRUPOS.find((g) => g.id === 9)!.nome);
    const e = casal();
    for (const g of [3, 4, 9]) A.preencherExemplo(e, 'A', g, 'desalinhando', T0);
    const r = resumoMeu(e, 'A', T0)!;
    expect(r.mais).toBe(medirPessoa(e.pessoas.A, T0)!.extremos!.mais);
    expect(r.palpite).toContain(r.mais);
    expect(r.palpite).not.toContain(GRUPOS.find((g) => g.id === 9)!.nome);
  });
  it('das respostas juntos, só as que a pessoa já abriu, sem sinal de violência, e a mais nova', () => {
    const e = casal();
    e.casal.juntos = [];
    e.casal.frases = [];
    responder(e, 0, 9, 'Bolo de fubá', 'Feijão');
    responder(e, 1, 5, 'Praia', 'Serra');
    responder(e, 2, 3, 'Café', 'Chá', false);
    responder(e, 3, 2, 'ele me bate quando chega', 'Chá');
    expect(nossasRespostas(e, 'A').map((x) => x.A)).toEqual(['Praia', 'Bolo de fubá']);
    expect(resumoDoCasal(e, 'A', T0)!.respostas).toMatchObject({ A: 'Praia', B: 'Serra' });
    expect(resumoDoCasal(e, 'B', T0)!.respostas).toBeUndefined();
    // Uma resposta longa demais não é cortada: a anterior entra no lugar.
    responder(e, 4, 1, 'a'.repeat(config.telas.letras.resposta + 1), 'Chá');
    expect(resumoDoCasal(e, 'A', T0)!.respostas).toMatchObject({ A: 'Praia', B: 'Serra' });
    // Uma frase mais nova entra no lugar, menos a do tema de intimidade.
    e.casal.frases = [{ id: 'f9', texto: 'x', de: 'B', grupo: 9, em: T0 - DIA } as never];
    expect(resumoDoCasal(e, 'A', T0)!.frase).toBeUndefined();
    e.casal.frases.push({ id: 'f1', texto: 'Queria um domingo só nosso', de: 'B', grupo: 1, em: T0 - DIA } as never);
    const r = resumoDoCasal(e, 'A', T0)!;
    expect([r.frase?.texto, r.frase?.de, r.respostas]).toEqual(['Queria um domingo só nosso', 'B', undefined]);
  });
  it('o tema do casal só aparece quando se aproximou', () => {
    const e = casal();
    const r = resumoDoCasal(e, 'A', T0)!;
    const ordem = ['desalinhados', 'desalinhando', 'alinhando', 'alinhados'];
    if (r.tema) expect(ordem.indexOf(r.tema.para)).toBeGreaterThan(ordem.indexOf(r.tema.de));
    const f = casal();
    for (const q of ['A', 'B'] as const) A.preencherExemplo(f, q, 1, 'desalinhados', T0);
    expect(resumoDoCasal(f, 'A', T0)!.tema?.nome).not.toBe(GRUPOS.find((g) => g.id === 1)!.nome);
  });
  it('do que a pessoa escreveu, só o que foi bom, sem o que ela escondeu', () => {
    const e = casal();
    e.pessoas.A.guardados = [
      { id: '1', texto: 'Rimos muito', em: T0 - 9 * DIA, de: 'bom' },
      { id: '2', texto: 'escondido', em: T0 - 2 * DIA, de: 'bom', escondido: true },
      { id: '3', texto: 'de um tema', em: T0 - DIA, de: 4 },
      { id: '4', texto: 'solto', em: T0 - DIA },
    ];
    expect(resumoMeu(e, 'A', T0)!.escrito).toEqual({ texto: 'Rimos muito', em: T0 - 9 * DIA });
  });
  it('"Novo" some depois de assistir e volta só com resultado novo, e as telas têm fim', () => {
    const e = casal();
    const p = e.pessoas.A;
    const m = marcaDe('nosso', e, 'A', T0)!;
    expect(telasNovas(p, 'nosso', m)).toBe(true);
    marcarTelas(p, 'nosso', m);
    expect(telasNovas(p, 'nosso', marcaDe('nosso', e, 'A', T0 + DIA / 4)!)).toBe(false);
    expect(telasASeguir(e, 'A', 'nosso', T0)).toBe('meu');
    // Sem retrospectiva ainda, depois do próprio retrato só volta o do casal, e só se não foi visto.
    expect(telasASeguir(e, 'A', 'meu', T0)).toBeUndefined();
    p.telasVistas = {};
    expect(telasASeguir(e, 'A', 'meu', T0)).toBe('nosso');
    // Com relato de sofrimento, o próprio lado não é oferecido, e nada comemora.
    p.momentos = [1, 2, 3, 4].map((k) => ({ em: T0 - k * DIA, valor: 'nuvem', origem: 'app' }));
    expect([telasASeguir(e, 'A', 'nosso', T0), temFestaNasTelas(e, 'A', T0), temFestaNasTelas(e, 'B', T0)]).toEqual([undefined, false, true]);
  });
});
