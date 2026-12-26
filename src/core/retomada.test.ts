import { describe, expect, it } from 'vitest';
import { GRUPOS, RETOMADA } from '../content/grupos';
import * as A from './acoes';
import { cincoNovas, rodadaPronta, rotuloPara, SUA_PARTE, visaoDoGrupo } from './casal';
import { medirCasal } from './medicao';
import { calcular, destravar, juntas, pontos } from './niveis';
import { ladoDe, perguntasDaTrava, quantas } from './retomada';
import type { Cena, Estado, Quem, Rodada } from './tipos';
import { minhasParaEnviar } from './visao';

const T0 = new Date(2026, 5, 10, 12).getTime();
const rodada = (cenas: (number | null)[], g = 1): Rodada => ({
  inicio: T0, fim: T0, revistas: {},
  respostas: Object.fromEntries(cenas.map((c, i) => [(g - 1) * 10 + i + 1, { cena: c as Cena | null, tipo: c === null ? 'nao_sei' : 'cena', versao: 1 }])),
}) as Rodada;

describe('perguntas de marcar', () => {
  it('toda pergunta fora da segurança tem uma nova, com quatro respostas diferentes', () => {
    for (const q of GRUPOS.flatMap((g) => g.perguntas)) {
      const nova = RETOMADA[q.id];
      if (q.seguranca) { expect(nova).toBeUndefined(); continue; }
      expect(nova.tela).not.toBe(q.tela);
      expect(new Set(nova.cenas).size).toBe(4);
    }
  });
  it('começa pelas respostas do meio e depois pelas que contrariam o resto', () => {
    const fila = perguntasDaTrava(1, rodada([3, 3, 1, 3, 2, 3, 0, 3, 3, 1]));
    expect(new Set(fila.slice(0, 3))).toEqual(new Set([3, 5, 10]));
    expect(fila[3]).toBe(7);
  });
  it('não pergunta de novo o que a pessoa não quis responder, nem a segurança', () => {
    const fila = perguntasDaTrava(7, rodada([1, null, 1, 1, 1, 1, 1, 1, 1, 1], 7));
    expect(fila).not.toContain(62);
    expect(fila).not.toContain(63);
  });
  it('na segunda vez, traz primeiro as que ainda não foram revistas', () => {
    const r = rodada(Array(10).fill(1));
    const primeiras = perguntasDaTrava(1, r).slice(0, 5);
    for (const id of primeiras) r.revistas[id] = 1;
    expect(perguntasDaTrava(1, r).slice(0, 5).some((id) => primeiras.includes(id))).toBe(false);
  });
  it('a quantidade é sempre ímpar, e sempre há um lado', () => {
    expect([10, 5, 4, 3, 2, 1, 0].map((n) => quantas(Array(n).fill(1)))).toEqual([5, 5, 3, 3, 1, 1, 0]);
    expect(ladoDe({ 1: 2, 2: 3, 3: 2, 4: 0, 5: 1 })).toBe('perto');
    expect(ladoDe({ 1: 2, 2: 3, 3: 1, 4: 0, 5: 1 })).toBe('longe');
    expect(ladoDe({})).toBeUndefined();
  });
});

