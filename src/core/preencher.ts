import { contaDoSol } from './ano';
import { combinadoAte, pedidosAbertos } from './acoes';
import { suspenso } from './casal';
import { config } from './config';
import { combinados } from './descobertas';
import { abertos, conviteDe, deQuemFala, textoDo, vezDe, type DeQuem } from './juntos';
import { inicioDaSemana } from './momentos';
import { lerRascunho } from './rascunhos';
import { DIA } from './seguranca';
import { foraDoAr } from './toques';
import type { AcaoContada, Estado, Preenchido, Quem, Rodada } from './tipos';

const respondeu = (r: Rodada) => !r.pulada && Object.keys(r.respostas).length > 0;
/** O mesmo prazo em que os horários passados saem do aparelho: antes dele, a conta fica inteira. */
const desdeQuando = (agora: number) => agora - config.retencao.lembreteDias * DIA;

/**
 * Os combinados dos últimos dias. `total`, `valendo` e `terminaram` são do casal, e os dois já veem.
 * O resto é só da pessoa: uma soma dos dois deixaria descobrir, por conta, o que o par marcou.
 */
export function combinadosEmNumeros(e: Estado, q: Quem, agora: number) {
  const l = combinados(e).filter((x) => x.em >= desdeQuando(agora));
  const terminou = (id: string) => agora > combinadoAte(e, id)!;
  const horarios = e.pessoas[q].lembretes.filter((x) => x.origem === 'tarefa' && l.some((y) => y.id === x.pedido));
  const comigo = l.filter((x) => x.de !== q);
  return {
    total: l.length,
    valendo: l.filter((x) => !terminou(x.id)).length,
    terminaram: l.filter((x) => terminou(x.id)).length,
    comHorario: horarios.length,
    calendario: horarios.filter((x) => x.calendario).length,
    comigo: comigo.length,
    feitos: comigo.filter((x) => x.feitaEm).length,
    semMarca: comigo.filter((x) => !x.feitaEm && terminou(x.id)).length,
    /** Um por combinado, na semana em que os dois disseram sim. Verdadeiro: ainda vale. */
    semanas: semanasAte(desdeQuando(agora), agora).map((de) => ({ de, valem: l.filter((x) => inicioDaSemana(x.em) === de).sort((a, b) => a.em - b.em).map((x) => !terminou(x.id)) })),
  };
}

/**
 * As perguntas de Para puxar conversa que os dois responderam nos últimos dias e a pessoa já abriu, como na lista de guardadas.
 * Nada aqui diz quem respondeu antes, quem não respondeu nem quantas ficaram para trás.
 */
export function conversasEmNumeros(e: Estado, q: Quem, agora: number) {
  const l = abertos(e, q, 'pergunta').map((x) => ({ x, em: Math.max(x.partes.A!.em, x.partes.B!.em), de: deQuemFala(textoDo(x)) })).filter((c) => c.em >= desdeQuando(agora)).sort((a, b) => a.em - b.em);
  const quantas = (de: DeQuem) => l.filter((c) => c.de === de).length;
  return {
    total: l.length,
    dois: quantas('dois'),
    par: quantas('par'),
    cada: quantas('cada'),
    combinadas: l.filter((c) => conviteDe(e, c.x, agora)?.situacao === 'aceito').length,
    semanas: semanasAte(desdeQuando(agora), agora).map((de) => ({ de, falam: l.filter((c) => inicioDaSemana(c.em) === de).map((c) => c.de) })),
  };
}

/** O começo de cada semana, da que tem o primeiro dia até a de hoje. */
function semanasAte(de: number, agora: number): number[] {
  const l: number[] = [];
  for (let s = inicioDaSemana(de); s <= agora; s = inicioDaSemana(s + 8 * DIA)) l.push(s);
  return l;
}

/** Tudo o que a pessoa preenche e quanto já fez, contado do que está no aparelho dela. Com o resultado fora do ar, o que é do casal não aparece. */
export function oQuePreenchi(e: Estado, q: Quem, agora: number): Record<Preenchido, { n: number; meio: boolean; feitos?: number }> {
  const p = e.pessoas[q];
  const fora = !e.casal.ativo || suspenso(e);
  const rodadas = Object.values(p.grupos).map((g) => g.rodadas);
  const partes = (tipo: 'pergunta' | 'cartao' | 'jogo') => (fora ? 0 : e.casal.juntos.filter((x) => x.tipo === tipo && x.partes[q]).length);
  const rascunho = (comeco: string) => Object.keys(p.rascunhos ?? {}).some((k) => (k === comeco || k.startsWith(`${comeco}-`)) && lerRascunho(p, k));
  const semana = vezDe(e, 'cartao', agora);
  const lembretes = p.lembretes.filter((l) => l.origem === 'proprio' || (l.origem === 'par' && !fora));
  const c = combinadosEmNumeros(e, q, agora);
  const { sol, nuvem } = contaDoSol(p, agora, 0);
  return {
    temas: { n: rodadas.filter((l) => l.some((r) => r.fim && !r.pulada)).length, meio: rodadas.some((l) => l.some((r) => !r.fim && respondeu(r))) },
    sol_nuvem: { n: sol + nuvem, meio: false },
    escritos: { n: p.guardados.length, meio: rascunho('escrito') },
    sonhos: { n: p.desejos.length, meio: rascunho('sonho'), feitos: p.desejos.filter((d) => d.situacao === 'realizado').length },
    momentos: { n: p.olhares?.length ?? 0, meio: rascunho('olhar') },
    combinados: { n: fora ? 0 : c.total, meio: !fora && (rascunho('combinado') || rascunho('proposta') || rascunho('convite')) },
    perguntas: { n: partes('pergunta'), meio: !fora && rascunho('junto') },
    // Marcou nesta semana ou na passada e ainda não fechou a parte dela.
    brincadeira: { n: partes('cartao'), meio: !fora && Object.entries(p.contagens ?? {}).some(([vez, n]) => n > 0 && +vez >= semana - 1 && !e.casal.juntos.some((x) => x.tipo === 'cartao' && x.vez === +vez && x.partes[q])) },
    jogo: { n: partes('jogo'), meio: !fora && rascunho('jogo') },
    lembretes: { n: lembretes.length, meio: false, feitos: lembretes.filter((l) => l.feito).length },
  };
}

