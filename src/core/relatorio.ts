import { config } from './config';
import { inicioDaSemana } from './momentos';
import { diasDesde, tomDosDias } from './dias';
import { diasDeHistorico, precisaAssinar, planoDoCasal } from './assinatura';
import { DIA } from './seguranca';
import { medidasDe, NOME_NIVEL, nosDiasGratis, rodadaAberta, rodadaPronta, suspenso, visaoDoGrupo } from './casal';
import { podeResponder } from './gratis';
import { combinados, retratoFechado } from './descobertas';
import { GRUPOS, grupo, TEMAS } from '../content/grupos';
import type { Estado, Nivel, Passo, Pessoa, Quem, Rodada } from './tipos';

export type Relatorio = {
  em: number;
  niveis: { grupo: number; nome: string; nivel?: Nivel; frase: string; em?: number; valeAtualizar?: boolean }[];
  tarefas: { id: string; texto: string; de: string; em: number; ate: number }[];
  importantes: { id: string; texto: string; de: string; tema: string; em: number }[];
  /** Data do relatório guardado mais recente. */
  desde?: number;
};

/** Monta o relatório só com o que o casal já pode ver. Notas, respostas e conversas não entram aqui. */
export function montarRelatorio(e: Estado, agora: number): Relatorio | null {
  if (!e.casal.ativo || suspenso(e)) return null;
  const nome = (q: 'A' | 'B') => e.pessoas[q].apelido || (q === 'A' ? 'Pessoa A' : 'Pessoa B');
  const guardado = e.casal.relatorios.filter((r) => r < agora).at(-1);
  const desde = guardado ?? 0;

  const niveis = TEMAS.map((g) => ({ g, v: visaoDoGrupo(e, g.id, agora) }))
    .filter(({ v }) => v.situacao !== 'comecar')
    .map(({ g, v }) => {
      const h = medidasDe(e, g.id);
      const [antes, ultimo] = h.length > 1 ? h.slice(-2) : [undefined, h.at(-1)];
      let frase = v.rotulo;
      if (v.passo && antes && ultimo && ultimo.em > desde && antes.passo !== v.passo) {
        frase = ultimo.revisao ? `com as respostas novas, está em ${NOME_NIVEL[v.passo]}` : `passou de ${NOME_NIVEL[antes.passo]} para ${NOME_NIVEL[v.passo]}`;
      }
      return { grupo: g.id, nome: g.nome, nivel: v.nivel, frase, em: v.em, valeAtualizar: v.valeAtualizar };
    });

  const aceitos = e.casal.pedidos.filter((p) => p.tipo === 'tarefa' && p.situacao === 'aceito' && agora - p.em <= config.combinadoDias * DIA);
  return {
    em: agora,
    niveis,
    tarefas: aceitos.map((p) => ({ id: p.id, texto: p.proposta ?? p.texto, de: nome(p.de), em: p.em, ate: p.quando ?? p.em + config.combinadoDias * DIA })),
    importantes: e.casal.frases.map((f) => ({ id: f.id, texto: f.texto, de: nome(f.de), tema: grupo(f.grupo).nome, em: f.em })),
    desde: guardado,
  };
}

const passoEm = (e: Estado, g: number, em: number) => medidasDe(e, g, em).at(-1)?.passo;

/** Escolha de comparar cada tema com o primeiro retrato dele, e não com um dia. */
export const COMECO = 0;

export type Comparado = { grupo: number; nome: string; antes?: Passo; hoje?: Passo; /** Quando foi a medição de cada lado. */ antesEm?: number; hojeEm?: number; rotulo: string };
/** Como cada tema estava naquele dia e como está hoje. Entram todos, mesmo os que ainda não têm nível. */
export function compararCom(e: Estado, em: number, agora: number): Comparado[] {
  if (!e.casal.ativo || suspenso(e)) return [];
  return TEMAS.map((g) => {
    const v = visaoDoGrupo(e, g.id, agora);
    const medidas = v.situacao === 'nivel' ? medidasDe(e, g.id) : [];
    const antes = em === COMECO ? medidas[0] : medidas.findLast((m) => m.em <= em);
    return { grupo: g.id, nome: g.nome, antes: antes?.passo, antesEm: antes?.em, hoje: v.passo, hojeEm: medidas.at(-1)?.em, rotulo: v.situacao === 'comecar' ? 'Ainda sem retrato' : v.rotulo };
  });
}

