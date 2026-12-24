import { config } from './config';
import { sorteador } from './acaso';
import { DIA } from './seguranca';
import type { Momento } from './tipos';

export type Periodo = 'manha' | 'tarde' | 'noite';
export const PERIODOS: Periodo[] = ['manha', 'tarde', 'noite'];
export const NOME_PERIODO: Record<Periodo, string> = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' };
export const periodoDaHora = (h: number): Periodo => (h < 12 ? 'manha' : h < 18 ? 'tarde' : 'noite');
export const periodoDe = (em: number) => periodoDaHora(new Date(em).getHours());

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

/** Só fala em padrão com 3 ou mais respostas iguais no mesmo período, em 2 semanas diferentes. */
export function padroes(momentos: Momento[]): { periodo: Periodo; valor: 'sol' | 'nuvem'; vezes: number; de: number }[] {
  return PERIODOS.flatMap((periodo) => {
    const daqui = momentos.filter((m) => respondido(m) && m.origem === 'notificacao' && periodoDe(m.em) === periodo);
    return (['sol', 'nuvem'] as const).flatMap((valor) => {
      const iguais = daqui.filter((m) => m.valor === valor);
      const semanas = new Set(iguais.map((m) => inicioDaSemana(m.em))).size;
      const c = config.mapa;
      return iguais.length >= c.minimoRespostas && semanas >= c.minimoSemanas && iguais.length > daqui.length / 2
        ? [{ periodo, valor, vezes: iguais.length, de: daqui.length }]
        : [];
    });
  });
}

export function seguidasSemResposta(momentos: Momento[]): number {
  let n = 0;
  for (const m of [...momentos].sort((a, b) => b.em - a.em)) {
    if (m.origem !== 'notificacao') continue;
    if (m.valor !== 'sem_resposta') break;
    n++;
  }
  return n;
}

export type Aviso = { hora: number; tipo: 'momento' | 'pergunta'; porque: 'sorteio' | 'ia' };
export type Plano = { avisos: Aviso[]; pausado: boolean };

/**
 * Escolhe os horários de um dia. Lembretes e avisos de novidade já marcados entram em
 * `ocupados` e tomam o lugar dos momentos, para o dia não passar do limite.
 */
export function planejarDia(p: {
  semente: number;
  diasDesdeInicio: number;
  janela: { inicio: number; fim: number };
  ocupados: number[];
  momentos: Momento[];
  temPergunta: boolean;
  perguntasNaSemana: number;
}): Plano {
  const c = config.avisos;
  const seguidas = seguidasSemResposta(p.momentos);
  if (seguidas >= c.semRespostaPausa) return { avisos: [], pausado: true };
  const limite = seguidas >= c.semRespostaReduz ? 1 : c.porDia;
  const vagas = Math.max(0, limite - p.ocupados.length);
  if (!vagas) return { avisos: [], pausado: false };

  const r = sorteador(p.semente);
  const horas: number[] = [];
  for (let h = p.janela.inicio; h <= p.janela.fim; h += 0.5) if (p.ocupados.every((o) => Math.abs(o - h) >= c.horasEntre)) horas.push(h);
  if (!horas.length) return { avisos: [], pausado: false };
  const um = (l: number[]) => l[Math.floor(r() * l.length)];

  const fase1 = p.diasDesdeInicio < c.semanasSorteio * 7;
  const sorteado: Periodo = PERIODOS[p.diasDesdeInicio % 3];
  const doPeriodo = (per: Periodo, l = horas) => {
    const f = l.filter((h) => periodoDaHora(h) === per);
    return f.length ? f : l;
  };
  if (vagas === 1) return { avisos: [{ hora: um(doPeriodo(sorteado)), tipo: 'momento', porque: 'sorteio' }], pausado: false };

  let segundo: Periodo = PERIODOS[(p.diasDesdeInicio + 1) % 3];
  if (!fase1) {
    const nuvem = padroes(p.momentos).find((x) => x.valor === 'nuvem');
    const conta = (per: Periodo) => p.momentos.filter((m) => respondido(m) && periodoDe(m.em) === per).length;
    segundo = nuvem?.periodo ?? [...PERIODOS].sort((a, b) => conta(a) - conta(b))[0];
  }
  const pares: [number, number][] = [];
  const juntar = (l1: number[], l2: number[]) => l1.forEach((a) => l2.forEach((b) => Math.abs(a - b) >= c.horasEntre && pares.push([a, b])));
  juntar(doPeriodo(sorteado), doPeriodo(segundo));
  if (!pares.length) juntar(horas, doPeriodo(segundo));
  if (!pares.length) juntar(horas, horas);
  if (!pares.length) return { avisos: [{ hora: um(horas), tipo: 'momento', porque: 'sorteio' }], pausado: false };
  const [h1, h2] = pares[Math.floor(r() * pares.length)];
  const pergunta = p.temPergunta && p.perguntasNaSemana < c.perguntasPorSemana && p.diasDesdeInicio % 2 === 1;
  const avisos: Aviso[] = [
    { hora: h1, tipo: 'momento', porque: 'sorteio' },
    { hora: h2, tipo: pergunta ? 'pergunta' : 'momento', porque: fase1 ? 'sorteio' : 'ia' },
  ];
  return { avisos: avisos.sort((a, b) => a.hora - b.hora), pausado: false };
}

/** Semana de segunda a domingo, por período. Ponto = o app não perguntou. */
export function mapaDaSemana(momentos: Momento[], agora: number) {
  const seg = inicioDaSemana(agora);
  return PERIODOS.map((periodo) => ({
    periodo,
    dias: Array.from({ length: 7 }, (_, i) => {
      const doDia = momentos.filter((m) => Math.round((inicioDoDia(m.em) - seg) / DIA) === i && periodoDe(m.em) === periodo);
      return doDia.at(-1)?.valor ?? null;
    }),
  }));
}
