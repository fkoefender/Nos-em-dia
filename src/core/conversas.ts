import { planoDoCasal, planos } from './assinatura';
import { fimDoGratis, nosDiasGratis } from './casal';
import { config } from './config';
import { DIA } from './seguranca';
import type { Conversa, Creditos, Estado, Pessoa, Quem } from './tipos';

export type TipoConversa = 'separada' | 'aTres';
const HORA = 3_600_000;

const lista = (e: Estado, q: Quem, tipo: TipoConversa): Conversa[] => (tipo === 'separada' ? (e.pessoas[q].uso ??= []) : (e.casal.conversas ??= []));

/** Conversa deixada aberta termina como a de quem saiu. */
const acabou = (c: Conversa, agora: number) => c.fim !== undefined || agora - c.em > config.conversas.abertaHoras * HORA;
export const conversaAberta = (e: Estado, q: Quem, tipo: TipoConversa, agora: number) => lista(e, q, tipo).find((c) => !acabou(c, agora));

/** Quantas falas da IA ainda cabem nesta conversa. É isto que segura o custo, e não o número de temas. */
export const falasQueRestam = (c: Conversa) => Math.max(0, config.conversas.falasMaximo - c.falas);
const semFalas = (c: Conversa, tipo: TipoConversa) => tipo === 'separada' && !falasQueRestam(c);

/** Se o app encerrou, não conta. Se a pessoa saiu, só conta depois de 10 falas da IA. */
function conta(c: Conversa, agora: number): boolean {
  if (c.por === 'app') return false;
  return !acabou(c, agora) || c.por === 'completa' || c.falas >= config.conversas.contaAposFalas;
}

