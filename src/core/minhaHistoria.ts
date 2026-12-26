import { GRUPOS, TEMAS } from '../content/grupos';
import { quadroDoAno } from './ano';
import { inicioDoMes } from './calendario';
import { suspenso } from './casal';
import { oQuePreenchi } from './preencher';
import { antesEHoje, type Mudanca } from './relatorio';
import type { Estado, Pessoa, Preenchido, Quem } from './tipos';

/** O caminho da própria pessoa, juntado do que já está no aparelho dela. Só ela vê, e nada aqui conclui algo sobre ela. */

export type TipoDoDia = 'temas' | 'frases' | 'sonhos' | 'conversa' | 'olhar' | 'pergunta' | 'cartao' | 'jogo';
export type FeitoNoDia = { em: number; tipo: TipoDoDia; /** O tema. */ nome?: string; /** O que a pessoa escreveu. */ texto?: string; /** Cinco perguntas novas do tema, ou sonho realizado. */ depois?: true };

/** Do mais novo ao mais antigo. Com o resultado fora do ar, o que foi feito com o par não aparece. */
export function meusDias(e: Estado, q: Quem): FeitoNoDia[] {
  const p = e.pessoas[q];
  const l: FeitoNoDia[] = [];
  for (const g of GRUPOS) for (const r of p.grupos[g.id]?.rodadas ?? []) {
    if (!r.fim || r.pulada) continue;
    l.push({ em: r.fim, tipo: 'temas', nome: g.nome });
    if (r.revisadoEm) l.push({ em: r.revisadoEm, tipo: 'temas', nome: g.nome, depois: true });
  }
  for (const x of p.guardados) l.push({ em: x.em, tipo: 'frases', texto: x.texto });
  for (const d of p.desejos) {
    l.push({ em: d.em, tipo: 'sonhos', texto: d.texto });
    if (d.situacao === 'realizado' && d.mudouEm) l.push({ em: d.mudouEm, tipo: 'sonhos', texto: d.texto, depois: true });
  }
  for (const c of p.uso ?? []) l.push({ em: c.em, tipo: 'conversa' });
  for (const o of p.olhares ?? []) l.push({ em: o.em, tipo: 'olhar' });
  if (e.casal.ativo && !suspenso(e)) for (const x of e.casal.juntos) {
    const minha = x.partes[q];
    if (minha) l.push({ em: minha.em, tipo: x.tipo, texto: x.tipo === 'pergunta' ? minha.texto : undefined });
  }
  return l.sort((a, b) => b.em - a.em);
}

export type TemaQueMudou = { grupo: number; nome: string; /** Carinho e intimidade nunca aparece com número. */ semConta: boolean; perto: number; longe: number; mudancas: Mudanca[] };
/** Quantas respostas mudaram em cada tema, e para que lado. */
export function mudouPorTema(p: Pessoa): TemaQueMudou[] {
  const l = antesEHoje(p);
  return TEMAS.flatMap((g) => {
    const mudancas = l.filter((m) => m.grupo === g.id);
    const perto = mudancas.filter((m) => m.perto).length;
    return mudancas.length ? [{ grupo: g.id, nome: g.nome, semConta: !!g.opcional, perto, longe: mudancas.length - perto, mudancas }] : [];
  });
}

/** As marcas de cada mês com alguma, dos últimos doze. O dia que já perdeu a hora vale uma marca, como em Seu sol e nuvem. */
export function solPorMes(p: Pessoa, agora: number): { em: number; sol: number; nuvem: number }[] {
  const meses = new Map<number, { em: number; sol: number; nuvem: number }>();
  for (const d of quadroDoAno(p, agora)) {
    if (!d.valor) continue;
    const em = inicioDoMes(d.em);
    const m = meses.get(em) ?? { em, sol: 0, nuvem: 0 };
    for (const x of d.marcas) m[x.valor]++;
    if (!d.marcas.length && d.valor !== 'nuvem') m.sol++;
    if (!d.marcas.length && d.valor !== 'sol') m.nuvem++;
    meses.set(em, m);
  }
  return [...meses.values()];
}

/** O que a pessoa fez desde que começou. Só o que já terminou ou guardou, e só o que tem pelo menos um. */
export function meusNumeros(e: Estado, q: Quem, agora: number) {
  const feito = oQuePreenchi(e, q, agora);
  const respostas = Object.values(e.pessoas[q].grupos).flatMap((g) => g.rodadas).filter((r) => r.fim && !r.pulada).reduce((s, r) => s + Object.keys(r.respostas).length, 0);
  const itens = (['perguntas', 'escritos', 'momentos', 'sonhos', 'brincadeira', 'jogo'] as const).map((k) => ({ k, n: feito[k].n })).filter((x) => x.n);
  return { respostas, temas: feito.temas.n, itens, /** Começou e parou no meio. */ meio: (Object.keys(feito) as Preenchido[]).filter((k) => feito[k].meio) };
}
