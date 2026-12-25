import { GRUPOS, porNome, TEMAS } from '../content/grupos';
import { diasDeHistorico, naJanela } from './assinatura';
import { medidasDe } from './casal';
import { config } from './config';
import { diasDesde, tomDosDias } from './dias';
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
/** `temas`: todos os da área, em ordem alfabética. `lugar` é a posição em `partes`, e falta em quem ainda não tem resultado. */
export type Area = { nome: string; total: number; partes: number[]; temas: { nome: string; lugar?: number }[] };
function porArea(lugares: Map<number, number>, quantos: number): Area[] {
  const areas = AREAS.map((a) => {
    const temas = TEMAS.filter((g) => a.temas.includes(g.id)).map((g) => ({ nome: g.nome, lugar: lugares.get(g.id) }));
    const partes = Array.from({ length: quantos }, (_, i) => temas.filter((t) => t.lugar === i).length);
    return { nome: a.nome, total: temas.filter((t) => t.lugar !== undefined).length, partes, temas };
  });
  // Com menos que isso, não há áreas para comparar.
  return areas.filter((a) => a.total >= 2).length >= 2 ? areas : [];
}

export function analisarCasal(e: Estado, m: Medicao, agora: number) {
  const c = config.analise;
  const comNivel = m.temas.filter((t) => t.passo);
  const partes = PASSOS.map((n) => comNivel.filter((t) => t.passo === n).length);

  // Antes e hoje só com os temas medidos nas duas datas. Somar temas novos mudaria o percentual sem nada ter mudado entre os dois.
  // Mesmo no plano que mostra tudo, a conta olha até 60 dias: no primeiro dia quase nenhum tema tinha retrato para comparar.
  const desde = agora - Math.min(diasDeHistorico(e, agora), config.assinatura.historicoGratisDias) * DIA;
  const nosDois = comNivel.flatMap((t) => {
    const antes = medidasDe(e, t.grupo, desde).at(-1)?.passo;
    return antes ? [{ antes, hoje: t.passo! }] : [];
  });
  const alinhados = (l: Passo[]) => l.filter((x) => x === 'alinhados').length;
  const antes = nosDois.length >= c.minimoTemas ? { em: desde, total: nosDois.length, antes: alinhados(nosDois.map((x) => x.antes)), hoje: alinhados(nosDois.map((x) => x.hoje)) } : null;

  // Para onde foi cada tema que os dois refizeram. Rever respostas não conta.
  const refeitos = comNivel.filter((t) => t.direcao === 'perto' || t.direcao === 'igual' || t.direcao === 'longe');
  const passos = refeitos
    .map((t) => ({ grupo: t.grupo, nome: t.nome, direcao: t.direcao!, de: t.medicoes.at(-2)?.passo, para: t.passo! }))
    .sort(porNome);
  const movimento = refeitos.length ? { total: refeitos.length, partes: (['perto', 'igual', 'longe'] as const).map((d) => refeitos.filter((t) => t.direcao === d).length), temas: (['perto', 'igual', 'longe'] as const).map((d) => passos.filter((t) => t.direcao === d)) } : null;

  const recentes = comNivel.filter((t) => !tomDosDias(diasDesde(t.medicoes.at(-1)!.em, agora))).length;
  return {
    comNivel: comNivel.length,
    /** Na ordem de PASSOS. */
    partes,
    /** Com um ou dois temas, "100%" diria mais do que se sabe. */
    percentual: comNivel.length >= c.minimoTemas,
    antes,
    movimento,
    areas: porArea(new Map(comNivel.map((t) => [t.grupo, PASSOS.indexOf(t.passo!)])), PASSOS.length),
    recentes,
  };
}

/** Quantos temas trocaram de nível nos dias que o plano mostra. Só conta: não diz se foi para mais perto ou mais longe. */
export function mudaramDeNivel(e: Estado, m: Medicao, agora: number): { n: number; total: number; desde: number } | null {
  const janela = agora - diasDeHistorico(e, agora) * DIA;
  const temas = m.temas.filter((t) => t.passo).map((t) => naJanela(t.medicoes, janela));
  if (temas.length < config.analise.minimoTemas || !temas.some((l) => l.length > 1)) return null;
  return { n: temas.filter((l) => l.some((x) => x.passo !== l[0].passo)).length, total: temas.length, desde: Math.max(janela, Math.min(...temas.map((l) => l[0].em))) };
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
  return {
    percentual: minha.temas.length >= c.minimoTemas,
    /** Respostas dadas de novo, na ordem: mais perto, igual, mais longe. */
    respostas: refeitas >= c.minimoRespostas ? { total: refeitas, partes: [perto, refeitas - perto - longe, longe] } : null,
    areas: porArea(new Map(minha.temas.map((t) => [t.grupo, EQUILIBRIOS.indexOf(t.hoje)])), EQUILIBRIOS.length),
  };
}
