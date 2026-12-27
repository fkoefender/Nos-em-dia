import { GRUPOS, TEMAS } from '../content/grupos';
import { analisarCasal, analisarPessoa, EQUILIBRIOS, PASSOS, percentuais } from './analise';
import { precisaAssinar } from './assinatura';
import { semente, sorteador } from './acaso';
import { rodadaPronta, suspenso } from './casal';
import { destaquesMeus } from './cartoes';
import { config } from './config';
import { semFesta } from './descobertas';
import { oQueAbre } from './gratis';
import { abertos, textoDo } from './juntos';
import { medirCasal, medirPessoa } from './medicao';
import { montarRelatorio, mudouPorUltimo } from './relatorio';
import { DIA, lerSinais } from './seguranca';
import type { Estado, Junto, Passo, Quem } from './tipos';

/**
 * O relatório em telas que passam sozinhas: o mais importante, em poucos segundos. Não traz nenhum dado que o relatório já não mostre.
 * A vida íntima fica de fora, porque a tela pode ser vista por mais alguém.
 * Com sinal de risco, as telas do casal somem para os dois ao mesmo tempo, junto com o resto do resultado. Nunca só para um: o par perceberia a diferença.
 */
const INTIMIDADE = GRUPOS.find((g) => g.id === 9)!;

/** Os nomes que passam na roleta antes de ela parar no certo. São todos os temas, e não dizem nada sobre o casal. */
export const NOMES_NA_ROLETA = GRUPOS.filter((g) => g.id !== INTIMIDADE.id).map((g) => g.nome);

/** A certa e mais duas, na ordem da lista. Sem duas outras para escolher, não há palpite. A escolha depende só do resultado, então não muda ao assistir de novo. */
export function opcoesPara<T>(lista: readonly T[], certa: T): T[] | undefined {
  const outras = lista.filter((x) => x !== certa);
  if (outras.length < 2) return undefined;
  const acaso = sorteador(semente(JSON.stringify([certa, lista])));
  const duas = [0, 1].map(() => outras.splice(Math.floor(acaso() * outras.length), 1)[0]);
  return lista.filter((x) => x === certa || duas.includes(x));
}

/** Um texto que alguém escreveu só vai para uma tela que passa sozinha se não traz sinal de violência nem de sofrimento. */
export const semSinais = (...textos: (string | undefined)[]) => textos.every((t) => { if (!t) return false; const s = lerSinais(t); return !s.violencia && !s.vida; });

/** O que cada um respondeu à mesma pergunta. */
export type NossaResposta = { pergunta: string; A: string; B: string; em: number };
/** As perguntas que os dois responderam e esta pessoa já abriu, da mais nova à mais antiga. */
export const nossasRespostas = (e: Estado, q: Quem): NossaResposta[] =>
  abertos(e, q, 'pergunta').flatMap((x: Junto) => {
    const [A, B] = [x.partes.A?.texto, x.partes.B?.texto];
    return semSinais(A, B) && Math.max(A!.length, B!.length) <= config.telas.letras.resposta ? [{ pergunta: textoDo(x), A: A!, B: B!, em: Math.max(x.partes.A!.em, x.partes.B!.em) }] : [];
  });

/** Um número para cada resultado. Serve só para dizer, no convite, que há algo novo para assistir. */
export const marcaDasTelas = (x: unknown) => semente(JSON.stringify(x));

/** Os nomes, só quando são um ou dois, e nenhum é o da vida íntima. */
const poucosNomes = (total: number, temas: { grupo: number; nome: string }[]) => (total < 3 && temas.length && temas.every((t) => t.grupo !== INTIMIDADE.id) ? temas.map((t) => t.nome).join(' e ') : undefined);
/** Quantos temas o casal tem abertos hoje. Serve de medida enquanto há poucos retratos. */
const quantosAbertos = (e: Estado, agora: number) => oQueAbre(e, agora)?.total ?? TEMAS.length;

export type ResumoCasal = {
  alinhados: number;
  alinhando: number;
  total: number;
  abertos: number;
  /** Com um ou dois temas, o nome dos que estão em Alinhados no lugar da contagem. */
  quais?: string;
  /** Com poucos temas, só a contagem. */
  pct?: number;
  /** Quantos temas estavam alinhados antes e quantos estão hoje, só entre os medidos nas duas datas. */
  antes?: { em: number; total: number; antes: number; hoje: number };
  /** O tema que mais se aproximou desde o retrato anterior. Se só houve tema se afastando, não vem nada: isso está no retrato completo, com a explicação e a ideia leve. */
  tema?: { nome: string; de: Passo; para: Passo };
  /** Três temas para a pessoa tentar antes de ver qual foi. */
  palpite?: string[];
  /** O mais novo dos dois: a última pergunta que responderam juntos ou a última frase que alguém trouxe. */
  respostas?: NossaResposta;
  frase?: { texto: string; de: Quem; em: number };
  combinado?: { texto: string; ate: number; quantos: number };
  pergunta?: { grupo: number; nome: string; texto: string; confirmar: boolean };
};

