import { TEMAS } from '../content/grupos';
import { temaLiberado } from './acoes';
import { planoDoCasal } from './assinatura';
import { rodadaAberta, rodadaPronta } from './casal';
import { config } from './config';
import { outra, type Estado, type Quem } from './tipos';

/** Sem plano. Ajuda, checagem, contestação, PDF e apagar nunca passam por aqui. */
export const noGratis = (e: Estado, agora: number) => config.assinatura.ligada && !planoDoCasal(e, agora);

type Campo = 'escolhidos' | 'escolhidosNoPlano';
const { livres } = config.gratis;
/** Quantos temas a mais cada pessoa escolhe: no Grátis, todos; no plano do meio, os que passam dos livres. */
const noMeio = config.assinatura.planos.find((p) => p.temas > livres.length && p.temas < TEMAS.length);
const CADA: Record<Campo, number> = { escolhidos: config.gratis.temas / 2, escolhidosNoPlano: noMeio ? (noMeio.temas - livres.length) / 2 : 0 };

/**
 * O que o casal tem agora: quantos temas ao todo, os que já vêm abertos e entre quais os dois escolhem o resto. `null`: todos abertos.
 * Cada um escolhe a sua parte, e os dois respondem aos mesmos. A escolha não olha respostas nem níveis.
 */
export type Abre = { total: number; prontos: number[]; entre: number[]; campo?: Campo };
export function oQueAbre(e: Estado, agora: number): Abre | null {
  if (noGratis(e, agora)) return { total: config.gratis.temas, prontos: [], entre: livres, campo: 'escolhidos' };
  const total = config.assinatura.planos.find((p) => p.id === planoDoCasal(e, agora)?.plano)?.temas ?? TEMAS.length;
  if (total >= TEMAS.length) return null;
  const mais = total > livres.length;
  return { total, prontos: livres, entre: mais ? TEMAS.map((g) => g.id).filter((g) => !livres.includes(g)) : [], campo: mais ? 'escolhidosNoPlano' : undefined };
}

const escolhas = (e: Estado, q: Quem, campo: Campo) => e.pessoas[q][campo]?.temas ?? [];
/** Os dois já fizeram a primeira escolha e estão conectados: só então os temas de um aparecem para o outro. */
export const osDoisEscolheram = (e: Estado, campo: Campo) => e.casal.ativo && (['A', 'B'] as Quem[]).every((q) => escolhas(e, q, campo).length >= CADA[campo]);

/** Os temas que os dois escolheram, na ordem sugerida: primeiro o que coincidiu, depois os meus e os do par. */
export function temasEscolhidos(e: Estado, q: Quem, agora: number): number[] {
  const campo = oQueAbre(e, agora)?.campo;
  if (!campo) return [];
  const meus = escolhas(e, q, campo);
  if (!osDoisEscolheram(e, campo)) return meus;
  const dele = escolhas(e, outra(q), campo);
  return [...new Set([...meus.filter((g) => dele.includes(g)), ...meus, ...dele])];
}
/** A primeira escolha dos dois terminou. O que ainda falta, se falta, é completar um tema repetido. */
export function jaEscolheram(e: Estado, agora: number): boolean {
  const campo = oQueAbre(e, agora)?.campo;
  return !!campo && osDoisEscolheram(e, campo);
}
export function iguaisNaEscolha(e: Estado, agora: number): number[] {
  const campo = oQueAbre(e, agora)?.campo;
  return campo && osDoisEscolheram(e, campo) ? escolhas(e, 'A', campo).filter((g) => escolhas(e, 'B', campo).includes(g)) : [];
}

/** Quantos esta pessoa ainda escolhe. Com temas iguais sobra lugar, e escolhe um de cada vez, para não repetir de novo. */
export function faltaEscolher(e: Estado, q: Quem, agora: number): number {
  const campo = oQueAbre(e, agora)?.campo;
  if (!campo) return 0;
  const n = escolhas(e, q, campo).length;
  if (n < CADA[campo]) return CADA[campo] - n;
  if (!osDoisEscolheram(e, campo) || temasEscolhidos(e, q, agora).length >= CADA[campo] * 2) return 0;
  const [eu, par] = [e.pessoas[q][campo]!, e.pessoas[outra(q)][campo]!];
  const minhaVez = n !== par.temas.length ? n < par.temas.length : eu.em !== par.em ? eu.em > par.em : q === 'B';
  return minhaVez ? 1 : 0;
}

