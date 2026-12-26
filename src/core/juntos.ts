import { RODADAS } from '../content/quem';
import { O_QUE_MARCAR, PERGUNTAS_JUNTOS, TEMAS_DO_CARTAO, VIRA_CONVITE } from '../content/juntos';
import { pedidosAbertos } from './acoes';
import { limitesJuntos } from './assinatura';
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
/** A semana começa na segunda. */
const semanaDe = (agora: number) => Math.floor((diaLocal(agora) + 3) / 7);

/**
 * Cada dia da semana, de segunda a sábado, tem o seu lugar na conta, em qualquer plano. Mudar de plano muda só quantos lugares aparecem:
 * a pergunta de um dia é sempre a mesma, e nenhuma se repete no meio do caminho.
 */
const LUGARES = 6;
/** Até dezembro de 2026 eram 104 perguntas, sempre duas por semana, com outra conta. Os números daquela época ficam todos abaixo deste. */
const CONTA_NOVA = 10_000;
const semanaDaPergunta = (vez: number) => Math.floor(vez / (vez < CONTA_NOVA ? 2 : LUGARES));
/** Quando a lista termina, o lugar anda um dia: quem recebe poucas por semana passa a receber as que ainda não viu. */
function temaDaPergunta(vez: number): number {
  if (vez < CONTA_NOVA) return vez % 104;
  const semanas = Math.floor(PERGUNTAS_JUNTOS.length / LUGARES);
  const semana = semanaDaPergunta(vez);
  return (semana % semanas) * LUGARES + ((vez + Math.floor(semana / semanas)) % LUGARES);
}
/** Em que dias chega pergunta no plano do casal. 1 é segunda. */
export const diasDaPergunta = (e: Estado, agora: number) => config.juntos.diasDaPergunta[limitesJuntos(e, agora).perguntas];
/** A pergunta de agora, a anterior e a seguinte. No domingo continua a última da semana. */
function perguntasPerto(e: Estado, agora: number) {
  const semana = semanaDe(agora);
  const vezes = [-1, 0, 1].flatMap((s) => diasDaPergunta(e, agora).map((d) => (semana + s) * LUGARES + d - 1));
  const hoje = semana * LUGARES + Math.min(LUGARES - 1, (diaLocal(agora) + 3) % 7);
  const i = vezes.findLastIndex((v) => v <= hoje);
  return { hoje, antes: vezes[i - 1], atual: vezes[i], depois: vezes[i + 1] };
}
export const vezDe = (e: Estado, tipo: ComData, agora: number): number => (tipo === 'cartao' ? semanaDe(agora) : perguntasPerto(e, agora).atual);
/** O dia da próxima. 1 é segunda. */
export const proximaPergunta = (e: Estado, agora: number) => (perguntasPerto(e, agora).depois % LUGARES) + 1;
export const idDe = (tipo: TipoJunto, vez: number) => `${tipo}-${vez}`;
const NOMES_DAS_RODADAS = RODADAS.map((r) => r.nome);
const lista = (tipo: TipoJunto) => (tipo === 'pergunta' ? PERGUNTAS_JUNTOS : tipo === 'cartao' ? TEMAS_DO_CARTAO : NOMES_DAS_RODADAS);

/** A parte do par pode chegar vazia, só para dizer que existe. Completo é quando dá para mostrar as duas. */
const inteira = (x: Junto, q: Quem) => x.partes[q]?.texto !== undefined || x.partes[q]?.n !== undefined || x.partes[q]?.cartas !== undefined;
export const completo = (x: Junto) => inteira(x, 'A') && inteira(x, 'B');
export const textoDo = (x: Pick<Junto, 'tipo' | 'tema'>) => lista(x.tipo)[x.tema];

/** De quem a pergunta fala. Sai só do texto da pergunta, nunca das respostas. */
export type DeQuem = 'dois' | 'par' | 'cada';
/** Falam do par só de passagem: o assunto é a própria pessoa. */
const DE_CADA_UM = /(ao|para o) seu par\b|além do seu par|por causa do seu par|sobre você|sua seu par|(fizesse|ensinar) a você|queria que seu par|da sua família/;
export const deQuemFala = (pergunta: string): DeQuem =>
  /\bvocês\b|\bnosso\b|(?<!combina )\bcom (o )?seu par\b/.test(pergunta) ? 'dois' : /\b(seu|meu) par\b/.test(pergunta) && !DE_CADA_UM.test(pergunta) ? 'par' : 'cada';

export const oQueMarcar = (x: Pick<Junto, 'tema'>) => O_QUE_MARCAR[x.tema];
/** Hora de fechar: domingo, ou uma semana que já passou. */
export const horaDeFechar = (x: Pick<Junto, 'vez'>, agora: number) => x.vez < semanaDe(agora) || new Date(agora).getDay() === 0;

/** O começo do convite, quando a pergunta pode virar algo para fazer. */
export const viraConvite = (x: Pick<Junto, 'tipo' | 'tema'>): string | undefined => (x.tipo === 'pergunta' ? VIRA_CONVITE[textoDo(x)] : undefined);
/** O convite que nasceu desta pergunta, aceito ou à espera. Recusado ou vencido, dá para convidar de novo, e o app não diz por quê. */
export const conviteDe = (e: Estado, x: Pick<Junto, 'id'>, agora: number) => {
  const vivos = pedidosAbertos(e, agora);
  return e.casal.pedidos.filter((p) => p.id.startsWith(`${x.id}-`) && (p.situacao === 'aceito' || vivos.includes(p))).at(-1);
};

