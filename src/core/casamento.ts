import { config } from './config';
import { diaDe, somarMeses, type Dia } from './inicioJuntos';
import { DIA } from './seguranca';
import { outra, type Casal, type Estado, type Quem } from './tipos';

/**
 * O primeiro ano dos recém-casados. Cada um diz o dia e o mês no próprio celular, e as datas só aparecem quando batem.
 * O ano nunca é perguntado. O que não bateu some na hora, e ninguém fica sabendo o que o outro marcou.
 */
export type DiaEMes = `${number}-${number}`;
export type Casamento = {
  /** O que cada um marcou, enquanto o outro não responde. */
  partes: Partial<Record<Quem, DiaEMes | 'guardada'>>;
  /** As duas respostas vieram diferentes na última vez. */
  naoBateu?: boolean;
  /** Quantas vezes cada um tentou no dia. */
  vezes?: Partial<Record<Quem, { dia: Dia; n: number }>>;
  /** Só com as duas respostas iguais. */
  data?: DiaEMes;
  /** Quando a data sai sozinha: depois do último cartão, ou se o outro nunca respondeu. */
  ate: number;
};
export const CARTOES = 12;
/** Fevereiro vai até 29, porque o ano não é perguntado. */
export const DIAS_DO_MES = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

export const diaEMes = (mes: number, dia: number) => `${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}` as DiaEMes;
export const lerDiaEMes = (x: string): [mes: number, dia: number] => [Number(x.slice(0, 2)) - 1, Number(x.slice(3))];
export function diaEMesValido(x: unknown): x is DiaEMes {
  if (typeof x !== 'string' || !/^\d{2}-\d{2}$/.test(x)) return false;
  const [m, d] = lerDiaEMes(x);
  return d > 0 && d <= (DIAS_DO_MES[m] ?? 0);
}

const instante = (d: Dia) => new Date(`${d}T00:00:00`).getTime();
/** A última vez que esse dia passou. Para quem se casou há menos de um ano, é o dia do casamento. */
function ultimaVez(x: DiaEMes, agora: number): Dia {
  const [m, d] = lerDiaEMes(x);
  const hoje = diaDe(agora);
  const em = (ano: number) => { const c = new Date(ano, m, d); return diaDe(c.getMonth() === m ? c.getTime() : new Date(ano, m + 1, 0).getTime()); };
  const ano = new Date(agora).getFullYear();
  return em(ano) <= hoje ? em(ano) : em(ano - 1);
}
/** O dia em que cada um dos 12 cartões abre. Quem se casou no dia 31 recebe no último dia dos meses mais curtos. */
export function diasDosCartoes(c: Casamento): Dia[] {
  const fim = new Date(c.ate - config.casamento.guardarDias * DIA);
  const primeiro = ultimaVez(c.data!, fim.getTime() + DIA);
  return Array.from({ length: CARTOES }, (_, i) => somarMeses(primeiro, i + 1 - CARTOES, lerDiaEMes(c.data!)[1]));
}
export const cartoesAbertos = (c: Casamento, agora: number) => diasDosCartoes(c).filter((d) => d <= diaDe(agora)).length;

export const tentativasHoje = (c: Casamento | undefined, q: Quem, agora: number) => {
  const v = c?.vezes?.[q];
  return v && v.dia === diaDe(agora) ? v.n : 0;
};

/** Basta os dois estarem conectados: a data não depende da permissão de ver os níveis. */
export const conectados = (c: Casal) => c.conectou.A && c.conectou.B && !c.desfeito;

export function dizerCasamento(e: Estado, q: Quem, x: DiaEMes, agora: number) {
  // O primeiro ano acontece uma vez só.
  if (e.casal.casou) return;
  const c: Casamento = (e.casal.casamento ??= { partes: {}, ate: 0 });
  const n = tentativasHoje(c, q, agora);
  if (c.data || c.partes[q] === x || n >= config.casamento.tentativasPorDia) return;
  c.vezes = { ...c.vezes, [q]: { dia: diaDe(agora), n: n + 1 } };
  c.partes[q] = x;
  // Se as datas não bateram, isso continua dito ao outro até ele marcar de novo. Quem marcou agora vê só a própria espera.
  c.ate = agora + config.casamento.guardarDias * DIA;
  const dele = c.partes[outra(q)];
  if (!dele) return;
  if (dele !== x) {
    c.partes = {};
    c.naoBateu = true;
    return;
  }
  const ultimo = somarMeses(ultimaVez(x, agora), CARTOES, lerDiaEMes(x)[1]);
  e.casal.casamento = { partes: {}, data: x, ate: instante(ultimo) + config.casamento.guardarDias * DIA };
}
/** Sai para os dois, sem dizer quem tirou. A conta das tentativas do dia fica, para apagar não dar mais chances. */
export function tirarCasamento(e: Estado) {
  const c = e.casal.casamento;
  if (c?.vezes) e.casal.casamento = { partes: {}, vezes: c.vezes, ate: c.ate };
  else delete e.casal.casamento;
}
export function limparCasamento(e: Estado, agora: number) {
  if (!e.casal.casamento || agora <= e.casal.casamento.ate) return;
  if (e.casal.casamento.data) e.casal.casou = true;
  delete e.casal.casamento;
}
/** Do outro, só chega que ele já respondeu. */
export function casamentoPara(c: Casal, q: Quem): Casamento | undefined {
  const x = c.casamento;
  if (!x) return undefined;
  const par = outra(q);
  return { ...x, partes: { ...x.partes, ...(x.partes[par] ? { [par]: 'guardada' } : {}) }, vezes: x.vezes?.[q] && { [q]: x.vezes[q] } };
}

/** As chaves dos avisos que a pessoa fecha no Início. */
export const BODAS_NAO = 'bodas-nao';
export const bodasDoPar = (c: Casamento) => `bodas-par${c.ate}`;
