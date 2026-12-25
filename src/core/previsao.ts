import { GRUPOS } from '../content/grupos';
import { suspenso, visaoDoGrupo } from './casal';
import { BODAS_NAO, bodasDoPar, conectados } from './casamento';
import { config } from './config';
import { retratoFechado, semFesta } from './descobertas';
import { inicioDoDia } from './momentos';
import { DIA } from './seguranca';
import { outra, type Estado, type Quem } from './tipos';

/**
 * O lembrete "Veja a previsão do teuamor": há um retrato novo, com as respostas dos dois, que a pessoa ainda não abriu.
 * O horário sai só da data do retrato e é igual para os dois, para ninguém descobrir quem respondeu por último.
 * Com o resultado fora do ar, por qualquer motivo, não existe retrato para ver e nada é marcado.
 */
export function retratoParaVer(e: Estado, q: Quem, agora: number): { g: number; em: number } | null {
  const p = e.pessoas[q];
  return GRUPOS.map((x) => ({ g: x.id, v: visaoDoGrupo(e, x.id, agora) }))
    .filter(({ g, v }) => v.em !== undefined && retratoFechado(p, g, v) && !e.casal.relatorios.some((r) => r > v.em!))
    .map(({ g, v }) => ({ g, em: v.em! }))
    .sort((a, b) => b.em - a.em)[0] ?? null;
}

/** O primeiro meio-dia depois do retrato e, se ele continuar fechado, mais uma vez. Depois disso, silêncio. */
export function horariosDaPrevisao(em: number): number[] {
  const c = config.previsao;
  const noDia = (dias: number) => {
    const d = new Date(inicioDoDia(em));
    d.setDate(d.getDate() + dias);
    d.setHours(c.hora);
    return d.getTime();
  };
  const primeiro = noDia(0) > em ? 0 : 1;
  return Array.from({ length: c.vezes }, (_, i) => noDia(primeiro + i * c.dias));
}

export const querPrevisao = (e: Estado, q: Quem) => e.pessoas[q].avisos.previsao !== false;

/** O lembrete que cai no dia que começa em `dia`, se houver. */
export function previsaoDoDia(e: Estado, q: Quem, dia: number, agora: number): { em: number; g: number } | null {
  const r = querPrevisao(e, q) ? retratoParaVer(e, q, agora) : null;
  const em = r && horariosDaPrevisao(r.em).find((t) => inicioDoDia(t) === dia);
  return r && em ? { em, g: r.g } : null;
}

/** Um respondeu a data da união: o outro recebe até dois avisos para responder também, se não disse que não é o caso deles. */
export function uniaoDoDia(e: Estado, q: Quem, dia: number, agora: number): number | null {
  const c = e.casal.casamento;
  const p = e.pessoas[q];
  if (!conectados(e.casal) || suspenso(e) || !c?.partes[outra(q)] || c.partes[q] || semFesta(e, q, agora)) return null;
  if (p.avisosFechados?.some((x) => x === BODAS_NAO || x === bodasDoPar(c))) return null;
  return horariosDaPrevisao(c.ate - config.casamento.guardarDias * DIA).find((t) => inicioDoDia(t) === dia) ?? null;
}
