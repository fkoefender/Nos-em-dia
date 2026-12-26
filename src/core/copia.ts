import { DADOS } from '../content/dados';
import { grupo, GRUPOS } from '../content/grupos';
import { CONTESTAR, COPIA_TELAS_DO_CASAL } from '../content/textos';
import { planoDoCasal } from './assinatura';
import { config, structuredCloneSimples } from './config';
import { dataNoArquivo, meusDados, primeiroDia, type Dados } from './meusDados';
import type { Bloco, Cartao } from './pdf';
import { apagarTelasDoCasal } from './toques';
import type { Copia, Estado, GrupoPessoa, Quem } from './tipos';

/**
 * A cópia completa dos dados, por e-mail em até 1 hora (decisão do produto, 26/12/2026) ou salva na hora.
 * O arquivo é montado e fechado com senha no aparelho: o servidor só recebe o que já não consegue ler.
 */
const MINUTO = 60_000;
export const chegaAte = (c: Copia) => (c.confirmada ?? c.em) + config.copia.minutos * MINUTO;
export const codigoVale = (c: Copia, agora: number) => agora < c.em + config.copia.codigoMinutos * MINUTO && (c.erros ?? 0) < config.copia.tentativas;
/** Depois do envio, a senha do arquivo ainda fica no app por alguns dias. Aí o pedido some, com ela. */
export const copiaVale = (c: Copia, agora: number) => agora < (c.enviada ?? c.confirmada ?? c.em) + config.copia.senhaDias * 1440 * MINUTO;
/** Na prévia nada é enviado, então o código aparece na tela. */
export const codigoDaPrevia = (c: Copia) => String(Math.floor(c.em / 1000) % 1_000_000).padStart(6, '0');
export const eEmail = (t: string) => t.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t);
/** f•••@exemplo.com */
export const mascarado = (contato: string) => (contato.includes('•') ? contato : `${contato[0]}•••${contato.slice(contato.lastIndexOf('@'))}`);

/** Depois do envio, o e-mail inteiro sai também do aparelho. */
export function terminarCopia(c: Copia, situacao: 'enviada' | 'falhou', agora: number) {
  c.situacao = situacao;
  if (situacao === 'enviada') Object.assign(c, { contato: mascarado(c.contato), enviada: agora });
}

const INTIMO = GRUPOS.find((g) => g.opcional)!.id;
const semIntimo = <V>(x: Record<number, V> | undefined) => (x ? Object.fromEntries(Object.entries(x).filter(([g]) => +g !== INTIMO)) : x);
/** As respostas de um tema sem as perguntas de segurança. */
const semSeguranca = (g: GrupoPessoa): GrupoPessoa => {
  const fica = <V>(x: Record<number, V>) => Object.fromEntries(Object.entries(x).filter(([id]) => !SEGURANCA.has(+id)));
  return { ...g, rodadas: g.rodadas.map((r) => ({ ...r, respostas: fica(r.respostas), revistas: fica(r.revistas) })) };
};
const SEGURANCA = new Set(GRUPOS.flatMap((g) => g.perguntas.filter((k) => k.seguranca).map((k) => k.id)));
const RESERVADOS = ['checagem', 'intimidade'];

type DoServidor = { respostas?: Record<number, GrupoPessoa>; niveis?: Record<number, unknown>; frases?: { grupo: number }[]; aceites?: { texto: string; aceito: boolean; versao: string; em: number }[] };

