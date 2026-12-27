import { describe, expect, it } from 'vitest';
import { grupo } from '../content/grupos';
import * as A from './acoes';
import { medirCasal, medirPessoa } from './medicao';
import { DIA } from './seguranca';
import type { Cena, Estado, Quem } from './tipos';

const T0 = Date.UTC(2026, 0, 20, 12);
const casal = () => A.casalDeExemplo(T0);
/** Uma rodada com a mesma cena em todas as perguntas de sentimento e outra nas de prática. */
const responder = (e: Estado, q: Quem, g: number, sente: Cena, faz: Cena, em: number) => {
  for (const x of grupo(g).perguntas) A.responder(e, q, g, x.id, { cena: x.seguranca ? 3 : x.mede === 'sentimento' ? sente : faz, tipo: 'cena', posicao: 0, ms: 5000 }, em);
  A.concluirRodada(e, q, g, em);
};
const vazio = () => {
  const e = casal();
  for (const q of ['A', 'B'] as const) e.pessoas[q].grupos = {};
  e.casal.niveis = {};
  e.casal.historico = [];
  return e;
};
const osDois = (e: Estado, g: number, c: Cena, em = T0) => (['A', 'B'] as const).forEach((q) => responder(e, q, g, c, c, em));

describe('medição do casal', () => {
  it('traz os 15 temas, com ou sem medição, e a conta fecha', () => {
    const m = medirCasal(casal(), T0)!;
    expect(m.temas).toHaveLength(15);
    expect(Object.values(m.contagem).reduce((a, b) => a + b, 0)).toBe(15);
    expect(m.temas.find((t) => t.grupo === 2)).toMatchObject({ nivel: 'alinhados', direcao: 'perto' });
  });
  it('não leva nota nem resposta, e some quando o casal está suspenso', () => {
    const e = casal();
    expect(JSON.stringify(medirCasal(e, T0))).not.toMatch(/"(notas?|respostas|cena|base)"/);
    A.alternarPausa(e, 'B');
    expect(medirCasal(e, T0)).toBeNull();
  });
  it('sem nenhum tema dos dois, não há retrato', () => {
    const e = vazio();
    expect(medirCasal(e, T0)).toBeNull();
    responder(e, 'A', 1, 3, 3, T0);
    expect(medirCasal(e, T0)).toBeNull();
  });
  it('cruza os níveis sem chamar Desalinhados de distância', () => {
    const e = vazio();
    osDois(e, 11, 0);
    expect(medirCasal(e, T0)!.cruzamento!.texto).toMatch(/^No tema que os dois responderam, há respostas que puxam para longe/);
    osDois(e, 8, 3);
    const m = medirCasal(e, T0)!;
    expect(m.cruzamento!.texto).toBe('Afeto e admiração está em Alinhados.');
    expect(m.cruzamento!.pergunta).toContain(`levar para ${m.foco!.nome}?`);
    expect(m.foco!.grupo).toBe(11);
    expect(JSON.stringify(m.cruzamento)).not.toMatch(/dist[âa]n/);
  });
  it('liga um tema alinhado a um Desalinhado; sem nenhum, a um Desalinhando e, por último, a um Alinhando', () => {
    /** O tema 9 nunca entra, nem como exemplo nem como sugestão. */
    const para = (temas: [number, 'alinhados' | 'afastando' | 'desalinhados', (1 | -1)?][]) => {
      const e = vazio();
      for (const [g] of temas) osDois(e, g, 3);
      for (const [g, nivel, lado] of temas) {
        e.casal.niveis[g].nivel = nivel;
        e.casal.historico = [...e.casal.historico.filter((h) => h.grupo !== g), { grupo: g, nivel, em: T0, lado }];
      }
      const c = medirCasal(e, T0)!.cruzamento;
      return [c?.de, c?.para];
    };
    expect(para([[8, 'alinhados'], [4, 'afastando', 1], [5, 'afastando', -1], [11, 'desalinhados'], [9, 'desalinhados']])).toEqual([8, 11]);
    expect(para([[8, 'alinhados'], [4, 'afastando', 1], [5, 'afastando', -1], [9, 'desalinhados']])).toEqual([8, 5]);
    expect(para([[8, 'alinhados'], [4, 'afastando', 1], [9, 'desalinhados']])).toEqual([8, 4]);
    expect(para([[9, 'alinhados'], [4, 'desalinhados']])[0]).toBeUndefined();
  });
  it('só diz a direção entre medições das mesmas perguntas', () => {
    const e = vazio();
    osDois(e, 11, 0);
    expect(medirCasal(e, T0)!.temas.find((t) => t.grupo === 11)!.direcao).toBe('primeira');
    responder(e, 'A', 11, 3, 3, T0 + DIA);
    expect(medirCasal(e, T0 + DIA)!.temas.find((t) => t.grupo === 11)!).toMatchObject({ nivel: 'desalinhados', direcao: 'primeira' });
    responder(e, 'B', 11, 3, 3, T0 + DIA);
    expect(medirCasal(e, T0 + DIA)!.temas.find((t) => t.grupo === 11)!).toMatchObject({ nivel: 'alinhados', direcao: 'perto' });
    e.casal.historico[0].versao = 1;
    expect(medirCasal(e, T0 + DIA)!.temas.find((t) => t.grupo === 11)!.direcao).toBeUndefined();
  });
});