export function resumoDoCasal(e: Estado, q: Quem, agora: number): ResumoCasal | null {
  if (!e.casal.ativo || suspenso(e) || precisaAssinar(e, agora)) return null;
  const m = medirCasal(e, agora);
  const r = montarRelatorio(e, agora);
  if (!m || !r) return null;
  const a = analisarCasal(e, m, agora);
  if (!a.comNivel) return null;
  const passos = (x: { de?: Passo; para: Passo }) => (x.de ? PASSOS.indexOf(x.para) - PASSOS.indexOf(x.de) : 0);
  const andaram = (mudouPorUltimo(e, agora)?.temas ?? []).filter((x) => x.grupo !== INTIMIDADE.id && passos(x) > 0).sort((x, y) => passos(y) - passos(x));
  const andou = andaram[0];
  // Quem empatou com o certo não entra nas opções: seria um palpite certo contado como errado.
  const empatou = (g: number) => andaram.some((x) => x !== andou && x.grupo === g && passos(x) === passos(andou));
  const recente = (em: number) => agora - em < config.fraseNoRelatorioDias * DIA;
  const respostas = nossasRespostas(e, q).find((x) => recente(x.em));
  const frase = e.casal.frases.filter((f) => f.grupo !== INTIMIDADE.id && recente(f.em) && semSinais(f.texto)).sort((x, y) => x.em - y.em).at(-1);
  const daFrase = !!frase && !(respostas && respostas.em > frase.em);
  const combinado = [...r.tarefas].sort((x, y) => x.em - y.em).at(-1);
  const foco = m.foco && m.foco.grupo !== INTIMIDADE.id ? m.foco : undefined;
  const doFoco = foco && m.temas.find((t) => t.grupo === foco.grupo);
  const confirmar = doFoco?.situacao === 'a_confirmar' || !!doFoco?.confirmar;
  return {
    alinhados: a.partes[3],
    alinhando: a.partes[2],
    total: a.comNivel,
    abertos: Math.max(a.comNivel, quantosAbertos(e, agora)),
    quais: poucosNomes(a.comNivel, m.temas.filter((t) => t.passo === 'alinhados')),
    pct: a.percentual ? percentuais(a.partes)[3] : undefined,
    antes: a.antes && a.antes.antes !== a.antes.hoje ? a.antes : undefined,
    tema: andou && { nome: andou.nome, de: andou.de!, para: andou.para },
    palpite: andou && opcoesPara(m.temas.filter((t) => t.passo && t.grupo !== INTIMIDADE.id && !empatou(t.grupo)).map((t) => t.nome), andou.nome),
    respostas: daFrase ? undefined : respostas,
    frase: daFrase ? { texto: frase.texto, de: frase.de, em: frase.em } : undefined,
    combinado: combinado && { texto: combinado.texto, ate: combinado.ate, quantos: r.tarefas.length },
    // Quem já reviu as próprias respostas só espera o par: não há o que fazer neste tema agora.
    pergunta: foco?.pergunta && !(confirmar && rodadaPronta(e.pessoas[q].grupos[foco.grupo])?.revisadoEm) ? { grupo: foco.grupo, nome: foco.nome, texto: foco.pergunta, confirmar } : undefined,
  };
}

export type ResumoMeu = {
  parecidos: number;
  total: number;
  abertos: number;
  quais?: string;
  pct?: number;
  /** Onde a pessoa se sente mais perto. O contrário fica só no retrato completo. */
  mais?: string;
  palpite?: string[];
  /** Respostas dadas de novo: mais perto, igual, mais longe. */
  respostas?: { total: number; partes: number[] };
  andou?: string;
  /** O último texto dela para "O que foi bom nesta semana?". */
  escrito?: { texto: string; em: number };
  pergunta?: { grupo: number; nome: string; texto: string };
};

/** Só com as respostas da própria pessoa, como a tela promete. Some em relato de sofrimento ou violência, e ninguém além dela vê este lado. */
export function resumoMeu(e: Estado, q: Quem, agora: number): ResumoMeu | null {
  const p = e.pessoas[q];
  const m = medirPessoa(p, agora);
  if (!m || semFesta(e, q, agora)) return null;
  const a = analisarPessoa(p, m);
  const { andou } = destaquesMeus(p, m, agora);
  const mais = m.extremos && m.extremos.mais !== INTIMIDADE.nome ? m.extremos.mais : undefined;
  const escrito = p.guardados.filter((x) => x.de === 'bom' && !x.escondido && semSinais(x.texto)).sort((x, y) => x.em - y.em).at(-1);
  return {
    parecidos: m.contagem.perto,
    total: m.temas.length,
    abertos: Math.max(m.temas.length, quantosAbertos(e, agora)),
    quais: poucosNomes(m.temas.length, m.temas.filter((t) => t.hoje === 'perto')),
    pct: a.percentual ? percentuais(EQUILIBRIOS.map((x) => m.contagem[x]))[EQUILIBRIOS.indexOf('perto')] : undefined,
    mais,
    palpite: !mais ? undefined : opcoesPara(m.temas.filter((t) => t.grupo !== INTIMIDADE.id && !m.extremos!.empatam?.includes(t.nome)).map((t) => t.nome), mais),
    respostas: a.respostas ?? undefined,
    andou: andou && andou.grupo !== INTIMIDADE.id ? andou.nome : undefined,
    escrito: escrito && { texto: escrito.texto, em: escrito.em },
    pergunta: m.foco.grupo !== INTIMIDADE.id ? { grupo: m.foco.grupo, nome: m.foco.nome, texto: m.foco.pergunta } : undefined,
  };
}
