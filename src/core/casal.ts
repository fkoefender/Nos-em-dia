import { GRUPOS, grupo } from '../content/grupos';
import { config } from './config';
import { diasDesde, haDias, tomDosDias, type Tom } from './dias';
import { alinhamento, aoAcaso, calcular, classificar, confianca, distancia, emComum, juntas, ladoDoMeio, lerRevisao, nota, pontos, destravar, type Pontos } from './niveis';
import { DIA, emRisco } from './seguranca';
import type { Conta, Desejo, Estado, GrupoPessoa, Nivel, Passo, Pessoa, Publicado, Quem, Rodada } from './tipos';

/** Enquanto a pessoa ainda está conhecendo as perguntas. */
export const nasPrimeirasSemanas = (p: Pessoa, agora: number) => agora - (p.desde ?? agora) < config.exemploDias * DIA;

export const QUEM: Quem[] = ['A', 'B'];
/** Um texto só para todos os motivos: segurança, pausa ou vínculo em espera. */
export const NAO_DISPONIVEL = 'Não disponível agora';
export const NAO_DISPONIVEL_EXPLICA = 'Pode ser uma pausa, uma resposta que falta (em um tema ou em Ajuda, na aba Você) ou uma conferência do app. Os combinados e o jogo voltam quando o resultado voltar. Enquanto isso, o que é só seu continua funcionando.';

export const NOME_NIVEL: Record<Passo, string> = {
  alinhados: 'Alinhados',
  alinhando: 'Alinhando',
  desalinhando: 'Desalinhando',
  desalinhados: 'Desalinhados',
};

/** Do mais distante ao mais próximo. */
const PESO: Record<Nivel, number> = { desalinhados: 0, afastando: 1, alinhados: 2 };
export type Medida = { em: number; nivel: Nivel; passo: Passo; versao?: number; revisao?: boolean; /** Para onde o alinhamento foi desde a medida anterior: 1 subiu, -1 caiu, 0 ficou. */ rumo: 1 | 0 | -1 };

/**
 * Cada nível já publicado de um tema, do mais antigo ao mais novo. No meio do caminho, o tema está Alinhando se subiu e
 * Desalinhando se caiu; sem mudança, segue para onde ia. Sem medição anterior, vale o lado de que ele está mais perto.
 */
export function medidasDe(e: Estado, g: number, ate = Infinity): Medida[] {
  const l: Medida[] = [];
  let lado: 1 | -1 | 0 = 0;
  for (const h of e.casal.historico.filter((x) => x.grupo === g && x.em <= ate).sort((a, b) => a.em - b.em)) {
    const antes = l.at(-1);
    const compara = antes && !h.revisao && antes.versao === h.versao;
    const rumo = compara ? (Math.sign(PESO[h.nivel] - PESO[antes.nivel]) || h.rumo || 0) as 1 | 0 | -1 : 0;
    // Rever respostas corrige a mesma medição, então não conta como subida nem queda. O nome, porém, segue o caminho da bolinha:
    // quem vem de Desalinhados chega em Alinhando.
    const vindo: 1 | -1 | 0 = antes ? (antes.nivel === h.nivel ? lado : PESO[h.nivel] > PESO[antes.nivel] ? 1 : -1) : 0;
    lado = rumo || vindo || h.lado || -1;
    l.push({ em: h.em, nivel: h.nivel, versao: h.versao, revisao: h.revisao, rumo, passo: h.nivel !== 'afastando' ? h.nivel : lado > 0 ? 'alinhando' : 'desalinhando' });
  }
  return l;
}

export const rodadaPronta = (g?: GrupoPessoa): Rodada | undefined => g?.rodadas.filter((r) => r.fim).at(-1);
export const rodadaAberta = (g?: GrupoPessoa): Rodada | undefined => {
  const r = g?.rodadas.at(-1);
  return r && !r.fim ? r : undefined;
};

function caiuDesdeAnterior(e: Estado, g: number, anterior: Publicado, atuais: Record<Quem, number>): boolean {
  if (anterior.nivel !== 'alinhados') return false;
  return QUEM.some((q) => {
    const prontas = e.pessoas[q].grupos[g].rodadas.filter((r) => r.fim);
    if (prontas.length <= anterior.rodadas[q]) return false;
    const [antes, agora] = prontas.slice(-2);
    const iguais = Object.keys(agora.respostas).filter((id) => antes.respostas[+id]?.versao === agora.respostas[+id].versao);
    return iguais.length >= config.minimoEmComum && anterior.notas[q] - atuais[q] >= config.quedaTendencia;
  });
}