/** Enquanto os dois não terminam a primeira escolha, dá para trocar o que ainda não começou. */
export function podeTrocar(e: Estado, q: Quem, agora: number): boolean {
  const campo = oQueAbre(e, agora)?.campo;
  return !!campo && !osDoisEscolheram(e, campo) && escolhas(e, q, campo).some((g) => !comecou(e, q, g));
}
const comecou = (e: Estado, q: Quem, g: number) => !!e.pessoas[q].grupos[g]?.rodadas.length;

/** Os que a pessoa pode marcar agora. O de intimidade só entra na lista depois do aceite dos dois: a escolha não pode dizer isso por alguém. */
export const paraEscolher = (e: Estado, q: Quem, agora: number) =>
  TEMAS.filter((g) => oQueAbre(e, agora)?.entre.includes(g.id) && temaLiberado(e, g.id) && (!jaEscolheram(e, agora) || !temasEscolhidos(e, q, agora).includes(g.id)));

export function escolherTemas(e: Estado, q: Quem, temas: number[], agora: number): boolean {
  const campo = oQueAbre(e, agora)?.campo;
  if (!campo) return false;
  const novos = [...new Set(temas)];
  const pode = paraEscolher(e, q, agora).map((g) => g.id);
  if (novos.some((g) => !pode.includes(g))) return false;
  if (osDoisEscolheram(e, campo)) {
    if (novos.length !== faltaEscolher(e, q, agora)) return false;
    e.pessoas[q][campo]!.temas.push(...novos);
    return true;
  }
  // Um tema já começado não sai na troca.
  if (novos.length !== CADA[campo] || escolhas(e, q, campo).some((g) => comecou(e, q, g) && !novos.includes(g))) return false;
  e.pessoas[q][campo] = { temas: novos, em: agora };
  return true;
}

/**
 * `aberto`: dá para responder. `escolher`: está entre os que dá para escolher, e ainda cabe. `ver`: já tem respostas ou nível, que continuam na tela,
 * mas responder de novo pede outro plano. `par`: dá para escolher, e quem ainda escolhe é o par. `plano`: só abre com um plano ou com um maior.
 */
export type Acesso = 'aberto' | 'escolher' | 'par' | 'ver' | 'plano';
/** Quantos temas ainda cabem na escolha do par, depois de a pessoa ter feito a dela. */
export function faltaDoPar(e: Estado, q: Quem, agora: number): number {
  const campo = oQueAbre(e, agora)?.campo;
  return !campo || faltaEscolher(e, q, agora) ? 0 : Math.max(0, CADA[campo] * 2 - temasEscolhidos(e, q, agora).length);
}
export function acessoAo(e: Estado, q: Quem, g: number, agora: number): Acesso {
  const a = oQueAbre(e, agora);
  if (!a || a.prontos.includes(g) || temasEscolhidos(e, q, agora).includes(g) || rodadaAberta(e.pessoas[q].grupos[g])) return 'aberto';
  if (rodadaPronta(e.pessoas[q].grupos[g]) || e.casal.niveis[g]) return 'ver';
  if (!a.entre.includes(g)) return 'plano';
  const [minha, dele] = [faltaEscolher(e, q, agora), faltaDoPar(e, q, agora)];
  // Sem o aceite dos dois, a página do tema mostra o pedido de aceite. Só depois dele dá para escolher.
  if ((minha || dele) && !temaLiberado(e, g)) return 'aberto';
  return minha ? 'escolher' : dele ? 'par' : 'plano';
}
export const podeResponder = (e: Estado, q: Quem, g: number, agora: number) => temaLiberado(e, g) && acessoAo(e, q, g, agora) === 'aberto';

/** Os planos, do menor ao maior, que abrem um tema fechado hoje para o casal. */
export function planosQueAbrem(e: Estado, g: number, agora: number) {
  const hoje = oQueAbre(e, agora)?.total ?? TEMAS.length;
  const todos = config.assinatura.planos.filter((p) => p.temas > hoje);
  return livres.includes(g) ? todos : todos.filter((p) => p.temas > livres.length);
}

/** O próximo tema sem respostas. No grátis, na ordem das escolhas. */
export function proximoTema(e: Estado, q: Quem, agora: number): number | undefined {
  const fila = noGratis(e, agora) ? temasEscolhidos(e, q, agora) : config.ordemDosTemas;
  return fila.find((g) => !rodadaPronta(e.pessoas[q].grupos[g]) && podeResponder(e, q, g, agora));
}
