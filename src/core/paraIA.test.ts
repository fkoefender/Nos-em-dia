import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { TEMAS } from '../content/grupos';
import { VERSAO_IA } from '../content/textos';
import { rodadaPronta } from './casal';
import { respostasParaIA } from './paraIA';

const T0 = Date.UTC(2026, 0, 10, 12);

describe('o que a IA recebe das respostas', () => {
  it('são as da própria pessoa no tema, sem segurança nem Carinho e intimidade', () => {
    const { A: lua } = A.casalDeExemplo(T0).pessoas;
    let comSeguranca = 0;
    for (const G of TEMAS) {
      const r = respostasParaIA(lua, G.id);
      if (G.opcional || !rodadaPronta(lua.grupos[G.id])) { expect(r).toEqual({}); continue; }
      comSeguranca += G.perguntas.filter((q) => q.seguranca).length;
      for (const q of G.perguntas.filter((x) => x.seguranca)) expect(r).not.toHaveProperty(String(q.id));
      expect(r).not.toHaveProperty('62');
      expect(r).not.toHaveProperty('68');
      for (const id of Object.keys(r)) expect(G.perguntas.some((q) => q.id === +id)).toBe(true);
    }
    expect(comSeguranca).toBeGreaterThan(0);
  });
  it('vale a resposta mudada nesta conversa, depois a revista, e não a de marcar, que é de outra pergunta', () => {
    const { A: lua } = A.casalDeExemplo(T0).pessoas;
    const G = TEMAS.find((x) => !x.opcional && rodadaPronta(lua.grupos[x.id]))!;
    const r = rodadaPronta(lua.grupos[G.id])!;
    const [a, b, c] = G.perguntas.filter((q) => !q.seguranca && r.respostas[q.id]).map((q) => q.id);
    for (const id of [a, b, c]) r.respostas[id] = { ...r.respostas[id], cena: 0 };
    r.revistas = { [b]: 2, [c]: 3 };
    r.marcadas = [c];
    expect(respostasParaIA(lua, G.id, { [a]: 1 })).toMatchObject({ [a]: 1, [b]: 2, [c]: 0 });
  });
  it('quem aceitou o texto de antes precisa aceitar de novo; quem leu o atual, não', () => {
    const e = A.casalDeExemplo(T0);
    e.pessoas.A.permissoes.ia = true;
    delete e.pessoas.A.iaVersao;
    A.mudarPermissao(e, 'B', 'ia', true, T0);
    A.completar(e);
    expect([e.pessoas.A.permissoes.ia, e.pessoas.B.permissoes.ia]).toEqual([false, true]);
    expect(e.aceites.at(-1)).toMatchObject({ texto: 'ia', aceito: true, versao: VERSAO_IA });
    expect(VERSAO_IA.length).toBeLessThanOrEqual(20);
  });
});
