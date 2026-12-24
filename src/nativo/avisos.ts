import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { config } from '../core/config';
import type { Estado, Quem, RespostaAviso } from '../core/tipos';
import { outra } from '../core/tipos';
import { perguntaDoAviso } from '../core/momentos';
import { TITULO_LEMBRETE } from '../content/textos';
import { lembretesVisiveis, semanasAdiante } from '../core/acoes';

const CANAL = 'momentos';

/** Botões da notificação. No iPhone, responder exige desbloqueio. No Android, o toque abre o app, que pede o desbloqueio. */
async function preparar() {
  const opcoes = { isAuthenticationRequired: true, opensAppToForeground: Platform.OS === 'android' };
  const sentir = [
    { identifier: 'sol', buttonTitle: '☀ Sol', options: opcoes },
    { identifier: 'nuvem', buttonTitle: '☁ Nuvem', options: opcoes },
  ];
  const semAbrir = { opensAppToForeground: false };
  await Notifications.setNotificationCategoryAsync('momento', [...sentir, { identifier: 'adiar', buttonTitle: `🕧 ${config.avisos.adiarMinutos} min`, options: semAbrir }]);
  await Notifications.setNotificationCategoryAsync('momento_volta', [...sentir, { identifier: 'pulou', buttonTitle: 'Pular', options: semAbrir }]);
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, { name: 'Avisos do app', importance: Notifications.AndroidImportance.DEFAULT });
  }
}

export async function pedirPermissao(): Promise<boolean> {
  if (Platform.OS === 'android') await preparar();
  return (await Notifications.requestPermissionsAsync()).granted;
}

export async function agendar(e: Estado, q: Quem) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const p = e.pessoas[q];
  if (!p.avisos.ligados) return;
  await preparar();
  const em = (date: number) => ({ type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CANAL }) as const;
  for (const a of p.agenda) {
    await Notifications.scheduleNotificationAsync({
      content:
        a.tipo === 'momento'
          ? { title: perguntaDoAviso(p, e.pessoas[outra(q)].apelido), categoryIdentifier: a.adiadaDe ? 'momento_volta' : 'momento', data: { enviadoEm: a.em } }
          : a.tipo === 'plano'
            ? { title: 'Você tem uma novidade no app' }
            : { title: 'Você tem uma pergunta para continuar', data: { abrir: 'pergunta' } },
      trigger: em(a.em),
    });
  }
  for (const l of lembretesVisiveis(e, q)) {
    if (l.feito) continue;
    const vezes = l.semanal ? Array.from({ length: config.lembretes.semanasMarcadas }, (_, n) => semanasAdiante(l.quando, Date.now(), n)) : [l.quando];
    for (const t of vezes) if (t > Date.now()) await Notifications.scheduleNotificationAsync({ content: { title: TITULO_LEMBRETE }, trigger: em(t) });
  }
}

export function ouvirRespostas(aoResponder: (enviadoEm: number, valor: RespostaAviso) => void) {
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    const enviadoEm = r.notification.request.content.data?.enviadoEm;
    const v = r.actionIdentifier;
    if (typeof enviadoEm === 'number' && (v === 'sol' || v === 'nuvem' || v === 'pulou' || v === 'adiar')) aoResponder(enviadoEm, v);
  });
  return () => sub.remove();
}
