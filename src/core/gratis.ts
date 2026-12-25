import { TEMAS } from '../content/grupos';
import { temaLiberado } from './acoes';
import { planoDoCasal } from './assinatura';
import { rodadaAberta, rodadaPronta } from './casal';
import { config } from './config';
import { outra, type Estado, type Quem } from './tipos';

/**
 * Sem plano, o casal faz só alguns dos 15 temas: cada um escolhe a sua parte entre os livres, e os dois respondem aos mesmos.
 * A escolha não olha respostas nem níveis. Ajuda, checagem, contestação, PDF e apagar nunca passam por aqui.
 */
export const noGratis = (e: Estado, agora: number) => config.assinatura.ligada && !planoDoCasal(e, agora);

const cada = () => config.gratis.temas / 2;
const escolhas = (e: Estado, q: Quem) => e.pessoas[q].escolhidos?.temas ?? [];
/** Os dois já fizeram a primeira escolha e estão conectados: só então os temas de um aparecem para o outro. */
export const osDoisEscolheram = (e: Estado) => e.casal.ativo && (['A', 'B'] as Quem[]).every((q) => escolhas(e, q).length >= cada());

/** Os temas do grátis, na ordem sugerida: primeiro o que os dois escolheram, depois os meus e os do par. */
export function temasDoGratis(e: Estado, q: Quem): number[] {
  const meus = escolhas(e, q);
  if (!osDoisEscolheram(e)) return meus;
  const dele = escolhas(e, outra(q));
  return [...new Set([...meus.filter((g) => dele.includes(g)), ...meus, ...dele])];
}
export const iguaisNoGratis = (e: Estado) => (osDoisEscolheram(e) ? escolhas(e, 'A').filter((g) => escolhas(e, 'B').includes(g)) : []);

/** Quantos esta pessoa ainda escolhe. Com temas iguais sobra lugar, e escolhe um de cada vez, para não repetir de novo. */
export function faltaEscolher(e: Estado, q: Quem): number {
  const n = escolhas(e, q).length;
  if (n < cada()) return cada() - n;
  if (!osDoisEscolheram(e) || temasDoGratis(e, q).length >= config.gratis.temas) return 0;
  const [eu, par] = [e.pessoas[q].escolhidos!, e.pessoas[outra(q)].escolhidos!];
  const minhaVez = n !== par.temas.length ? n < par.temas.length : eu.em !== par.em ? eu.em > par.em : q === 'B';
  return minhaVez ? 1 : 0;
}

/** Enquanto os dois não terminam a primeira escolha, dá para trocar o que ainda não começou. */
export const podeTrocar = (e: Estado, q: Quem) => !osDoisEscolheram(e) && escolhas(e, q).length > 0 && escolhas(e, q).some((g) => !comecou(e, q, g));
const comecou = (e: Estado, q: Quem, g: number) => !!e.pessoas[q].grupos[g]?.rodadas.length;

/** Os que a pessoa pode marcar agora. */
export const paraEscolher = (e: Estado, q: Quem) => TEMAS.filter((g) => config.gratis.livres.includes(g.id) && (!osDoisEscolheram(e) || !temasDoGratis(e, q).includes(g.id)));

export function escolherTemas(e: Estado, q: Quem, temas: number[], agora: number): boolean {
  const novos = [...new Set(temas)];
  const pode = paraEscolher(e, q).map((g) => g.id);
  if (novos.some((g) => !pode.includes(g))) return false;
  if (osDoisEscolheram(e)) {
    if (novos.length !== faltaEscolher(e, q)) return false;
    e.pessoas[q].escolhidos!.temas.push(...novos);
    return true;
  }
  // Um tema já começado não sai na troca.
  if (novos.length !== cada() || escolhas(e, q).some((g) => comecou(e, q, g) && !novos.includes(g))) return false;
  e.pessoas[q].escolhidos = { temas: novos, em: agora };
  return true;
}

/**
 * `aberto`: dá para responder. `escolher`: está entre os livres e ainda cabe. `ver`: já tem respostas ou nível, que continuam na tela,
 * mas responder de novo pede um plano. `par`: está livre, e quem ainda escolhe é o par. `plano`: só abre com um plano.
 */
export type Acesso = 'aberto' | 'escolher' | 'par' | 'ver' | 'plano';
/** Quantos temas ainda cabem na escolha do par, depois de a pessoa ter feito a dela. */
export const faltaDoPar = (e: Estado, q: Quem) => (faltaEscolher(e, q) ? 0 : Math.max(0, config.gratis.temas - temasDoGratis(e, q).length));
export function acessoAo(e: Estado, q: Quem, g: number, agora: number): Acesso {
  if (!noGratis(e, agora) || temasDoGratis(e, q).includes(g) || rodadaAberta(e.pessoas[q].grupos[g])) return 'aberto';
  if (rodadaPronta(e.pessoas[q].grupos[g]) || e.casal.niveis[g]) return 'ver';
  if (!config.gratis.livres.includes(g)) return 'plano';
  return faltaEscolher(e, q) ? 'escolher' : faltaDoPar(e, q) ? 'par' : 'plano';
}
export const podeResponder = (e: Estado, q: Quem, g: number, agora: number) => temaLiberado(e, g) && acessoAo(e, q, g, agora) === 'aberto';

/** O próximo tema sem respostas. No grátis, na ordem das escolhas. */
export function proximoTema(e: Estado, q: Quem, agora: number): number | undefined {
  const fila = noGratis(e, agora) ? temasDoGratis(e, q) : config.ordemDosTemas;
  return fila.find((g) => !rodadaPronta(e.pessoas[q].grupos[g]) && podeResponder(e, q, g, agora));
}
