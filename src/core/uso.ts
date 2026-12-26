import { limitesJuntos, planoDoCasal, planos } from './assinatura';
import { inicioDoGratis, nosDiasGratis, suspenso } from './casal';
import { config } from './config';
import { mesDoPlano, podeConversar, podeRelatorio, type TipoConversa, usadas } from './conversas';
import { oQueAbre, temasEscolhidos } from './gratis';
import { DIA } from './seguranca';
import type { Estado, PlanoId, Quem } from './tipos';

/** O que tem quantidade no plano. `separada` é só da pessoa; o resto é do casal. */
export type QualUso = TipoConversa | 'retrato' | 'jogo' | 'temas';
export type Uso = {
  qual: QualUso;
  usou: number;
  total: number;
  /** O que o total cobre. */
  cada: 'semana' | 'mes' | 'sempre';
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
  const gratis = nosDiasGratis(e, agora);
  const desde = atual ? mesDoPlano(atual.em, agora).desde : agora - config.conversas.gratis.aCadaDias * DIA;
  const conversas = (['separada', ...(e.casal.ativo && !suspenso(e) ? ['aTres' as const] : [])] as TipoConversa[]).map((qual): Uso => {
    const campo = qual === 'separada' ? 'separadas' : 'aTres';
    const total = meu ? meu[campo] : gratis ? config.conversas.gratis[campo] : 0;
    const vez = podeConversar(e, q, qual, agora);
    const usou = Math.min(total, usadas(e, q, qual, desde, agora));
    const acabou = !vez.pode && vez.motivo !== 'intervalo';
    return { qual, usou, total, cada: meu ? 'mes' : 'semana', acabou, volta: !vez.pode && 'quando' in vez ? vez.quando : undefined, plano: maior(meu ? total : 0, (x) => x[campo]) };
  });
  const lista: Uso[] = [...conversas];
  if (e.casal.ativo && !suspenso(e)) {
    if (meu) {
      const vez = podeRelatorio(e, agora);
      const total = 1 + meu.relatoriosExtras;
      const usou = e.casal.relatorios.filter((r) => r >= desde && !e.casal.relatoriosComCredito?.includes(r)).length;
      lista.push({ qual: 'retrato', usou: vez.pode ? Math.min(usou, total - 1) : total, total, cada: 'mes', acabou: !vez.pode, volta: !vez.pode && 'quando' in vez ? vez.quando : undefined, plano: maior(meu.relatoriosExtras, (x) => x.relatoriosExtras) });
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
