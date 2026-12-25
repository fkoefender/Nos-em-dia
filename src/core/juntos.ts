import { RODADAS } from '../content/quem';
import { O_QUE_MARCAR, PERGUNTAS_JUNTOS, TEMAS_DO_CARTAO, VIRA_CONVITE } from '../content/juntos';
import { pedidosAbertos } from './acoes';
import { suspenso } from './casal';
import { config } from './config';
import { DIA, lerSinais } from './seguranca';
import type { AvisoJunto, Casal, Estado, Junto, ParteJunto, Quem } from './tipos';
import { outra } from './tipos';

export type TipoJunto = Junto['tipo'];
export const TIPOS_JUNTOS = ['pergunta', 'cartao', 'jogo'] as const satisfies readonly TipoJunto[];
/** Os que trocam com o calendário. O jogo não: a rodada seguinte abre quando os dois terminam a de agora. */
export type ComData = Exclude<TipoJunto, 'jogo'>;

/** Dias desde 1970 no calendário de quem está com o celular na mão. O dia 4 foi uma segunda-feira. */
const diaLocal = (agora: number) => Math.floor((agora - new Date(agora).getTimezoneOffset() * 60_000) / DIA);
/** A semana começa na segunda. A pergunta troca na segunda e na quinta. */
export function vezDe(tipo: ComData, agora: number): number {
  const d = diaLocal(agora) + 3;
  return tipo === 'cartao' ? Math.floor(d / 7) : Math.floor(d / 7) * 2 + (d % 7 >= 3 ? 1 : 0);
}
export const proximaPergunta = (agora: number) => ((diaLocal(agora) + 3) % 7 >= 3 ? 'segunda' : 'quinta');
export const idDe = (tipo: TipoJunto, vez: number) => `${tipo}-${vez}`;
const NOMES_DAS_RODADAS = RODADAS.map((r) => r.nome);
const lista = (tipo: TipoJunto) => (tipo === 'pergunta' ? PERGUNTAS_JUNTOS : tipo === 'cartao' ? TEMAS_DO_CARTAO : NOMES_DAS_RODADAS);

/** A parte do par pode chegar vazia, só para dizer que existe. Completo é quando dá para mostrar as duas. */
const inteira = (x: Junto, q: Quem) => x.partes[q]?.texto !== undefined || x.partes[q]?.n !== undefined || x.partes[q]?.cartas !== undefined;
export const completo = (x: Junto) => inteira(x, 'A') && inteira(x, 'B');
export const textoDo = (x: Pick<Junto, 'tipo' | 'tema'>) => lista(x.tipo)[x.tema];

export const oQueMarcar = (x: Pick<Junto, 'tema'>) => O_QUE_MARCAR[x.tema];
/** Hora de fechar: domingo, ou uma semana que já passou. */
export const horaDeFechar = (x: Pick<Junto, 'vez'>, agora: number) => x.vez < vezDe('cartao', agora) || new Date(agora).getDay() === 0;

/** O começo do convite, quando a pergunta pode virar algo para fazer. */
export const viraConvite = (x: Pick<Junto, 'tipo' | 'tema'>): string | undefined => (x.tipo === 'pergunta' ? VIRA_CONVITE[textoDo(x)] : undefined);
/** O convite que nasceu desta pergunta, aceito ou à espera. Recusado ou vencido, dá para convidar de novo, e o app não diz por quê. */
export const conviteDe = (e: Estado, x: Pick<Junto, 'id'>, agora: number) => {
  const vivos = pedidosAbertos(e, agora);
  return e.casal.pedidos.filter((p) => p.id.startsWith(`${x.id}-`) && (p.situacao === 'aceito' || vivos.includes(p))).at(-1);
};

/** O item de uma vez, mesmo que ninguém tenha começado. */
export function juntoDa(e: Estado, tipo: TipoJunto, vez: number): Junto {
  return e.casal.juntos.find((x) => x.id === idDe(tipo, vez)) ?? { id: idDe(tipo, vez), tipo, vez, tema: tipo === 'jogo' ? temaDaRodada(vez) : vez % lista(tipo).length, partes: {} };
}
/** O de agora e, antes dele, os que um dos dois começou e ainda dá para completar. */
export function emAberto(e: Estado, tipo: ComData, agora: number): Junto[] {
  if (!e.casal.ativo || suspenso(e)) return [];
  const atual = vezDe(tipo, agora);
  return [juntoDa(e, tipo, atual), ...e.casal.juntos.filter((x) => x.tipo === tipo && x.vez < atual && !completo(x) && aindaDa(x, agora)).sort((a, b) => b.vez - a.vez)];
}
const aindaDa = (x: Junto, agora: number) => x.tipo === 'jogo' || vezDe('cartao', agora) - (x.tipo === 'cartao' ? x.vez : Math.floor(x.vez / 2)) <= config.juntos.semanasEmAberto;

/** A hora vai junto: se alguém retira e responde de novo, as duas voltam a ficar fechadas. */
export const marcaDeAberto = (x: Junto) => `${x.id}:${Math.max(x.partes.A?.em ?? 0, x.partes.B?.em ?? 0)}`;
export const fechou = (e: Estado, q: Quem, x: Junto) => completo(x) && !e.pessoas[q].juntosAbertos?.includes(marcaDeAberto(x));
/** Os que esta pessoa já abriu, do mais novo ao mais antigo. */
export const abertos = (e: Estado, q: Quem, tipo: TipoJunto) =>
  !e.casal.ativo || suspenso(e) ? [] : e.casal.juntos.filter((x) => x.tipo === tipo && completo(x) && !fechou(e, q, x)).sort((a, b) => b.vez - a.vez);
