import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { minhaLinha, nossaLinha } from './historia';

const T0 = Date.UTC(2026, 0, 10, 12);

describe('história da relação', () => {
  it('já mostra algo no primeiro dia, antes de qualquer resposta', () => {
    const e = A.estadoInicial();
    A.entrar(e, 'A', { estatisticas: false, percurso: false }, T0);
    expect(minhaLinha(e, 'A')).toEqual([{ em: T0, texto: 'Você começou a usar o app.' }]);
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
