import { config } from './config';
import { precisaAssinar, planoDoCasal } from './assinatura';
import { DIA, emRisco } from './seguranca';
import { NOME_NIVEL, rodadaPronta, suspenso, visaoDoGrupo } from './casal';
import { combinados } from './descobertas';
import { inicioDaSemana } from './momentos';
import { GRUPOS, grupo } from '../content/grupos';
import { PERGUNTA_SO_SUA, PROXIMO_PASSO } from '../content/textos';
import type { Estado, Nivel, Pessoa, Quem, Rodada } from './tipos';

export type Relatorio = {
  em: number;
  niveis: { grupo: number; nome: string; nivel?: Nivel; frase: string; em?: number; valeAtualizar?: boolean }[];
  tarefas: { id: string; texto: string; de: string; em: number; ate: number }[];
  importantes: { id: string; texto: string; de: string; tema: string; em: number }[];
  andouBem: string[];
  /** Data do relatório guardado mais recente, com que este se compara. */
  desde?: number;
  mudou: { grupo: number; nome: string; antes?: Nivel; hoje: Nivel }[];
  /** Fatos, sem conselho: o que está distante, sem definição ou antigo. */
  atencao: { grupo: number; nome: string; porque: string }[];
  proximoPasso: string;
};

const PESO: Record<Nivel, number> = { desalinhados: 0, afastando: 1, alinhados: 2 };

/** Monta o relatório só com o que o casal já pode ver. Notas, respostas e conversas não entram aqui. */
export function montarRelatorio(e: Estado, agora: number): Relatorio | null {
  if (!e.casal.ativo || suspenso(e)) return null;
  const nome = (q: 'A' | 'B') => e.pessoas[q].apelido || (q === 'A' ? 'Pessoa A' : 'Pessoa B');
  const guardado = e.casal.relatorios.filter((r) => r < agora).at(-1);
  const desde = guardado ?? 0;
  const melhoraram: string[] = [];

  const niveis = GRUPOS.map((g) => ({ g, v: visaoDoGrupo(e, g.id, agora) }))
    .filter(({ v }) => v.situacao !== 'comecar')
    .map(({ g, v }) => {
      const h = e.casal.historico.filter((x) => x.grupo === g.id);
      const [antes, ultimo] = h.length > 1 ? h.slice(-2) : [undefined, h.at(-1)];
      let frase = v.rotulo;
      if (v.nivel && antes && ultimo && ultimo.em > desde && antes.nivel !== v.nivel) {
        frase = `passou de ${NOME_NIVEL[antes.nivel]} para ${NOME_NIVEL[v.nivel]}`;
        if (PESO[v.nivel] > PESO[antes.nivel]) melhoraram.push(g.nome);
      }
      return { grupo: g.id, nome: g.nome, nivel: v.nivel, frase, em: v.em, valeAtualizar: v.valeAtualizar };
    });

  const aceitos = e.casal.pedidos.filter((p) => p.tipo === 'tarefa' && p.situacao === 'aceito' && agora - p.em <= config.combinadoDias * DIA);
  const andouBem = [
    ...(aceitos.length ? [`Vocês criaram ${aceitos.length} ${aceitos.length === 1 ? 'combinado' : 'combinados'} juntos`] : []),
    ...melhoraram.map((n) => `${n} mudou para um nível mais próximo`),
  ];
  const foco = niveis.filter((n) => n.nivel).sort((a, b) => PESO[a.nivel!] - PESO[b.nivel!])[0];
  return {
    em: agora,
    niveis,
    tarefas: aceitos.map((p) => ({ id: p.id, texto: p.proposta ?? p.texto, de: nome(p.de), em: p.em, ate: p.quando ?? p.em + config.combinadoDias * DIA })),
    importantes: e.casal.frases.map((f) => ({ id: f.id, texto: f.texto, de: nome(f.de), tema: grupo(f.grupo).nome, em: f.em })),
    andouBem,
    desde: guardado,
    mudou: guardado === undefined ? [] : compararCom(e, guardado, agora).filter((x) => x.antes !== x.hoje),
    atencao: niveis.flatMap((n) => {
      const v = visaoDoGrupo(e, n.grupo, agora);
      const porque = v.situacao === 'a_confirmar' ? 'A confirmar. As 3 perguntas de revisão ajudam a definir.'
        : v.situacao === 'sem_nivel' ? 'Sem nível, porque faltam respostas em comum.'
        : [v.nivel && v.nivel !== 'alinhados' ? NOME_NIVEL[v.nivel] : '', v.valeAtualizar ? 'Os dados têm mais de 30 dias. Vale atualizar' : ''].filter(Boolean).join('. ');
      return porque ? [{ grupo: n.grupo, nome: n.nome, porque: porque.replace(/([^.])$/, '$1.') }] : [];
    }),
    proximoPasso: PROXIMO_PASSO[(foco?.grupo ?? 1) - 1],
  };
}

