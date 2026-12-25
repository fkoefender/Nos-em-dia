import { describe, expect, it } from 'vitest';
import * as A from './acoes';
import { analisarCasal, analisarPessoa } from './analise';
import { config } from './config';
import { medirCasal, medirPessoa } from './medicao';
import { resumoDoCasal, resumoMeu } from './resumo';
import { DIA } from './seguranca';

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
});