/** Datas para comparar, da mais nova para a mais antiga. O de hoje fica fora, porque nada mudaria. O Essencial compara com o último relatório; os outros, com qualquer data dos dias que o plano mostra. */
export function datasParaComparar(e: Estado, agora: number): number[] {
  if (!e.casal.ativo || suspenso(e) || precisaAssinar(e, agora)) return [];
  const datas = e.casal.relatorios.filter((r) => agora - r > DIA / 2).sort((a, b) => b - a);
  if (planoDoCasal(e, agora)?.plano === 'essencial' && !nosDiasGratis(e, agora)) return datas.slice(0, 1);
  const janela = agora - diasDeHistorico(e, agora) * DIA;
  const primeiro = Math.max(janela, Math.min(...e.casal.historico.map((h) => h.em)));
  const visiveis = datas.filter((d) => d >= janela);
  return Number.isFinite(primeiro) && !visiveis.some((d) => Math.abs(d - primeiro) < DIA) ? [...visiveis, primeiro] : visiveis;
}

export type MudouTema = { grupo: number; nome: string; de?: Passo; para: Passo; direcao: 'primeira' | 'perto' | 'igual' | 'longe' | 'revista' };
export type OQueMudou = { desde?: number; temas: MudouTema[]; combinados: string[]; frases: { texto: string; de: string }[] };
const PESO: Record<Nivel, number> = { desalinhados: 0, afastando: 1, alinhados: 2 };

/** O relatório anterior a este momento. O que foi guardado há pouco é o de agora, e não o anterior. */
export const relatorioAnterior = (e: Estado, em: number) => e.casal.relatorios.filter((r) => em - r > DIA / 2).sort((a, b) => a - b).at(-1);

/** O que há de novo desde o relatório anterior: o acompanhamento de uma semana para a outra. */
export function oQueMudou(e: Estado, em: number, desde = relatorioAnterior(e, em)): OQueMudou | null {
  if (!e.casal.ativo || suspenso(e)) return null;
  const novo = (x: { em: number }) => x.em > (desde ?? -Infinity) && x.em <= em;
  const temas = TEMAS.flatMap((g): MudouTema[] => {
    if (visaoDoGrupo(e, g.id, em).situacao === 'comecar') return [];
    const h = medidasDe(e, g.id, em);
    const ultimo = h.at(-1);
    if (!ultimo || !novo(ultimo)) return [];
    const antes = h.filter((x) => !novo(x)).at(-1);
    const daSemana = h.filter(novo);
    // Rever respostas ou perguntas de outra versão completam a medição, sem virar melhora nem piora.
    const revista = !!antes && (daSemana.every((x) => x.revisao) || antes.versao !== ultimo.versao);
    const dif = antes ? PESO[ultimo.nivel] - PESO[antes.nivel] || ultimo.rumo : 0;
    return [{ grupo: g.id, nome: g.nome, de: antes?.passo, para: ultimo.passo, direcao: !antes ? 'primeira' : revista ? 'revista' : dif > 0 ? 'perto' : dif < 0 ? 'longe' : 'igual' }];
  });
  return {
    desde,
    temas,
    combinados: combinados(e).filter(novo).map((p) => p.proposta ?? p.texto),
    frases: e.casal.frases.filter(novo).map((f) => ({ texto: f.texto, de: e.pessoas[f.de].apelido })),
  };
}

export const semNovidade = (m: OQueMudou) => !m.temas.length && !m.combinados.length && !m.frases.length;
/**
 * O que mudou por último. O relatório se guarda sozinho no domingo, então comparar só com ele apagaria na segunda-feira a mudança que o casal ainda não viu.
 * Sem novidade desde o último, vale o relatório anterior a ele, e assim por diante, até o limite de dias.
 */
export function mudouPorUltimo(e: Estado, em: number): OQueMudou | null {
  const antes = e.casal.relatorios.filter((r) => em - r > DIA / 2 && em - r <= config.mudouAteDias * DIA).sort((a, b) => b - a);
  for (const desde of antes) {
    const m = oQueMudou(e, em, desde);
    if (m && !semNovidade(m)) return m;
  }
  return antes.length ? null : oQueMudou(e, em);
}

