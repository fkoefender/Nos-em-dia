import { GRUPOS, porNome, TEMAS } from '../content/grupos';
import { CRUZAMENTO, FALTA_CONFIRMAR } from '../content/textos';
import { perguntaDoCasal, perguntaParaVoce } from './perguntasRetrato';
import { medidasDe, NOME_NIVEL, suspenso, visaoDoGrupo, type Medida, type VisaoGrupo } from './casal';
import { config } from './config';
import { pontos, sentirPraticar } from './niveis';
import { inicioDaSemana } from './momentos';
import { DIA, emRisco } from './seguranca';
import type { Estado, Nivel, Passo, Pessoa, Rodada } from './tipos';

const PESO: Record<Nivel, number> = { desalinhados: 0, afastando: 1, alinhados: 2 };

/** Para onde o tema foi na última medição. */
export type Direcao = 'primeira' | 'revista' | 'perto' | 'igual' | 'longe';
export type TemaMedido = {
  grupo: number;
  nome: string;
  situacao: VisaoGrupo['situacao'];
  rotulo: string;
  nivel?: Nivel;
  passo?: Passo;
  valeAtualizar?: boolean;
  /** Mostra o nível de antes, e as respostas novas ainda precisam ser confirmadas. */
  confirmar?: boolean;
  /** Cada medição já publicada, da mais antiga para a mais nova. */
  medicoes: Medida[];
  direcao?: Direcao;
};
export type Medicao = {
  temas: TemaMedido[];
  contagem: Record<Passo | 'a_confirmar' | 'sem', number>;
  /** `de`: o tema alinhado que serve de exemplo para o tema do foco. */
  cruzamento: { texto: string; pergunta: string; de?: number; /** O tema que recebe a sugestão. */ para?: number } | null;
  foco: { grupo: number; nome: string; porque: string; /** Quando o tema chegou ao nível em que está. */ desde?: number; /** Nenhuma sobre a vida íntima. */ pergunta?: string } | null;
};