/**
 * Publica o nível do grupo só quando os dois têm algo novo desde a última vez.
 * Assim, ninguém percebe que o par acabou de mudar uma resposta.
 */
export function recalcular(e: Estado, g: number, agora: number): void {
  if (!e.casal.ativo) return;
  const [ga, gb] = QUEM.map((q) => e.pessoas[q].grupos[g]);
  const [ra, rb] = [rodadaPronta(ga), rodadaPronta(gb)];
  if (!ga || !gb || !ra || !rb) return;
  comecarGratis(e, agora);
  const anterior = e.casal.niveis[g];
  // "Falta confirmar" promete o nível quando os dois terminarem, então ele não espera outra novidade.
  const revistos = !!ra.revisadoEm && !!rb.revisadoEm;
  const prometido = anterior?.estado === 'a_confirmar' && revistos;
  if (anterior && !prometido && !(ga.versao > anterior.base.A && gb.versao > anterior.base.B)) return;

  const comum = { base: { A: ga.versao, B: gb.versao }, rodadas: { A: ga.rodadas.filter((r) => r.fim).length, B: gb.rodadas.filter((r) => r.fim).length }, em: agora, alinhamento: anterior?.alinhamento };
  const marco = anterior?.marco ?? (anterior?.estado === 'nivel' || anterior?.estado === 'pode_mudar' ? anterior.rodadas : undefined);
  const x = contar(g, ra, rb);
  if (!x.nivel) {
    e.casal.niveis[g] = { ...comum, marco, nivel: null, estado: 'sem_nivel', palpavel: false, notas: x.notas, conta: x.conta };
    return;
  }
  const { pa, pb, notas } = x;
  const caiu = !!anterior && x.nivel === 'alinhados' && caiuDesdeAnterior(e, g, anterior, notas);
  const nivel = caiu ? 'afastando' : x.nivel;
  const confirmar = x.estado === 'a_confirmar';
  const forca = alinhamento(pa, pb);
  const mudou = anterior?.alinhamento === undefined ? 0 : forca - anterior.alinhamento;
  const publicado: Publicado = {
    ...comum,
    marco: confirmar ? marco : comum.rodadas,
    nivel,
    estado: x.estado,
    palpavel: revistos && nivel === 'alinhados' && lerRevisao(ra) === 'firme' && lerRevisao(rb) === 'firme',
    notas,
    alinhamento: confirmar ? anterior?.alinhamento : forca,
    conta: caiu ? { ...x.conta, caiu } : x.conta,
  };
  e.casal.niveis[g] = publicado;
  if (!confirmar) e.casal.historico.push({ grupo: g, nivel, em: agora, versao: grupo(g).perguntas.reduce((s, q) => s + q.versao, 0), ...(marco && QUEM.some((q) => comum.rodadas[q] <= marco[q]) ? { revisao: true } : {}), ...(Math.abs(mudou) >= config.rumoPontos ? { rumo: mudou > 0 ? 1 : -1 } : {}), ...(nivel === 'afastando' ? { lado: ladoDoMeio(notas, x.conta.dist) } : {}) });
}

/** A conta de um tema, sem guardar nada. Sem nível quando faltam respostas para dizer um. */
function contar(g: number, ra: Rodada, rb: Rodada): { pa: Pontos; pb: Pontos; notas: Publicado['notas']; conta: Conta; nivel: Nivel | null; estado: Publicado['estado'] } {
  const [pa, pb] = [pontos(ra), pontos(rb)];
  const conf = [confianca(g, ra), confianca(g, rb)];
  const notas = { A: nota(pa), B: nota(pb) };
  const conta = { comum: emComum(pa, pb).length, faltou: !!ra.pulada || !!rb.pulada || conf.includes('insuficiente'), dist: distancia(pa, pb) };
  if (conta.faltou || conta.comum < config.minimoEmComum) return { pa, pb, notas, conta: { ...conta, bruto: null }, nivel: null, estado: 'sem_nivel' };
  const c = calcular(juntas(ra), juntas(rb));
  // Depois das perguntas novas dos dois, o tema sai com um nível. O selo é o mesmo quando os lados diferem, para não contar o que o par marcou.
  // Se as primeiras foram ao acaso, 5 respostas não bastam para decidir pela maioria: sem clareza, o nível sai com "Ainda pode mudar".
  const revistos = !!ra.revisadoEm && !!rb.revisadoEm;
  const decidido = revistos && !!ra.lado && !!rb.lado && !aoAcaso(ra) && !aoAcaso(rb);
  const confirmar = !revistos && (!c.claro || conf.includes('rever'));
  return { pa, pb, notas, conta: { ...conta, bruto: c.nivel }, nivel: decidido ? destravar(c, ra.lado, rb.lado) : c.nivel, estado: confirmar ? 'a_confirmar' : c.claro || decidido ? 'nivel' : 'pode_mudar' };
}

