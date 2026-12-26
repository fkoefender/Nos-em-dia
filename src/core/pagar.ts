import { conectados } from './casamento';
import { fimDoGratis, nosDiasGratis } from './casal';
import { config } from './config';
import { DIA } from './seguranca';
import type { Assinatura, Ciclo, Dividido, Estado, PlanoId, Quem } from './tipos';
import { outra } from './tipos';

/**
 * As três formas de pagar: um paga tudo (fica em `pessoa.assinatura`), cada um paga a sua parte (`casal.dividido`)
 * e um dá de presente (`casal.presente`). O valor é sempre o do casal.
 * No plano dividido, a tela diz que falta uma parte (decisão do produto, 25/12/2026). Nenhuma diz quem parou ou quem recusou, e nada disto muda por causa de sinal de risco.
 * Na prévia tudo é simulado. Com a loja, a compra, a devolução e o cancelamento são dela; aqui ficam só as regras.
 */
export type Valendo = Pick<Assinatura, 'plano' | 'ciclo' | 'em' | 'desde' | 'resposta'> & { fim: number | null };

export const valor = (id: PlanoId, ciclo: Ciclo) => config.assinatura.planos.find((x) => x.id === id)![ciclo];
/** A parte de cada um, sempre exata em centavos. */
export const parteDe = (id: PlanoId, ciclo: Ciclo) => Math.round(valor(id, ciclo) * 50) / 100;

/** O mesmo dia, `n` meses depois. Em mês mais curto, o último dia dele. */
export function maisMeses(em: number, n: number): number {
  const d = new Date(em);
  const dia = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d.getTime();
}
export const fimDe = (ciclo: Ciclo, em: number) => maisMeses(em, ciclo === 'ano' ? 12 : 1);

// ---------- Cada um paga a sua parte ----------

/** Até quando as duas partes podem chegar. Depois, o que foi pago volta. */
export const prazoDasPartes = (d: Pick<Dividido, 'em' | 'noConvite'>) => d.em + (d.noConvite ? config.assinatura.formas.presenteDias : config.assinatura.formas.partesDias) * DIA;

export type SituacaoDividido = 'espera' | 'vai_comecar' | 'voltou' | 'valendo' | 'acabou';
export function situacaoDividido(e: Estado, agora: number): SituacaoDividido | null {
  const d = e.casal.dividido;
  if (!d) return null;
  if (d.abriu === undefined) return agora < prazoDasPartes(d) ? 'espera' : 'voltou';
  if (d.espera && nosDiasGratis(e, agora)) return 'vai_comecar';
  const fim = fimDoDividido(e);
  return fim === null || agora < fim ? 'valendo' : 'acabou';
}
export function fimDoDividido(e: Estado): number | null {
  const d = e.casal.dividido;
  if (d?.abriu === undefined) return null;
  return d.ate ?? (d.ciclo === 'ano' ? fimDe('ano', d.abriu) + (d.mais ?? 0) * DIA : null);
}
/** Se uma parte parar agora, até quando o plano vai. */
export const fimSePararParte = (d: Dividido, agora: number) => fimSeParar(d.abriu! + (d.mais ?? 0) * DIA, agora);

/** O plano só abre quando as duas partes estão pagas. Com uma à espera, a outra pessoa paga o mesmo plano. */
export function pagarParte(e: Estado, q: Quem, plano: PlanoId, ciclo: Ciclo, agora: number): boolean {
  const espera = situacaoDividido(e, agora) === 'espera';
  // Quem convida pode pagar a sua parte antes de o par chegar. A segunda parte pede os dois conectados.
  if (!conectados(e.casal) && espera) return false;
  if (['valendo', 'vai_comecar'].includes(situacaoDividido(e, agora) ?? '')) return false;
  if (!espera) e.casal.dividido = { plano, ciclo, em: agora, pagou: {}, ...(conectados(e.casal) ? {} : { noConvite: true }) };
  const d = e.casal.dividido!;
  d.pagou[q] ??= agora;
  if (d.pagou[outra(q)]) {
    d.abriu = agora;
    if (nosDiasGratis(e, agora)) Object.assign(d, { abriu: fimDoGratis(e) ?? agora, espera: true });
  }
  delete e.casal.ofertaAdiada;
  return true;
}
/** Antes de o plano abrir, quem pagou pode desistir e recebe tudo de volta. */
export function desistirDaParte(e: Estado, q: Quem) {
  const d = e.casal.dividido;
  if (!d || d.abriu !== undefined) return;
  delete d.pagou[q];
  if (!d.pagou[outra(q)]) delete e.casal.dividido;
}
/** Uma parte parou: o plano vai até o fim do que já foi pago, para os dois, e a outra cobrança também para. */
export function pararDividido(e: Estado, agora: number) {
  const d = e.casal.dividido;
  if (d?.abriu === undefined || d.ciclo === 'ano' || d.ate !== undefined) return;
  d.ate = fimSePararParte(d, agora);
}
/** O fim do mês que já está pago. */
const mesesPagos = (abriu: number, agora: number) => { let n = 1; while (maisMeses(abriu, n) <= agora) n++; return n; };
export const fimSeParar = (abriu: number, agora: number) => maisMeses(abriu, mesesPagos(abriu, agora));
export const inicioDoMesPago = (abriu: number, agora: number) => maisMeses(abriu, mesesPagos(abriu, agora) - 1);