/** O item de uma vez, mesmo que ninguém tenha começado. */
export function juntoDa(e: Estado, tipo: TipoJunto, vez: number): Junto {
  return e.casal.juntos.find((x) => x.id === idDe(tipo, vez)) ?? { id: idDe(tipo, vez), tipo, vez, tema: tipo === 'jogo' ? temaDaRodada(vez) : tipo === 'pergunta' ? temaDaPergunta(vez) : vez % TEMAS_DO_CARTAO.length, partes: {} };
}
/** O de agora e, antes dele, os que um dos dois começou e ainda dá para completar. */
export function emAberto(e: Estado, tipo: ComData, agora: number): Junto[] {
  if (!e.casal.ativo || suspenso(e)) return [];
  const atual = juntoDa(e, tipo, vezDe(e, tipo, agora));
  // Depois de trocar de plano, a de agora pode ser anterior a uma que alguém já respondeu.
  const chegou = tipo === 'cartao' ? atual.vez : perguntasPerto(e, agora).hoje;
  const deAntes = e.casal.juntos.filter((x) => x.tipo === tipo && x.id !== atual.id && x.vez <= chegou && !completo(x) && aindaDa(x, agora)).sort((a, b) => b.vez - a.vez);
  return [atual, ...(tipo === 'pergunta' ? deAntes.slice(0, config.juntos.perguntasDeAntes) : deAntes)];
}
const aindaDa = (x: Junto, agora: number) => x.tipo === 'jogo' || semanaDe(agora) - (x.tipo === 'cartao' ? x.vez : semanaDaPergunta(x.vez)) <= config.juntos.semanasEmAberto;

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
  if (completo(x)) return false;
  if (tipo === 'jogo') {
    if (vez !== rodadaAtual(e) || rodadaFechada(e, x, agora)) return false;
  } else {
    // A seguinte e a anterior também valem, porque o relógio e o fuso do celular podem estar adiante ou atrás.
    const perto = perguntasPerto(e, agora);
    const vale = tipo === 'cartao' ? Math.abs(vez - semanaDe(agora)) <= 1 : [perto.antes, perto.atual, perto.depois].includes(vez);
    if (!vale && !(Object.keys(x.partes).length && aindaDa(x, agora))) return false;
  }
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
/** O plano abre as primeiras rodadas. A que alguém já começou continua aberta, e as jogadas também, mesmo que o plano mude. */
export const rodadaFechada = (e: Estado, x: Pick<Junto, 'tema' | 'partes'>, agora: number) => !Object.keys(x.partes).length && x.tema >= limitesJuntos(e, agora).jogo;
export const cartasDe = (x: Pick<Junto, 'tema'>) => RODADAS[x.tema].cartas;
/** Em quantas cartas os dois marcaram igual. */
export const iguais = (x: Junto) => x.partes.A!.cartas!.filter((c, i) => c === x.partes.B!.cartas![i]).length;

/** Uma marca a mais ou a menos na semana, enquanto a parte da pessoa está aberta. */
export function marcarNaSemana(e: Estado, q: Quem, vez: number, d: 1 | -1, agora: number) {
  const x = juntoDa(e, 'cartao', vez);
  if (vez > semanaDe(agora) || !aindaDa(x, agora) || x.partes[q]) return;
  const c = (e.pessoas[q].contagens ??= {});
  c[vez] = Math.max(0, Math.min(config.juntos.contagemMaxima, (c[vez] ?? 0) + d));
}

/** O aviso deste dia, se a pessoa ligou e ainda há o que fazer. `dia` é a meia-noite. */
export function avisoDoDia(e: Estado, q: Quem, dia: number): { junto: AvisoJunto; hora: number; vez: number } | undefined {
  const p = e.pessoas[q];
  if (!e.casal.ativo || suspenso(e)) return;
  const semana = new Date(dia).getDay();
  const a = config.juntos.avisos;
  const meioDia = dia + 12 * 3_600_000;
  const cabe = (qual: AvisoJunto, tipo: ComData) => {
    const dias = qual === 'pergunta' ? diasDaPergunta(e, meioDia) : a[qual].dias;
    if (!p.avisos.juntos?.includes(tipo) || !dias.includes(semana)) return;
    const vez = vezDe(e, tipo, meioDia);
    if (juntoDa(e, tipo, vez).partes[q]) return;
    // Sem nenhuma marca não há o que fechar: o domingo pergunta se houve algo.
    return { junto: qual === 'fechar' && !p.contagens?.[vez] ? 'marcar' as const : qual, hora: a[qual].hora, vez };
  };
  return cabe('fechar', 'cartao') ?? cabe('marcar', 'cartao') ?? cabe('pergunta', 'pergunta');
}

export function limparJuntos(e: Estado, agora: number) {
  e.casal.juntos = e.casal.juntos.filter((x) => completo(x) || aindaDa(x, agora));
  for (const q of ['A', 'B'] as Quem[]) {
    const p = e.pessoas[q];
    const semana = semanaDe(agora);
    if (p.contagens) for (const k of Object.keys(p.contagens)) if (+k < semana - 1) delete p.contagens[+k];
    p.juntosAbertos = p.juntosAbertos?.filter((m) => e.casal.juntos.some((x) => marcaDeAberto(x) === m));
  }
}
