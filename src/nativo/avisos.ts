import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { config } from '../core/config';
import type { Estado, Quem, RespostaAviso } from '../core/tipos';
import { outra } from '../core/tipos';
import { perguntaDoAviso } from '../core/momentos';
import { AVISOS_JUNTOS } from '../content/juntos';
import { BODAS } from '../content/bodas';
import { CONTA_PARADA, PREVISAO, TITULO_LEMBRETE } from '../content/textos';
import { DIA } from '../core/seguranca';
import { dataComAno } from '../ui/tempo';
import { horariosDoLembrete, lembretesVisiveis } from '../core/acoes';
import { apagar, gravar, ler } from './guardar';

const CANAL = 'momentos';
/** O lembrete do retrato fala de amor. Neste canal, ele não aparece com o celular bloqueado: ver AvisosReservados.kt. */
const CANAL_RESERVADO = 'previsao';

const TAREFA = 'botao-da-notificacao';
const GUARDADAS = 'respostas-com-o-app-fechado';
type Guardada = { enviadoEm: number; valor: RespostaAviso; em: number };
/** Com o app vivo, quem responde é `ouvirRespostas`. */
let ouvindo = false;

/**
 * No Android, um botão que não abre a tela chega aqui quando o app está fechado. A pergunta adiada é marcada na hora, e a resposta fica guardada até o app abrir.
 * Precisa estar no alto do módulo: o sistema carrega o código sem tela nenhuma.
 */
if (Platform.OS === 'android') {
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(TAREFA, async ({ data: r }) => {
    if (ouvindo || !r || !('actionIdentifier' in r)) return;
    const { identifier, content } = r.notification.request;
    const v = r.actionIdentifier;
    if (v !== 'adiar' && v !== 'pulou' && v !== 'nada') return;
    // Nesta entrada, os dados da notificação podem chegar ainda como texto.
    const texto = (content as { dataString?: string }).dataString;
    const enviadoEm = (content.data ?? (texto ? JSON.parse(texto) : {})).enviadoEm;
    if (v !== 'nada' && typeof enviadoEm === 'number') {
      const em = Date.now();
      const volta = em + config.avisos.adiarMinutos * 60_000;
      if (v === 'adiar') {
        await Notifications.scheduleNotificationAsync({
          content: { title: content.title, categoryIdentifier: 'momento_volta', data: { enviadoEm: volta } },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: volta, channelId: CANAL },
        });
      }
      const antes: Guardada[] = JSON.parse((await ler(GUARDADAS)) ?? '[]');
      await gravar(GUARDADAS, JSON.stringify([...antes, { enviadoEm, valor: v, em }]));
    }
    await Notifications.dismissNotificationAsync(identifier);
  });
  Notifications.registerTaskAsync(TAREFA).catch(() => {});
}

/** O que a pessoa respondeu com o app fechado, na ordem. Ler antes de refazer a agenda, que troca todas as notificações marcadas. */
export async function respostasGuardadas(): Promise<Guardada[]> {
  return JSON.parse((await ler(GUARDADAS).catch(() => null)) ?? '[]');
}
export const esquecerGuardadas = () => apagar(GUARDADAS).catch(() => {});

/** Botões da notificação. No iPhone, responder exige desbloqueio. No Android, sol, nuvem e marcar abrem o app, que pede o desbloqueio. Adiar e pular não abrem nada. */
async function preparar() {
  const opcoes = { isAuthenticationRequired: true, opensAppToForeground: Platform.OS === 'android' };
  const sentir = [
    { identifier: 'sol', buttonTitle: '☀ Sol', options: opcoes },
    { identifier: 'nuvem', buttonTitle: '☁ Nuvem', options: opcoes },
  ];
  const semAbrir = { opensAppToForeground: false };
  await Notifications.setNotificationCategoryAsync('momento', [...sentir, { identifier: 'adiar', buttonTitle: `🕧 ${config.avisos.adiarMinutos} min`, options: semAbrir }]);
  await Notifications.setNotificationCategoryAsync('momento_volta', [...sentir, { identifier: 'pulou', buttonTitle: 'Pular', options: semAbrir }]);
  await Notifications.setNotificationCategoryAsync('marcar', [{ identifier: 'marcar', buttonTitle: AVISOS_JUNTOS.sim, options: opcoes }, { identifier: 'nada', buttonTitle: AVISOS_JUNTOS.nao, options: semAbrir }]);
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, { name: 'Avisos do app', importance: Notifications.AndroidImportance.DEFAULT });
    await Notifications.setNotificationChannelAsync(CANAL_RESERVADO, { name: 'Retrato novo', importance: Notifications.AndroidImportance.DEFAULT });
  }
}

export async function pedirPermissao(): Promise<boolean> {
  if (Platform.OS === 'android') await preparar();
  return (await Notifications.requestPermissionsAsync()).granted;
}