describe('o nível destrava', () => {
  const c = { nivel: 'afastando', vizinho: 'alinhados', claro: false } as const;
  it('vai para o lado dos dois, e a conta vale quando cada um puxa para um', () => {
    const embaixo = { nivel: 'desalinhados', vizinho: 'afastando', claro: false } as const;
    expect(destravar(embaixo, 'perto', 'perto')).toBe('afastando');
    expect(destravar({ ...embaixo, nivel: 'afastando', vizinho: 'desalinhados' }, 'longe', 'longe')).toBe('desalinhados');
    expect(destravar(embaixo, 'perto', 'longe')).toBe('desalinhados');
    expect(destravar({ ...embaixo, claro: true }, 'perto', 'perto')).toBe('desalinhados');
  });
  it('Alinhados só sai quando a conta e a maioria dos dois concordam', () => {
    const emCima = { nivel: 'alinhados', vizinho: 'afastando', claro: false } as const;
    expect(destravar(emCima, 'perto', 'perto')).toBe('alinhados');
    for (const [a, b] of [['perto', 'longe'], ['longe', 'perto'], ['longe', 'longe']] as const) expect(destravar(emCima, a, b)).toBe('afastando');
    expect(destravar(c, 'perto', 'perto')).toBe('afastando');
    expect(destravar({ ...emCima, claro: true }, 'longe', 'longe')).toBe('alinhados');
  });
  const responder = (e: Estado, q: Quem, cenas: number[], em: number) => {
    A.abrirRodada(e, q, 1, em);
    cenas.forEach((x, i) => A.responder(e, q, 1, i + 1, { cena: x as Cena, tipo: 'cena', posicao: i % 4, ms: 9000 }, em));
    A.concluirRodada(e, q, 1, em);
  };
  const casal = () => {
    const e = A.casalDeExemplo(T0);
    delete e.casal.niveis[1];
    e.casal.historico = e.casal.historico.filter((h) => h.grupo !== 1);
    for (const q of ['A', 'B'] as const) responder(e, q, [2, 2, 2, 2, 2, 2, 2, 2, 1, 2], T0);
    return e;
  };
  const marcar = (e: Estado, q: Quem, cena: number, em: number) => {
    const r = rodadaPronta(e.pessoas[q].grupos[1])!;
    A.concluirRevisao(e, q, 1, Object.fromEntries(perguntasDaTrava(1, r).slice(0, 5).map((id) => [id, cena as Cena])), em);
  };
  it('sai de "Falta confirmar" só quando os dois terminam, e o selo não conta quem puxou para onde', () => {
    const e = casal();
    expect(visaoDoGrupo(e, 1, T0).situacao).toBe('a_confirmar');
    const ve = (q: Quem) => rotuloPara(e, q, 1, visaoDoGrupo(e, 1, T0));
    expect([ve('A'), ve('B')]).toEqual(['Falta confirmar', 'Falta confirmar']);
    marcar(e, 'A', 3, T0 + 1);
    expect(visaoDoGrupo(e, 1, T0).situacao).toBe('a_confirmar');
    // Só quem já respondeu às 5 lê que terminou. Para o outro, nada muda.
    expect([ve('A'), ve('B')]).toEqual([SUA_PARTE, 'Falta confirmar']);
    const iguais = structuredClone(e);
    marcar(iguais, 'B', 3, T0 + 2);
    expect(visaoDoGrupo(iguais, 1, T0)).toMatchObject({ situacao: 'nivel', nivel: 'alinhados', podeMudar: false });
    marcar(e, 'B', 1, T0 + 2);
    expect(visaoDoGrupo(e, 1, T0)).toMatchObject({ situacao: 'nivel', podeMudar: false });
  });
  it('5 respostas novas tiram a dúvida para um dos lados, e outras 5 podem levar a qualquer nível', () => {
    const [uma, duas] = [new Set<string>(), new Set<string>()];
    for (const [a, b] of [[3, 3], [0, 0], [1, 1], [2, 2], [3, 0]]) {
      const e = casal();
      marcar(e, 'A', a, T0 + 1);
      marcar(e, 'B', b, T0 + 2);
      expect(visaoDoGrupo(e, 1, T0)).toMatchObject({ situacao: 'nivel', podeMudar: false });
      uma.add(visaoDoGrupo(e, 1, T0).nivel!);
      marcar(e, 'A', a, T0 + 3);
      marcar(e, 'B', b, T0 + 4);
      duas.add(visaoDoGrupo(e, 1, T0).nivel!);
    }
    // As novas se somam às antigas: uma rodada só não derruba um tema que estava perto de Alinhados.
    expect(uma).toEqual(new Set(['alinhados', 'afastando']));
    expect(duas).toEqual(new Set(['alinhados', 'afastando', 'desalinhados']));
  });
  const semNivel = (cenas: (number | null)[], ritmo: { posicao: number; ms: number }) => {
    const e = casal();
    delete e.casal.niveis[1];
    for (const q of ['A', 'B'] as const) e.pessoas[q].grupos[1] = { rodadas: [], versao: 0 };
    for (const q of ['A', 'B'] as const) {
      A.abrirRodada(e, q, 1, T0);
      cenas.forEach((x, i) => A.responder(e, q, 1, i + 1, { cena: x as Cena | null, tipo: x === null ? 'nao_sei' : 'cena', ...ritmo }, T0));
      A.concluirRodada(e, q, 1, T0);
    }
    return e;
  };
  const cincoDe = (e: Estado, q: Quem, cena: number, em: number) => {
    const fila = perguntasDaTrava(1, rodadaPronta(e.pessoas[q].grupos[1])!, true).slice(0, 5);
    A.concluirRevisao(e, q, 1, Object.fromEntries(fila.map((id) => [id, cena as Cena])), em);
    return fila;
  };
  it('em "Sem nível", as 5 novas começam pelas que ficaram em branco e trazem o nível', () => {
    const e = semNivel([3, 3, 3, 3, 3, 3, null, null, null, null], { posicao: 1, ms: 9000 });
    expect(visaoDoGrupo(e, 1, T0).situacao).toBe('sem_nivel');
    expect(cincoNovas(e, 'A', 1, visaoDoGrupo(e, 1, T0))).toBe('fazer');
    expect(cincoDe(e, 'A', 3, T0 + 1).slice(0, 4).sort((a, b) => a - b)).toEqual([7, 8, 9, 10]);
    expect(visaoDoGrupo(e, 1, T0).situacao).toBe('sem_nivel');
    expect([cincoNovas(e, 'A', 1, visaoDoGrupo(e, 1, T0)), cincoNovas(e, 'B', 1, visaoDoGrupo(e, 1, T0))]).toEqual(['feita', 'fazer']);
    cincoDe(e, 'B', 3, T0 + 2);
    expect(visaoDoGrupo(e, 1, T0)).toMatchObject({ situacao: 'nivel', nivel: 'alinhados' });
  });
  it('em "Sem nível", "Prefiro não responder" fica por último', () => {
    const r = rodada([3, 3, 3, 3, 3, null, null, 1, 3, 3]);
    r.respostas[6].tipo = 'prefiro_nao';
    const fila = perguntasDaTrava(1, r, true);
    expect(fila[0]).toBe(7);
    expect(fila.at(-1)).toBe(6);
    expect(perguntasDaTrava(1, r)).not.toContain(6);
  });
  const novas = (e: Estado, q: Quem, ms: number, em: number, cena = 3) => {
    const fila = perguntasDaTrava(1, rodadaPronta(e.pessoas[q].grupos[1])!, true).slice(0, 5);
    A.concluirRevisao(e, q, 1, Object.fromEntries(fila.map((id) => [id, cena as Cena])), em, fila.map((_, i) => ({ ms, posicao: i % 4 })));
  };
  const acaso = () => semNivel(Array.from({ length: 10 }, (_, i) => (i + 1 === GRUPOS[0].par[0] ? 0 : 3)), { posicao: 0, ms: 300 });
  it('respostas ao acaso: as 5 novas dos dois, com calma, trazem o nível e trocam as antigas', () => {
    const e = acaso();
    expect(visaoDoGrupo(e, 1, T0).situacao).toBe('sem_nivel');
    novas(e, 'A', 9000, T0 + 1, 1);
    expect(visaoDoGrupo(e, 1, T0).situacao).toBe('sem_nivel');
    novas(e, 'B', 9000, T0 + 2, 1);
    expect(visaoDoGrupo(e, 1, T0).situacao).toBe('nivel');
    const r = rodadaPronta(e.pessoas.A.grupos[1])!;
    for (const id of r.marcadas!) expect(juntas(r)[id]).toEqual([1]);
  });
  it('respostas ao acaso de novo: segue sem nível, oferece outras 5 e só guarda a contagem de sinais', () => {
    const e = acaso();
    novas(e, 'A', 300, T0 + 1);
    novas(e, 'B', 9000, T0 + 2);
    const v = visaoDoGrupo(e, 1, T0 + 2);
    expect(v.situacao).toBe('sem_nivel');
    expect([cincoNovas(e, 'A', 1, v), cincoNovas(e, 'B', 1, v)]).toEqual(['fazer', 'fazer']);
    expect(rodadaPronta(e.pessoas.A.grupos[1])!.ritmoNovas).toBe(1);
    expect(JSON.stringify(minhasParaEnviar(e.pessoas.A))).not.toMatch(/"ms"|"posicao"/);
    novas(e, 'A', 9000, T0 + 3);
    novas(e, 'B', 9000, T0 + 4);
    expect(visaoDoGrupo(e, 1, T0 + 4).situacao).toBe('nivel');
  });
  it('rever respostas move a bolinha na mesma medição; só os dois refazendo o tema dá direção', () => {
    const e = casal();
    marcar(e, 'A', 1, T0 + 1);
    marcar(e, 'B', 1, T0 + 2);
    const tema = (em: number) => medirCasal(e, em)!.temas.find((t) => t.grupo === 1)!;
    expect(tema(T0 + 2)).toMatchObject({ direcao: 'primeira' });
    marcar(e, 'A', 3, T0 + 3);
    marcar(e, 'B', 3, T0 + 4);
    expect(tema(T0 + 4).medicoes.map((x) => x.revisao)).toEqual([undefined, true]);
    expect(tema(T0 + 4).direcao).toBe('revista');
    responder(e, 'A', Array(10).fill(3), T0 + 5);
    expect(tema(T0 + 5).medicoes).toHaveLength(2);
    responder(e, 'B', Array(10).fill(3), T0 + 6);
    marcar(e, 'A', 3, T0 + 7);
    expect(tema(T0 + 7).medicoes.at(-1)!.revisao).toBeUndefined();
    expect(['perto', 'igual']).toContain(tema(T0 + 7).direcao);
  });
  it('a resposta original continua guardada, e a nova fica marcada como de marcar', () => {
    const e = casal();
    marcar(e, 'A', 3, T0 + 1);
    const r = rodadaPronta(e.pessoas.A.grupos[1])!;
    expect(r.marcadas).toHaveLength(5);
    for (const id of r.marcadas!) expect(r.respostas[id].cena).not.toBe(3);
    const id = r.marcadas![0];
    A.corrigirResposta(e, 'A', 1, id, 0, T0 + 2);
    expect(r.marcadas).not.toContain(id);
    expect(minhasParaEnviar(e.pessoas.A).grupos[1].rodadas.at(-1)!.marcadas).toEqual(r.marcadas);
  });
  it('a de marcar se soma à original, e a correção da pessoa troca a resposta', () => {
    const e = casal();
    marcar(e, 'A', 3, T0 + 1);
    const r = rodadaPronta(e.pessoas.A.grupos[1])!;
    const id = r.marcadas!.find((x) => r.respostas[x].cena === 2)!;
    expect(juntas(r)[id]).toEqual([2, 3]);
    expect(pontos(r)[id]).toBe(2.5);
    A.corrigirResposta(e, 'A', 1, id, 0, T0 + 2);
    expect(juntas(r)[id]).toEqual([0]);
  });
  it('o lado vai ao servidor junto com as respostas, e o vizinho nunca é o próprio nível', () => {
    const e = casal();
    marcar(e, 'A', 3, T0 + 1);
    expect(minhasParaEnviar(e.pessoas.A).grupos[1].rodadas.at(-1)!.lado).toBe('perto');
    const x = calcular({ 1: [2], 2: [2] }, { 1: [2], 2: [2] });
    expect(x.vizinho).not.toBe(x.nivel);
  });
});
