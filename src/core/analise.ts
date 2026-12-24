import { GRUPOS } from '../content/grupos';
import { diasDeHistorico } from './assinatura';
import { medidasDe } from './casal';
import { config } from './config';
import type { Equilibrio, Medicao, MedicaoMinha } from './medicao';
import { DIA } from './seguranca';
import type { Estado, Passo, Pessoa } from './tipos';

/**
 * Os números do relatório. Só contam temas e níveis que o casal já vê: nenhuma nota nem resposta entra na conta,
 * para um percentual não servir de pista sobre o que o par respondeu.
 */

/** Percentuais inteiros que somam 100: quem perdeu mais no arredondamento recebe o ponto que falta. */
export function percentuais(l: number[]): number[] {
  const total = l.reduce((a, b) => a + b, 0);
  if (!total) return l.map(() => 0);
  const exatos = l.map((n) => (n / total) * 100);
  const saida = exatos.map(Math.floor);
  const falta = 100 - saida.reduce((a, b) => a + b, 0);
  [...exatos.keys()].sort((a, b) => exatos[b] - saida[b] - (exatos[a] - saida[a]) || a - b).slice(0, falta).forEach((i) => saida[i]++);
  return saida;
}

/** Os 15 temas em cinco áreas, só para somar. Os nomes não aparecem nas perguntas. */
export const AREAS: { nome: string; temas: number[] }[] = [
  { nome: 'Conversar e resolver', temas: [2, 3, 4] },
  { nome: 'Confiar e respeitar', temas: [5, 6, 7] },
  { nome: 'Carinho e tempo juntos', temas: [1, 8, 9, 13] },
  { nome: 'Dia a dia', temas: [10, 11, 12] },
  { nome: 'Cada um e o futuro', temas: [14, 15] },
];
export const PASSOS = ['desalinhados', 'desalinhando', 'alinhando', 'alinhados'] as const satisfies readonly Passo[];
export type Area = { nome: string; total: number; partes: number[]; alinhados: number };

/** Onde a parte de Alinhados é maior e onde é menor, com os empates. Se for igual em todas, não há o que destacar. */
const extremos = (l: Area[]) => {
  const v = l.map((a) => a.alinhados / a.total);
  const [mais, menos] = [Math.max(...v), Math.min(...v)];
  return mais > menos ? { mais: l.filter((_, i) => v[i] === mais).map((a) => a.nome), menos: l.filter((_, i) => v[i] === menos).map((a) => a.nome) } : null;
};

export function analisarCasal(e: Estado, m: Medicao, agora: number) {
  const c = config.analise;
  const comNivel = m.temas.filter((t) => t.passo);
  const partes = PASSOS.map((n) => comNivel.filter((t) => t.passo === n).length);

  // Antes e hoje só com os temas medidos nas duas datas. Somar temas novos mudaria o percentual sem nada ter mudado entre os dois.
  const desde = agora - diasDeHistorico(e, agora) * DIA;
  const nosDois = comNivel.flatMap((t) => {
    const antes = medidasDe(e, t.grupo, desde).at(-1)?.passo;
    return antes ? [{ antes, hoje: t.passo! }] : [];
  });
  const alinhados = (l: Passo[]) => l.filter((x) => x === 'alinhados').length;
  const antes = nosDois.length >= c.minimoTemas ? { em: desde, total: nosDois.length, antes: alinhados(nosDois.map((x) => x.antes)), hoje: alinhados(nosDois.map((x) => x.hoje)) } : null;

  // Para onde foi cada tema que os dois refizeram. Rever respostas não conta.
  const refeitos = comNivel.filter((t) => t.direcao === 'perto' || t.direcao === 'igual' || t.direcao === 'longe');
  const movimento = refeitos.length ? { total: refeitos.length, partes: (['perto', 'igual', 'longe'] as const).map((d) => refeitos.filter((t) => t.direcao === d).length) } : null;

  const areas: Area[] = AREAS.flatMap((a) => {
    const l = comNivel.filter((t) => a.temas.includes(t.grupo));
    return l.length ? [{ nome: a.nome, total: l.length, partes: PASSOS.map((n) => l.filter((t) => t.passo === n).length), alinhados: l.filter((t) => t.passo === 'alinhados').length }] : [];
  });
  const cheias = areas.filter((a) => a.total >= 2);
  const recentes = comNivel.filter((t) => agora - t.medicoes.at(-1)!.em < config.diasValeAtualizar * DIA).length;
  return {
    comNivel: comNivel.length,
    /** Na ordem de PASSOS. */
    partes,
    /** Com um ou dois temas, "100%" diria mais do que se sabe. */
    percentual: comNivel.length >= c.minimoTemas,
    antes,
    movimento,
    areas: cheias.length >= 2 ? areas : [],
    destaque: cheias.length >= 2 ? extremos(cheias) : null,
    recentes,
  };
}

export const EQUILIBRIOS = ['perto', 'sente_mais', 'pratica_mais'] as const satisfies readonly Equilibrio[];

/** Só para a própria pessoa e só com as respostas dela: a tela diz isso, então o nível do casal não entra aqui. */
export function analisarPessoa(p: Pessoa, minha: MedicaoMinha) {
  const c = config.analise;
  let [refeitas, perto, longe] = [0, 0, 0];
  for (const g of GRUPOS) {
    const [antes, hoje] = (p.grupos[g.id]?.rodadas ?? []).filter((r) => r.fim && !r.pulada).slice(-2);
    if (!hoje) continue;
    for (const q of g.perguntas) {
      if (q.seguranca || antes.marcadas?.includes(q.id) || hoje.marcadas?.includes(q.id)) continue;
      const [a, h] = [antes, hoje].map((r) => r.revistas[q.id] ?? r.respostas[q.id]?.cena);
      if (a == null || h == null || antes.respostas[q.id]?.versao !== hoje.respostas[q.id]?.versao) continue;
      refeitas++;
      if (h > a) perto++;
      else if (h < a) longe++;
    }
  }
  const areas = AREAS.flatMap((a) => {
    const l = minha.temas.filter((t) => a.temas.includes(t.grupo));
    return l.length ? [{ nome: a.nome, total: l.length, partes: EQUILIBRIOS.map((x) => l.filter((t) => t.hoje === x).length) }] : [];
  });
  return {
    percentual: minha.temas.length >= c.minimoTemas,
    /** Respostas dadas de novo, na ordem: mais perto, igual, mais longe. */
    respostas: refeitas >= c.minimoRespostas ? { total: refeitas, partes: [perto, refeitas - perto - longe, longe] } : null,
    areas: areas.filter((a) => a.total >= 2).length >= 2 ? areas : [],
  };
}
