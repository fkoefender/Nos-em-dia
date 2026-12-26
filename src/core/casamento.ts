import { config } from './config';
import { diaDe, somarMeses, type Dia } from './inicioJuntos';
import { DIA } from './seguranca';
import { outra, type Casal, type Estado, type Quem } from './tipos';

/**
 * O primeiro ano dos recém-casados. Cada um diz o dia e o mês no próprio celular, e as datas só aparecem quando batem.
 * O ano nunca é perguntado. Se não batem, as duas somem na hora, e ninguém fica sabendo o que o outro marcou.
 */
export type DiaEMes = `${number}-${number}`;
export type Casamento = {
  /** O que cada um marcou, enquanto o outro não responde. */
  partes: Partial<Record<Quem, DiaEMes | 'guardada'>>;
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

/** Basta os dois estarem conectados: a data não depende da permissão de ver os níveis. */
export const conectados = (c: Casal) => c.conectou.A && c.conectou.B && !c.desfeito;

/** Sai para os dois e não volta. */
const encerrar = (e: Estado, como: NonNullable<Casal['uniao']>) => { delete e.casal.casamento; e.casal.uniao = como; };

/** Uma chance por pessoa (decisão do produto, 26/12/2026): o que foi guardado não muda, e datas diferentes encerram para os dois. */
export function dizerCasamento(e: Estado, q: Quem, x: DiaEMes, agora: number) {
  if (e.casal.uniao) return;
  const c: Casamento = (e.casal.casamento ??= { partes: {}, ate: 0 });
  if (c.data || c.partes[q]) return;
  c.partes[q] = x;
  e.pessoas[q].uniaoRespondida = true;
  c.ate = agora + config.casamento.guardarDias * DIA;
  const dele = c.partes[outra(q)];
  if (!dele) return;
  if (dele !== x) return encerrar(e, 'diferentes');
  const ultimo = somarMeses(ultimaVez(x, agora), CARTOES, lerDiaEMes(x)[1]);
  e.casal.casamento = { partes: {}, data: x, ate: instante(ultimo) + config.casamento.guardarDias * DIA };
}
/** Apagar é um direito de quem deu a data, e por isso continua existindo em Meus dados. Sai para os dois, sem dizer quem tirou. */
export function tirarCasamento(e: Estado, q: Quem) {
  const c = e.casal.casamento;
  if (c && (c.data || c.partes[q])) encerrar(e, 'fim');
}
export function limparCasamento(e: Estado, agora: number) {
  const c = e.casal.casamento;
  if (c && agora > c.ate) encerrar(e, c.data ? 'cartoes' : 'fim');
}
/**
 * Só no momento em que os dois se conectam. Se um deles já respondeu nesta conta, a pergunta não abre para nenhum.
 * Depois disso não se confere mais nada, para a recusa de um não aparecer para o outro.
 */
export function conferirUniao(e: Estado) {
  if (e.pessoas.A.uniaoRespondida || e.pessoas.B.uniaoRespondida) e.casal.uniao ??= 'fim';
}
/** Do outro, só chega que ele já respondeu. */
export function casamentoPara(c: Casal, q: Quem): Casamento | undefined {
  const x = c.casamento;
  if (!x) return undefined;
  const par = outra(q);
  return { ...x, partes: { ...x.partes, ...(x.partes[par] ? { [par]: 'guardada' } : {}) } };
}

/** As chaves dos avisos que a pessoa fecha no Início. */
export const BODAS_NAO = 'bodas-nao';
export const bodasDoPar = (c: Casamento) => `bodas-par${c.ate}`;