export type Foto = { em: number; niveis: { grupo: number; nome: string; passo: Passo }[]; combinados: string[]; frases: { texto: string; de: string }[] };
/** Um relatório guardado, refeito com o que valia naquele dia. O que alguém apagou depois não volta. */
export function fotoDoCasal(e: Estado, em: number): Foto | null {
  if (!e.casal.ativo || suspenso(e) || !e.casal.relatorios.includes(em)) return null;
  const ate = (x: { em: number }) => x.em <= em;
  return {
    em,
    niveis: TEMAS.flatMap((g) => {
      const passo = passoEm(e, g.id, em);
      return passo ? [{ grupo: g.id, nome: g.nome, passo }] : [];
    }),
    combinados: combinados(e).filter((p) => ate(p) && em - p.em <= config.combinadoDias * DIA).map((p) => p.proposta ?? p.texto),
    frases: e.casal.frases.filter(ate).map((f) => ({ texto: f.texto, de: e.pessoas[f.de].apelido })),
  };
}

/** A cada semana, a lista começa em outro ponto: nenhuma volta antes de todas aparecerem. */
export function daSemana<X>(lista: X[], quantas: number, agora: number): X[] {
  if (lista.length <= quantas) return lista;
  const de = (Math.round(inicioDaSemana(agora) / (7 * DIA)) * quantas) % lista.length;
  return Array.from({ length: quantas }, (_, i) => lista[(de + i) % lista.length]);
}
const valeu = (r: Rodada, id: number) => r.revistas[id] ?? r.respostas[id]?.cena;
export type Mudanca = { grupo: number; pergunta: string; antes: string; hoje: string; em: number; /** A resposta de agora está mais perto que a de antes. */ perto: boolean };
/** Respostas que mudaram entre as duas últimas rodadas de cada tema, só quando a pergunta era a mesma. As de segurança nunca voltam. */
export function antesEHoje(p: Pessoa): Mudanca[] {
  return TEMAS.flatMap((g) => {
    const [antes, hoje] = (p.grupos[g.id]?.rodadas ?? []).filter((r) => r.fim && !r.pulada).slice(-2);
    if (!hoje) return [];
    return g.perguntas.flatMap((q) => {
      const [a, h] = [valeu(antes, q.id), valeu(hoje, q.id)];
      // A pergunta de marcar é outra pergunta, então não dá para comparar.
      if (antes.marcadas?.includes(q.id) || hoje.marcadas?.includes(q.id)) return [];
      if (q.seguranca || a == null || h == null || a === h || antes.respostas[q.id]?.versao !== hoje.respostas[q.id]?.versao) return [];
      return [{ grupo: g.id, pergunta: q.tela, antes: q.cenas[a], hoje: q.cenas[h], em: antes.fim!, perto: h > a }];
    });
  });
}

/**
 * O tema da vez: o que está há mais tempo sem atualizar. No casal, é o mesmo para os dois, pela data do retrato, para responderem juntos.
 * Ele só muda quando os dois respondem; `feita` é da própria pessoa, e a do par nunca é dita.
 * Um retrato que a pessoa ainda não abriu e um tema a confirmar ficam de fora: há o que ver antes de responder de novo.
 * Sem o par, vale a resposta mais antiga da própria pessoa.
 */
export function temaParaRefazer(e: Estado, q: Quem, agora: number): { grupo: number; nome: string; dias: number; em: number; vale: boolean; feita: boolean } | null {
  const todos = GRUPOS.flatMap((g) => {
    const feito = e.pessoas[q].grupos[g.id];
    const r = rodadaPronta(feito);
    if (!r || r.pulada || !podeResponder(e, q, g.id, agora)) return [];
    if (!e.casal.ativo) return rodadaAberta(feito) ? [] : [{ g, fim: r.fim!, feita: false }];
    const v = visaoDoGrupo(e, g.id, agora);
    if (v.situacao !== 'nivel' || v.confirmar || !v.em) return [];
    return [{ g, fim: v.em, feita: r.fim! - v.em >= 3_600_000 }];
  });
  if (!todos.length) return null;
  const { g, fim, feita } = todos.sort((a, b) => a.fim - b.fim || a.g.id - b.g.id)[0];
  // Enquanto a pessoa não abriu o retrato novo do tema, abrir vem antes de atualizar.
  if (e.casal.ativo && retratoFechado(e.pessoas[q], g.id, visaoDoGrupo(e, g.id, agora)) && !e.casal.relatorios.some((r) => r > fim)) return null;
  const dias = diasDesde(fim, agora);
  return { grupo: g.id, nome: g.nome, dias, em: fim + (config.temaAtualizado.amarelo + 1) * DIA, vale: !!tomDosDias(dias), feita };
}

export const nomeGrupo = (g: number) => grupo(g).nome;
