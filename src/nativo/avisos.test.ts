import { beforeEach, describe, expect, it, vi } from 'vitest';

const { marcadas, devagar } = vi.hoisted(() => ({ marcadas: [] as { titulo: string; date: number }[], devagar: () => new Promise((ok) => setTimeout(ok, 1)) }));
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('expo-task-manager', () => ({ defineTask: () => {} }));
vi.mock('./guardar', () => ({ ler: async () => null, gravar: async () => {}, apagar: async () => {} }));
vi.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { DEFAULT: 3 },
  registerTaskAsync: async () => {},
  setNotificationCategoryAsync: devagar,
  setNotificationChannelAsync: devagar,
  cancelAllScheduledNotificationsAsync: async () => { await devagar(); marcadas.length = 0; },
  scheduleNotificationAsync: async (n: { content: { title: string }; trigger: { date: number } }) => { await devagar(); marcadas.push({ titulo: n.content.title, date: n.trigger.date }); },
}));

import * as A from '../core/acoes';
import { agendar } from './avisos';

function ligado() {
  const e = A.estadoInicial();
  const p = e.pessoas[e.ativa];
  p.avisos.ligados = true;
  p.agenda = [8, 12, 18].map((h) => ({ em: Date.now() + h * 3_600_000, tipo: 'momento' as const, porque: 'sorteio' as const }));
  return e;
}

describe('as notificações marcadas no celular', () => {
  beforeEach(() => void (marcadas.length = 0));

  it('dois pedidos quase juntos marcam cada notificação uma vez só', async () => {
    const e = ligado();
    await agendar(e, e.ativa);
    const certas = marcadas.map((m) => m.date);
    expect(new Set(certas).size).toBe(certas.length);
    await Promise.all([agendar(e, e.ativa), agendar(e, e.ativa), agendar(e, e.ativa)]);
    expect(marcadas).toHaveLength(certas.length);
  });

  it('vale o último pedido: desligar logo depois de ligar não deixa nenhuma marcada', async () => {
    const e = ligado();
    const desligado = structuredClone(e);
    desligado.pessoas[e.ativa].avisos.ligados = false;
    await Promise.all([agendar(e, e.ativa), agendar(desligado, e.ativa)]);
    expect(marcadas).toEqual([]);
  });

  it('um pedido que falha não impede o seguinte', async () => {
    const e = ligado();
    await expect(agendar({} as never, e.ativa)).rejects.toThrow();
    await agendar(e, e.ativa);
    expect(marcadas.length).toBeGreaterThan(0);
  });
});