/** O mês do plano começa no dia em que ele foi assinado. */
export function mesDoPlano(em: number, agora: number): { desde: number; ate: number } {
  const noMes = (n: number) => {
    const d = new Date(em);
    const dia = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + n);
    d.setUTCDate(Math.min(dia, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
    return d.getTime();
  };
  let n = 0;
  while (noMes(n + 1) <= agora) n++;
  return { desde: noMes(n), ate: noMes(n + 1) };
}

/** Quantas contam no limite desde uma data. As abertas com crédito ficam de fora. */
export const usadas = (e: Estado, q: Quem, tipo: TipoConversa, desde: number, agora: number) => lista(e, q, tipo).filter((c) => !c.credito && c.em >= desde && conta(c, agora)).length;

export type Vez =
  | { pode: true; aberta?: Conversa }
  /** `quando` é a hora em que a próxima abre sem crédito. Sem hora, falta um plano. */
  | { pode: false; motivo: 'intervalo' | 'total'; quando: number }
  | { pode: false; motivo: 'plano' };

export function podeConversar(e: Estado, q: Quem, tipo: TipoConversa, agora: number): Vez {
  // Uma conversa serve para um tema ou mais, até acabarem as falas da IA. Aí ela termina, e a próxima segue a mesma conta.
  const aberta = conversaAberta(e, q, tipo, agora);
  if (aberta && !semFalas(aberta, tipo)) return { pode: true, aberta };
  const todas = lista(e, q, tipo);
  const contam = todas.filter((c) => !c.credito && conta(c, agora));
  const campo = tipo === 'separada' ? 'separadas' : 'aTres';
  const plano = planoDoCasal(e, agora);
  const fimGratis = fimDoGratis(e) ?? Infinity;
  if (config.assinatura.ligada && !plano && agora >= fimGratis) return { pode: false, motivo: 'plano' };

  // Quem saiu cedo não gasta o total, mas as 5 horas correm. Quando o app encerra, não correm.
  const ultima = Math.max(0, ...todas.filter((c) => c.por !== 'app').map((c) => c.em));
  const intervalo = ultima + config.assinatura.intervaloHoras * HORA;
  let total = 0;
  // Nos dias grátis, quem já tem plano fica com o que for maior: assinar ou ganhar um presente nunca diminui as conversas.
  if (plano) {
    const mes = mesDoPlano(plano.em, agora);
    if (contam.filter((c) => c.em >= mes.desde).length >= planos().find((x) => x.id === plano.plano)![campo]) total = mes.ate;
  }
  if (!plano || (total && agora < fimGratis)) {
    const janela = config.conversas.gratis.aCadaDias * DIA;
    const recentes = contam.filter((c) => agora - c.em < janela).sort((a, b) => b.em - a.em);
    const n = config.conversas.gratis[campo];
    const livre = recentes.length >= n ? recentes[n - 1].em + janela : 0;
    total = plano ? Math.min(total, livre) : livre;
  }
  const quando = Math.max(intervalo, total);
  if (quando <= agora) return { pode: true };
  if (!plano && config.assinatura.ligada && quando >= fimGratis) return { pode: false, motivo: 'plano' };
  return { pode: false, motivo: total > intervalo ? 'total' : 'intervalo', quando };
}

export type Resultado = 'ok' | 'espera' | 'sem_credito';

export function comecarConversa(e: Estado, q: Quem, tipo: TipoConversa, id: string, agora: number, credito = false): Resultado {
  const vez = podeConversar(e, q, tipo, agora);
  if (vez.pode && vez.aberta) return vez.aberta.id === id ? 'ok' : 'espera';
  if (!vez.pode) {
    if (!credito) return 'espera';
    if (!usarCredito(e.pessoas[q], agora, id)) return 'sem_credito';
  }
  const velha = conversaAberta(e, q, tipo, agora);
  if (velha) Object.assign(velha, { fim: agora, por: 'completa' });
  lista(e, q, tipo).push({ id, em: agora, falas: 0, ...(vez.pode ? {} : { credito: q }) });
  return 'ok';
}

export function contarFala(e: Estado, q: Quem, tipo: TipoConversa, id: string) {
  const c = lista(e, q, tipo).find((x) => x.id === id);
  if (c && !c.fim) c.falas++;
}

/** `app` vale para falha e para parada por segurança: o crédito volta e as 5 horas não correm. */
export function encerrarConversa(e: Estado, q: Quem, tipo: TipoConversa, id: string, por: 'app' | 'pessoa' | 'completa', agora: number) {
  const c = lista(e, q, tipo).find((x) => x.id === id);
  if (!c || c.fim) return;
  c.fim = agora;
  c.por = por;
  if (por === 'app' && c.credito) devolverUso(e.pessoas[c.credito], id);
}

// ---------- Créditos ----------

const creditos = (p: Pessoa): Creditos => (p.creditos ??= { compras: [], usos: [] });
export const saldo = (p: Pessoa) => (p.creditos?.compras ?? []).reduce((s, c) => s + c.restam, 0);

export type LimiteCredito = 'dia' | 'semana' | 'mes';
/** Uso máximo por pessoa, contado em 24 horas, 7 dias e 30 dias corridos. */
export function limiteDeUso(p: Pessoa, agora: number): { qual: LimiteCredito; quando: number } | null {
  const usos = (p.creditos?.usos ?? []).map((u) => u.em).sort((a, b) => b - a);
  const c = config.creditos;
  const barra = ([['dia', 1, c.porDia], ['semana', 7, c.porSemana], ['mes', 30, c.porMes]] as [LimiteCredito, number, number][])
    .filter(([, dias, n]) => usos.filter((t) => agora - t < dias * DIA).length >= n)
    .map(([qual, dias, n]) => ({ qual, quando: usos[n - 1] + dias * DIA }));
  return barra.sort((a, b) => b.quando - a.quando)[0] ?? null;
}

export function usarCredito(p: Pessoa, agora: number, conversa?: string): boolean {
  // A compra mais antiga vai primeiro: a mais nova ainda pode ser devolvida.
  const compra = creditos(p).compras.find((c) => c.restam > 0);
  if (!compra || limiteDeUso(p, agora)) return false;
  compra.restam--;
  creditos(p).usos.push({ em: agora, compra: compra.id, conversa });
  return true;
}

function devolverUso(p: Pessoa, conversa: string) {
  const uso = p.creditos?.usos.find((u) => u.conversa === conversa);
  if (!uso) return;
  p.creditos!.usos = p.creditos!.usos.filter((u) => u !== uso);
  const compra = p.creditos!.compras.find((c) => c.id === uso.compra);
  if (compra) compra.restam++;
}

export const compradosNoMes = (p: Pessoa, agora: number) => (p.creditos?.compras ?? []).filter((c) => agora - c.em < 30 * DIA).reduce((s, c) => s + c.quantidade, 0);
export const podeComprar = (p: Pessoa, quantidade: number, agora: number) => compradosNoMes(p, agora) + quantidade <= config.creditos.compraPorMes;

export function comprarCreditos(p: Pessoa, quantidade: number, id: string, agora: number): boolean {
  if (!config.creditos.pacotes.some((x) => x.quantidade === quantidade) || !podeComprar(p, quantidade, agora)) return false;
  // A loja pode avisar duas vezes da mesma compra.
  if (creditos(p).compras.some((c) => c.id === id)) return true;
  creditos(p).compras.push({ id, em: agora, quantidade, restam: quantidade });
  return true;
}

// ---------- Relatórios ----------

/** Um por semana em qualquer plano, mais os extras do mês. No período grátis, pedir antes é livre. */
export function podeRelatorio(e: Estado, agora: number): Vez {
  const plano = planoDoCasal(e, agora);
  // O primeiro retrato é grátis, mesmo que o casal só peça depois.
  if (!config.assinatura.ligada || !e.casal.relatorios.length || nosDiasGratis(e, agora)) return { pode: true };
  if (!plano) return { pode: false, motivo: 'plano' };
  const mes = mesDoPlano(plano.em, agora);
  let semanal = -Infinity;
  let extras = 0;
  for (const r of e.casal.relatorios.filter((x) => !e.casal.relatoriosComCredito?.includes(x))) {
    if (r - semanal >= 7 * DIA || e.casal.relatoriosDeDomingo?.includes(r)) semanal = r;
    else if (r >= mes.desde) extras++;
  }
  if (agora - semanal >= 7 * DIA || extras < planos().find((x) => x.id === plano.plano)!.relatoriosExtras) return { pode: true };
  return { pode: false, motivo: 'total', quando: Math.min(semanal + 7 * DIA, planos().find((x) => x.id === plano.plano)!.relatoriosExtras ? mes.ate : Infinity) };
}