// ---------- Assinatura de presente ----------

export const prazoDoPresente = (em: number) => em + config.assinatura.formas.presenteDias * DIA;

/** Recusado e sem resposta ficam iguais, para quem deu não saber qual dos dois foi. */
export type SituacaoPresente = 'enviado' | 'nao_ativado' | 'vai_comecar' | 'valendo' | 'acabou';
export function situacaoPresente(e: Estado, agora: number): SituacaoPresente | null {
  const x = e.casal.presente;
  if (!x) return null;
  if (x.aceito === undefined) return x.voltou || agora >= prazoDoPresente(x.em) ? 'nao_ativado' : 'enviado';
  if (agora < abreDoPresente(e)!) return 'vai_comecar';
  return agora < (fimDoPresente(e) ?? Infinity) ? 'valendo' : 'acabou';
}
/** O que veio no plano abre no aceite (decisão do produto, 25/12/2026), ou quando acaba o plano que já estava pago. */
export function abreDoPresente(e: Estado): number | null {
  const x = e.casal.presente;
  return x?.aceito === undefined ? null : Math.max(x.aceito, x.depoisDe ?? 0);
}
/** O tempo do presente só é gasto depois dos dias grátis. Antes do primeiro tema dos dois, ainda não há data. */
export function comecoDoPresente(e: Estado): number | null {
  const abre = abreDoPresente(e);
  const fim = fimDoGratis(e);
  return abre === null || fim === null ? null : Math.max(abre, fim);
}
export function fimDoPresente(e: Estado): number | null {
  const de = comecoDoPresente(e);
  return de === null ? null : fimDe(e.casal.presente!.ciclo, de) + (e.casal.presente!.mais ?? 0) * DIA;
}
export function darPresente(e: Estado, de: Quem, plano: PlanoId, ciclo: Ciclo, agora: number, /** Fim do plano que já está pago. */ depoisDe?: number): boolean {
  const s = situacaoPresente(e, agora);
  if (s === 'enviado' || s === 'vai_comecar' || s === 'valendo') return false;
  e.casal.presente = { de, plano, ciclo, em: agora, ...(depoisDe ? { depoisDe } : {}) };
  delete e.casal.ofertaAdiada;
  return true;
}
/** Aceitar não aceita mais nada: cada permissão continua separada. */
export function responderPresente(e: Estado, q: Quem, aceita: boolean, agora: number) {
  const x = e.casal.presente;
  if (!x || x.de === q || situacaoPresente(e, agora) !== 'enviado') return;
  if (aceita) x.aceito = agora;
  else x.voltou = true;
}

/** Antes do aceite, quem deu pode desistir e recebe tudo de volta. */
export function cancelarPresente(e: Estado, q: Quem, agora: number) {
  if (e.casal.presente?.de === q && situacaoPresente(e, agora) === 'enviado') delete e.casal.presente;
}

/** O que quem convidou já pagou. Quem recebeu o convite lê isto antes de recusar; a mensagem do convite já dizia o mesmo. */
export function pagoNoConvite(e: Estado, agora: number): 'presente' | 'parte' | null {
  const de = e.casal.convite?.de;
  if (!de) return null;
  if (e.casal.presente?.de === de && situacaoPresente(e, agora) === 'enviado') return 'presente';
  return e.casal.dividido?.pagou[de] && situacaoDividido(e, agora) === 'espera' ? 'parte' : null;
}

/** Em que ponto está a chegada do par, para quem já pagou. O par é quem entrou pelo convite e teve o sim de quem convidou. */
export function chegadaDoPar(e: Estado, q: Quem, agora: number): 'conectados' | 'conexao' | 'confirmar' | 'convidado' | 'convidar' {
  const c = e.casal;
  if (conectados(c)) return 'conectados';
  if (c.conectou[outra(q)]) return 'confirmar';
  const x = c.convite;
  return c.conectou[q] ? 'conexao' : x && !x.usado && agora - x.em <= config.convite.dias * DIA ? 'convidado' : 'convidar';
}

/** O plano que vale por uma destas duas formas. */
export function pagoJunto(e: Estado, agora: number): Valendo | null {
  const { dividido: d, presente: x } = e.casal;
  if (d && situacaoDividido(e, agora) === 'valendo') return { plano: d.plano, ciclo: d.ciclo, em: d.abriu!, fim: fimDoDividido(e) };
  if (x && situacaoPresente(e, agora) === 'valendo') return { plano: x.plano, ciclo: x.ciclo, em: abreDoPresente(e)!, fim: fimDoPresente(e) };
  return null;
}