/**
 * Um 0 ou 1 por coisa e por ação, neste aparelho. Sem texto, data, quantidade, tema nem código.
 * Nada daqui é enviado. Antes de ligar qualquer envio, conferir as condições combinadas para ele, a política e as frases das telas.
 */
export function contarAcao(e: Estado, q: Quem, nome: AcaoContada) {
  if (!foraDoAr(e, q)) (e.contador ??= { A: {}, B: {} })[q][nome] = 1;
}

/**
 * O que dá para saber olhando o estado. Apagar e desistir não deixam rastro no estado, e por isso são contados no toque.
 * O app não sabe se alguém esqueceu: ele só vê que parou no meio, que ficou sem resposta ou que terminou sem a marca.
 */
export function acompanharPreenchidos(e: Estado, q: Quem, agora: number) {
  const p = e.pessoas[q];
  if (!p.entrou || foraDoAr(e, q)) return;
  const parado = agora - config.painel.paradoDias * DIA;
  const tudo = oQuePreenchi(e, q, agora);
  const ha: [boolean, AcaoContada][] = (Object.keys(tudo) as Preenchido[]).flatMap((k): [boolean, AcaoContada][] => [
    [tudo[k].n > 0 || tudo[k].meio, `${k}:comecou`],
    [tudo[k].n > 0, `${k}:terminou`],
    [tudo[k].n > 1, `${k}:de_novo`],
  ]);
  const rascunhoParado = (comeco: string) => Object.entries(p.rascunhos ?? {}).some(([k, r]) => (k === comeco || k.startsWith(`${comeco}-`)) && r.em < parado);
  const semana = vezDe(e, 'cartao', agora);
  const rodadas = Object.values(p.grupos).flatMap((g) => g.rodadas);
  ha.push(
    [rodadas.some((r) => !r.fim && respondeu(r) && r.inicio < parado), 'temas:parou'],
    [rodadas.some((r) => r.mudou), 'temas:mudou'],
    [rascunhoParado('escrito'), 'escritos:parou'],
    [rascunhoParado('sonho'), 'sonhos:parou'],
    [p.desejos.some((d) => d.mudouEm), 'sonhos:mudou'],
    [p.desejos.some((d) => d.situacao === 'realizado'), 'sonhos:feito'],
    [rascunhoParado('olhar'), 'momentos:parou'],
    [p.momentos.some((m) => m.valor === 'sem_resposta'), 'sol_nuvem:sem_resposta'],
    [p.lembretes.some((l) => l.origem === 'proprio' && l.feito), 'lembretes:feito'],
    [p.lembretes.some((l) => l.origem === 'proprio' && !l.feito && !l.semanal && l.quando < agora - DIA), 'lembretes:sem_marca'],
  );
  if (e.casal.ativo) {
    const c = combinadosEmNumeros(e, q, agora);
    const abertos = pedidosAbertos(e, agora);
    const meus = e.casal.pedidos.filter((x) => x.tipo === 'tarefa' && x.de === q);
    ha.push(
      // As bases das contas: cada marca segue sozinha, então nenhuma pode ser deduzida de outra.
      [true, 'par_ligado'],
      [e.casal.pedidos.some((x) => x.tipo === 'tarefa'), 'combinados:teve_pedido'],
      [c.comigo > 0, 'combinados:ficou'],
      [meus.length > 0, 'combinados:pediu'],
      [meus.some((x) => (x.situacao === 'enviado' || x.situacao === 'outra_proposta') && !abertos.includes(x)), 'combinados:sem_resposta'],
      [e.casal.pedidos.some((x) => x.tipo === 'tarefa' && x.proposta && x.de !== q), 'combinados:mudou'],
      [c.comHorario > 0, 'combinados:horario'],
      [c.calendario > 0, 'combinados:calendario'],
      [c.feitos > 0, 'combinados:feito'],
      [c.semMarca > 0, 'combinados:sem_marca'],
      [rascunhoParado('combinado'), 'combinados:parou'],
      [rascunhoParado('junto'), 'perguntas:parou'],
      [rascunhoParado('jogo'), 'jogo:parou'],
      [Object.entries(p.contagens ?? {}).some(([vez, n]) => n > 0 && +vez < semana && !e.casal.juntos.some((x) => x.tipo === 'cartao' && x.vez === +vez && x.partes[q])), 'brincadeira:parou'],
    );
  }
  for (const [sim, nome] of ha) if (sim && !e.contador?.[q][nome]) contarAcao(e, q, nome);
}