/** O retrato do casal pelos três níveis. Usa só o que os dois já podem ver: nunca nota, resposta ou quem falta. */
export function medirCasal(e: Estado, agora: number): Medicao | null {
  if (!e.casal.ativo || suspenso(e)) return null;
  const temas = GRUPOS.map((g): TemaMedido => {
    const v = visaoDoGrupo(e, g.id, agora);
    const medicoes = v.situacao === 'comecar' ? [] : medidasDe(e, g.id);
    const [antes, ultima] = [medicoes.at(-2), medicoes.at(-1)];
    // Só há direção entre medições das mesmas perguntas, com os dois refazendo o tema. Rever respostas completa a mesma medição. O nível só é publicado quando os dois têm algo novo.
    const dif = ultima?.rumo ?? 0;
    return {
      grupo: g.id, nome: g.nome, situacao: v.situacao, rotulo: v.situacao === 'comecar' ? 'Ainda sem retrato' : v.rotulo, nivel: v.nivel, passo: v.passo, valeAtualizar: v.valeAtualizar, confirmar: !!v.confirmar, medicoes,
      direcao: v.situacao !== 'nivel' ? undefined : !antes ? 'primeira' : ultima?.revisao ? 'revista' : antes.versao !== ultima?.versao ? undefined : dif > 0 ? 'perto' : dif < 0 ? 'longe' : 'igual',
    };
  });
  const de = (n: Nivel) => temas.filter((t) => t.nivel === n);
  const noPasso = (n: Passo) => temas.filter((t) => t.passo === n).length;
  const quantos = (s: VisaoGrupo['situacao'][]) => temas.filter((t) => s.includes(t.situacao)).length;
  if (quantos(['comecar']) === temas.length) return null;

  // A cada semana, outra pergunta e outro exemplo: o casal volta e encontra algo novo, mesmo sem responder nada.
  const semana = Math.round(inicioDaSemana(agora) / (7 * DIA));
  const bons = de('alinhados');
  // Sobre a vida íntima, o app não sugere levar nada, nem dela nem para ela.
  const exemplos = bons.filter((t) => t.grupo !== 9);
  const melhoraram = exemplos.filter((t) => t.direcao === 'perto');
  const proximo = (melhoraram.length ? melhoraram : exemplos)[semana % (melhoraram.length || exemplos.length || 1)];
  const distantes = [...de('desalinhados'), ...de('afastando')];
  const n = distantes.length + de('alinhados').length;
  const abertos = quantos(['a_confirmar', 'sem_nivel']);
  const dizer = (x: { texto: string | ((n: number) => string); pergunta: string | ((n: number) => string) }, k: number) => ({ texto: typeof x.texto === 'string' ? x.texto : x.texto(k), pergunta: typeof x.pergunta === 'string' ? x.pergunta : x.pergunta(k) });
  // Pedido de prioridade: um Alinhado com um Desalinhado. Sem nenhum, vem um Desalinhando e, por último, um Alinhando.
  const ordem = [...distantes].sort((a, b) => PESO[a.nivel!] - PESO[b.nivel!] || Number(b.passo === 'desalinhando') - Number(a.passo === 'desalinhando') || Number(b.direcao === 'longe') - Number(a.direcao === 'longe'));
  const alvo = ordem[0];
  const distante = ordem.find((t) => t.grupo !== 9);
  const cruzamento = proximo && distante ? { ...CRUZAMENTO.doisLados(proximo.nome, distante.nome), de: proximo.grupo, para: distante.grupo }
    : bons.length ? (distantes.length ? null : dizer(CRUZAMENTO.perto, n))
    : de('afastando').length && distantes.every((t) => t.direcao === 'perto') ? CRUZAMENTO.subindo
    : de('afastando').length ? (de('desalinhados').length ? CRUZAMENTO.baseEmParte : CRUZAMENTO.base)
    : distantes.length ? dizer(CRUZAMENTO.longe, n) : dizer(CRUZAMENTO.semNivel, abertos);

  const rever = alvo ? undefined : temas.find((t) => t.situacao === 'a_confirmar' || t.confirmar) ?? temas.find((t) => t.valeAtualizar);
  const foco = alvo ?? rever;
  return {
    temas: [...temas].sort(porNome),
    contagem: { alinhados: de('alinhados').length, alinhando: noPasso('alinhando'), desalinhando: noPasso('desalinhando'), desalinhados: de('desalinhados').length, a_confirmar: quantos(['a_confirmar']), sem: quantos(['comecar', 'sem_nivel']) },
    cruzamento,
    foco: foco ? {
      grupo: foco.grupo,
      nome: foco.nome,
      porque: alvo ? `Está em ${NOME_NIVEL[alvo.passo!]}${alvo.direcao === 'longe' ? ', mais longe que na vez anterior' : alvo.direcao === 'perto' ? `, ${alvo.passo === 'alinhando' ? 'e' : 'mas'} mais perto que na vez anterior` : ''}.`
        : foco.situacao === 'a_confirmar' || foco.confirmar ? FALTA_CONFIRMAR.curto : `Faz mais de ${config.temaAtualizado.amarelo} dias que vocês responderam.`,
      desde: alvo?.medicoes.findLast((x, i, l) => l[i - 1]?.passo !== x.passo)?.em,
      pergunta: perguntaDoCasal(foco.grupo, agora),
    } : null,
  };
}

/**
 * A própria pessoa vê só a comparação entre o que sente e o que faz. Os cortes dos níveis ficam de fora:
 * com eles e o nível do casal, ela poderia deduzir as respostas do par.
 */
export type Equilibrio = 'sente_mais' | 'perto' | 'pratica_mais';
export type TemaMeu = { grupo: number; nome: string; em: number; hoje: Equilibrio; antes?: Equilibrio; /** Onde a bolinha está, de 0 a 3 colunas. */ lugar: number; /** De onde ela saiu: a última posição diferente da atual. */ vinha?: number };

