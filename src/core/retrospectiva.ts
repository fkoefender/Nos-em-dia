import { GRUPOS } from '../content/grupos';
import { PASSOS } from './analise';
import { planoDoCasal } from './assinatura';
import { medidasDe, suspenso } from './casal';
import { config } from './config';
import { combinados } from './descobertas';
import { completo } from './juntos';
import { inicioDaSemana } from './momentos';
import { DIA } from './seguranca';
import type { Estado, Passo } from './tipos';

export type Retro = {
  titulo: string;
  desde: number;
  semanas: number;
  /** Semanas do calendário desde o começo, contando a de agora. */
  totalSemanas: number;
  combinados: number;
  sonhos: number;
  /** Daqui para baixo, só na tela do casal. Nada disso entra no cartão que sai do aparelho. */
  ultimoCombinado?: string;
  tema?: { nome: string; de: Passo; para: Passo };
  /** 0 é domingo. Só quando um dia se destaca sozinho. */
  dia?: { qual: number; vezes: number[] };
};

/**
 * Contagens do que os dois fizeram ou dividiram, e o tema que mais se aproximou. Um sonho só entra se a pessoa escolheu mostrá-lo na história do casal.
 * Usa só o que os dois já veem. O cartão para compartilhar leva apenas `titulo`, `semanas`, `combinados` e `sonhos`.
 */
export function retrospectiva(e: Estado, agora: number, /** A prévia mostra em qualquer plano. */ qualquerPlano = false): Retro | null {
  const c = e.casal;
  if (!c.ativo || suspenso(e) || !c.desde || (!qualquerPlano && planoDoCasal(e, agora)?.plano !== config.retrospectiva.plano)) return null;
  const dias = Math.floor((agora - c.desde) / DIA);
  if (dias < config.retrospectiva.diasMinimos) return null;
  const [anos, meses] = [Math.floor(dias / 365), Math.floor(dias / 30.4)];
  // O relatório de domingo entra sozinho, então não conta como algo que os dois fizeram.
  const feitos = [...c.historico.map((x) => x.em), ...combinados(e).map((x) => x.em), ...c.frases.map((x) => x.em), ...c.relatorios.filter((r) => !c.relatoriosDeDomingo?.includes(r)), ...c.juntos.filter(completo).map((x) => Math.max(x.partes.A!.em, x.partes.B!.em))];
  const vezes = Array.from({ length: 7 }, (_, d) => feitos.filter((x) => new Date(x).getDay() === d).length);
  const maior = Math.max(...vezes);
  // A vida íntima fica de fora: a tela pode ser vista por mais alguém.
  const [subiu] = GRUPOS.filter((g) => g.id !== 9).flatMap((g) => {
    const l = medidasDe(e, g.id);
    const passos = l.length > 1 ? PASSOS.indexOf(l.at(-1)!.passo) - PASSOS.indexOf(l[0].passo) : 0;
    return passos > 0 ? [{ nome: g.nome, de: l[0].passo, para: l.at(-1)!.passo, passos, em: l.at(-1)!.em }] : [];
  }).sort((a, b) => b.passos - a.passos || b.em - a.em);
  const ultimo = [...combinados(e)].sort((a, b) => a.em - b.em).at(-1);
  return {
    ultimoCombinado: ultimo && (ultimo.proposta ?? ultimo.texto),
    tema: subiu && { nome: subiu.nome, de: subiu.de, para: subiu.para },
    dia: feitos.length >= config.retrospectiva.minimoDias && vezes.filter((n) => n === maior).length === 1 ? { qual: vezes.indexOf(maior), vezes } : undefined,
    desde: c.desde,
    totalSemanas: Math.round((inicioDaSemana(agora) - inicioDaSemana(c.desde)) / (7 * DIA)) + 1,
    titulo: anos > 1 ? `${anos} anos` : anos ? 'Um ano' : `${Math.max(3, meses)} meses`,
    semanas: new Set(feitos.map(inicioDaSemana)).size,
    combinados: combinados(e).length,
    sonhos: (['A', 'B'] as const).flatMap((q) => e.pessoas[q].desejos).filter((d) => d.doCasal && d.situacao === 'realizado').length,
  };
}
