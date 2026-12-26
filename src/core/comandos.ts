import * as A from './acoes';
import { adiarOferta } from './assinatura';
import { suspenso } from './casal';
import { comecarConversa, encerrarConversa, podeRelatorio, usarCredito } from './conversas';
import { agradecer } from './descobertas';
import { conectados, diaEMesValido, dizerCasamento, tirarCasamento } from './casamento';
import { config } from './config';
import { cancelarInicio, confirmarInicio, diaValido, proporInicio, tirarInicio } from './inicioJuntos';
import { cartasDe, guardarParte, temaDaRodada, TIPOS_JUNTOS } from './juntos';
import { responderPresente } from './pagar';
import { guardarDeDomingo, guardarRelatorio } from './plano';
import { GRUPOS } from '../content/grupos';
import { outra, type Estado, type Quem } from './tipos';

/**
 * Tudo o que mexe no que é do casal ou na conta do plano. O app roda o comando na hora, para a tela responder,
 * e manda o mesmo comando ao servidor, que roda este mesmo código e tem a última palavra.
 */
export class PedidoInvalido extends Error {}
const falhar = (campo: string): never => {
  throw new PedidoInvalido(campo);
};

type Bruto = Record<string, unknown>;
const texto = (a: Bruto, c: string, maximo = 600): string => {
  const v = a[c];
  return typeof v === 'string' && v.trim() && v.length <= maximo ? v.trim() : falhar(c);
};
const ident = (a: Bruto, c = 'id'): string => {
  const v = a[c];
  return typeof v === 'string' && /^[\w-]{4,40}$/.test(v) ? v : falhar(c);
};
const sim = (a: Bruto, c: string) => (typeof a[c] === 'boolean' ? (a[c] as boolean) : falhar(c));
const talvez = (a: Bruto, c: string) => a[c] === true;
const hora = (a: Bruto, c: string) => (typeof a[c] === 'number' && Number.isFinite(a[c]) ? (a[c] as number) : falhar(c));
const inteiro = (a: Bruto, c: string, maximo: number) => (Number.isInteger(a[c]) && (a[c] as number) > 0 && (a[c] as number) <= maximo ? (a[c] as number) : falhar(c));
/** Uma marca por carta: 0, 1 ou 2. */
const cartas = (a: Bruto, c: string, quantas: number): number[] =>
  Array.isArray(a[c]) && a[c].length === quantas && a[c].every((x) => x === 0 || x === 1 || x === 2) ? [...a[c]] : falhar(c);
const tema = (a: Bruto, c = 'g') => (GRUPOS.some((g) => g.id === a[c]) ? (a[c] as number) : falhar(c));
const um = <T extends string>(a: Bruto, c: string, opcoes: readonly T[]): T => (opcoes.includes(a[c] as T) ? (a[c] as T) : falhar(c));

type Lido = { e: Estado; q: Quem; a: Bruto; agora: number };
/** Só com o casal conectado e disponível. Fora disso não faz nada, sem dizer por quê. */
const doCasal = <T>(f: (x: Lido) => T) => (x: Lido): T | undefined => (x.e.casal.ativo && !suspenso(x.e) ? f(x) : undefined);