export type Refeita = { r: 'igual' | 'mudou' | 'sem_resultado' | 'fora' | 'sem_como'; /** Os temas que estavam errados e foram corrigidos. */ temas?: number[] };

/**
 * Refaz a conta de um tema, ou de todos, e corrige o que não bater com a regra. É a mesma resposta para os dois.
 * Se alguém mudou uma resposta depois do resultado, a conta é refeita com os números guardados no dia dele: dizer que não dá mostraria que o par mexeu.
 */
export function refazerConta(e: Estado, g: number | null): Refeita {
  if (!e.casal.ativo) return { r: 'sem_resultado' };
  if (suspenso(e)) return { r: 'fora' };
  const lista = checagensFeitas(e) ? Object.keys(e.casal.niveis).map(Number).filter((x) => g === null || x === g) : [];
  const saidas = lista.map((x) => [x, refazerTema(e, x)] as const);
  const temas = saidas.filter(([, r]) => r === 'mudou').map(([x]) => x);
  if (temas.length) return { r: 'mudou', temas };
  return { r: !saidas.length ? 'sem_resultado' : saidas.some(([, r]) => r === 'sem_como') ? 'sem_como' : 'igual' };
}

function refazerTema(e: Estado, g: number): 'igual' | 'mudou' | 'sem_como' {
  const p = e.casal.niveis[g];
  const [ga, gb] = QUEM.map((q) => e.pessoas[q].grupos[g]);
  const [ra, rb] = [rodadaPronta(ga), rodadaPronta(gb)];
  const mesmas = ra && rb && ga.versao === p.base.A && gb.versao === p.base.B ? contar(g, ra, rb) : undefined;
  if (!mesmas && !p.conta) return 'sem_como';
  let nivel: Nivel | null;
  if (mesmas) nivel = mesmas.nivel;
  else {
    const { comum, faltou, dist, bruto } = p.conta!;
    const novo = faltou || comum < config.minimoEmComum ? null : classificar(p.notas.A, p.notas.B, dist);
    nivel = novo === bruto ? p.nivel : novo;
  }
  // Um tema que saiu de Alinhados por uma queda grande continua fora dele: isso também é a regra.
  if (nivel === 'alinhados' && p.nivel === 'afastando' && p.conta?.caiu) nivel = 'afastando';
  if (nivel === p.nivel) return 'igual';
  const notas = mesmas?.notas ?? p.notas;
  const conta = mesmas?.conta ?? { ...p.conta!, bruto: nivel };
  Object.assign(p, { nivel, notas, conta, palpavel: false, estado: mesmas?.estado ?? (nivel ? 'pode_mudar' : 'sem_nivel') });
  // O gráfico também mostrava o nível errado.
  const i = e.casal.historico.findLastIndex((h) => h.grupo === g && h.em === p.em);
  if (i >= 0 && !nivel) e.casal.historico.splice(i, 1);
  else if (i >= 0) e.casal.historico[i] = { ...e.casal.historico[i], nivel: nivel!, lado: nivel === 'afastando' ? ladoDoMeio(notas, conta.dist) : undefined };
  return 'mudou';
}

export function suspenso(e: Estado): boolean {
  return !!e.casal.indisponivel || e.casal.pausas.length > 0 || QUEM.some((q) => emRisco(e.pessoas[q]) || e.pessoas[q].checagemPendente);
}

/** Os sonhos que o par escolheu dividir, do mais novo ao mais antigo. `null` enquanto o que é do casal não está disponível. */
export function sonhosDoPar(e: Estado, q: Quem): Desejo[] | null {
  if (!e.casal.ativo || suspenso(e)) return null;
  return e.pessoas[q === 'A' ? 'B' : 'A'].desejos.filter((d) => d.doCasal).sort((a, b) => b.em - a.em);
}

/**
 * Os dias grátis contam de quando os dois terminam o primeiro tema (decisão do produto, 25/12/2026), sem depender do nível nem de um toque.
 * Enquanto falta a checagem de um dos dois, nada começa: a data diria ao outro o que falta.
 */
