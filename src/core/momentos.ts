import { config } from './config';
import { embaralhar, semente, sorteador } from './acaso';
import { DIA } from './seguranca';
import type { Momento, MomentoRotina, Pessoa } from './tipos';

export const NOMES_ROTINA = { acordar: 'Ao acordar', longe: 'Longe um do outro', reencontro: 'No reencontro', dormir: 'Antes de dormir' };
export const rotinaPadrao = (): MomentoRotina[] =>
  (Object.keys(NOMES_ROTINA) as (keyof typeof NOMES_ROTINA)[]).map((id) => ({ id, nome: NOMES_ROTINA[id], hora: config.rotina[id] }));

/** Um horário para cada pergunta do dia: nem mais, nem menos do que a quantidade escolhida. `todas` guarda o nome e a hora de um momento que saiu e voltou. */
export function ajustarRotina(rotina: MomentoRotina[], porDia: number, todas: MomentoRotina[] = rotinaPadrao()): MomentoRotina[] {
  const vez = (m: MomentoRotina) => config.ordemDaRotina.indexOf(m.id);
  const usados = [...rotina].sort((a, b) => vez(a) - vez(b));
  const fora = todas.filter((m) => !rotina.some((x) => x.id === m.id)).sort((a, b) => vez(a) - vez(b));
  return [...usados, ...fora].slice(0, porDia).sort((a, b) => a.hora - b.hora);
}

/** Os momentos de hoje e os que saíram da escolha, mas já têm respostas: o que a pessoa marcou não some da análise. */
export const rotinaComRespostas = (momentos: Momento[], rotina: MomentoRotina[]): MomentoRotina[] =>
  [...rotina, ...rotinaPadrao().filter((r) => !rotina.some((x) => x.id === r.id) && momentos.some((m) => respondido(m) && m.momento === r.id))].sort((a, b) => a.hora - b.hora);

const horaDe = (em: number) => (em - inicioDoDia(em)) / 3_600_000;
/** O momento guardado no registro ou, se não houver, o mais próximo do horário da resposta. */
export function momentoDe(m: Momento, rotina: MomentoRotina[]): string | undefined {
  if (rotina.some((r) => r.id === m.momento)) return m.momento;
  if (m.momento) return undefined;
  // O relógio dá a volta: uma da manhã fica mais perto das 22h do que das 8h.
  const longe = (r: MomentoRotina) => Math.min(Math.abs(r.hora - horaDe(m.em)), 24 - Math.abs(r.hora - horaDe(m.em)));
  return [...rotina].sort((a, b) => longe(a) - longe(b))[0]?.id;
}

