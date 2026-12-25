import { grupo, RETOMADA } from '../content/grupos';
import { config } from './config';
import { pontos } from './niveis';
import type { Cena, Rodada } from './tipos';

/**
 * As perguntas do tema que travaram o resultado, da que mais pesa para a que menos pesa.
 * Usa só as respostas da própria pessoa: se as do par entrassem na conta, a escolha das perguntas
 * mostraria onde os dois responderam diferente.
 * Em "Sem nível" faltam respostas: aí entram primeiro, com a pergunta nova, as marcadas com "Não sei".
 * As marcadas com "Prefiro não responder" ficam por último: ali a pessoa já disse não. Ela pode trocar qualquer uma.
 */
export function perguntasDaTrava(g: number, r: Rodada, semNivel = false): number[] {
  const p = pontos(r);
  const ids = grupo(g).perguntas.filter((q) => (semNivel || q.id in p) && RETOMADA[q.id]).map((q) => q.id);
  const dadas = ids.filter((id) => id in p);
  const media = dadas.reduce((s, id) => s + p[id], 0) / (dadas.length || 1);
  // Resposta do meio não puxa para lado nenhum. Depois dela, trava a que contraria o resto do tema.
  const peso = (id: number) => (!(id in p) ? 9 : (p[id] >= 1 && p[id] <= 2 ? 3 : 0) + Math.abs(p[id] - media));
  const recusada = (id: number) => Number(!(id in p) && r.respostas[id]?.tipo === 'prefiro_nao');
  const vista = (id: number) => Number(id in r.revistas);
  return ids.sort((a, b) => recusada(a) - recusada(b) || vista(a) - vista(b) || peso(b) - peso(a) || a - b);
}

/** Sempre um número ímpar, para um lado ter mais respostas do que o outro. */
export const quantas = (fila: number[]) => {
  const n = Math.min(config.retomada.perguntas, fila.length);
  return n % 2 ? n : Math.max(0, n - 1);
};

/** Para que lado a maioria das respostas puxou. */
export function ladoDe(cenas: Record<number, Cena>): Rodada['lado'] {
  const v = Object.values(cenas);
  if (!v.length) return undefined;
  return v.filter((c) => c >= 2).length * 2 > v.length ? 'perto' : 'longe';
}
