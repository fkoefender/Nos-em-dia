import { planoDoCasal } from './assinatura';
import { suspenso } from './casal';
import { config } from './config';
import { combinados } from './descobertas';
import { completo } from './juntos';
import { inicioDaSemana } from './momentos';
import { DIA } from './seguranca';
import type { Estado } from './tipos';

/**
 * Só contagens do que os dois fizeram ou dividiram. Um sonho só entra se a pessoa escolheu mostrá-lo na história do casal.
 * Nada aqui diz tema, nível, nome ou frase.
 */
export function retrospectiva(e: Estado, agora: number, /** A prévia mostra o cartão em qualquer plano. */ qualquerPlano = false): { titulo: string; semanas: number; combinados: number; sonhos: number } | null {
  const c = e.casal;
  if (!c.ativo || suspenso(e) || !c.desde || (!qualquerPlano && planoDoCasal(e, agora)?.plano !== config.retrospectiva.plano)) return null;
  const dias = Math.floor((agora - c.desde) / DIA);
  if (dias < config.retrospectiva.diasMinimos) return null;
  const [anos, meses] = [Math.floor(dias / 365), Math.floor(dias / 30.4)];
  // O relatório de domingo entra sozinho, então não conta como algo que os dois fizeram.
  const feitos = [...c.historico.map((x) => x.em), ...combinados(e).map((x) => x.em), ...c.frases.map((x) => x.em), ...c.relatorios.filter((r) => !c.relatoriosDeDomingo?.includes(r)), ...c.juntos.filter(completo).map((x) => Math.max(x.partes.A!.em, x.partes.B!.em))];
  return {
    titulo: anos > 1 ? `${anos} anos` : anos ? 'Um ano' : `${Math.max(3, meses)} meses`,
    semanas: new Set(feitos.map(inicioDaSemana)).size,
    combinados: combinados(e).length,
    sonhos: (['A', 'B'] as const).flatMap((q) => e.pessoas[q].desejos).filter((d) => d.doCasal && d.situacao === 'realizado').length,
  };
}