/** Prontos para abrir. */
export const prontos = (e: Estado, q: Quem) => (!e.casal.ativo || suspenso(e) ? [] : e.casal.juntos.filter((x) => fechou(e, q, x)));

export function abrirJunto(e: Estado, q: Quem, id: string) {
  const x = e.casal.juntos.find((y) => y.id === id);
  if (x && fechou(e, q, x)) (e.pessoas[q].juntosAbertos ??= []).push(marcaDeAberto(x));
}

/** Guarda a parte de uma pessoa. Depois que as duas existem, nenhuma muda; dá para apagar. Texto com sinal de violência ou de risco nunca segue. */
export function guardarParte(e: Estado, q: Quem, tipo: TipoJunto, vez: number, parte: Omit<ParteJunto, 'em'>, agora: number): boolean {
  const x = juntoDa(e, tipo, vez);
  // Um a mais, porque o relógio e o fuso do celular podem estar adiante.
  const atual = tipo === 'jogo' ? rodadaAtual(e) : vezDe(tipo, agora);
  const vale = tipo === 'jogo' ? vez === atual : vez === atual || vez === atual + 1 || (vez < atual && (vez >= atual - 1 || (!!Object.keys(x.partes).length && aindaDa(x, agora))));
  if (!vale || completo(x)) return false;
  if (parte.texto !== undefined) {
    const s = lerSinais(parte.texto);
    if (s.violencia || s.vida) return false;
  }
  x.partes[q] = { em: agora, ...parte };
  if (!e.casal.juntos.includes(x)) e.casal.juntos.push(x);
  return true;
}

/** Tira a parte de quem pediu. O que já estava aberto volta a ficar fechado para os dois. */
export function retirarParte(e: Estado, q: Quem, id: string) {
  const x = e.casal.juntos.find((y) => y.id === id);
  if (!x) return;
  delete x.partes[q];
  // O convite que ainda não foi aceito pode repetir a resposta apagada.
  e.casal.pedidos = e.casal.pedidos.filter((p) => !p.id.startsWith(`${id}-`) || p.situacao === 'aceito');
  if (!x.partes[outra(q)]) e.casal.juntos = e.casal.juntos.filter((y) => y !== x);
}

/** O que uma pessoa pode receber: a parte do par vai vazia até a dela existir. */
export const juntosPara = (c: Casal, q: Quem): Junto[] =>
  c.juntos.map((x) => {
    const dele = x.partes[outra(q)];
    return completo(x) || !dele ? x : { ...x, partes: { ...x.partes, [outra(q)]: { em: 0 } } };
  });

/** A rodada que ainda não tem as duas partes. Se alguém tira a sua de uma rodada antiga, é ela que volta. */
export function rodadaAtual(e: Estado): number {
  const jogos = e.casal.juntos.filter((x) => x.tipo === 'jogo');
  const faltam = jogos.filter((x) => !completo(x)).map((x) => x.vez);
  return faltam.length ? Math.min(...faltam) : Math.max(0, ...jogos.map((x) => x.vez)) + 1;
}
/** As cartas começam na primeira rodada e voltam ao início depois da última. */
export const temaDaRodada = (vez: number) => (vez - 1) % RODADAS.length;
export const cartasDe = (x: Pick<Junto, 'tema'>) => RODADAS[x.tema].cartas;
/** Em quantas cartas os dois marcaram igual. */
export const iguais = (x: Junto) => x.partes.A!.cartas!.filter((c, i) => c === x.partes.B!.cartas![i]).length;

/** Uma marca a mais ou a menos na semana, enquanto a parte da pessoa está aberta. */
export function marcarNaSemana(e: Estado, q: Quem, vez: number, d: 1 | -1, agora: number) {
  const x = juntoDa(e, 'cartao', vez);
  if (vez > vezDe('cartao', agora) || !aindaDa(x, agora) || x.partes[q]) return;
  const c = (e.pessoas[q].contagens ??= {});
  c[vez] = Math.max(0, Math.min(config.juntos.contagemMaxima, (c[vez] ?? 0) + d));
}

/** O aviso deste dia, se a pessoa ligou e ainda há o que fazer. `dia` é a meia-noite. */
export function avisoDoDia(e: Estado, q: Quem, dia: number): { junto: AvisoJunto; hora: number; vez: number } | undefined {
  const p = e.pessoas[q];
  if (!e.casal.ativo || suspenso(e)) return;
  const semana = new Date(dia).getDay();
  const a = config.juntos.avisos;
  const cabe = (qual: AvisoJunto, tipo: ComData) => {
    if (!p.avisos.juntos?.includes(tipo) || !a[qual].dias.includes(semana)) return;
    const vez = vezDe(tipo, dia + 12 * 3_600_000);
    if (juntoDa(e, tipo, vez).partes[q]) return;
    // Sem nenhuma marca não há o que fechar: o domingo pergunta se houve algo.
    return { junto: qual === 'fechar' && !p.contagens?.[vez] ? 'marcar' as const : qual, hora: a[qual].hora, vez };
  };
  return cabe('pergunta', 'pergunta') ?? cabe('fechar', 'cartao') ?? cabe('marcar', 'cartao');
}

export function limparJuntos(e: Estado, agora: number) {
  e.casal.juntos = e.casal.juntos.filter((x) => completo(x) || aindaDa(x, agora));
  for (const q of ['A', 'B'] as Quem[]) {
    const p = e.pessoas[q];
    const semana = vezDe('cartao', agora);
    if (p.contagens) for (const k of Object.keys(p.contagens)) if (+k < semana - 1) delete p.contagens[+k];
    p.juntosAbertos = p.juntosAbertos?.filter((m) => e.casal.juntos.some((x) => marcaDeAberto(x) === m));
  }
}
