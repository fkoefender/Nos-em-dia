import { GRUPOS } from '../content/grupos';
import { analisarCasal, analisarPessoa, EQUILIBRIOS, PASSOS, percentuais } from './analise';
import { precisaAssinar } from './assinatura';
import { rodadaPronta, suspenso } from './casal';
import { destaquesMeus } from './cartoes';
import { semFesta } from './descobertas';
import { medirCasal, medirPessoa } from './medicao';
import { montarRelatorio, mudouPorUltimo } from './relatorio';
import type { Estado, Passo, Quem } from './tipos';

/**
 * O relatório em telas que passam sozinhas: o mais importante, em poucos segundos. Não traz nenhum dado que o relatório já não mostre.
 * A vida íntima fica de fora, porque a tela pode ser vista por mais alguém.
 * Com sinal de risco, as telas do casal somem para os dois ao mesmo tempo, junto com o resto do resultado. Nunca só para um: o par perceberia a diferença.
 */
const INTIMIDADE = GRUPOS.find((g) => g.id === 9)!;

export type ResumoCasal = {
  alinhados: number;
  total: number;
  /** Com poucos temas, só a contagem. */
  pct?: number;
  /** Quantos temas estavam alinhados antes e quantos estão hoje, só entre os medidos nas duas datas. */
  antes?: { em: number; total: number; antes: number; hoje: number };
  /** O tema que mais andou desde o relatório anterior. */
  tema?: { nome: string; de: Passo; para: Passo };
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
  const passos = (x: { de?: Passo; para: Passo }) => PASSOS.indexOf(x.para) - PASSOS.indexOf(x.de!);
  const andou = (mudouPorUltimo(e, agora)?.temas ?? [])
    .filter((x) => x.grupo !== INTIMIDADE.id && x.de && x.de !== x.para)
    .sort((x, y) => Math.abs(passos(y)) - Math.abs(passos(x)) || passos(y) - passos(x))[0];
  const combinado = [...r.tarefas].sort((x, y) => x.em - y.em).at(-1);
  const foco = m.foco && m.foco.grupo !== INTIMIDADE.id ? m.foco : undefined;
  const doFoco = foco && m.temas.find((t) => t.grupo === foco.grupo);
  const confirmar = doFoco?.situacao === 'a_confirmar' || !!doFoco?.confirmar;
  return {
    alinhados: a.partes[3],
    total: a.comNivel,
    pct: a.percentual ? percentuais(a.partes)[3] : undefined,
    antes: a.antes && a.antes.antes !== a.antes.hoje ? a.antes : undefined,
    tema: andou && { nome: andou.nome, de: andou.de!, para: andou.para },
    combinado: combinado && { texto: combinado.texto, ate: combinado.ate, quantos: r.tarefas.length },
    // Quem já reviu as próprias respostas só espera o par: não há o que fazer neste tema agora.
    pergunta: foco?.pergunta && !(confirmar && rodadaPronta(e.pessoas[q].grupos[foco.grupo])?.revisadoEm) ? { grupo: foco.grupo, nome: foco.nome, texto: foco.pergunta, confirmar } : undefined,
  };
}

export type ResumoMeu = {
  parecidos: number;
  total: number;
  pct?: number;
  extremos?: { mais: string; menos: string };
  /** Respostas dadas de novo: mais perto, igual, mais longe. */
  respostas?: { total: number; partes: number[] };
  andou?: string;
  pergunta?: { grupo: number; nome: string; texto: string };
};

/** Só com as respostas da própria pessoa, como a tela promete. Some em relato de sofrimento ou violência, e ninguém além dela vê este lado. */
export function resumoMeu(e: Estado, q: Quem, agora: number): ResumoMeu | null {
  const p = e.pessoas[q];
  const m = medirPessoa(p, agora);
  if (!m || semFesta(e, q, agora)) return null;
  const a = analisarPessoa(p, m);
  const { andou } = destaquesMeus(p, m, agora);
  return {
    parecidos: m.contagem.perto,
    total: m.temas.length,
    pct: a.percentual ? percentuais(EQUILIBRIOS.map((x) => m.contagem[x]))[EQUILIBRIOS.indexOf('perto')] : undefined,
    extremos: m.extremos && ![m.extremos.mais, m.extremos.menos].includes(INTIMIDADE.nome) ? m.extremos : undefined,
    respostas: a.respostas ?? undefined,
    andou: andou && andou.grupo !== INTIMIDADE.id ? andou.nome : undefined,
    pergunta: m.foco.grupo !== INTIMIDADE.id ? { grupo: m.foco.grupo, nome: m.foco.nome, texto: m.foco.pergunta } : undefined,
  };
}