let pedidos = 0;
let fila: Promise<unknown> = Promise.resolve();
/** Um toque pode pedir a agenda por dois caminhos quase juntos. Um espera o outro, e só o último marca: ao mesmo tempo, cada notificação ficava marcada duas vezes. */
export function agendar(e: Estado, q: Quem): Promise<void> {
  const meu = ++pedidos;
  const feito = fila.then(() => (meu === pedidos ? marcarTudo(e, q) : undefined));
  fila = feito.catch(() => {});
  return feito;
}

async function marcarTudo(e: Estado, q: Quem) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const p = e.pessoas[q];
  if (!p.avisos.ligados || p.saiu) return;
  await preparar();
  const em = (date: number, channelId = CANAL) => ({ type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId }) as const;
  for (const a of p.agenda) {
    await Notifications.scheduleNotificationAsync({
      content:
        a.tipo === 'momento'
          ? { title: perguntaDoAviso(p, e.pessoas[outra(q)].apelido), categoryIdentifier: a.adiadaDe ? 'momento_volta' : 'momento', data: { enviadoEm: a.em } }
          : a.tipo === 'plano'
            ? { title: 'Você tem uma novidade no app' }
            : a.tipo === 'junto'
              ? { title: AVISOS_JUNTOS.titulos[a.junto!], ...(a.junto === 'marcar' ? { categoryIdentifier: 'marcar', data: { vez: a.vez } } : {}) }
              : a.tipo === 'previsao'
                ? { title: Platform.OS === 'android' ? PREVISAO.titulo : 'Você tem uma novidade no app', data: { retrato: a.g } }
                : a.tipo === 'uniao'
                  ? { title: BODAS.notificacao, data: { abrir: 'uniao' } }
                : { title: 'Você tem uma pergunta para continuar', data: { abrir: 'pergunta' } },
      trigger: em(a.em, a.tipo === 'previsao' ? CANAL_RESERVADO : CANAL),
    });
  }
  // Cada abertura refaz a agenda. Estes dois só chegam a quem fica muito tempo sem abrir, antes de o servidor apagar.
  const { semUsoDias, semRespostaDias } = config.retencao;
  const fim = Date.now() + (semUsoDias + semRespostaDias) * DIA;
  for (const antes of [semRespostaDias, 14]) await Notifications.scheduleNotificationAsync({ content: { title: CONTA_PARADA.aviso(dataComAno(fim)) }, trigger: em(fim - antes * DIA) });
  for (const l of lembretesVisiveis(e, q)) {
    for (const t of horariosDoLembrete(e, l, Date.now())) await Notifications.scheduleNotificationAsync({ content: { title: TITULO_LEMBRETE }, trigger: em(t) });
  }
}

export function ouvirRespostas(aoResponder: (enviadoEm: number, valor: RespostaAviso) => void, aoMarcar: (vez: number) => void) {
  const ver = (r: Notifications.NotificationResponse) => {
    const { enviadoEm, vez } = r.notification.request.content.data ?? {};
    const v = r.actionIdentifier;
    const respondeu = typeof enviadoEm === 'number' && (v === 'sol' || v === 'nuvem' || v === 'pulou' || v === 'adiar');
    const marcou = typeof vez === 'number' && v === 'marcar';
    if (respondeu) aoResponder(enviadoEm, v);
    if (marcou) aoMarcar(vez);
    // No Android, o toque num botão não tira a notificação da tela: quem tira é o app.
    if (respondeu || marcou || v === 'nada') Notifications.dismissNotificationAsync(r.notification.request.identifier).catch(() => {});
    return respondeu || marcou;
  };
  ouvindo = true;
  // Com o app fechado, a resposta chega antes de haver quem ouça: ela fica guardada na biblioteca.
  const inicial = Notifications.getLastNotificationResponse();
  if (inicial && ver(inicial)) Notifications.clearLastNotificationResponse();
  const sub = Notifications.addNotificationResponseReceivedListener(ver);
  return () => { ouvindo = false; sub.remove(); };
}

/** O toque no lembrete do retrato leva ao tema, e o da data da união, à pergunta. Vale também quando o app estava fechado. */
export function ouvirRetrato(abrir: (g: number) => void, abrirUniao: () => void) {
  const ver = (r: Notifications.NotificationResponse | null) => {
    const { retrato, abrir: tela } = r?.notification.request.content.data ?? {};
    if (typeof retrato === 'number') abrir(retrato);
    if (tela === 'uniao') abrirUniao();
  };
  const inicial = Notifications.getLastNotificationResponse();
  if (inicial) {
    Notifications.clearLastNotificationResponse();
    ver(inicial);
  }
  const sub = Notifications.addNotificationResponseReceivedListener(ver);
  return () => sub.remove();
}
