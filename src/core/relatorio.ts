import { config } from './config';
import { precisaAssinar, planoDoCasal } from './assinatura';
import { DIA } from './seguranca';
import { NOME_NIVEL, rodadaAberta, rodadaPronta, suspenso, visaoDoGrupo } from './casal';
import { temaLiberado } from './acoes';
import { combinados } from './descobertas';
import { inicioDaSemana } from './momentos';
import { GRUPOS, grupo } from '../content/grupos';
import type { Estado, Nivel, Pessoa, Quem, Rodada } from './tipos';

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

  const niveis = GRUPOS.map((g) => ({ g, v: visaoDoGrupo(e, g.id, agora) }))
    .filter(({ v }) => v.situacao !== 'comecar')
    .map(({ g, v }) => {
      const h = e.casal.historico.filter((x) => x.grupo === g.id);
      const [antes, ultimo] = h.length > 1 ? h.slice(-2) : [undefined, h.at(-1)];
      let frase = v.rotulo;
      if (v.nivel && antes && ultimo && ultimo.em > desde && antes.nivel !== v.nivel) {
        frase = ultimo.revisao ? `com as respostas novas, está em ${NOME_NIVEL[v.nivel]}` : `passou de ${NOME_NIVEL[antes.nivel]} para ${NOME_NIVEL[v.nivel]}`;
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

const nivelEm = (e: Estado, g: number, em: number) => e.casal.historico.filter((h) => h.grupo === g && h.em <= em).at(-1)?.nivel;

/** Escolha de comparar cada tema com o primeiro retrato dele, e não com um dia. */
export const COMECO = 0;
const primeiroNivel = (e: Estado, g: number) => e.casal.historico.filter((h) => h.grupo === g).sort((a, b) => a.em - b.em)[0]?.nivel;

/** Como cada tema estava naquele dia e como está hoje. Só entram temas com nível hoje. */
export function compararCom(e: Estado, em: number, agora: number): { grupo: number; nome: string; antes?: Nivel; hoje: Nivel }[] {
  return GRUPOS.flatMap((g) => {
    const v = visaoDoGrupo(e, g.id, agora);
    return v.situacao === 'nivel' ? [{ grupo: g.id, nome: g.nome, antes: em === COMECO ? primeiroNivel(e, g.id) : nivelEm(e, g.id, em), hoje: v.nivel! }] : [];
  });
}

/** Datas para comparar, da mais nova para a mais antiga. O de hoje fica fora, porque nada mudaria. O Essencial compara com o último relatório; os outros, com qualquer data. */
export function datasParaComparar(e: Estado, agora: number): number[] {
  if (!e.casal.ativo || suspenso(e) || precisaAssinar(e, agora)) return [];
  const datas = e.casal.relatorios.filter((r) => agora - r > DIA / 2).sort((a, b) => b - a);
  if (planoDoCasal(e, agora)?.plano === 'essencial') return datas.slice(0, 1);
  const primeiro = Math.min(...e.casal.historico.map((h) => h.em));
  return Number.isFinite(primeiro) && !datas.some((d) => Math.abs(d - primeiro) < DIA) ? [...datas, primeiro].sort((a, b) => b - a) : datas;
}

export type MudouTema = { grupo: number; nome: string; de?: Nivel; para: Nivel; direcao: 'primeira' | 'perto' | 'igual' | 'longe' | 'revista' };
export type OQueMudou = { desde?: number; temas: MudouTema[]; combinados: string[]; frases: { texto: string; de: string }[] };
const PESO: Record<Nivel, number> = { desalinhados: 0, afastando: 1, alinhados: 2 };

/** O relatório anterior a este momento. O que foi guardado há pouco é o de agora, e não o anterior. */
export const relatorioAnterior = (e: Estado, em: number) => e.casal.relatorios.filter((r) => em - r > DIA / 2).sort((a, b) => a - b).at(-1);

/** O que há de novo desde o relatório anterior: o acompanhamento de uma semana para a outra. */
export function oQueMudou(e: Estado, em: number): OQueMudou | null {
  if (!e.casal.ativo || suspenso(e)) return null;
  const desde = relatorioAnterior(e, em);
  const novo = (x: { em: number }) => x.em > (desde ?? -Infinity) && x.em <= em;
  const temas = GRUPOS.flatMap((g): MudouTema[] => {
    if (visaoDoGrupo(e, g.id, em).situacao === 'comecar') return [];
    const h = e.casal.historico.filter((x) => x.grupo === g.id && x.em <= em).sort((a, b) => a.em - b.em);
    const ultimo = h.at(-1);
    if (!ultimo || !novo(ultimo)) return [];
    const antes = h.filter((x) => !novo(x)).at(-1);
    const daSemana = h.filter(novo);
    // Rever respostas ou perguntas de outra versão completam a medição, sem virar melhora nem piora.
    const revista = !!antes && (daSemana.every((x) => x.revisao) || antes.versao !== ultimo.versao);
    const dif = antes ? PESO[ultimo.nivel] - PESO[antes.nivel] : 0;
    return [{ grupo: g.id, nome: g.nome, de: antes?.nivel, para: ultimo.nivel, direcao: !antes ? 'primeira' : revista ? 'revista' : dif > 0 ? 'perto' : dif < 0 ? 'longe' : 'igual' }];
  });
  return {
    desde,
    temas,
    combinados: combinados(e).filter(novo).map((p) => p.proposta ?? p.texto),
    frases: e.casal.frases.filter(novo).map((f) => ({ texto: f.texto, de: e.pessoas[f.de].apelido })),
  };
}

export type Foto = { em: number; niveis: { grupo: number; nome: string; nivel: Nivel }[]; combinados: string[]; frases: { texto: string; de: string }[] };
/** Um relatório guardado, refeito com o que valia naquele dia. O que alguém apagou depois não volta. */
export function fotoDoCasal(e: Estado, em: number): Foto | null {
  if (!e.casal.ativo || suspenso(e) || !e.casal.relatorios.includes(em)) return null;
  const ate = (x: { em: number }) => x.em <= em;
  return {
    em,
    niveis: GRUPOS.flatMap((g) => {
      const nivel = nivelEm(e, g.id, em);
      return nivel ? [{ grupo: g.id, nome: g.nome, nivel }] : [];
    }),
    combinados: combinados(e).filter((p) => ate(p) && em - p.em <= config.combinadoDias * DIA).map((p) => p.proposta ?? p.texto),
    frases: e.casal.frases.filter(ate).map((f) => ({ texto: f.texto, de: e.pessoas[f.de].apelido })),
  };
}

const valeu = (r: Rodada, id: number) => r.revistas[id] ?? r.respostas[id]?.cena;
export type Mudanca = { grupo: number; pergunta: string; antes: string; hoje: string; em: number };
/** Respostas que mudaram entre as duas últimas rodadas de cada tema, só quando a pergunta era a mesma. As de segurança nunca voltam. */
export function antesEHoje(p: Pessoa): Mudanca[] {
  return GRUPOS.flatMap((g) => {
    const [antes, hoje] = (p.grupos[g.id]?.rodadas ?? []).filter((r) => r.fim && !r.pulada).slice(-2);
    if (!hoje) return [];
    return g.perguntas.flatMap((q) => {
      const [a, h] = [valeu(antes, q.id), valeu(hoje, q.id)];
      // A pergunta de marcar é outra pergunta, então não dá para comparar.
      if (antes.marcadas?.includes(q.id) || hoje.marcadas?.includes(q.id)) return [];
      if (q.seguranca || a == null || h == null || a === h || antes.respostas[q.id]?.versao !== hoje.respostas[q.id]?.versao) return [];
      return [{ grupo: g.id, pergunta: q.tela, antes: q.cenas[a], hoje: q.cenas[h], em: antes.fim! }];
    });
  });
}

/** Sol e nuvem por semana, da mais nova para a mais antiga. Só a própria pessoa vê. */
export function semanasDeMomentos(p: Pessoa): { de: number; sol: number; nuvem: number }[] {
  const semanas = new Map<number, { de: number; sol: number; nuvem: number }>();
  for (const m of p.momentos) {
    if (m.valor !== 'sol' && m.valor !== 'nuvem') continue;
    const de = inicioDaSemana(m.em);
    const s = semanas.get(de) ?? { de, sol: 0, nuvem: 0 };
    s[m.valor]++;
    semanas.set(de, s);
  }
  return [...semanas.values()].sort((a, b) => b.de - a.de);
}

/** Sol e nuvem dos últimos 7 dias. */
export function sinaisDaSemana(p: Pessoa, agora: number): { sol: number; nuvem: number } | null {
  const l = p.momentos.filter((m) => agora - m.em <= 7 * DIA);
  const [sol, nuvem] = (['sol', 'nuvem'] as const).map((v) => l.filter((m) => m.valor === v).length);
  return sol + nuvem ? { sol, nuvem } : null;
}

/** Depois de responder tudo, o app continua acompanhando: o tema que a própria pessoa respondeu há mais tempo é o próximo a refazer. */
export function temaParaRefazer(e: Estado, q: Quem, agora: number): { grupo: number; nome: string; dias: number; em: number; vale: boolean } | null {
  const prontos = GRUPOS.flatMap((g) => {
    const feito = e.pessoas[q].grupos[g.id];
    const r = rodadaPronta(feito);
    return r && !r.pulada && !rodadaAberta(feito) && temaLiberado(e, g.id) ? [{ g, fim: r.fim! }] : [];
  }).sort((a, b) => a.fim - b.fim);
  if (!prontos.length) return null;
  const { g, fim } = prontos[0];
  const em = fim + config.diasValeAtualizar * DIA;
  return { grupo: g.id, nome: g.nome, dias: Math.floor((agora - fim) / DIA), em, vale: agora > em };
}

export const nomeGrupo = (g: number) => grupo(g).nome;
