import { PermissionsAndroid, Platform } from 'react-native';
import { EntityTypes, getCalendars, listEvents } from 'expo-calendar';
import { createEventInCalendarAsync } from 'expo-calendar/legacy';
import { CALENDARIO } from '../content/textos';
import { config } from '../core/config';
import type { DoCalendario } from '../core/datas';
import { diaDe, type Dia } from '../core/inicioJuntos';

/** Antes do iOS 17, abrir esta tela exigiria acesso à agenda. Para escrever nela, o app nunca pede acesso. */
export const temCalendario = Platform.OS === 'android' || parseInt(String(Platform.Version), 10) >= 17;

/** Abre a tela do próprio calendário, só com título neutro, dia e hora. Quem salva é a pessoa. */
export async function porNoCalendario(quando: number): Promise<string> {
  try {
    const r = await createEventInCalendarAsync({
      title: CALENDARIO.titulo,
      startDate: new Date(quando),
      endDate: new Date(quando + config.lembretes.calendarioMinutos * 60_000),
    });
    return r.action === 'saved' ? 'Salvo no seu calendário.' : '';
  } catch {
    return 'Não deu para abrir o calendário.';
  }
}

/** Só no Android por enquanto. No iPhone, falta declarar o motivo da leitura. */
export const temLeitura = Platform.OS === 'android';
const DOZE_MESES = 366 * 86_400_000;
/**
 * Lê os próximos 12 meses, só quando a pessoa pede. A permissão é a de leitura: a de escrever nem está no app.
 * Daqui saem apenas o nome, o dia e se repete todo ano. Local, convidados e notas são ignorados e nunca guardados.
 */
export async function lerCalendario(): Promise<DoCalendario[] | 'negado'> {
  if ((await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_CALENDAR)) !== PermissionsAndroid.RESULTS.GRANTED) return 'negado';
  const calendarios = await getCalendars(EntityTypes.EVENT);
  const hoje = Date.now();
  const eventos = calendarios.length ? await listEvents(calendarios, new Date(hoje), new Date(hoje + DOZE_MESES)) : [];
  return eventos.map((x) => {
    const em = new Date(x.startDate);
    // O dia inteiro começa à meia-noite de Greenwich. Pela hora daqui, cairia na véspera.
    return { nome: x.title ?? '', dia: x.allDay ? (em.toISOString().slice(0, 10) as Dia) : diaDe(em.getTime()), todoAno: String(x.recurrenceRule?.frequency ?? '').toLowerCase() === 'yearly' };
  });
}
