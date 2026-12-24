import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { Estado, Quem } from '../core/tipos';
import { lembretesVisiveis } from '../core/acoes';

const CANAL = 'momentos';

/** Botões da notificação. No iPhone, responder exige desbloqueio. No Android, o toque abre o app, que pede o desbloqueio. */
async function preparar(aberto: boolean) {
  const opcoes = { isAuthenticationRequired: true, opensAppToForeground: Platform.OS === 'android' };
  await Notifications.setNotificationCategoryAsync('momento', [
    { identifier: 'sol', buttonTitle: aberto ? 'Sim' : 'Sol', options: opcoes },
    { identifier: 'nuvem', buttonTitle: aberto ? 'Não' : 'Nuvem', options: opcoes },
    { identifier: 'agora_nao', buttonTitle: 'Agora não', options: { opensAppToForeground: false } },
  ]);
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, { name: 'Avisos do app', importance: Notifications.AndroidImportance.DEFAULT });
  }
}

export async function pedirPermissao(): Promise<boolean> {
  if (Platform.OS === 'android') await preparar(false);
  return (await Notifications.requestPermissionsAsync()).granted;
}

export async function agendar(e: Estado, q: Quem) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const p = e.pessoas[q];
  if (!p.avisos.ligados) return;
  await preparar(p.avisos.aberto);
  const em = (date: number) => ({ type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CANAL }) as const;
  for (const a of p.agenda) {
    await Notifications.scheduleNotificationAsync({
      content:
        a.tipo === 'momento'
          ? { title: p.avisos.aberto ? 'Está se sentindo amado(a) agora?' : 'Como está agora?', categoryIdentifier: 'momento', data: { enviadoEm: a.em } }
          : a.tipo === 'plano'
            ? { title: 'Você tem uma novidade no app' }
            : { title: 'Você tem uma pergunta para continuar', data: { abrir: 'pergunta' } },
      trigger: em(a.em),
    });
  }
  for (const l of lembretesVisiveis(e, q)) {
    if (!l.feito && l.quando > Date.now()) await Notifications.scheduleNotificationAsync({ content: { title: 'Você tem um lembrete' }, trigger: em(l.quando) });
  }
}

export function ouvirRespostas(aoResponder: (enviadoEm: number, valor: 'sol' | 'nuvem' | 'agora_nao') => void) {
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    const enviadoEm = r.notification.request.content.data?.enviadoEm;
    const v = r.actionIdentifier;
    if (typeof enviadoEm === 'number' && (v === 'sol' || v === 'nuvem' || v === 'agora_nao')) aoResponder(enviadoEm, v);
  });
  return () => sub.remove();
}