export function comecarGratis(e: Estado, agora: number) {
  if (e.casal.comecou !== undefined || !e.casal.ativo || !checagensFeitas(e)) return;
  if (!GRUPOS.some((g) => QUEM.every((q) => { const r = rodadaPronta(e.pessoas[q].grupos[g.id]); return r && !r.pulada; }))) return;
  contarGratis(e, agora, agora);
}
/** Os dias grátis valem uma vez por casal (decisão do produto, 26/12/2026): quem se conecta de novo com o mesmo par segue a contagem de antes. */
export function seguirGratis(e: Estado, agora: number) {
  const antes = e.casal.comecouAntes;
  delete e.casal.comecouAntes;
  if (antes !== undefined && e.casal.comecou === undefined) contarGratis(e, antes, agora);
}
function contarGratis(e: Estado, desde: number, agora: number) {
  e.casal.comecou = desde;
  // O que foi pago antes de haver data espera o fim dos dias grátis. Se eles já passaram, o plano começa agora.
  const fim = Math.max(agora, fimDoGratis(e)!);
  for (const q of QUEM) if (e.pessoas[q].assinatura?.espera) e.pessoas[q].assinatura.em = fim;
  if (e.casal.dividido?.espera) e.casal.dividido.abriu = fim;
  for (const q of QUEM) comecarPlano(e.pessoas[q]);
}
/** Guarda quantos temas a pessoa já tinha, para os primeiros dias contarem só os novos. */
export const comecarPlano = (p: Pessoa) => void (p.plano ??= { feitas: [], semResposta: 0, temasNoInicio: Math.max(1, GRUPOS.filter((g) => !g.opcional && rodadaPronta(p.grupos[g.id])).length) });

/** Os casais de antes desta regra não têm a data guardada: vale o primeiro nível ou retrato deles. */
export function inicioDoGratis(e: Estado): number | null {
  const em = e.casal.comecou ?? Math.min(...e.casal.historico.map((h) => h.em), ...e.casal.relatorios);
  return Number.isFinite(em) ? em : null;
}
export const fimDoGratis = (e: Estado): number | null => {
  const de = inicioDoGratis(e);
  return de === null ? null : de + diasGratis(e) * DIA;
};
/** Antes de o primeiro tema ficar pronto, os dias ainda não contam. */
export const nosDiasGratis = (e: Estado, agora: number) => agora < (fimDoGratis(e) ?? Infinity);

export const diasGratis = (e: Estado) => config.assinatura.diasGratis + Math.max(0, ...QUEM.map((q) => e.pessoas[q].semanaExtra?.dias ?? 0));

export const checagensFeitas = (e: Estado) => QUEM.every((q) => e.pessoas[q].checagens.length > 0);

export type VisaoGrupo = {
  situacao: 'comecar' | 'a_confirmar' | 'nivel' | 'sem_nivel' | 'indisponivel';
  rotulo: string;
  nivel?: Nivel;
  passo?: Passo;
  podeMudar?: boolean;
  valeAtualizar?: boolean;
  palpavel?: boolean;
  em?: number;
  /** As respostas mais novas ainda não fecharam um nível: vale o de antes, e falta confirmar. */
  confirmar?: { em: number; porque: 'duvida' | 'poucas' };
};

const FALTA = 'Falta confirmar';
/** Tudo o que a tela do casal pode saber sobre um grupo. É igual para as duas pessoas. */
export function visaoDoGrupo(e: Estado, g: number, agora: number): VisaoGrupo {
  if (!e.casal.ativo) return { situacao: 'comecar', rotulo: 'Para começar' };
  if (suspenso(e)) return { situacao: 'indisponivel', rotulo: NAO_DISPONIVEL };
  const p = e.casal.niveis[g];
  if (!p || !checagensFeitas(e)) return { situacao: 'comecar', rotulo: 'Para começar' };
  const duvida = p.estado === 'a_confirmar';
  const antes = duvida || p.estado === 'sem_nivel' || !p.nivel ? medidasDe(e, g).at(-1) : undefined;
  // Atualizar um tema nunca apaga o que já havia: o último nível continua, igual no Início, no Retrato e na História.
  if (antes) return { situacao: 'nivel', rotulo: NOME_NIVEL[antes.passo], nivel: antes.nivel, passo: antes.passo, em: antes.em, valeAtualizar: false, confirmar: { em: p.em, porque: duvida ? 'duvida' : 'poucas' } };
  if (p.estado === 'sem_nivel' || !p.nivel) return { situacao: 'sem_nivel', rotulo: 'Sem nível', em: p.em };
  if (duvida) return { situacao: 'a_confirmar', rotulo: FALTA, em: p.em };
  const ultima = medidasDe(e, g).at(-1);
  const passo = ultima?.nivel === p.nivel ? ultima.passo : p.nivel === 'afastando' ? 'desalinhando' : p.nivel;
  return {
    situacao: 'nivel',
    rotulo: NOME_NIVEL[passo],
    nivel: p.nivel,
    passo,
    podeMudar: p.estado === 'pode_mudar',
    valeAtualizar: !!tomDosDias(diasDesde(p.em, agora)),
    palpavel: p.palpavel,
    em: p.em,
  };
}