describe('medição de uma pessoa só', () => {
  it('compara o que ela sente com o que ela faz, e nunca mostra os cortes do nível', () => {
    const e = vazio();
    responder(e, 'A', 8, 3, 0, T0);
    responder(e, 'A', 11, 1, 1, T0);
    const m = medirPessoa(e.pessoas.A, 0)!;
    expect(m.temas.map((t) => [t.grupo, t.hoje])).toEqual([[8, 'sente_mais'], [11, 'perto']]);
    expect(m.extremos).toEqual({ mais: 'Afeto e admiração', menos: 'Dinheiro', empatam: [] });
    expect(m.foco.grupo).toBe(8);
    expect(m.faltam).toHaveLength(13);
    expect(JSON.stringify(m)).not.toMatch(/alinhados|afastando|sentir|distancia/);
  });
  it('não depende do par e não conta as perguntas de segurança', () => {
    const e = casal();
    const antes = JSON.stringify(medirPessoa(e.pessoas.A, 0));
    responder(e, 'B', 3, 0, 0, T0);
    expect(JSON.stringify(medirPessoa(e.pessoas.A, 0))).toBe(antes);
    const x = vazio();
    responder(x, 'A', 11, 3, 3, T0);
    const com = medirPessoa(x.pessoas.A, 0);
    const s = grupo(11).perguntas.find((q) => q.seguranca)!;
    x.pessoas.A.grupos[11].rodadas[0].respostas[s.id].cena = 0;
    expect(medirPessoa(x.pessoas.A, 0)).toEqual(com);
  });
  it('mostra de onde a bolinha saiu ao responder de novo ou rever, mesmo sem trocar de coluna', () => {
    const e = vazio();
    responder(e, 'A', 11, 2, 2, T0);
    const tema = () => medirPessoa(e.pessoas.A, 0)!.temas[0];
    expect(tema()).toMatchObject({ hoje: 'perto', lugar: 1.5 });
    expect(tema().vinha).toBeUndefined();
    responder(e, 'A', 11, 1, 3, T0 + DIA);
    expect(tema()).toMatchObject({ hoje: 'pratica_mais', antes: 'perto', vinha: 1.5 });
    const r = e.pessoas.A.grupos[11].rodadas.at(-1)!;
    const saiu = tema().lugar;
    r.revistas[grupo(11).perguntas.find((q) => q.mede === 'sentimento' && !q.seguranca)!.id] = 2;
    expect(tema()).toMatchObject({ hoje: 'pratica_mais', antes: 'pratica_mais', vinha: saiu });
    expect(tema().lugar).toBeLessThan(saiu);
  });
  it('com sinal de risco, a pergunta não puxa para perto do par', () => {
    const e = vazio();
    responder(e, 'A', 8, 3, 0, T0);
    A.salvarChecagem(e, 'A', [true, false, false, false, false], T0);
    expect(medirPessoa(e.pessoas.A, 0)!.foco.pergunta).toBe('O que é importante para você agora neste tema?');
  });
});