export function inicioDoDia(em: number): number {
  const d = new Date(em);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
/** Segunda-feira da semana de `em`. */
export function inicioDaSemana(em: number): number {
  const d = new Date(inicioDoDia(em));
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

const respondido = (m: Momento) => m.valor === 'sol' || m.valor === 'nuvem';

/** Só fala em padrão com 3 ou mais respostas iguais no mesmo momento da rotina, em 2 semanas diferentes. */
export function padroes(momentos: Momento[], rotina: MomentoRotina[]): { momento: MomentoRotina; valor: 'sol' | 'nuvem'; vezes: number; de: number }[] {
  return rotina.flatMap((momento) => {
    const daqui = momentos.filter((m) => respondido(m) && m.origem === 'notificacao' && momentoDe(m, rotina) === momento.id);
    return (['sol', 'nuvem'] as const).flatMap((valor) => {
      const iguais = daqui.filter((m) => m.valor === valor);
      const semanas = new Set(iguais.map((m) => inicioDaSemana(m.em))).size;
      const c = config.mapa;
      return iguais.length >= c.minimoRespostas && semanas >= c.minimoSemanas && iguais.length > daqui.length / 2
        ? [{ momento, valor, vezes: iguais.length, de: daqui.length }]
        : [];
    });
  });
}

export type Conta = { sol: number; nuvem: number };
export type Onde = { hora?: MomentoRotina; dia?: 'fimDeSemana' | 'semana' };
export type Destaque = { onde: Onde; valor: 'sol' | 'nuvem'; vezes: number; de: number; foraVezes: number; foraDe: number };
const contar = (l: Momento[]): Conta => ({ sol: l.filter((m) => m.valor === 'sol').length, nuvem: l.filter((m) => m.valor === 'nuvem').length });

/**
 * Cruza as marcas com o horário e o dia da semana. Só conta e compara: sem nota, sem média e sem dizer se subiu ou caiu.
 * Cada destaque compara um lado com todo o resto, porque "muita nuvem de manhã" só diz algo se no resto do dia for diferente.
 */
export function quandoAparecem(p: Pessoa, agora: number) {
  const c = config.quando;
  const todas = p.momentos.filter((m) => respondido(m) && m.em <= agora && agora - m.em < c.dias * DIA);
  const rotina = rotinaComRespostas(todas, p.avisos.rotina);
  const dia = (m: Momento) => (new Date(m.em).getDay() + 6) % 7;
  const fim = (m: Momento) => dia(m) >= 5;
  const linhas = rotina.map((momento) => {
    const daqui = todas.filter((m) => momentoDe(m, rotina) === momento.id);
    return { momento, semana: contar(daqui.filter((m) => !fim(m))), fimDeSemana: contar(daqui.filter(fim)) };
  });
  const dias = Array.from({ length: 7 }, (_, i) => contar(todas.filter((m) => dia(m) === i)));

  const comparar = (onde: Onde): (Destaque & { peso: number })[] => {
    const dentro = (m: Momento) => (!onde.hora || momentoDe(m, rotina) === onde.hora.id) && (!onde.dia || fim(m) === (onde.dia === 'fimDeSemana'));
    const a = todas.filter(dentro);
    // Com horário e dia juntos, a comparação é com os outros horários dos mesmos dias. Senão, um fim de semana de sol faria toda a semana parecer nuvem.
    const b = todas.filter((m) => !dentro(m) && (!onde.hora || !onde.dia || fim(m) === (onde.dia === 'fimDeSemana')));
    if (a.length < c.minimoPorLado || b.length < c.minimoPorLado || new Set(a.map((m) => inicioDaSemana(m.em))).size < c.minimoSemanas) return [];
    return (['sol', 'nuvem'] as const).flatMap((valor) => {
      const [vezes, foraVezes] = [contar(a)[valor], contar(b)[valor]];
      const peso = vezes / a.length - foraVezes / b.length;
      const geral = (vezes + foraVezes) / (a.length + b.length);
      // Quanto a diferença passa do que o acaso costuma dar com esse número de marcas.
      const firme = peso / Math.sqrt(geral * (1 - geral) * (1 / a.length + 1 / b.length));
      return vezes / a.length >= c.parte && peso >= c.diferenca && firme >= c.firmeza ? [{ onde, valor, vezes, de: a.length, foraVezes, foraDe: b.length, peso }] : [];
    });
  };
  const porHora = rotina.flatMap((hora) => comparar({ hora }));
  // Fim de semana e dias de semana são os dois lados da mesma conta: fica só um.
  const porDia = [...comparar({ dia: 'fimDeSemana' }), ...comparar({ dia: 'semana' })].slice(0, 1);
  const simples = [...porHora, ...porDia];
  // O cruzamento dos dois só entra quando o horário ou o dia, sozinho, ainda não disse a mesma coisa.
  const juntos = rotina
    .flatMap((hora) => [...comparar({ hora, dia: 'semana' }), ...comparar({ hora, dia: 'fimDeSemana' })])
    .filter((x) => !simples.some((s) => s.valor === x.valor && s.onde.hora?.id === x.onde.hora?.id));
  const destaques: Destaque[] = [...simples, ...juntos].sort((x, y) => y.peso - x.peso).slice(0, c.frases).map(({ peso: _, ...d }) => d);
  return { total: todas.length, mostra: todas.length >= c.minimoParaMostrar, linhas, dias, destaques };
}

export function seguidasSemResposta(momentos: Momento[], desde = 0): number {
  let n = 0;
  for (const m of [...momentos].sort((a, b) => b.em - a.em)) {
    if (m.em < desde) continue;
    // Quem marca sol ou nuvem dentro do app está presente, mesmo sem tocar na notificação.
    if (m.origem !== 'notificacao' && respondido(m)) break;
    if (m.origem !== 'notificacao') continue;
    if (m.valor !== 'sem_resposta') break;
    n++;
  }
  return n;
}

export type Aviso = { hora: number; tipo: 'momento' | 'pergunta'; porque: 'sorteio' | 'ia'; momento: string };
export type Plano = { avisos: Aviso[]; pausado: boolean };

/**
 * Escolhe os avisos de um dia. O número que a pessoa escolheu é o teto: lembretes e novidades
 * já marcados entram em `ocupados` e tomam o lugar dos momentos.
 */
export function planejarDia(p: {
  base: string;
  diasDesdeInicio: number;
  porDia: number;
  rotina: MomentoRotina[];
  ocupados: number[];
  momentos: Momento[];
  /** Desde quando contar as notificações sem resposta. */
  desde?: number;
  temPergunta: boolean;
  perguntasNaSemana: number;
}): Plano {
  const c = config.avisos;
  if (seguidasSemResposta(p.momentos, p.desde) >= c.semRespostaPausa) return { avisos: [], pausado: true };
  const total = p.rotina.length;
  const vagas = Math.min(total, p.porDia - p.ocupados.length);
  if (vagas <= 0) return { avisos: [], pausado: false };

  // Sorteio em blocos: a cada volta, todos os momentos recebem a mesma quantidade de perguntas.
  const quantos = Math.min(total, p.porDia);
  const naVolta = p.diasDesdeInicio % total;
  const roda = embaralhar(p.rotina, semente(`${p.base}-v${Math.floor(p.diasDesdeInicio / total)}`));
  const sorteados = Array.from({ length: total }, (_, k) => roda[(naVolta * quantos + k) % total]);

  const fase1 = p.diasDesdeInicio < c.semanasSorteio * 7;
  const doSorteio = fase1 ? vagas : Math.ceil(vagas / 2);
  const nuvens = padroes(p.momentos, p.rotina).filter((x) => x.valor === 'nuvem').map((x) => x.momento.id);
  const respostas = (id: string) => p.momentos.filter((m) => respondido(m) && momentoDe(m, p.rotina) === id).length;
  const daIa = [...p.rotina].sort((a, b) => Number(nuvens.includes(b.id)) - Number(nuvens.includes(a.id)) || respostas(a.id) - respostas(b.id));

  const r = sorteador(semente(`${p.base}-d${p.diasDesdeInicio}`));
  const avisos: Aviso[] = [];
  const tentar = (m: MomentoRotina, porque: Aviso['porque']) => {
    if (avisos.length >= vagas || avisos.some((a) => a.momento === m.id)) return;
    const horas: number[] = [];
    for (let h = Math.max(0, m.hora - c.folga); h <= Math.min(23.75, m.hora + c.folga); h += 0.25) {
      if ([...p.ocupados, ...avisos.map((a) => a.hora)].every((o) => Math.abs(o - h) >= c.horasEntre)) horas.push(h);
    }
    if (horas.length) avisos.push({ hora: horas[Math.floor(r() * horas.length)], tipo: 'momento', porque, momento: m.id });
  };
  for (const m of sorteados) if (avisos.length < doSorteio) tentar(m, 'sorteio');
  if (!fase1) for (const m of daIa) tentar(m, 'ia');
  avisos.sort((a, b) => a.hora - b.hora);
  const pergunta = p.temPergunta && p.perguntasNaSemana < c.perguntasPorSemana && p.diasDesdeInicio % 2 === 1 && avisos.length > 1;
  if (pergunta) avisos[avisos.length - 1].tipo = 'pergunta';
  return { avisos, pausado: false };
}

/**
 * A pergunta de sol e nuvem que vale agora no Início. Só existe perto de um horário que a pessoa escolheu:
 * com notificações, depois de cada uma que saiu; sem elas, depois de cada momento da rotina, até o número do dia.
 * Some quando a pessoa responde ou quando o tempo passa.
 */
export function perguntaAberta(p: Pessoa, agora: number): { /** A notificação que esta resposta fecha. */ enviadoEm?: number; /** Sem notificação: a hora escolhida que abriu a pergunta. */ perto?: number } | null {
  if (!p.permissoes.momentos) return null;
  const vale = (em: number) => em <= agora && agora - em < config.avisos.janelaHoras * 3_600_000;
  const respondeu = (desde: number) => p.momentos.some((m) => (respondido(m) || m.valor === 'pulou') && m.em >= desde && m.em <= agora);
  // Na pausa, só as notificações param. A pergunta segue no Início, nos horários que a pessoa escolheu.
  const pausa = seguidasSemResposta(p.momentos, p.avisos.conferido) >= config.avisos.semRespostaPausa;
  if (p.avisos.ligados && p.logada && !pausa) {
    const saiu = [...p.agenda.filter((a) => a.tipo === 'momento'), ...p.momentos.filter((m) => m.valor === 'sem_resposta')].map((x) => x.em).filter(vale);
    const em = Math.max(...saiu);
    return saiu.length && !respondeu(em) ? { enviadoEm: em } : null;
  }
  const hoje = inicioDoDia(agora);
  // O momento de antes de dormir continua valendo depois da meia-noite.
  const horas = [hoje, inicioDoDia(hoje - 1)].flatMap((dia) => p.avisos.rotina.map((r) => dia + r.hora * 3_600_000)).filter(vale);
  const em = Math.max(...horas);
  if (!horas.length || respondeu(em)) return null;
  const noDia = p.momentos.filter((m) => respondido(m) && m.em >= inicioDoDia(em)).length;
  return noDia < p.avisos.porDia ? { perto: em } : null;
}

/** Só para a prévia: quando a próxima pergunta de sol e nuvem vai aparecer no app. */
export function proximaPergunta(p: Pessoa, agora: number): number | null {
  if (!p.permissoes.momentos) return null;
  const hoje = inicioDoDia(agora);
  const l = p.avisos.ligados && p.logada
    ? p.agenda.filter((a) => a.tipo === 'momento').map((a) => a.em)
    : [hoje, inicioDoDia(hoje + 1.5 * DIA)].flatMap((dia) => p.avisos.rotina.map((r) => dia + r.hora * 3_600_000));
  return l.filter((em) => em > agora).sort((a, b) => a - b)[0] ?? null;
}

/** Semana de segunda a domingo, por momento da rotina. Ponto = perguntas desativadas. */
export function mapaDaSemana(momentos: Momento[], daPessoa: MomentoRotina[], agora: number) {
  const seg = inicioDaSemana(agora);
  const rotina = rotinaComRespostas(momentos.filter((m) => inicioDaSemana(m.em) === seg), daPessoa);
  return rotina.map((momento) => ({
    momento,
    dias: Array.from({ length: 7 }, (_, i) => {
      const doDia = momentos.filter((m) => Math.round((inicioDoDia(m.em) - seg) / DIA) === i && momentoDe(m, rotina) === momento.id);
      return doDia.at(-1)?.valor ?? null;
    }),
  }));
}

/** A frase própria não pode entregar o assunto a quem olhar a tela bloqueada. */
const palavras = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
export function fraseDiscreta(t: string, apelidoPar = ''): boolean {
  const c = config.avisos;
  const nome = palavras(apelidoPar);
  const proibidas = [...c.reveladorasInteiras, ...nome.filter((x) => nome.length === 1 || x.length > 2)];
  return !palavras(t).some((x) => proibidas.includes(x) || c.reveladoras.some((r) => x.startsWith(r)));
}

/** A notificação é sempre discreta: vale um texto da lista ou uma frase própria que passe na regra. */
export function perguntaDoAviso(p: Pessoa, apelidoPar = ''): string {
  const t = p.avisos.pergunta?.trim();
  const c = config.avisos;
  return t && t.length <= c.fraseMaximo && fraseDiscreta(t, apelidoPar) ? t : c.perguntas[0];
}

/** O que perguntar no app a quem deixou notificações sem resposta. O app nunca reduz sozinho. */
export function conversaSobreAvisos(p: Pessoa, agora: number): 'menos' | 'continuar' | null {
  if (!p.avisos.ligados || !p.permissoes.momentos) return null;
  const n = seguidasSemResposta(p.momentos, p.avisos.conferido);
  if (n >= config.avisos.semRespostaPausa) return 'continuar';
  if (agora - (p.avisos.perguntouMenos ?? -Infinity) < config.avisos.menosACadaDias * DIA) return null;
  return n >= config.avisos.semRespostaPergunta && p.avisos.porDia > config.avisos.minimoPorDia ? 'menos' : null;
}
