import { config } from './config';
import { rodadaPronta, suspenso } from './casal';
import { inicioDoDia } from './momentos';
import { DIA } from './seguranca';
import { GRUPOS } from '../content/grupos';
import type { Estado, Quem } from './tipos';

export type EtapaPlano = 'tema2' | 'bom' | 'relatorio' | 'tema3' | 'nossos14';
export type Plano14 = { dia: number; total: number; ate: number; etapas: { id: EtapaPlano; em: number; feita: boolean }[]; atual?: EtapaPlano };

/**
 * Os 14 dias grátis contam do primeiro relatório. O plano dá um motivo de volta por vez e
 * espera quem se atrasa: a etapa atual é sempre a primeira que falta, entre as que já chegaram.
 */
export function plano14(e: Estado, q: Quem, agora: number): Plano14 | null {
  const inicio = e.casal.relatorios[0];
  if (!e.casal.ativo || inicio === undefined || suspenso(e)) return null;
  const total = config.assinatura.diasGratis;
  const zero = inicioDoDia(inicio);
  const noDia = (n: number) => {
    const d = new Date(zero);
    d.setDate(d.getDate() + n - 1);
    return d.getTime();
  };
  const dia = Math.round((inicioDoDia(agora) - zero) / DIA) + 1;
  if (dia > total) return null;
  const p = e.pessoas[q];
  const temas = GRUPOS.filter((g) => !g.opcional && rodadaPronta(p.grupos[g.id])).length;
  const base = p.plano?.temasNoInicio ?? 1;
  const feitas: Record<EtapaPlano, boolean> = {
    tema2: temas >= base + 1,
    bom: !!p.plano?.feitas.includes('bom'),
    relatorio: !!p.plano?.feitas.includes('relatorio') || e.casal.relatorios.length > 1,
    tema3: temas >= base + 2,
    nossos14: !!p.plano?.feitas.includes('nossos14'),
  };
  const c = config.plano;
  const domingo = [...Array(7)].map((_, i) => noDia(i + 2)).find((t) => new Date(t).getDay() === 0)!;
  const etapas = (
    [
      ['tema2', noDia(c.segundoTema)],
      ['bom', noDia(c.fraseBoa)],
      ['relatorio', domingo],
      ['tema3', noDia(c.terceiroTema)],
      ['nossos14', noDia(c.nossos14)],
    ] as [EtapaPlano, number][]
  )
    .map(([id, em]) => ({ id, em, feita: feitas[id] }))
    .sort((a, b) => a.em - b.em);
  return { dia, total, ate: noDia(total), etapas, atual: etapas.find((x) => !x.feita && x.em <= agora)?.id };
}

export function marcarEtapa(e: Estado, q: Quem, id: EtapaPlano) {
  const p = e.pessoas[q];
  const plano = (p.plano ??= { feitas: [], temasNoInicio: 1, semResposta: 0 });
  if (!plano.feitas.includes(id)) plano.feitas.push(id);
}

/** No primeiro relatório, guarda quantos temas cada pessoa já tinha, para o plano contar só os novos. */
export function guardarRelatorio(e: Estado, agora: number) {
  if (!e.casal.relatorios.length) {
    for (const q of ['A', 'B'] as Quem[]) {
      const p = e.pessoas[q];
      p.plano = { feitas: [], semResposta: 0, temasNoInicio: GRUPOS.filter((g) => !g.opcional && rodadaPronta(p.grupos[g.id])).length };
    }
  }
  e.casal.relatorios.push(agora);
}

export type Passo = 'tema' | 'separada' | 'relatorio';
export function escolherPasso(e: Estado, q: Quem, passo: Passo, quando: number | null) {
  const p = e.pessoas[q];
  p.proximo = { passo, quando: quando ?? undefined };
  if (p.plano) p.plano.semResposta = 0;
  p.lembretes = p.lembretes.filter((l) => l.origem !== 'plano');
  if (quando) p.lembretes.push({ id: `plano-${quando}`, texto: NOME_PASSO[passo], quando, origem: 'plano' });
}
export const NOME_PASSO: Record<Passo, string> = {
  tema: 'Responder o próximo tema',
  separada: 'Conversar em separado',
  relatorio: 'Ver o relatório do casal',
};
