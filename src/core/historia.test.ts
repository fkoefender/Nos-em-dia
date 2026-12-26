import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { nossaLinha, nossosDias } from './historia';
import { marcaDeAberto } from './juntos';

const T0 = Date.UTC(2026, 0, 10, 12);

describe('história da relação', () => {
  it('fica vazia antes de os dois se ligarem', () => {
    const e = A.estadoInicial();
    A.entrar(e, 'A', { estatisticas: false, percurso: false }, T0);
    expect(nossaLinha(e, 'A', T0)).toEqual([]);
  });
  it('conta o caminho do casal, do mais novo ao mais antigo, e diz para onde cada tema foi', () => {
    const e = A.casalDeExemplo(T0);
    const l = nossaLinha(e, 'A', T0);
    expect(l.map((x) => x.em)).toEqual([...l.map((x) => x.em)].sort((a, b) => b - a));
    expect(l.at(-1)!.texto).toBe('Vocês passaram a usar o app como casal.');
    expect(l.some((x) => x.texto.startsWith('Vocês combinaram'))).toBe(true);
    expect(l.some((x) => /relatório|retrato da semana/i.test(x.texto))).toBe(false);
    // O combinado que ainda vale se apaga no Retrato; o que terminou, aqui.
    const combinou = (em: number) => nossaLinha(e, 'A', em).filter((x) => x.texto.startsWith('Vocês combinaram'));
    expect(combinou(T0).some((x) => x.apagar)).toBe(false);
    expect(combinou(T0 + 30 * 86_400_000).every((x) => x.apagar)).toBe(true);
    // Cada um só apaga a própria frase.
    expect(l.filter((x) => x.apagar?.tipo === 'frase')).toHaveLength(e.casal.frases.filter((f) => f.de === 'A').length);
    expect(l.map((x) => x.texto)).toContain('Comunicação: de Desalinhando para Alinhados.');
    expect(l.some((x) => /: primeiro retrato de vocês, em /.test(x.texto))).toBe(true);
  });
  it('some por inteiro quando o resultado do casal está fora do ar', () => {
    const e = A.casalDeExemplo(T0);
    A.alternarPausa(e, 'B');
    expect(nossaLinha(e, 'A', T0)).toEqual([]);
  });
  it('o calendário dos dois junta só o que os dois já veem, sem resposta nem quem respondeu antes', () => {
    const e = A.casalDeExemplo(T0);
    const DIA = 86_400_000;
    e.pessoas.B.desejos.push({ id: 'd9', texto: 'guardado só para o Teo', em: T0 - DIA, doCasal: false } as (typeof e.pessoas.B.desejos)[number]);
    const junto = (id: string, A?: object, B?: object) => ({ id, tipo: 'pergunta' as const, vez: 1, tema: 0, partes: { ...(A && { A: { em: T0 - 3 * DIA, texto: 'resposta da Lua' } }), ...(B && { B: { em: T0 - DIA, texto: 'resposta do Teo' } }) } });
    e.casal.juntos = [junto('pronta', {}, {}), junto('metade', undefined, {})];
    const perguntas = (q: 'A' | 'B') => nossosDias(e, q, T0).filter((x) => x.tipo === 'pergunta');
    // Enquanto a pessoa não abre, nem o dia aparece; a que falta alguém responder não aparece para ninguém.
    expect(perguntas('A')).toEqual([]);
    e.pessoas.A.juntosAbertos = [marcaDeAberto(e.casal.juntos[0])];
    expect(perguntas('A').map((x) => x.em)).toEqual([T0 - DIA]);
    expect(perguntas('B')).toEqual([]);
    const l = nossosDias(e, 'A', T0);
    expect(JSON.stringify(l)).not.toMatch(/resposta d|guardado só/);
    expect(l.some((x) => x.tipo === 'retrato') && l.some((x) => x.tipo === 'combinados')).toBe(true);
    expect(l.map((x) => x.em)).toEqual([...l.map((x) => x.em)].sort((a, b) => b - a));
    A.alternarPausa(e, 'B');
    expect(nossosDias(e, 'A', T0)).toEqual([]);
  });
  it('desfazer o vínculo apaga os toques das telas do casal, nos dois, e deixa os da própria pessoa', () => {
    const e = A.casalDeExemplo(T0);
    const toque = (tela: string) => ({ tela, tipo: 'botao' as const, ordem: 1, segundos: 1, semana: T0, versao: '1' });
    for (const q of ['A', 'B'] as const) e.percurso[q].toques = [toque('Combinados'), toque('Olhar')];
    A.desfazerVinculo(e);
    for (const q of ['A', 'B'] as const) expect(e.percurso[q].toques.map((x) => x.tela)).toEqual(['Olhar']);
  });
  it('na prévia, duas pessoas que já entraram ficam conectadas; quem desfez o vínculo não', () => {
    const e = A.estadoInicial();
    for (const q of ['A', 'B'] as const) A.entrar(e, q, { estatisticas: false, percurso: false }, T0);
    A.juntarNaPrevia(e, T0);
    expect(e.casal.conectou).toEqual({ A: true, B: true });
    expect(e.casal.ativo).toBe(false);
    A.desfazerVinculo(e);
    A.juntarNaPrevia(e, T0);
    expect(e.casal.conectou).toEqual({ A: false, B: false });
  });
});