const nivelEm = (e: Estado, g: number, em: number) => e.casal.historico.filter((h) => h.grupo === g && h.em <= em).at(-1)?.nivel;

/** Como cada tema estava naquele dia e como está hoje. Só entram temas com nível hoje. */
export function compararCom(e: Estado, em: number, agora: number): { grupo: number; nome: string; antes?: Nivel; hoje: Nivel }[] {
  return GRUPOS.flatMap((g) => {
    const v = visaoDoGrupo(e, g.id, agora);
    return v.situacao === 'nivel' ? [{ grupo: g.id, nome: g.nome, antes: nivelEm(e, g.id, em), hoje: v.nivel! }] : [];
  });
}

/** Datas para comparar, da mais nova para a mais antiga. O Essencial compara com o último relatório; os outros, com qualquer data. */
export function datasParaComparar(e: Estado, agora: number): number[] {
  if (!e.casal.ativo || suspenso(e) || precisaAssinar(e, agora)) return [];
  const datas = [...e.casal.relatorios].reverse();
  if (planoDoCasal(e, agora)?.plano === 'essencial') return datas.slice(0, 1);
  const primeiro = Math.min(...e.casal.historico.map((h) => h.em));
  return Number.isFinite(primeiro) && !datas.some((d) => Math.abs(d - primeiro) < DIA) ? [...datas, primeiro].sort((a, b) => b - a) : datas;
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

export type RelatorioMeu = {
  respondidos: number;
  total: number;
  temas: { grupo: number; nome: string; em: number; escolhas: { pergunta: string; cena: string }[] }[];
  mudou: Mudanca[];
  semana?: { sol: number; nuvem: number };
  guardados: { texto: string; em: number }[];
  combinados?: { feitos: number; total: number };
  pergunta: string;
};
/** O relatório de uma pessoa só. Repete o que ela escolheu, sem conclusão do app, e não depende do par. */
export function montarRelatorioMeu(e: Estado, q: Quem, agora: number): RelatorioMeu | null {
  const p = e.pessoas[q];
  const prontos = GRUPOS.flatMap((g) => {
    const r = rodadaPronta(p.grupos[g.id]);
    return r && !r.pulada ? [{ g, r }] : [];
  }).sort((a, b) => b.r.fim! - a.r.fim!);
  if (!prontos.length) return null;
  const semana = (x: { em: number }) => agora - x.em <= 7 * DIA;
  const cena = ({ g, r }: (typeof prontos)[number], mede: 'sentimento' | 'pratica') => {
    const x = g.perguntas.find((y) => y.mede === mede && !y.seguranca && valeu(r, y.id) != null);
    return x ? [{ pergunta: x.tela, cena: x.cenas[valeu(r, x.id)!] }] : [];
  };
  const comigo = suspenso(e) ? [] : combinados(e).filter((x) => x.de !== q && agora - x.em <= config.combinadoDias * DIA);
  const sinais = p.momentos.filter((m) => semana(m) && (m.valor === 'sol' || m.valor === 'nuvem'));
  return {
    respondidos: prontos.length,
    total: GRUPOS.length,
    temas: prontos.slice(0, 3).map((x) => ({ grupo: x.g.id, nome: x.g.nome, em: x.r.fim!, escolhas: [...cena(x, 'sentimento'), ...cena(x, 'pratica')] })),
    mudou: antesEHoje(p).slice(0, 3),
    semana: sinais.length ? { sol: sinais.filter((m) => m.valor === 'sol').length, nuvem: sinais.filter((m) => m.valor === 'nuvem').length } : undefined,
    guardados: [...p.guardados.filter((x) => !x.escondido), ...p.desejos].filter(semana).map(({ texto, em }) => ({ texto, em })),
    combinados: comigo.length ? { feitos: comigo.filter((x) => x.feitaEm).length, total: comigo.length } : undefined,
    // Com sinal de risco, nenhuma pergunta puxa para perto do par.
    pergunta: PERGUNTA_SO_SUA[emRisco(p) || p.checagemPendente ? 0 : Math.floor(inicioDaSemana(agora) / (7 * DIA)) % PERGUNTA_SO_SUA.length],
  };
}

export const nomeGrupo = (g: number) => grupo(g).nome;
