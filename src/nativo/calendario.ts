import { Platform } from 'react-native';
import { createEventInCalendarAsync } from 'expo-calendar/legacy';
import { CALENDARIO } from '../content/textos';
import { config } from '../core/config';

/** Antes do iOS 17, abrir esta tela exigiria acesso à agenda. O app nunca pede esse acesso. */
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