/** Os registros, um a um, para ler em um computador. O que o par escreveu fica de fora, e o reservado só entra se a pessoa marcar. */
export function registros(e: Estado, q: Quem, { reservados = false, servidor }: { reservados?: boolean; servidor?: unknown } = {}) {
  const p = structuredCloneSimples(e.pessoas[q]);
  const uso = structuredCloneSimples(e.percurso[q]);
  apagarTelasDoCasal(uso);
  delete p.copia;
  p.lembretes = p.lembretes.filter((l) => l.origem !== 'par');
  const s = servidor ? structuredCloneSimples(servidor as DoServidor) : undefined;
  let aceites = s?.aceites ?? e.aceites.filter((a) => a.codigo === e.percurso[q].codigo).map(({ texto, aceito, versao, em }) => ({ texto, aceito, versao, em }));
  if (!reservados) {
    const limpos = (x: Record<number, GrupoPessoa>) => Object.fromEntries(Object.entries(semIntimo(x)!).map(([g, y]) => [g, semSeguranca(y)]));
    p.grupos = limpos(p.grupos);
    p.cinco = semIntimo(p.cinco)!;
    for (const k of ['parece', 'surpresas', 'passinhos', 'visoes', 'abertos'] as const) if (p[k]) (p as Record<string, unknown>)[k] = semIntimo(p[k] as Record<number, unknown>);
    p.conferencias = p.conferencias?.filter((x) => x.grupo !== INTIMO);
    p.guardados = p.guardados.map(({ de, ...x }) => (de === INTIMO ? x : { ...x, de }));
    if (p.contestando?.g === INTIMO) delete p.contestando;
    delete (p as Partial<typeof p>).checagens;
    delete (p as Partial<typeof p>).checagemPendente;
    delete (p.permissoes as Partial<typeof p.permissoes>).intimidade;
    aceites = aceites.filter((a) => !RESERVADOS.includes(a.texto));
    if (s?.respostas) s.respostas = limpos(s.respostas);
    if (s?.niveis) s.niveis = semIntimo(s.niveis);
    if (s?.frases) s.frases = s.frases.filter((f) => f.grupo !== INTIMO);
  }
  if (s) delete s.aceites;
  return { noAparelho: p, uso: { toques: uso.toques, etapas: uso.eventos, telasDoCasal: COPIA_TELAS_DO_CASAL }, aceites, noServidor: s };
}

/** Tudo o que o app guarda da pessoa: os quadros para ler no PDF e os registros, um a um, no anexo. */
export function copiaCompleta(e: Estado, q: Quem, agora: number, opcoes: { reservados?: boolean; servidor?: unknown } = {}): Dados & { registros: ReturnType<typeof registros> } {
  const { reservados = false } = opcoes;
  const p = e.pessoas[q];
  const C = DADOS.copia;
  const r = registros(e, q, opcoes);
  const dados = meusDados(e, q, agora, { tudo: true, reservados });
  const secoes: Dados['secoes'] = [];
  const secao = (nome: string, itens: Cartao[]) => { if (itens.length) secoes.push({ nome, blocos: [{ tipo: 'cartoes', itens } satisfies Bloco] }); };
  const plano = planoDoCasal(e, agora);
  secao(C.conta.titulo, [
    { alto: C.conta.apelido, texto: p.apelido || '-', tom: 'sol' },
    { alto: C.conta.desde, texto: dataNoArquivo(primeiroDia(e, q, agora)), tom: 'sol' },
    { alto: C.conta.plano, texto: plano ? config.assinatura.planos.find((x) => x.id === plano.plano)!.nome : C.conta.gratis, tom: 'ceu' },
    { alto: C.conta.notificacoes, texto: p.avisos.ligados ? C.conta.ate(p.avisos.porDia) : C.conta.desligadas, tom: 'ceu' },
  ]);
  secoes.push(...dados.secoes);
  if (reservados) secao(C.seguranca.titulo, p.checagens.map((c) => ({ alto: dataNoArquivo(c.em), texto: c.risco ? C.seguranca.sinal : C.seguranca.nada })));
  const contestou = (p.conferencias ?? []).filter((x) => reservados || x.grupo !== INTIMO);
  secao(C.contestou, contestou.map((x) => ({ alto: `${x.grupo ? grupo(x.grupo).nome : CONTESTAR.semUmTema}, ${dataNoArquivo(x.em)}`, texto: x.texto, ...(x.resposta ? { baixo: `${C.respondeu} ${x.resposta.texto}` } : {}) })));
  secao(C.aceites.titulo, [...r.aceites].sort((a, b) => b.em - a.em).map((a) => ({ alto: dataNoArquivo(a.em), texto: C.aceites.nomes[a.texto] ?? a.texto, baixo: a.aceito ? C.aceites.sim : C.aceites.nao })));
  const porTela = new Map<string, number>();
  for (const t of r.uso.toques) porTela.set(t.tela, (porTela.get(t.tela) ?? 0) + 1);
  secao(C.toques, [...porTela].sort((a, b) => b[1] - a[1]).map(([tela, n]) => ({ alto: tela, texto: `${n} ${n === 1 ? 'toque' : 'toques'}` })));
  return { ...dados, secoes, registros: r };
}
