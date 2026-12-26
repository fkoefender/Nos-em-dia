import { config } from './config';
import type { Estado, Quem } from './tipos';

/**
 * O dia em que os dois começaram, do jeito que eles contam. Um marca, e só vale quando o outro confirma.
 * A conta nunca volta a zero, não depende de usar o app e não diz nada sobre os níveis.
 */
export type Dia = `${number}-${number}-${number}`;
const UM_DIA = 86_400_000;
const ANOS_MAXIMO = 90;

/** Dias inteiros desde 1970. Sem hora nem fuso, para o horário de verão não tirar nem pôr um dia. */
const numero = (dia: string) => Date.parse(`${dia}T00:00:00Z`) / UM_DIA;
const doNumero = (n: number) => new Date(n * UM_DIA).toISOString().slice(0, 10) as Dia;
export const diaDe = (em: number): Dia => {
  const d = new Date(em);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` as Dia;
};

export function diaValido(dia: unknown, agora: number): dia is Dia {
  if (typeof dia !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dia)) return false;
  const n = numero(dia);
  // Um dia de folga para o aparelho e o servidor em fusos diferentes.
  return Number.isFinite(n) && doNumero(n) === dia && n <= numero(diaDe(agora)) + 1 && n > numero(diaDe(agora)) - ANOS_MAXIMO * 366;
}
/** O que a pessoa digita: dia, mês e ano. Aceita com ou sem barras. */
export function lerDia(texto: string, agora: number): Dia | null {
  const d = texto.replace(/\D/g, '');
  const dia = d.length === 8 ? `${d.slice(4)}-${d.slice(2, 4)}-${d.slice(0, 2)}` : '';
  return diaValido(dia, agora) && numero(dia) <= numero(diaDe(agora)) ? dia : null;
}
export const comBarras = (texto: string) => {
  const d = texto.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
};
export const paraTela = (dia: Dia) => dia.split('-').reverse().join('/');

export const diasAte = (dia: Dia, ate: string) => Math.max(0, numero(ate) - numero(dia));
export const diasJuntos = (dia: Dia, agora: number) => diasAte(dia, diaDe(agora));

const MESES_DO_ANO = 12;
/** O mesmo dia, `anos` anos depois. 29 de fevereiro vira 28 nos anos sem ele. */
function aniversario(dia: Dia, anos: number): number {
  const [a, m, d] = dia.split('-').map(Number);
  const ultimo = new Date(Date.UTC(a + anos, m % MESES_DO_ANO === 0 ? 12 : m, 0)).getUTCDate();
  return Date.UTC(a + anos, m - 1, Math.min(d, ultimo)) / UM_DIA;
}

/** O mesmo dia, `n` meses depois. `d` é o dia que vale: o 31 vira o último dia dos meses mais curtos e volta a ser 31. */
export function somarMeses(dia: Dia, n: number, d = Number(dia.slice(8))): Dia {
  const m = Number(dia.slice(0, 4)) * 12 + Number(dia.slice(5, 7)) - 1 + n;
  const [ano, mes] = [Math.floor(m / 12), m % 12];
  return doNumero(Date.UTC(ano, mes, Math.min(d, new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate())) / UM_DIA);
}

/** A próxima conta de sete em sete dias e quanto dela já passou, de 0 a 1. No próprio dia em que fecha, ela está completa. */
export function proximaConta(n: number): { alvo: number; parte: number; faltam: number } {
  const { passo } = config.diasJuntos;
  const alvo = Math.max(passo, Math.ceil(n / passo) * passo);
  return { alvo, parte: (n - alvo + passo) / passo, faltam: alvo - n };
}

export type Trecho = { alvo: number; de: number; ate: number };
/**
 * O que a barra anda quando a pessoa abre o app: do último dia em que ela abriu até hoje. Quem já abriu hoje, ou nunca abriu, sai de ontem.
 * Se uma conta fechou nesse meio-tempo, a barra completa essa e começa a nova. De contas mais antigas, nada: seriam voltas demais.
 */
export function caminhoDaBarra(antes: number | undefined, n: number): Trecho[] {
  const { passo } = config.diasJuntos;
  const hoje = proximaConta(n);
  const saida = proximaConta(Math.max(0, Math.min(antes ?? n, n - 1)));
  if (saida.alvo === hoje.alvo) return [{ alvo: hoje.alvo, de: saida.parte, ate: hoje.parte }];
  const anterior = hoje.alvo - passo;
  const de = saida.alvo === anterior ? saida.parte : 0;
  const nova = { alvo: hoje.alvo, de: 0, ate: hoje.parte };
  return de === 1 ? [nova] : [{ alvo: anterior, de, ate: 1 }, nova];
}

export type DataEspecial = { tipo: 'anos' | 'dias'; n: number; dia: Dia; faltam: number };
/** O próximo aniversário e a próxima conta redonda, na ordem em que chegam. No próprio dia, `faltam` é zero. */
export function proximasDatas(dia: Dia, agora: number): DataEspecial[] {
  const hoje = numero(diaDe(agora));
  let anos = 1;
  while (aniversario(dia, anos) < hoje) anos++;
  const juntos = diasJuntos(dia, agora);
  const passo = juntos < 1000 ? 100 : 500;
  const redonda = Math.max(passo, Math.ceil(juntos / passo) * passo);
  return ([['anos', anos, aniversario(dia, anos)], ['dias', redonda, numero(dia) + redonda]] as const)
    .map(([tipo, n, quando]) => ({ tipo, n, dia: doNumero(quando), faltam: quando - hoje }))
    .sort((a, b) => a.faltam - b.faltam);
}

export function proporInicio(e: Estado, q: Quem, dia: Dia, agora: number) {
  if (e.casal.inicioJuntos === dia) return void delete e.casal.inicioProposto;
  e.casal.inicioProposto = { dia, de: q, em: agora };
}
/** `dia` vai junto para ninguém confirmar uma data que mudou nesse meio-tempo. */
export function confirmarInicio(e: Estado, q: Quem, dia: string) {
  const x = e.casal.inicioProposto;
  if (!x || x.de === q || x.dia !== dia) return;
  e.casal.inicioJuntos = x.dia;
  delete e.casal.inicioProposto;
}
/** Quem propôs desiste. A data que já valia continua. */
export function cancelarInicio(e: Estado, q: Quem) {
  if (e.casal.inicioProposto?.de === q) delete e.casal.inicioProposto;
}
export function tirarInicio(e: Estado) {
  delete e.casal.inicioJuntos;
  delete e.casal.inicioProposto;
}
