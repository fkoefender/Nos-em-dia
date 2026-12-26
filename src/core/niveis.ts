import { config } from './config';
import { semente, sorteador } from './acaso';
import type { Cena, Nivel, Quem, Resposta, Ritmo, Rodada } from './tipos';
import { grupo, GRUPOS, quemRecebe } from '../content/grupos';

export type Pontos = Record<number, number>;
/** As respostas de cada pergunta que entram na conta: uma, ou duas quando a pessoa também respondeu à de marcar. */
export type Juntas = Record<number, Cena[]>;

const media = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0);

/** Respostas da primeira vez com os três sinais de clique ao acaso: pressa, sempre a mesma posição e duas que se contrariam. */
export function aoAcaso(r: Rodada): boolean {
  const par = GRUPOS.find((g) => g.par.some((id) => id in r.respostas))?.par;
  const [x, y] = (par ?? []).map((id) => r.respostas[id]?.cena);
  return (r.ritmo ?? 0) >= 2 && x != null && y != null && Math.abs(x - y) >= config.validade.diferencaPar;
}

/** A pergunta de marcar se soma à original. Já a correção da própria pessoa, ou uma original marcada ao acaso, dá lugar à nova. */
export function juntas(r: Rodada): Juntas {
  const saida: Juntas = {};
  const soma = (id: number) => r.marcadas?.includes(id) && !aoAcaso(r);
  for (const [id, resp] of Object.entries(r.respostas)) {
    const nova = r.revistas[+id];
    const lista = nova === undefined ? [resp.cena] : soma(+id) ? [resp.cena, nova] : [nova];
    const valem = lista.filter((c) => c !== null);
    if (valem.length) saida[+id] = valem;
  }
  return saida;
}

const medias = (j: Juntas): Pontos => Object.fromEntries(Object.entries(j).map(([id, v]) => [id, media(v)]));

/** Quanto vale cada pergunta no cálculo, de 0 a 3. Com duas respostas, é a média delas. */
export const pontos = (r: Rodada): Pontos => medias(juntas(r));

export const nota = (p: Pontos): number => (media(Object.values(p)) / 3) * 100;

export const emComum = (a: Pontos, b: Pontos): number[] => Object.keys(a).map(Number).filter((id) => id in b);

/**
 * O quanto os dois contam histórias diferentes. O que um fez é comparado com o que o outro sentiu ao receber,
 * porque comparar o que cada um fez não diz se os dois veem a mesma coisa. Sem essa outra metade, compara a mesma pergunta.
 */
export function distancia(a: Pontos, b: Pontos): number {
  const diferencas = emComum(a, b).flatMap((id) => {
    const recebe = quemRecebe(id);
    const dois = recebe === undefined ? [] : [[a[recebe], b[id]], [b[recebe], a[id]]].filter(([x]) => x !== undefined);
    return (dois.length ? dois : [[a[id], b[id]]]).map(([x, y]) => Math.abs(x - y));
  });
  return (media(diferencas) / 3) * 100;
}

/** Um número só para dizer se o alinhamento subiu ou caiu: a menor nota menos a distância. Nunca sai do cálculo. */
export const alinhamento = (a: Pontos, b: Pontos): number => Math.min(nota(a), nota(b)) - distancia(a, b);

/** Dentro do nível do meio, de que lado o tema está mais perto: 1 é o de Alinhados. Vale a pior parte entre a nota e a distância. */
export function ladoDoMeio({ A, B }: Record<Quem, number>, dist: number): 1 | -1 {
  const c = config.cortes;
  const notas = (Math.min(A, B) - c.baixo) / (c.alto - c.baixo);
  const perto = (c.distanciaDesalinhados - dist) / (c.distanciaDesalinhados - c.distanciaAlinhados);
  return Math.min(notas, perto) >= 0.5 ? 1 : -1;
}

/** A ordem importa: Desalinhados é conferido antes de Alinhados. */
export function classificar(notaA: number, notaB: number, dist: number): Nivel {
  const c = config.cortes;
  // Evita que 66,666… ou 29,999… troquem de lado por arredondamento da máquina.
  const [a, b, d] = [notaA, notaB, dist].map((x) => Math.round(x * 1e6) / 1e6);
  if (Math.min(a, b) < c.baixo || d >= c.distanciaDesalinhados) return 'desalinhados';
  if (a >= c.alto && b >= c.alto && d <= c.distanciaAlinhados) return 'alinhados';
  return 'afastando';
}

/** Troca algumas respostas pela vizinha. Cada uma balança sozinha, antes da média. */
function balancar(j: Juntas, r: () => number): Pontos {
  const saida: Pontos = {};
  for (const id in j) {
    saida[id] = media(j[id].map((c) => (r() < config.margem.chanceVizinha ? (c === 0 ? 1 : c === 3 ? 2 : c + (r() < 0.5 ? -1 : 1)) : c)));
  }
  return saida;
}

const ORDEM: Nivel[] = ['desalinhados', 'afastando', 'alinhados'];

/**
 * Entre dois níveis, decide o lado para onde os dois puxaram. Se cada um puxou para um lado, vale a conta.
 * Alinhados pede mais: a conta e a maioria dos dois. A maioria sozinha já vale no meio da escala, bem antes do corte de Alinhados.
 */
