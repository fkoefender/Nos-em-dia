import { TEMAS } from '../content/grupos';
import { GRUPOS_DE_ITENS } from '../content/itens';
import { planoDoCasal, precisaAssinar } from './assinatura';
import { rodadaPronta, suspenso } from './casal';
import { oQueCombinam } from './combinam';
import { config } from './config';
import { medirCasal } from './medicao';
import { datasParaComparar } from './relatorio';
import { retrospectiva } from './retrospectiva';
import type { Estado, ItemId, PlanoId, Quem } from './tipos';

export type Coluna = 'gratis' | PlanoId;
export const TODOS_OS_ITENS = GRUPOS_DE_ITENS.flatMap((g) => g.itens);
export const colunas = (): Coluna[] => ['gratis', ...config.assinatura.planos.map((p) => p.id)];

const porSemana = (n: number) => `${n} por semana`;
const porMes = (n: number) => `${n} por mês`;

const SEM_LIMITE = 'Sem limite';
export const mesesDaRetrospectiva = () => Math.round(config.retrospectiva.diasMinimos / 30);

/** O que uma coluna da grade mostra: a quantidade, `true` se vem sem conta nenhuma ou `false` se não vem. Todos os números saem da configuração. */
export function valorDoItem(item: ItemId, coluna: Coluna, dias: number): boolean | string {
  const { planos, semPlano, historicoGratisDias, historicoDepoisDias } = config.assinatura;
  const p = planos.find((x) => x.id === coluna);
  const { gratis } = config.conversas;
  const so = `só nos ${dias} primeiros dias`;
  switch (item) {
    case 'temas': {
      const { livres, temas } = config.gratis;
      if (!p) return `${temas}, escolhidos entre ${livres.length}`;
      return p.temas >= TEMAS.length ? `Os ${p.temas}` : p.temas > livres.length ? `${p.temas}, com ${p.temas - livres.length} à escolha de vocês` : `${p.temas}`;
    }
    case 'retrato': return !p ? `Quando quiserem, ${so}` : p.relatoriosExtras ? `1 por semana, mais ${porMes(p.relatoriosExtras)}` : '1 por semana';
    case 'conversa': return p ? porMes(p.separadas) : `${porSemana(gratis.separadas)}, ${so}`;
    case 'trio': return p ? porMes(p.aTres) : `${porSemana(gratis.aTres)}, ${so}`;
    case 'jogo': return p ? `${p.jogo} rodadas, mais ${porMes(p.jogoPorMes)}` : `${semPlano.jogo} rodadas`;
    case 'pergunta': return porSemana((p ?? semPlano).perguntas);
    case 'cartao': return '1 por semana';
    case 'sol': return `Até ${config.avisos.maximoPorDia} por dia`;
    case 'combinados': case 'olhar': case 'frases': case 'sonhos': case 'lembretes': case 'importantes': return SEM_LIMITE;
    case 'historia': return !p ? `${historicoGratisDias} dias nos ${dias} primeiros dias, depois ${historicoDepoisDias}` : p.historicoDias ? `${p.historicoDias} dias` : 'Desde o começo';
    case 'datas': return !p ? `S${so.slice(1)}` : p.id !== 'essencial';
    case 'combinam': return (p ?? semPlano).combinam;
    case 'retro': return coluna === config.retrospectiva.plano && `Depois de ${mesesDaRetrospectiva()} meses`;
    case 'dias': case 'preenchi': return true;
  }
}

/** Como o item fica para quem não assina: vem, vem só nos primeiros dias ou faz parte de um plano. */
export function noGratisFica(item: ItemId): 'sim' | 'comeco' | 'plano' {
  if (item === 'retrato' || item === 'conversa' || item === 'trio' || item === 'datas') return 'comeco';
  return valorDoItem(item, 'gratis', 0) === false ? 'plano' : 'sim';
}
/** Vale o mesmo no Grátis e em todos os planos. */
export const igualEmTodos = (item: ItemId) => new Set(colunas().map((c) => valorDoItem(item, c, 0))).size === 1;

/** O que vai entre parênteses no resumo da grade: a quantidade no Grátis ou os planos que trazem o item. */
export function quantoNoResumo(item: ItemId, dias: number): string | undefined {
  const { gratis } = config.conversas;
  if (noGratisFica(item) === 'plano') return planosDoItem(item).join(' e ');
  if (item === 'conversa') return porSemana(gratis.separadas);
  if (item === 'trio') return porSemana(gratis.aTres);
  const v = valorDoItem(item, 'gratis', dias);
  return noGratisFica(item) === 'sim' && !igualEmTodos(item) && typeof v === 'string' ? v : undefined;
}

export type Quando = 'ja' | 'par' | 'tema' | 'nivel' | 'muda' | 'combinados' | 'meses' | 'plano';
const DO_CASAL: ItemId[] = ['retrato', 'trio', 'combinados', 'jogo', 'pergunta', 'cartao', 'dias', 'historia', 'datas', 'combinam', 'retro'];
export const precisaDoPar = (item: ItemId) => DO_CASAL.includes(item);
/**
 * Se o item que a pessoa marcou já aparece para ela no app ou o que falta para aparecer.
 * Com o resultado fora do ar, não diz nada do que é do casal: `undefined`, sem motivo.
 */
export function quandoAparece(e: Estado, q: Quem, item: ItemId, agora: number): Quando | undefined {
  if (precisaDoPar(item) && e.casal.ativo && suspenso(e)) return undefined;
  const coluna = planoDoCasal(e, agora)?.plano ?? 'gratis';
  if (valorDoItem(item, coluna, 0) === false || (coluna === 'gratis' && noGratisFica(item) === 'comeco' && precisaAssinar(e, agora))) return 'plano';
  // A dois: o que depende só da chegada do par é diferente do que ainda pede respostas dos dois.
  if (!e.casal.ativo && ['combinados', 'jogo', 'pergunta', 'cartao', 'dias'].includes(item)) return 'par';
  if (item === 'conversa') return Object.values(e.pessoas[q].grupos).some((g) => rodadaPronta(g)) ? 'ja' : 'tema';
  if (item === 'retrato' || item === 'historia' || item === 'trio') return medirCasal(e, agora) ? 'ja' : 'nivel';
  if (item === 'datas') return !medirCasal(e, agora) ? 'nivel' : datasParaComparar(e, agora).length ? 'ja' : 'muda';
  if (item === 'combinam') return oQueCombinam(e, e.pessoas[q]).itens.length ? 'ja' : 'combinados';
  if (item === 'retro') return retrospectiva(e, agora) ? 'ja' : 'meses';
  return 'ja';
}

/** Os nomes dos planos que trazem o item. */
export const planosDoItem = (item: ItemId) => config.assinatura.planos.filter((p) => valorDoItem(item, p.id, 0) !== false).map((p) => p.nome);

/** Os marcados na ordem da lista, sem repetir e sem itens que não existem mais. */
export const marcadosEm = (quero: ItemId[] | undefined) => TODOS_OS_ITENS.filter((x) => quero?.includes(x));
/** Dentro de um grupo, o que a pessoa marcou vem antes. Nada some. */
export const primeiroOsMeus = (lista: ItemId[], quero: ItemId[] | undefined) => [...lista.filter((x) => quero?.includes(x)), ...lista.filter((x) => !quero?.includes(x))];