export const COMANDOS = {
  apelido: ({ e, q, a }) => void (e.pessoas[q].apelido = texto(a, 'texto', 20)),
  permitirIA: ({ e, q, a, agora }) => A.mudarPermissao(e, q, 'ia', sim(a, 'valor'), agora),
  convidar: ({ e, q, a, agora }) => (e.casal.conectou[outra(q)] ? undefined : A.criarConvite(e, q, agora, typeof a.codigo === 'string' && /^[A-Z]{4,10}$/.test(a.codigo) ? a.codigo : A.sortearCodigo())),
  copiarConvite: ({ e, q, agora }) => A.copiarConvite(e, q, agora),
  cancelarConvite: ({ e, agora }) => (e.casal.ativo ? undefined : A.cancelarConvite(e, agora)),
  confirmarConexao: ({ e, q }) => {
    if (e.casal.convite?.de === q && e.casal.convite.usado) A.confirmarConexao(e, q);
  },
  permitirNiveis: ({ e, q, agora }) => {
    if (e.casal.conectou.A && e.casal.conectou.B) A.confirmarVinculo(e, q, agora);
  },
  pausar: ({ e, q, a }) => {
    if (e.casal.pausas.includes(q) !== sim(a, 'valor')) A.alternarPausa(e, q);
  },
  marcarParaOutro: ({ e, q, a, agora }) => A.aceitarMarcarParaOutro(e, q, sim(a, 'valor'), agora),
  pedir: doCasal(({ e, q, a, agora }) => A.pedir(e, q, texto(a, 'texto', 160), um(a, 'tipo', ['tarefa', 'lembrete']), agora, a.quando === undefined ? undefined : hora(a, 'quando'), talvez(a, 'calendario'), ident(a))),
  responderPedido: doCasal(({ e, q, a, agora }) => A.responderPedido(e, q, ident(a), um(a, 'r', ['aceito', 'recusado', 'outra_proposta']), agora, a.r === 'outra_proposta' ? texto(a, 'proposta', 160) : undefined)),
  cancelarPedido: ({ e, q, a }) => A.cancelarPedido(e, q, ident(a)),
  marcarTarefa: ({ e, q, a, agora }) => A.marcarTarefa(e, q, ident(a), agora),
  agradecer: doCasal(({ e, q, a, agora }) => agradecer(e, q, ident(a), texto(a, 'texto', 160), agora)),
  viObrigado: ({ e, q, a }) => {
    const p = e.casal.pedidos.find((x) => x.id === ident(a) && x.de !== q);
    if (p?.obrigado) p.obrigado.visto = true;
  },
  podeLevar: doCasal(({ e, q, a, agora }) => A.podeLevar(e, q, texto(a, 'texto', 600), tema(a), agora, ident(a))),
  apagarDoCasal: ({ e, q, a }) => A.apagarItem(e, q, um(a, 'tipo', ['combinado', 'frase', 'junto']), ident(a)),
  guardarJunto: doCasal(({ e, q, a, agora }) => {
    const tipo = um(a, 'tipo', TIPOS_JUNTOS);
    const vez = inteiro(a, 'vez', 1e6);
    if (tipo === 'jogo') return guardarParte(e, q, tipo, vez, { cartas: cartas(a, 'cartas', cartasDe({ tema: temaDaRodada(vez) }).length) }, agora);
    return guardarParte(e, q, tipo, vez, tipo === 'pergunta' ? { texto: texto(a, 'texto', config.juntos.letras) } : { n: a.n === 0 ? 0 : inteiro(a, 'n', config.juntos.contagemMaxima) }, agora);
  }),
  relatorio: doCasal(({ e, q, a, agora }) => {
    if (podeRelatorio(e, agora).pode) return void guardarRelatorio(e, agora);
    if (talvez(a, 'credito') && usarCredito(e.pessoas[q], agora)) guardarRelatorio(e, agora, true);
  }),
  /** O horário do domingo é o do aparelho; quem decide se vale é a regra. */
  relatorioDeDomingo: doCasal(({ e, a, agora }) => guardarDeDomingo(e, hora(a, 'em'), agora)),
  proporInicio: doCasal(({ e, q, a, agora }) => proporInicio(e, q, diaValido(a.dia, agora) ? a.dia : falhar('dia'), agora)),
  confirmarInicio: doCasal(({ e, q, a }) => confirmarInicio(e, q, texto(a, 'dia', 10))),
  cancelarInicio: ({ e, q }) => cancelarInicio(e, q),
  tirarInicio: ({ e }) => tirarInicio(e),
  dizerCasamento: ({ e, q, a, agora }) => (conectados(e.casal) && !suspenso(e) ? dizerCasamento(e, q, diaEMesValido(a.dia) ? a.dia : falhar('dia'), agora) : undefined),
  tirarCasamento: ({ e, q }) => tirarCasamento(e, q),
  adiarOferta: ({ e }) => adiarOferta(e),
  // Basta estar conectado: aceitar o presente não pode depender de permitir os níveis.
  responderPresente: ({ e, q, a, agora }) => (conectados(e.casal) ? responderPresente(e, q, sim(a, 'valor'), agora) : undefined),
  comecarConversa: ({ e, q, a, agora }) => (e.pessoas[q].permissoes.ia ? comecarConversa(e, q, 'separada', ident(a), agora, talvez(a, 'credito')) : 'espera'),
  encerrarConversa: ({ e, q, a, agora }) => encerrarConversa(e, q, 'separada', ident(a), um(a, 'por', ['pessoa', 'completa', 'app']), agora),
  trioConvidar: doCasal(({ e, q, a, agora }) => {
    if (!e.casal.trio?.aceito || !A.trioAtual(e, agora)) A.convidarTrio(e, q, tema(a), agora, talvez(a, 'credito'));
  }),
  trioAceitar: doCasal(({ e, q, a, agora }) => A.aceitarTrio(e, q, agora, ident(a))),
  trioFalar: doCasal(({ e, q, a, agora }) => A.falarNoTrio(e, q, texto(a, 'texto', 600), agora, a.id === undefined ? undefined : ident(a))),
  trioEncerrar: ({ e, q, a, agora }) => A.encerrarTrio(e, q, agora, talvez(a, 'completa') ? 'completa' : 'pessoa'),
  /** O aparelho reconheceu um relato de violência ou de risco: o texto não sai dele. */
  trioParar: ({ e, q, agora }) => A.pararTrio(e, q, agora),
} satisfies Record<string, (x: Lido) => unknown>;

export type NomeComando = keyof typeof COMANDOS;
export const ehComando = (n: unknown): n is NomeComando => typeof n === 'string' && Object.hasOwn(COMANDOS, n);
export const rodar = <N extends NomeComando>(e: Estado, q: Quem, nome: N, a: Bruto, agora: number): ReturnType<(typeof COMANDOS)[N]> =>
  (COMANDOS[nome] as (x: Lido) => ReturnType<(typeof COMANDOS)[N]>)({ e, q, a, agora });
