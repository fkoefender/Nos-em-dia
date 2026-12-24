import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { disseNao, guardarCurso, lerCurso } from './rascunhos';
import type { CursoConversa } from './tipos';
import { minhasParaEnviar } from './visao';

const T0 = Date.UTC(2026, 0, 20, 12);
const etapa = (texto: string) => ({ texto, relato: null, sugerida: null, recado: '' });
const curso = (rodada: number, texto: string): CursoConversa => ({ rodada, modo: 'prontas', conversa: '', passo: 1, cenas: { 1: 2 }, etapas: { 0: { ...etapa(''), relato: 'Jantamos sem falar.' }, 1: etapa(texto) }, escreveu: false });
const comeco = () => {
  const e = A.casalDeExemplo(T0);
  return { e, p: e.pessoas.A, fim: e.pessoas.A.grupos[13].rodadas.at(-1)!.fim! };
};

describe('conversa pela metade', () => {
  it('volta no mesmo passo, com o que já foi escrito', () => {
    const { e, p, fim } = comeco();
    guardarCurso(e, 'A', 13, 'curso', curso(fim, 'Ele chegou '), T0);
    expect(lerCurso(p, 13, 'curso')).toEqual(curso(fim, 'Ele chegou '));
    expect(p.conversas[13].falas).toEqual([]);
  });
  it('nunca sai do aparelho nem guarda sinal de violência ou o apelido do par', () => {
    const { e, p, fim } = comeco();
    guardarCurso(e, 'A', 13, 'curso', curso(fim, 'O Teo me bateu ontem'), T0);
    expect(lerCurso(p, 13, 'curso')!.etapas[1].texto).toBe('');
    guardarCurso(e, 'A', 13, 'curso', curso(fim, 'O Teo riu'), T0);
    expect(lerCurso(p, 13, 'curso')!.etapas[1].texto).toBe('O meu par riu');
    expect(JSON.stringify(minhasParaEnviar(p))).not.toContain('Jantamos');
  });
  it('um "não" no campo da frase é resposta, e não frase', () => {
    for (const x of ['não', 'Não.', 'nao', 'Não quero', 'Não, obrigado!', 'nada ']) expect(disseNao(x)).toBe(true);
    for (const x of ['Não quero brigar por dinheiro', 'Não me sinto ouvida', 'Quero mais tempo']) expect(disseNao(x)).toBe(false);
  });
  it('não volta se o tema foi refeito ou apagado, e some em 30 dias', () => {
    const { e, p, fim } = comeco();
    guardarCurso(e, 'A', 13, 'curso', curso(fim - 1, 'x'), T0);
    expect(p.conversas[13]).toBeUndefined();
    guardarCurso(e, 'A', 13, 'curso', curso(fim, 'x'), T0);
    A.preencherExemplo(e, 'A', 13, 'alinhados', T0 + 1);
    expect(lerCurso(p, 13, 'curso')).toBeUndefined();
    A.limparVencidos(e, T0 + 31 * 86_400_000);
    expect(p.conversas[13]).toBeUndefined();
  });
});