/** O ponto na pista: quanto maior a diferença entre sentir e fazer, mais longe do meio. A folga evita que a bolinha encoste na borda da coluna. */
function lugarNaPista(hoje: Equilibrio, dif: number): number {
  const corte = config.avisoSentirPraticar;
  const [coluna, fracao] = hoje === 'perto' ? [1, (corte - dif) / (2 * corte)] : hoje === 'sente_mais' ? [0, (100 - dif) / (100 - corte)] : [2, (-dif - corte) / (100 - corte)];
  return coluna + 0.18 + 0.64 * Math.max(0, Math.min(1, fracao));
}
export type MedicaoMinha = {
  temas: TemaMeu[];
  faltam: { grupo: number; nome: string }[];
  contagem: Record<Equilibrio, number>;
  /** Comparação da pessoa com ela mesma, só com dois temas ou mais. */
  extremos: { mais: string; menos: string; /** Outros temas tão perto quanto o primeiro. */ empatam?: string[] } | null;
  foco: { grupo: number; nome: string; hoje: Equilibrio; pergunta: string };
};

/** O que a pessoa sente e o que ela faz, tema por tema. As perguntas de segurança ficam de fora. */
export function medirPessoa(p: Pessoa, agora: number): MedicaoMinha | null {
  const ler = (g: (typeof GRUPOS)[number], r: Rodada) => {
    const v = pontos(r);
    for (const q of g.perguntas) if (q.seguranca) delete v[q.id];
    const x = sentirPraticar(g.id, v);
    return x.aviso ? { hoje: x.aviso, sentir: x.sentir, distancia: Math.abs(x.sentir - x.praticar), lugar: lugarNaPista(x.aviso, x.sentir - x.praticar) } : null;
  };
  const lidos = GRUPOS.flatMap((g) => {
    const rodadas = (p.grupos[g.id]?.rodadas ?? []).filter((r) => r.fim && !r.pulada);
    const x = rodadas.length ? ler(g, rodadas.at(-1)!) : null;
    if (!x) return [];
    // Rever respostas também anda a bolinha: aqui a pessoa se compara só com ela mesma.
    const passos = rodadas.flatMap((r) => (Object.keys(r.revistas).length ? [{ ...r, revistas: {} }, r] : [r])).flatMap((r) => ler(g, r) ?? []);
    const vinha = passos.findLast((y) => Math.abs(y.lugar - x.lugar) > 0.01);
    return [{ ...x, tema: { grupo: g.id, nome: g.nome, em: Math.max(rodadas.at(-1)!.fim!, rodadas.at(-1)!.revisadoEm ?? 0), hoje: x.hoje, antes: vinha?.hoje, lugar: x.lugar, vinha: vinha?.lugar } }];
  });
  if (!lidos.length) return null;
  const temas = lidos.map((x) => x.tema);
  const contar = (q: Equilibrio) => temas.filter((t) => t.hoje === q).length;
  const ordem = [...lidos].sort((a, b) => b.sentir - a.sentir);
  const [mais, menos] = [ordem[0], ordem.at(-1)!];
  const alvo = lidos.filter((x) => x.hoje !== 'perto').sort((a, b) => b.distancia - a.distancia)[0] ?? menos;
  return {
    temas: [...temas].sort(porNome),
    faltam: TEMAS.filter((g) => !temas.some((t) => t.grupo === g.id)).map((g) => ({ grupo: g.id, nome: g.nome })),
    contagem: { sente_mais: contar('sente_mais'), perto: contar('perto'), pratica_mais: contar('pratica_mais') },
    extremos: mais.sentir - menos.sentir > 0.001 ? { mais: mais.tema.nome, menos: menos.tema.nome, empatam: ordem.slice(1).filter((x) => mais.sentir - x.sentir < 0.001).map((x) => x.tema.nome) } : null,
    foco: { grupo: alvo.tema.grupo, nome: alvo.tema.nome, hoje: alvo.hoje, pergunta: perguntaParaVoce(p, alvo.tema.grupo, agora) },
  };
}

/** O convite de cada tema. "Alinhar" é a conversa dos dois, e só aparece quando o nível já é conhecido: em dúvida, o resultado pode ser qualquer um. */
export const chamadaDoTema = (t: TemaMedido) => (t.situacao === 'a_confirmar' || t.situacao === 'sem_nivel' || t.confirmar ? 'Ver o tema' : t.nivel === 'afastando' || t.nivel === 'desalinhados' ? 'Alinhar este tema' : t.nivel === 'alinhados' ? 'Abrir este tema' : 'Conversar sobre este tema');
