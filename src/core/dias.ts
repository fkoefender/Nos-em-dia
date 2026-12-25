import { config } from './config';
import { inicioDoDia } from './momentos';
import { DIA } from './seguranca';

/** Dias de calendário: ontem à noite já conta 1. */
export const diasDesde = (em: number, agora: number) => Math.max(0, Math.round((inicioDoDia(agora) - inicioDoDia(em)) / DIA));
export const haDias = (n: number) => (n === 0 ? 'hoje' : n === 1 ? 'ontem' : `há ${n} dias`);

export type Tom = 'amarelo' | 'laranja' | 'vermelho';
/** A cor de um tema sem atualizar. Sem cor, ele está em dia. */
export function tomDosDias(n: number): Tom | undefined {
  const c = config.temaAtualizado;
  return n > c.vermelho ? 'vermelho' : n > c.laranja ? 'laranja' : n > c.amarelo ? 'amarelo' : undefined;
}
