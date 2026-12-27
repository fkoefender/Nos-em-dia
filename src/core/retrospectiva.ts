import { GRUPOS } from '../content/grupos';
import { PASSOS } from './analise';
import { planoDoCasal } from './assinatura';
import { medidasDe, suspenso } from './casal';
import { config } from './config';
import { combinados } from './descobertas';
import { diasJuntos, type Dia } from './inicioJuntos';
import { abertos, cartasDe, completo, iguais } from './juntos';
import { inicioDaSemana } from './momentos';
import { nossasRespostas, opcoesPara, semSinais, type NossaResposta } from './resumo';
import { DIA } from './seguranca';
import type { Estado, Passo, Quem } from './tipos';

export type Retro = {
  titulo: string;
  desde: number;
  semanas: number;
  /** Semanas do calendário desde o começo, contando a de agora. */
  totalSemanas: number;
  combinados: number;
  sonhos: number;
  /** Só com a data que os dois confirmaram. */
  juntos?: { dias: number; desde: Dia };
  /** Daqui para baixo, só na tela do casal. Nada disso entra no cartão que sai do aparelho. */
  nomesDosCombinados: string[];
  nomesDosSonhos: string[];
  tema?: { nome: string; de: Passo; para: Passo };
  /** 0 é domingo. Só quando um dia se destaca sozinho. */
  dia?: { qual: number; vezes: number[]; /** Três dias para a pessoa tentar antes de ver qual foi. */ palpite?: number[] };
};

/** Quantos nomes de combinados e de sonhos cabem na tela. */
const NOMES = { combinados: 4, sonhos: 3 };
const { letras } = config.telas;

/**
 * Contagens do que os dois fizeram ou dividiram, e o tema que mais se aproximou. Um sonho só entra se a pessoa escolheu mostrá-lo na história do casal.
 * Usa só o que os dois já veem. O cartão para compartilhar leva apenas `titulo`, os dias juntos, `semanas`, `combinados` e `sonhos`.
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
  const qual = vezes.indexOf(maior);
  const sonhos = (['A', 'B'] as const).flatMap((q) => e.pessoas[q].desejos).filter((d) => d.doCasal && d.situacao === 'realizado');
  return {
    juntos: c.inicioJuntos && { dias: diasJuntos(c.inicioJuntos, agora), desde: c.inicioJuntos },
    nomesDosCombinados: [...combinados(e)].sort((a, b) => a.em - b.em).map((x) => x.proposta ?? x.texto).filter((x) => x.length <= letras.combinado && semSinais(x)).slice(-NOMES.combinados),
    nomesDosSonhos: [...sonhos].sort((a, b) => (a.mudouEm ?? a.em) - (b.mudouEm ?? b.em)).map((x) => x.texto).filter((x) => x.length <= letras.sonho && semSinais(x)).slice(-NOMES.sonhos),
    tema: subiu && { nome: subiu.nome, de: subiu.de, para: subiu.para },
    dia: feitos.length >= config.retrospectiva.minimoDias && vezes.filter((n) => n === maior).length === 1 ? { qual, vezes, palpite: opcoesPara([1, 2, 3, 4, 5, 6, 0], qual) } : undefined,
    desde: c.desde,
    totalSemanas: Math.round((inicioDaSemana(agora) - inicioDaSemana(c.desde)) / (7 * DIA)) + 1,
    titulo: anos > 1 ? `${anos} anos` : anos ? 'Um ano' : `${Math.max(3, meses)} meses`,
    semanas: new Set(feitos.map(inicioDaSemana)).size,
    combinados: combinados(e).length,
    sonhos: sonhos.length,
  };
}

/**
 * Uma lembrança dos dois: o que cada um respondeu a uma pergunta de dias atrás, ou as cartas em que marcaram igual. Só o que esta pessoa já abriu, para a tela não contar antes da hora.
 * A resposta mais nova fica para o retrato em telas. Aqui vai uma das anteriores.
 */
export function lembrancaDosDois(e: Estado, q: Quem): { respostas?: NossaResposta; jogo?: { iguais: number; total: number } } {
  const l = nossasRespostas(e, q);
  if (l.length > 1) return { respostas: l.slice(1)[Math.min(config.juntos.guardadasNaTela, l.length - 1) - 1] };
  const jogos = abertos(e, q, 'jogo');
  const total = jogos.reduce((n, x) => n + cartasDe(x).length, 0);
  return total ? { jogo: { iguais: jogos.reduce((n, x) => n + iguais(x), 0), total } } : {};
}
