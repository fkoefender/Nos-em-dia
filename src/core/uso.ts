import { limitesJuntos, planoDoCasal, planos } from './assinatura';
import { inicioDoGratis, suspenso } from './casal';
import { podeRelatorio, semanaDeRetratos, TODO_DIA } from './limites';
import { inicioDoDia } from './momentos';
import { oQueAbre, temasEscolhidos } from './gratis';
import type { Estado, PlanoId, Quem } from './tipos';

/** O que tem quantidade no plano. Tudo é do casal. */
export type QualUso = 'retrato' | 'jogo' | 'temas';
export type Uso = {
  qual: QualUso;
  usou: number;
  total: number;
  /** O que o total cobre. */
  cada: 'semana' | 'dia' | 'sempre';
  acabou: boolean;
  /** Quando volta, para o que volta sozinho. */
  volta?: number;
  /** O primeiro plano que tem mais disto. */
  plano?: PlanoId;
};

/** O que esta pessoa já usou, contado como o app conta para abrir ou não. Nada do que o par fez sozinho entra aqui. */
export function usoDe(e: Estado, q: Quem, agora: number): Uso[] {
  const atual = planoDoCasal(e, agora);
  const meu = atual && planos().find((x) => x.id === atual.plano)!;
  const ordem = planos().findIndex((x) => x.id === atual?.plano);
  const maior = (n: number, de: (x: ReturnType<typeof planos>[number]) => number) => planos().slice(ordem + 1).find((x) => de(x) > n)?.id;
  const lista: Uso[] = [];
  if (e.casal.ativo && !suspenso(e)) {
    if (atual && meu) {
      const vez = podeRelatorio(e, agora);
      const plano = maior(meu.retratosPorSemana, (x) => x.retratosPorSemana);
      if (meu.retratosPorSemana >= TODO_DIA) {
        const hoje = e.casal.relatorios.some((r) => r >= inicioDoDia(agora));
        lista.push({ qual: 'retrato', usou: hoje ? 1 : 0, total: 1, cada: 'dia', acabou: false });
      } else {
        const total = meu.retratosPorSemana;
        lista.push({ qual: 'retrato', usou: Math.min(total, semanaDeRetratos(e, agora).tirados), total, cada: 'semana', acabou: !vez.pode, volta: !vez.pode && 'quando' in vez ? vez.quando : undefined, plano });
      }
    }
    const { jogo } = limitesJuntos(e, agora);
    const jogadas = Math.min(jogo, new Set(e.casal.juntos.filter((x) => x.tipo === 'jogo' && x.partes.A && x.partes.B).map((x) => x.tema)).size);
    lista.push({ qual: 'jogo', usou: jogadas, total: jogo, cada: 'sempre', acabou: jogadas >= jogo, plano: maior(jogo, (x) => x.jogo) });
  }
  const abre = oQueAbre(e, agora);
  if (abre) {
    const n = [...abre.prontos, ...temasEscolhidos(e, q, agora)].filter((g) => e.pessoas[q].grupos[g]?.rodadas.some((r) => r.fim)).length;
    lista.push({ qual: 'temas', usou: n, total: abre.total, cada: 'sempre', acabou: n >= abre.total, plano: maior(abre.total, (x) => x.temas) });
  }
  return lista;
}
export const semInicio = (e: Estado) => inicioDoGratis(e) === null;
