import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { disseNao, guardarContestacao, guardarCurso, lerContestacao, lerCurso } from './rascunhos';
import type { CursoCinco } from './tipos';
import { minhasParaEnviar } from './visao';

const T0 = Date.UTC(2026, 0, 20, 12);
const curso = (rodada: number, texto: string): CursoCinco => ({ rodada, passo: 1, fila: [121, 122, 123, 124, 125], cenas: { 121: 2 }, textos: { 0: 'Jantamos sem falar.', 1: texto }, escreveu: false });
const comeco = () => {
  const e = A.casalDeExemplo(T0);
  return { e, p: e.pessoas.A, fim: e.pessoas.A.grupos[13].rodadas.at(-1)!.fim! };
};

describe('as 5 perguntas pela metade', () => {
  it('volta no mesmo passo, com o que já foi escrito', () => {
    const { e, p, fim } = comeco();
    guardarCurso(e, 'A', 13, curso(fim, 'Ele chegou '), T0);
    expect(lerCurso(p, 13)).toEqual({ ...curso(fim, 'Ele chegou '), em: T0 });
  });
  it('nunca sai do aparelho nem guarda sinal de violência ou o apelido do par', () => {
    const { e, p, fim } = comeco();
    guardarCurso(e, 'A', 13, curso(fim, 'O Teo me bateu ontem'), T0);
    expect(lerCurso(p, 13)!.textos[1]).toBe('');
    guardarCurso(e, 'A', 13, curso(fim, 'O Teo riu'), T0);
    expect(lerCurso(p, 13)!.textos[1]).toBe('O meu par riu');
    expect(JSON.stringify(minhasParaEnviar(p))).not.toContain('Jantamos');
  });
  it('um "não" no campo da frase é resposta, e não frase', () => {
    for (const x of ['não', 'Não.', 'nao', 'Não quero', 'Não, obrigado!', 'nada ']) expect(disseNao(x)).toBe(true);
    for (const x of ['Não quero brigar por dinheiro', 'Não me sinto ouvida', 'Quero mais tempo']) expect(disseNao(x)).toBe(false);
  });
  it('não volta se o tema foi refeito ou apagado, e some em 30 dias', () => {
    const { e, p, fim } = comeco();
    guardarCurso(e, 'A', 13, curso(fim - 1, 'x'), T0);
    expect(p.cinco[13]).toBeUndefined();
    guardarCurso(e, 'A', 13, curso(fim, 'x'), T0);
    A.preencherExemplo(e, 'A', 13, 'alinhados', T0 + 1);
    expect(lerCurso(p, 13)).toBeUndefined();
    A.limparVencidos(e, T0 + 31 * 86_400_000);
    expect(p.cinco[13]).toBeUndefined();
  });
  it('"Algo não parece certo?" guarda as escolhas só no aparelho, e recomeça se o tema foi apagado', () => {
    const { e, p } = comeco();
    const x = { passo: 'contar', motivo: 'mudou', g: 13, detalhe: 0, quando: 1, texto: 'O Teo me bateu ontem', relato: '' };
    guardarContestacao(e, 'A', x, T0);
    expect(lerContestacao(p)).toEqual({ ...x, texto: '', em: T0 });
    expect(JSON.stringify(minhasParaEnviar(p))).not.toContain('contar');
    A.limparVencidos(e, T0 + 31 * 86_400_000);
    expect(lerContestacao(p)).toBeUndefined();
    guardarContestacao(e, 'A', x, T0);
    delete p.grupos[13];
    expect(lerContestacao(p)).toBeUndefined();
  });
  it('o que uma versão antiga guardou das conversas com a IA e dos créditos sai ao abrir, e as 5 perguntas ficam', () => {
    const { e, p, fim } = comeco();
    const { textos, ...x } = curso(fim, 'Ele chegou');
    const { cinco: _nova, ...antiga } = p;
    const curso13 = { ...x, modo: 'prontas', conversa: '', etapas: { 0: { texto: textos[0] }, 1: { texto: textos[1] } } };
    e.pessoas.A = { ...antiga, iaVersao: 'v', uso: [{ id: 'c' }], creditos: { compras: [] }, permissoes: { ...p.permissoes, ia: true }, conversas: { 13: { em: T0, falas: [], curso: curso13 }, 1: { em: T0, falas: [{ texto: 'FALAANTIGA' }], curso: { ...curso13, modo: 'ia' } } } } as never;
    Object.assign(e.casal, { trio: { falas: ['FALAANTIGA'] }, conversas: [], conversasATres: 1, relatoriosComCredito: [] });
    e.aceites.push({ codigo: 'x', texto: 'ia', aceito: true, versao: 'v', em: T0 });
    A.completar(e);
    expect(lerCurso(e.pessoas.A, 13)).toEqual({ ...x, textos, em: T0 });
    expect(Object.keys(e.pessoas.A.cinco)).toEqual(['13']);
    expect(Object.keys(e.pessoas.A).filter((k) => ['conversas', 'uso', 'iaVersao', 'creditos'].includes(k))).toEqual([]);
    expect(Object.keys(e.casal).filter((k) => ['trio', 'conversas', 'conversasATres', 'relatoriosComCredito'].includes(k))).toEqual([]);
    expect(JSON.stringify(e)).not.toMatch(/FALAANTIGA|"ia"/);
  });
});