/** Nenhuma pergunta com resposta, e pelo menos uma com “Prefiro não responder”. */
export function recusouTudo(r: Rodada): boolean {
  const l = Object.entries(r.respostas);
  return l.some(([, x]) => x.tipo === 'prefiro_nao') && l.every(([id, x]) => x.cena === null && r.revistas[+id] === undefined);
}

/**
 * Sem resultado firme, cada pessoa tem 5 perguntas novas para responder: em "Falta confirmar" e em "Sem nível".
 * Diz só da parte de quem olha a tela, nunca da do par.
 */
export function cincoNovas(e: Estado, q: Quem, g: number, v: Pick<VisaoGrupo, 'situacao' | 'em' | 'confirmar'>): 'fazer' | 'feita' | undefined {
  const r = rodadaPronta(e.pessoas[q].grupos[g]);
  if (!r || r.pulada || (v.situacao !== 'a_confirmar' && v.situacao !== 'sem_nivel' && !v.confirmar)) return undefined;
  // Quem preferiu não responder a nada já disse o que queria: o app não pede mais.
  if (recusouTudo(r)) return undefined;
  const duvida = v.situacao === 'a_confirmar' || v.confirmar?.porque === 'duvida';
  // "Sem nível" pode continuar depois das primeiras 5. Aí valem só as respondidas desde então.
  return r.revisadoEm && (duvida || r.revisadoEm > (v.confirmar?.em ?? v.em ?? 0)) ? 'feita' : 'fazer';
}

/** Diz só de quem olha a tela. O motivo da espera nunca aparece. */
export const SUA_PARTE = 'Sua parte está pronta';
/** Com dúvida no tema: "Falta confirmar" é para quem ainda tem as 5 perguntas. Quem já respondeu não tem mais o que fazer ali. */
export const faltaConfirmar = (e: Estado, q: Quem, g: number, v: VisaoGrupo): string => (cincoNovas(e, q, g, v) === 'feita' ? SUA_PARTE : FALTA);
/** O que o tema mostra a esta pessoa enquanto não há nível. Sem as próprias perguntas de segurança, a parte dela ainda não está pronta. */
export const rotuloPara = (e: Estado, q: Quem, g: number, v: VisaoGrupo): string => {
  if (v.situacao === 'a_confirmar') return faltaConfirmar(e, q, g, v);
  const r = rodadaPronta(e.pessoas[q].grupos[g]);
  return e.casal.ativo && v.situacao === 'comecar' && r && !r.pulada ? (e.pessoas[q].checagens.length ? SUA_PARTE : FALTA) : v.rotulo;
};

/**
 * Há quantos dias o tema não muda, com a cor do prazo. Quem já respondeu de novo e espera a medição vê a própria resposta, e não uma cobrança.
 * A medição junta as respostas novas de um com as do outro, que podem ser de meses antes. Quem passou do prazo vê a data das próprias respostas e pode atualizar.
 * Nada aqui diz quem falta: cada pessoa vê a data da medição do casal ou a da própria resposta.
 */
export function atualizacaoPara(e: Estado, q: Quem, g: number, v: VisaoGrupo, agora: number): { texto: string; em: number; tom?: Tom; /** Fala da medição do casal, e não da própria resposta. */ medido: boolean } | undefined {
  if (e.casal.ativo && v.situacao !== 'nivel') return undefined;
  const r = rodadaPronta(e.pessoas[q].grupos[g]);
  const minha = r && !r.pulada ? r.fim! : 0;
  // Uma hora de folga: o relógio do celular e o do servidor podem não bater.
  const velhas = !!minha && !!v.em && !tomDosDias(diasDesde(v.em, agora)) && !!tomDosDias(diasDesde(minha, agora));
  const medido = !!v.em && !velhas && minha - v.em < 3_600_000;
  const em = medido ? v.em! : minha;
  if (!em) return undefined;
  const n = diasDesde(em, agora);
  return { texto: `${medido ? 'Atualizado' : 'Você respondeu'} ${haDias(n)}`, em, tom: tomDosDias(n), medido };
}

export const temNivel = (e: Estado, agora: number) =>
  Object.keys(e.casal.niveis).some((g) => visaoDoGrupo(e, +g, agora).situacao === 'nivel');
