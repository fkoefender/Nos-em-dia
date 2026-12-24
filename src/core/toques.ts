import { suspenso } from './casal';
import { config } from './config';
import { inicioDaSemana } from './momentos';
import { DIA } from './seguranca';
import type { Estado, Quem, TipoToque } from './tipos';

export const VERSAO_APP = '0.1.0';

const NUNCA = ['Checagem', 'Contatos', 'Entrada', 'Permissoes'];
const DO_CASAL = ['Inicio', 'Relatorio', 'Historia', 'Guardado', 'Grupo', 'Trio', 'Contestar'];
const ABAS: Record<string, string> = { inicio: 'Inicio', relatorio: 'Relatorio', historia: 'Historia', voce: 'Voce' };
/** As quatro abas são uma rota só, mas cada uma entra no registro com o próprio nome. */
export const nomeDaTela = (rota?: { name: string; params?: object }) =>
  !rota ? 'Entrada' : rota.name === 'Casa' ? ABAS[(rota.params as { aba?: string } | undefined)?.aba ?? 'inicio'] : rota.name;

/**
 * Todo toque é registrado, menos onde o registro exporia alguém: segurança, contatos de ajuda,
 * resultado fora do ar e perguntas ligadas à segurança. Telas do casal exigem a permissão dos dois.
 */
export function podeRegistrar(e: Estado, q: Quem, tela: string, sigilosa = false): boolean {
  if (!e.pessoas[q].permissoes.percurso || sigilosa || NUNCA.includes(tela)) return false;
  if (!e.casal.ativo) return true;
  if (suspenso(e)) return false;
  return !DO_CASAL.includes(tela) || (e.pessoas.A.permissoes.percurso && e.pessoas.B.permissoes.percurso);
}

/**
 * Com o resultado fora do ar, a semana inteira sai do registro. Parar só em algumas telas deixaria uma falta que conta
 * o que aconteceu; sem nada, é igual a uma semana sem usar o app.
 */
export function apagarSemanaSuspensa(e: Estado, q: Quem, agora: number): boolean {
  if (!e.casal.ativo || !suspenso(e)) return false;
  const semana = inicioDaSemana(agora);
  const p = e.percurso[q];
  p.toques = p.toques.filter((x) => x.semana !== semana);
  p.eventos = p.eventos.filter((x) => x.semana !== semana);
  return true;
}

/** Há algo desta semana para apagar? Evita gravar de novo a cada toque. */
export const semanaParaApagar = (e: Estado, q: Quem, agora: number) =>
  e.casal.ativo && suspenso(e) && [...e.percurso[q].toques, ...e.percurso[q].eventos].some((x) => x.semana === inicioDaSemana(agora));

/** Guarda só tela, tipo de botão, ordem, segundos na tela, semana e versão. Nunca o que foi escolhido. */
export function registrarToque(e: Estado, q: Quem, t: { tela: string; tipo: TipoToque; segundos: number; sigilosa?: boolean }, agora: number): boolean {
  if (apagarSemanaSuspensa(e, q, agora)) return false;
  if (!podeRegistrar(e, q, t.tela, t.sigilosa)) return false;
  const lista = e.percurso[q].toques;
  lista.push({ tela: t.tela, tipo: t.tipo, ordem: (lista.at(-1)?.ordem ?? 0) + 1, segundos: Math.max(0, Math.round(t.segundos)), semana: inicioDaSemana(agora), versao: VERSAO_APP });
  return true;
}

/** Um evento que conta uma vez por pessoa. Com `tela` do casal, só entra com o aceite dos dois. */
export function umaVez(e: Estado, q: Quem, etapa: string, evento: string, agora: number, tela = 'Voce') {
  const p = e.percurso[q];
  const marco = `${etapa}/${evento}`;
  if (p.marcos?.includes(marco) || !podeRegistrar(e, q, tela)) return;
  p.eventos.push({ etapa, evento, semana: inicioDaSemana(agora) });
  (p.marcos ??= []).push(marco);
}

/** Só a semana é guardada, então o corte usa o fim dela para nunca passar de 30 dias. */
export function limparPercurso(e: Estado, agora: number) {
  const vale = (x: { semana: number }) => agora - x.semana <= (config.retencao.percursoDias - 1) * DIA;
  for (const q of ['A', 'B'] as Quem[]) {
    e.percurso[q].toques = e.percurso[q].toques.filter(vale);
    e.percurso[q].eventos = e.percurso[q].eventos.filter(vale);
    apagarSemanaSuspensa(e, q, agora);
  }
}