export function destravar(c: { nivel: Nivel; vizinho: Nivel; claro: boolean }, a: Rodada['lado'], b: Rodada['lado']): Nivel {
  if (c.claro || !a || !b) return c.nivel;
  if (c.nivel === 'alinhados') return a === 'perto' && b === 'perto' ? c.nivel : 'afastando';
  if (c.vizinho === 'alinhados' || a !== b) return c.nivel;
  const [menor, maior] = [c.nivel, c.vizinho].sort((x, y) => ORDEM.indexOf(x) - ORDEM.indexOf(y));
  return a === 'perto' ? maior : menor;
}

/** Nível do grupo e em que parte das repetições ele se mantém. */
export function calcular(ja: Juntas, jb: Juntas) {
  const [a, b] = [medias(ja), medias(jb)];
  const nivel = classificar(nota(a), nota(b), distancia(a, b));
  const r = sorteador(semente(JSON.stringify([a, b])));
  const n = config.margem.repeticoes;
  const vezes: Record<Nivel, number> = { desalinhados: 0, afastando: 0, alinhados: 0 };
  for (let i = 0; i < n; i++) {
    const [x, y] = [balancar(ja, r), balancar(jb, r)];
    vezes[classificar(nota(x), nota(y), distancia(x, y))]++;
  }
  const firmeza = vezes[nivel] / n;
  /** O outro nível em que o tema mais cai quando uma resposta muda. */
  const vizinho = ORDEM.filter((x) => x !== nivel).sort((x, y) => vezes[y] - vezes[x])[0];
  return { nivel, vizinho, firmeza, claro: firmeza >= config.margem.minimoClaro, notas: { A: nota(a), B: nota(b) } };
}

/** Diferença entre sentir e praticar. Vai só para a própria pessoa. */
export function sentirPraticar(grupoId: number, p: Pontos) {
  const parte = (mede: string): Pontos =>
    Object.fromEntries(grupo(grupoId).perguntas.filter((q) => q.mede === mede && q.id in p).map((q) => [q.id, p[q.id]]));
  const s = parte('sentimento');
  const pr = parte('pratica');
  const sentir = nota(s);
  const praticar = nota(pr);
  const suficiente = Object.keys(s).length >= 3 && Object.keys(pr).length >= 3;
  const dif = Math.round((sentir - praticar) * 1e6) / 1e6;
  const aviso = !suficiente ? null : dif >= config.avisoSentirPraticar ? 'sente_mais' : dif <= -config.avisoSentirPraticar ? 'pratica_mais' : 'perto';
  return { sentir, praticar, aviso } as const;
}

export type Confianca = 'confiavel' | 'rever' | 'insuficiente';

/** Resposta pensada, e não clique ao acaso. As perguntas de segurança ficam fora dos sinais. */
export function lerRitmo(lista: Ritmo[]): number {
  const v = config.validade;
  const rapido = media(lista.map((x) => x.ms ?? Infinity)) < v.segundosPorPergunta * 1000;
  const porPosicao = [0, 1, 2, 3].map((i) => lista.filter((x) => x.posicao === i).length);
  return Number(rapido) + Number(Math.max(...porPosicao) / lista.length >= v.mesmaPosicao);
}

/** Ao fim da rodada, guarda só a contagem de sinais e apaga o tempo e a posição de cada resposta. */
export function esquecerRitmo(grupoId: number, r: Rodada) {
  if (!r.fim || r.ritmo !== undefined) return;
  const lista = grupo(grupoId).perguntas.filter((q) => !q.seguranca && r.respostas[q.id]?.cena != null).map((q) => r.respostas[q.id]);
  r.ritmo = lista.length ? lerRitmo(lista) : 0;
  apagarRitmo(r);
}

export function apagarRitmo(r: Rodada) {
  for (const x of Object.values(r.respostas)) {
    delete x.ms;
    delete x.posicao;
  }
}

export function confianca(grupoId: number, r: Rodada): Confianca {
  const g = grupo(grupoId);
  // Tudo ao acaso, e as perguntas novas também com pressa ou sempre no mesmo lugar: o tema segue sem nível e oferece outras.
  if (aoAcaso(r) && r.ritmoNovas) return 'insuficiente';
  const validas = Object.keys(juntas(r)).length;
  if (validas < config.minimoEmComum) return 'insuficiente';
  const lista: Resposta[] = g.perguntas.filter((q) => !q.seguranca && r.respostas[q.id]?.cena != null).map((q) => r.respostas[q.id]);
  let sinais = r.ritmo ?? lerRitmo(lista);
  const [x, y] = g.par.map((id) => r.revistas[id] ?? r.respostas[id]?.cena);
  if (x != null && y != null && Math.abs(x - y) >= config.validade.diferencaPar) sinais++;
  // Quem respondeu às perguntas novas já parou para rever o tema: a dúvida fica, mas o nível pode sair.
  if (r.revisadoEm && Object.keys(r.revistas).length >= 3) sinais = Math.min(sinais, 2);
  return sinais >= 3 ? 'insuficiente' : sinais === 2 ? 'rever' : 'confiavel';
}

export type Revisao = 'firme' | 'oscila' | 'nao_sustenta';
export function lerRevisao(r: Rodada): Revisao {
  const mudancas = Object.keys(r.revistas).map((id) => {
    const antes = r.respostas[+id]?.cena;
    return antes == null ? 0 : Math.abs(antes - r.revistas[+id]);
  });
  if (mudancas.filter((m) => m >= 2).length >= 2) return 'nao_sustenta';
  const poucas = Math.max(1, Math.floor(mudancas.length / 2));
  return mudancas.filter((m) => m > 0).length <= poucas && Math.max(0, ...mudancas) <= 1 ? 'firme' : 'oscila';
}
