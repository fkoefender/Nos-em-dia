import { temPlanoPago } from './assinatura';
import { conferirUniao, limparCasamento } from './casamento';
import { ladoDe } from './retomada';
import { config } from './config';
import { embaralhar, semente, sorteador } from './acaso';
import { comecarGratis, inicioDoGratis, recalcular, rodadaAberta, rodadaPronta, seguirGratis, suspenso } from './casal';
import { DIA, emRisco, enxugarChecagens, lerSinais, temRisco } from './seguranca';
import { ajustarRotina, inicioDaSemana, inicioDoDia, planejarDia, rotinaPadrao, seguidasSemResposta } from './momentos';
import { apagarSemanaSuspensa, apagarTelasDoCasal, limparPercurso } from './toques';
import { abrirRetrato, anotarRelato, combinados, esquecerRelato, marcarVisto } from './descobertas';
import { apagarRitmo, esquecerRitmo, ladoDoMeio, lerRitmo, pontos } from './niveis';
import { guardarRelatorio, planoGratis } from './plano';
import { previsaoDoDia, uniaoDoDia } from './previsao';
import { avisoDoDia, limparJuntos, retirarParte } from './juntos';
import { resumirDias } from './ano';
import { apagarData } from './datas';
import { juntosDeExemplo } from './exemplo';
import { roteiro } from './trio';
import { comecarConversa, encerrarConversa } from './conversas';
import { copiaVale } from './copia';
import { GRUPOS, grupo, pergunta } from '../content/grupos';
import { VERSAO_ACEITE, VERSAO_CURTA, VERSAO_IA } from '../content/textos';
import { sortearOrdem } from './perguntasRetrato';
import type { Cena, Estado, Momento, Pessoa, Quem, Resposta, Ritmo, Rodada, RespostaAviso, ToqueDoWidget, Gesto, Lembrar, Lembrete } from './tipos';
import { outra } from './tipos';

export const novaOp = () => `${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`.padEnd(8, '0');
export const novoId = () => Math.random().toString(36).slice(2, 10);

export const novaPessoa = (): Pessoa => ({
  apelido: '',
  entrou: false,
  permissoes: { resultado: false, estatisticas: false, percurso: false, ia: false, intimidade: false, momentos: false },
  logada: false,
  grupos: {},
  checagens: [],
  checagemPendente: false,
  desejos: [],
  guardados: [],
  momentos: [],
  lembretes: [],
  agenda: [],
  avisos: { ligados: false, porDia: config.avisos.porDia, rotina: ajustarRotina([], config.avisos.porDia) },
  conversas: {},
});

const novoCodigoUso = () => `C-${1000 + Math.floor(Math.random() * 9000)}`;
export const novoCasal = (): Estado['casal'] => ({
  conectou: { A: false, B: false },
  confirmou: { A: false, B: false },
  ativo: false,
  desfeito: false,
  pausas: [],
  marcarParaOutro: [],
  niveis: {},
  historico: [],
  pedidos: [],
  frases: [],
  juntos: [],
  relatorios: [],
});

export const estadoInicial = (): Estado => ({
  v: 1,
  ativa: 'A',
  relogio: 0,
  pessoas: { A: novaPessoa(), B: novaPessoa() },
  casal: novoCasal(),
  percurso: { A: { codigo: novoCodigoUso(), eventos: [], toques: [] }, B: { codigo: novoCodigoUso(), eventos: [], toques: [] } },
  aceites: [],
  qualidade: [],
});

/** Só grava com a terceira permissão. Nada sobre segurança, suspensão ou contatos passa por aqui. */
export function registrarUso(e: Estado, q: Quem, etapa: string, evento: string, agora: number) {
  if (apagarSemanaSuspensa(e, q, agora)) return;
  if (e.pessoas[q].permissoes.percurso) e.percurso[q].eventos.push({ etapa, evento, semana: inicioDaSemana(agora) });
}

// ---------- Entrada e perguntas ----------

export function entrar(e: Estado, q: Quem, p: { estatisticas: boolean; percurso: boolean }, agora: number) {
  const pessoa = e.pessoas[q];
  pessoa.entrou = true;
  pessoa.desde ??= agora;
  pessoa.permissoes = { ...pessoa.permissoes, resultado: true, ...p };
  for (const texto of ['entrada', 'resultado', ...Object.entries(p).filter(([, v]) => v).map(([k]) => k)]) registrarAceite(e, q, texto, true, versaoDo(texto), agora);
  registrarUso(e, q, 'entrada', 'aceite_concluido', agora);
}

function registrarAceite(e: Estado, q: Quem, texto: string, aceito: boolean, versao: string, em: number) {
  e.aceites.push({ codigo: e.percurso[q].codigo, texto, aceito, versao, em });
}

/** A IA e os toques têm frase curta ao lado da caixa. */
const versaoDo = (chave: string) => (chave === 'ia' ? VERSAO_IA : chave === 'percurso' ? VERSAO_CURTA : VERSAO_ACEITE);
export function mudarPermissao(e: Estado, q: Quem, chave: 'estatisticas' | 'percurso' | 'ia' | 'intimidade' | 'momentos', valor: boolean, agora: number) {
  registrarAceite(e, q, chave, valor, versaoDo(chave), agora);
  e.pessoas[q].permissoes[chave] = valor;
  if (chave === 'ia') e.pessoas[q].iaVersao = valor ? VERSAO_IA : undefined;
  if (chave === 'momentos') e.pessoas[q].horarios = e.pessoas[q].quadroDoAno = e.pessoas[q].diaNoEscrito = valor;
  if (chave !== 'percurso' || valor) return;
  e.percurso[q] = { codigo: novoCodigoUso(), eventos: [], toques: [] };
  // Sem os dois aceites, o que já havia das telas do casal some também de quem continua aceitando.
  if (e.casal.ativo) apagarTelasDoCasal(e.percurso[outra(q)]);
}

/** Só a primeira vez no tema 1 conta como a primeira etapa do app. */
const etapaDo = (e: Estado, q: Quem, g: number) => (g === 1 && e.pessoas[q].grupos[1].rodadas.length === 1 ? 'grupo_1' : 'grupos');

export function abrirRodada(e: Estado, q: Quem, g: number, agora: number, pulada = false): Rodada {
  const p = e.pessoas[q];
  const gp = (p.grupos[g] ??= { rodadas: [], versao: 0 });
  const aberta = rodadaAberta(gp);
  if (aberta) return aberta;
  const nova: Rodada = { inicio: agora, respostas: {}, revistas: {} };
  gp.rodadas.push(nova);
  // Só o tema da intimidade pode ser pulado, então registrar isso diria qual foi.
  if (!pulada) registrarUso(e, q, etapaDo(e, q, g), 'inicio', agora);
  return nova;
}

/** Ordem das cenas na tela: diferente por pessoa, pergunta e rodada, mas estável ao voltar. */
export const ordemDasCenas = (q: Quem, id: number, rodada: number): Cena[] => embaralhar([0, 1, 2, 3] as Cena[], semente(`${q}-${id}-${rodada}`));

export function responder(e: Estado, q: Quem, g: number, id: number, r: Omit<Resposta, 'versao'>, agora: number) {
  abrirRodada(e, q, g, agora).respostas[id] = { ...r, versao: pergunta(id).versao };
}

export function concluirRodada(e: Estado, q: Quem, g: number, agora: number, pulada = false) {
  const p = e.pessoas[q];
  const r = abrirRodada(e, q, g, agora, pulada);
  r.fim = agora;
  r.pulada = pulada || undefined;
  esquecerRitmo(g, r);
  p.grupos[g].versao++;
  const alerta = grupo(g).perguntas.some((x) => x.seguranca && (r.respostas[x.id]?.cena ?? 3) <= 1);
  if (alerta) p.checagemPendente = true;
  if (!pulada) registrarUso(e, q, etapaDo(e, q, g), 'fim', agora);
  recalcular(e, g, agora);
}

export function salvarChecagem(e: Estado, q: Quem, respostas: boolean[], agora: number) {
  // O aceite é um só: registrar a cada vez deixaria um rastro de quando a pessoa respondeu.
  if (!e.pessoas[q].checagens.length) registrarAceite(e, q, 'checagem', true, VERSAO_ACEITE, agora);
  e.pessoas[q].checagens.push({ em: agora, risco: temRisco(respostas) });
  e.pessoas[q].checagemPendente = false;
  enxugarChecagens(e.pessoas[q]);
  comecarGratis(e, agora);
}

/** Texto livre da conversa separada. Um sinal de violência pede a checagem de novo, em Ajuda, e tira o resultado do ar. */
export function conferirTexto(e: Estado, q: Quem, texto: string) {
  const s = lerSinais(texto);
  if (s.violencia) e.pessoas[q].checagemPendente = true;
  if (s.violencia || s.vida) anotarRelato(q, Date.now() + e.relogio);
  return s;
}

export function corrigirResposta(e: Estado, q: Quem, g: number, id: number, cena: Cena | null, agora: number) {
  const r = rodadaPronta(e.pessoas[q].grupos[g]);
  if (!r) return;
  r.marcadas = r.marcadas?.filter((x) => x !== id);
  if ((r.revistas[id] ?? r.respostas[id]?.cena ?? null) !== cena) r.mudou = true;
  if (cena === null) {
    delete r.revistas[id];
    if (r.respostas[id]) Object.assign(r.respostas[id], { cena: null, tipo: 'nao_sei' });
  } else {
    // Só entra na conta o que tem registro na rodada, mesmo sem resposta.
    r.respostas[id] ??= { cena: null, tipo: 'nao_sei', versao: pergunta(id).versao };
    r.revistas[id] = cena;
  }
  e.pessoas[q].grupos[g].versao++;
  if (pergunta(id).seguranca && cena !== null && cena <= 1) e.pessoas[q].checagemPendente = true;
  recalcular(e, g, agora);
}

export function concluirRevisao(e: Estado, q: Quem, g: number, cenas: Record<number, Cena>, agora: number, deMarcar = false, ritmo: Ritmo[] = []) {
  const r = rodadaPronta(e.pessoas[q].grupos[g]);
  if (!r) return;
  const ids = Object.keys(cenas).map(Number);
  r.marcadas = [...(r.marcadas ?? []).filter((id) => !ids.includes(id)), ...(deMarcar ? ids : [])];
  // A que ficou em branco também entra na conta, com a resposta nova.
  for (const id of ids) r.respostas[id] ??= { cena: null, tipo: 'nao_sei', versao: pergunta(id).versao };
  Object.assign(r.revistas, cenas);
  r.lado = ladoDe(cenas) ?? r.lado;
  r.revisadoEm = agora;
  // Só a contagem de sinais fica. Com menos de três respostas, ela não diz nada.
  r.ritmoNovas = ritmo.length >= 3 ? lerRitmo(ritmo) : undefined;
  e.pessoas[q].grupos[g].versao++;
  registrarUso(e, q, 'conversa', 'perguntas_revistas', agora);
  recalcular(e, g, agora);
}

export function contestar(e: Estado, perguntaId: number, motivo: string) {
  if (!pergunta(perguntaId).seguranca) e.qualidade.push({ pergunta: perguntaId, motivo });
}

/** Contestação em aberto: um agente de IA confere a decisão e responde no prazo. O relato some com as conversas. */
export function pedirConferencia(e: Estado, q: Quem, g: number, relato: string, agora: number) {
  const p = e.pessoas[q];
  p.conferencias = [...(p.conferencias ?? []).filter((x) => x.grupo !== g), { grupo: g, texto: limparTexto(e, q, relato), em: agora }];
}

/** A visão da pessoa fica ao lado do resultado, só para ela, e não muda o nível. */
export function guardarVisao(e: Estado, q: Quem, g: number, texto: string, agora: number) {
  (e.pessoas[q].visoes ??= {})[g] = { texto: limparTexto(e, q, texto), em: agora };
}

/** O tema de intimidade fala dos dois, então só abre com o vínculo e o aceite de ambos. */
export const temaLiberado = (e: Estado, g: number) =>
  !grupo(g).opcional || (e.casal.ativo && e.pessoas.A.permissoes.intimidade && e.pessoas.B.permissoes.intimidade);

/** Limpeza feita no aparelho antes de guardar texto livre: contatos e apelido do par. */
export function limparTexto(e: Estado, q: Quem, texto: string): string {
  const apelido = e.pessoas[outra(q)].apelido.trim();
  let t = texto
    .trim()
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[contato]')
    .replace(/(\+?55\s?)?\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/g, '[contato]');
  if (apelido.length > 1) {
    const seguro = apelido.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    t = t.replace(new RegExp(`(?<![A-Za-zÀ-ÿ])${seguro}(?![A-Za-zÀ-ÿ])`, 'gi'), 'meu par');
  }
  return t;
}

// ---------- Casal ----------

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const sortearCodigo = (acaso: () => number = Math.random) => Array.from({ length: config.convite.letras }, () => LETRAS[Math.floor(acaso() * LETRAS.length)]).join('');

/** Um link novo cancela o anterior. */
export function criarConvite(e: Estado, de: Quem, agora: number, codigo = sortearCodigo()): string {
  e.casal.convite = { codigo, em: agora, usado: false, de };
  delete e.casal.recusado;
  e.casal.desfeito = false;
  return codigo;
}

export const conviteValido = (e: Estado, codigo: string, agora: number) => {
  const c = e.casal.convite;
  return !!c && !c.usado && c.codigo === codigo.trim().toUpperCase() && agora - c.em <= config.convite.dias * DIA;
};

export const linkDoConvite = (codigo: string) => config.convite.pagina + codigo;

export function cancelarConvite(e: Estado, agora = 0) {
  const quem = (['A', 'B'] as Quem[]).find((q) => e.casal.conectou[q] && !e.casal.conectou[outra(q)]);
  if (quem) e.casal.recusado = { quem, em: agora };
  delete e.casal.convite;
  e.casal.conectou = { A: false, B: false };
  e.casal.confirmou = { A: false, B: false };
}

/** A semana extra some para quem está em risco, sem dizer por quê, e só é oferecida uma vez por pessoa. */
export const ofereceSemana = (e: Estado, q: Quem) => config.convite.semana.ligada && !emRisco(e.pessoas[q]) && !e.pessoas[q].minuto && !e.pessoas[q].semanaExtra && !e.pessoas[q].gratisAntes;

const fimDoMinuto = (p: Pessoa) => p.minuto!.em + config.convite.semana.segundos * 1000;

/** Tempo que resta, em ms, para quem copiou o link. `null` quando não há prazo a mostrar. */
export function restaDoMinuto(e: Estado, q: Quem, agora: number): number | null {
  const p = e.pessoas[q];
  return !config.convite.semana.ligada || !p.minuto || p.minuto.cumprido || emRisco(p) ? null : Math.max(0, fimDoMinuto(p) - agora);
}

/** O prazo começa na primeira cópia. Copiar de novo ou criar outro link não recomeça. */
export function copiarConvite(e: Estado, q: Quem, agora: number) {
  if (ofereceSemana(e, q)) e.pessoas[q].minuto = { em: agora };
}

/** O sim do par. Não inclui a permissão dos níveis, que é pedida à parte. */
export function conectar(e: Estado, q: Quem, codigo: string, agora: number): boolean {
  if (!conviteValido(e, codigo, agora) || e.casal.convite!.de === q) return false;
  e.casal.conectou[q] = true;
  e.casal.convite!.usado = true;
  delete e.casal.recusado;
  registrarAceite(e, q, 'conexao', true, VERSAO_ACEITE, agora);
  return true;
}

/** Quem convidou confirma o apelido de quem entrou, para o caso de o link ter ido à pessoa errada. */
export function confirmarConexao(e: Estado, q: Quem) {
  const falta = !e.casal.conectou[q];
  e.casal.conectou[q] = true;
  if (falta && e.casal.conectou[outra(q)]) conferirUniao(e);
}

/** Fim da contagem: o par, conectado e com nome, vai para a primeira pergunta. */
export function chegarNaPergunta(e: Estado, q: Quem, agora: number, falhou = false) {
  const quem = e.casal.convite?.de;
  if (!quem || quem === q || !e.casal.conectou[q] || !e.pessoas[q].apelido) return;
  const p = e.pessoas[quem];
  if (!p.minuto || !config.convite.semana.ligada) return;
  e.pessoas[q].conferirUso ??= fimDoMinuto(p);
  // Falha nossa da página ou do servidor durante o minuto vale como cumprido.
  if (p.minuto.cumprido || (agora > fimDoMinuto(p) && !falhou)) return;
  p.minuto.cumprido = true;
  for (const x of [p, e.pessoas[q]]) x.semanaExtra ??= { dias: config.convite.semana.dias };
}

export const conferirUso = (e: Estado, q: Quem, agora: number) => agora >= (e.pessoas[q].conferirUso ?? Infinity);

/** Manter ou retirar a permissão dada com pressa. Retirar apaga as respostas e não muda os dias grátis. */
export function decidirUso(e: Estado, q: Quem, manter: boolean, agora: number) {
  const p = e.pessoas[q];
  delete p.conferirUso;
  registrarAceite(e, q, 'resultado', manter, VERSAO_ACEITE, agora);
  if (manter) return;
  Object.assign(p, { entrou: false, grupos: {}, checagens: [], checagemPendente: false, conversas: {}, permissoes: { ...p.permissoes, resultado: false } });
  e.casal.confirmou[q] = false;
}

/** Só isto traz a tela de conexão de volta no meio do uso: confirmar o par ou permitir os níveis. O convite não volta. */
export const faltaNaConexao = (e: Estado, q: Quem) => !e.casal.ativo && e.casal.conectou[outra(q)] && (!e.casal.conectou[q] || !e.casal.confirmou[q]);

export function confirmarVinculo(e: Estado, q: Quem, agora: number) {
  e.casal.confirmou[q] = true;
  confirmarConexao(e, q);
  if (!e.casal.confirmou.A || !e.casal.confirmou.B) return;
  e.casal.ativo = true;
  e.casal.desde ??= agora;
  e.casal.desfeito = false;
  registrarAceite(e, 'A', 'niveis_do_casal', true, VERSAO_ACEITE, agora);
  registrarAceite(e, 'B', 'niveis_do_casal', true, VERSAO_ACEITE, agora);
  if (e.casal.convite) e.casal.convite.usado = true;
  seguirGratis(e, agora);
  for (const g of GRUPOS) recalcular(e, g.id, agora);
}

/** Cada pessoa fica com o que é seu; o que era do casal deixa de aparecer para os dois. */
export function desfazerVinculo(e: Estado) {
  // Desfazer cancela a assinatura dos dois (decisão do produto, 25/12/2026). Com a loja, o cancelamento e a devolução dos dias não usados são pedidos pelo servidor.
  const cancelou = temPlanoPago(e, Date.now() + e.relogio);
  // Os dias grátis valem uma vez por casal: a data de começo fica guardada para o caso de os dois voltarem.
  const comecouAntes = inicioDoGratis(e) ?? e.casal.comecouAntes;
  if (e.casal.ativo) for (const q of ['A', 'B'] as Quem[]) apagarTelasDoCasal(e.percurso[q]);
  e.casal = { ...novoCasal(), desfeito: true, ...(cancelou ? { cancelou } : {}), ...(comecouAntes === undefined ? {} : { comecouAntes }) };
  if (comecouAntes !== undefined) for (const q of ['A', 'B'] as Quem[]) e.pessoas[q].gratisAntes = true;
  for (const q of ['A', 'B'] as Quem[]) delete e.pessoas[q].assinatura;
  for (const q of ['A', 'B'] as Quem[]) {
    e.pessoas[q].lembretes = e.pessoas[q].lembretes.filter((l) => l.origem === 'proprio');
    e.pessoas[q].desejos.forEach((d) => (d.doCasal = false));
    e.pessoas[q].datas?.forEach((d) => (d.doCasal = false));
    e.pessoas[q].abertos = {};
    e.pessoas[q].selos = [];
    delete e.pessoas[q].juntosAbertos;
    delete e.pessoas[q].contagens;
    delete e.pessoas[q].parece;
    delete e.pessoas[q].surpresas;
    delete e.pessoas[q].passinhos;
    delete e.pessoas[q].vistos?.chegada;
  }
}

export function alternarPausa(e: Estado, q: Quem) {
  const p = e.casal.pausas;
  e.casal.pausas = p.includes(q) ? p.filter((x) => x !== q) : [...p, q];
}

export function apagarTudo(e: Estado, q: Quem) {
  esquecerRelato(q);
  // Primeiro o vínculo, com a assinatura ainda no lugar: é assim que o par fica sabendo que ela foi cancelada.
  desfazerVinculo(e);
  // Quem apaga tudo recomeça como outra pessoa, sem nada do que viveu aqui.
  e.pessoas[q] = novaPessoa();
  delete e.casal.comecouAntes;
  e.percurso[q] = { codigo: novoCodigoUso(), eventos: [], toques: [] };
  if (e.contador) e.contador[q] = {};
}

// ---------- Pedidos, frases e lembretes ----------

export function pedir(e: Estado, de: Quem, texto: string, tipo: 'tarefa' | 'lembrete', agora: number, quando?: number, calendario = false, id = novoId()) {
  if (tipo === 'lembrete' && !podeMarcarParaOutro(e)) return;
  e.casal.pedidos.push({ id, de, texto: texto.trim(), em: agora, situacao: 'enviado', tipo, quando, calendario });
}

/** O padrão é cada um marcar só para si. Marcar para o outro exige o aceite dos dois. */
export const podeMarcarParaOutro = (e: Estado) => e.casal.ativo && !suspenso(e) && e.casal.marcarParaOutro.length === 2;

/** Desligar tira do app dos dois tudo o que um marcou para o outro, sem avisar ninguém. */
export function aceitarMarcarParaOutro(e: Estado, q: Quem, aceita: boolean, agora: number) {
  registrarAceite(e, q, 'marcar_para_o_outro', aceita, VERSAO_ACEITE, agora);
  e.casal.marcarParaOutro = [...e.casal.marcarParaOutro.filter((x) => x !== q), ...(aceita ? [q] : [])];
  if (!aceita) tirarMarcadosParaOutro(e);
}

function tirarMarcadosParaOutro(e: Estado) {
  e.casal.pedidos = e.casal.pedidos.filter((x) => x.tipo !== 'lembrete');
  for (const q of ['A', 'B'] as Quem[]) e.pessoas[q].lembretes = e.pessoas[q].lembretes.filter((l) => l.origem !== 'par');
}

/** Quem pediu pode desistir: o pedido e o lembrete saem do app dos dois. */
export function cancelarPedido(e: Estado, q: Quem, id: string) {
  if (!e.casal.pedidos.some((x) => x.id === id && x.de === q)) return;
  e.casal.pedidos = e.casal.pedidos.filter((x) => x.id !== id);
  tirarDoPedido(e, id);
}

function tirarDoPedido(e: Estado, id: string) {
  for (const q of ['A', 'B'] as Quem[]) e.pessoas[q].lembretes = e.pessoas[q].lembretes.filter((l) => l.pedido !== id);
}

/** Até quando vale um combinado. Antes do aceite, é só um pedido. */
export const combinadoAte = (e: Estado, id?: string): number | undefined => {
  const x = e.casal.pedidos.find((y) => y.id === id);
  return x?.situacao === 'aceito' ? x.em + config.combinadoDias * DIA : undefined;
};

/** Notificação e calendário de um combinado. Cada pessoa marca só para si, e o par não vê. Sem nenhum dos dois, o horário sai. */
export function lembrarDoCombinado(e: Estado, q: Quem, id: string, l: Lembrar, agora: number) {
  const p = e.pessoas[q];
  p.lembretes = p.lembretes.filter((x) => x.pedido !== id || x.origem !== 'tarefa');
  const x = e.casal.pedidos.find((y) => y.id === id);
  if (!x || (!l.avisar && !l.calendario)) return;
  p.lembretes.push({ id: novoId(), texto: x.proposta ?? x.texto, quando: quandoLembrar(l, agora), origem: 'tarefa', pedido: id, semanal: l.semanal, calendario: l.calendario, semAviso: !l.avisar || undefined });
  acertarCombinados(e, q);
}
/** Pelo calendário, e não somando horas: no dia em que o relógio muda, a hora escolhida continua a mesma. */
export function quandoLembrar(l: Pick<Lembrar, 'dia' | 'hora'>, agora: number): number {
  const d = new Date(inicioDoDia(agora));
  d.setDate(d.getDate() + l.dia);
  // 18.5 é 18h30.
  d.setHours(Math.floor(l.hora), Math.round((l.hora % 1) * 60));
  return d.getTime();
}

/** Quantos dias de hoje até um instante, pelo calendário. Hoje é 0. */
export const diaDe = (em: number, agora: number) => Math.round((inicioDoDia(em) - inicioDoDia(agora)) / DIA);

/** O horário de um combinado segue o que o casal combinou: o texto aceito, o dia do aceite e o fim. */
function acertarCombinados(e: Estado, q: Quem) {
  const p = e.pessoas[q];
  p.lembretes = p.lembretes.filter((l) => {
    if (l.origem !== 'tarefa') return true;
    const x = e.casal.pedidos.find((y) => y.id === l.pedido);
    if (!x || x.situacao === 'recusado') return false;
    l.texto = x.proposta ?? x.texto;
    if (x.situacao !== 'aceito') return true;
    // O dia escolhido passou antes do aceite: vale o mesmo dia da semana seguinte.
    if (l.quando < x.em) l.quando = semanasAdiante(l.quando, x.em);
    return l.quando <= combinadoAte(e, x.id)!;
  });
}

/** Os próximos horários em que o celular avisa. */
export function horariosDoLembrete(e: Estado, l: Lembrete, agora: number): number[] {
  if (l.feito || l.semAviso) return [];
  const fim = l.origem === 'tarefa' ? (combinadoAte(e, l.pedido) ?? 0) : Infinity;
  const vezes = l.semanal ? Array.from({ length: config.lembretes.semanasMarcadas }, (_, n) => semanasAdiante(l.quando, agora, n)) : [l.quando];
  return vezes.filter((t) => t > agora && t <= fim);
}

export const pedidosAbertos = (e: Estado, agora: number) =>
  e.casal.pedidos.filter((p) => (p.situacao === 'enviado' || p.situacao === 'outra_proposta') && agora - p.em <= config.pedidoDias * DIA);

/**
 * Apaga um item só, sem mexer no resto. O combinado é dos dois, então qualquer um apaga,
 * e o agradecimento vai junto. O resto só sai pela mão de quem escreveu.
 */
export function apagarItem(e: Estado, q: Quem, tipo: 'combinado' | 'frase' | 'sonho' | 'guardado' | 'junto' | 'olhar' | 'data', id: string) {
  const p = e.pessoas[q];
  if (tipo === 'combinado') {
    e.casal.pedidos = e.casal.pedidos.filter((x) => x.id !== id || x.tipo !== 'tarefa' || x.situacao !== 'aceito');
    if (!e.casal.pedidos.some((x) => x.id === id)) tirarDoPedido(e, id);
  }
  else if (tipo === 'frase') e.casal.frases = e.casal.frases.filter((x) => x.id !== id || x.de !== q);
  else if (tipo === 'junto') retirarParte(e, q, id);
  else if (tipo === 'olhar') p.olhares = p.olhares?.filter((x) => x.id !== id);
  else if (tipo === 'data') apagarData(e, q, id);
  else if (tipo === 'sonho') p.desejos = p.desejos.filter((x) => x.id !== id);
  else p.guardados = p.guardados.filter((x) => x.id !== id);
}

/** Quem recebeu responde ao pedido; quem pediu responde à outra proposta. */
export function responderPedido(e: Estado, q: Quem, id: string, r: 'aceito' | 'recusado' | 'outra_proposta', agora: number, proposta?: string) {
  const p = e.casal.pedidos.find((x) => x.id === id);
  if (!p) return;
  const vez = p.situacao === 'outra_proposta' ? p.de : outra(p.de);
  if (q !== vez || !pedidosAbertos(e, agora).includes(p)) return;
  p.situacao = r;
  if (r === 'outra_proposta') {
    p.proposta = proposta?.trim();
    p.em = agora;
  }
  // O combinado nasce no aceite: antes disso é só um pedido, e o prazo e a semana contam daqui.
  if (r === 'aceito') p.em = agora;
  if (r === 'aceito' && p.tipo === 'lembrete' && p.quando) {
    e.pessoas[outra(p.de)].lembretes.push({ id: novoId(), texto: p.proposta ?? p.texto, quando: p.quando, origem: 'par', pedido: p.id, calendario: !!p.calendario });
  }
}

/** "Feito" é privado: só quem recebeu o pedido marca, e só essa pessoa vê. */
export function marcarTarefa(e: Estado, q: Quem, id: string, agora: number) {
  const p = e.casal.pedidos.find((x) => x.id === id);
  if (p?.situacao === 'aceito' && q !== p.de) p.feitaEm = p.feitaEm ? undefined : agora;
}

export function podeLevar(e: Estado, q: Quem, texto: string, g: number, agora: number, id = novoId()) {
  e.casal.frases.push({ id, de: q, texto: texto.trim(), em: agora, grupo: g });
}

export function criarLembrete(e: Estado, q: Quem, texto: string, quando: number, gesto?: Gesto, semanal = false) {
  e.pessoas[q].lembretes.push({ id: novoId(), texto: texto.trim(), quando, origem: 'proprio', gesto, semanal });
}

/** A mesma hora, daqui a n semanas, sempre no futuro. */
export function semanasAdiante(quando: number, agora: number, n = 0): number {
  const d = new Date(quando);
  while (d.getTime() <= agora) d.setDate(d.getDate() + 7);
  d.setDate(d.getDate() + 7 * n);
  return d.getTime();
}

/** "Feito" é privado. O lembrete semanal só passa para a próxima semana: nada é contado. */
export function concluirLembrete(e: Estado, q: Quem, id: string, agora: number) {
  const l = e.pessoas[q].lembretes.find((x) => x.id === id);
  if (!l) return;
  if (l.semanal) l.quando = semanasAdiante(l.quando, Math.max(agora, l.quando));
  else l.feito = true;
}

/** Pedido do par só vai ao calendário com a autorização dele; em suspensão, nenhum vai. */
export const podeIrAoCalendario = (e: Estado, l: Lembrete) => !suspenso(e) && (l.origem !== 'par' || !!l.calendario);

/** O horário de um pedido só aparece depois do aceite. */
export const lembretesVisiveis = (e: Estado, q: Quem) =>
  e.pessoas[q].lembretes.filter((l) => l.origem === 'proprio' || l.origem === 'plano' || (!suspenso(e) && (l.origem !== 'tarefa' || combinadoAte(e, l.pedido) !== undefined)));

// ---------- Conversa a três ----------

export function convidarTrio(e: Estado, q: Quem, g: number, agora: number, credito = false) {
  e.casal.trio = { grupo: g, convidou: q, em: agora, aceito: false, passo: 0, falas: [], credito: credito || undefined };
}

/** A conversa a três usa IA só com o aceite dos dois. Sem ele, valem as perguntas prontas, que não entram em conta nenhuma. */
export function aceitarTrio(e: Estado, q: Quem, agora: number, id = novoId()): boolean {
  const t = trioAtual(e, agora);
  if (!t || t.aceito || t.convidou === q) return false;
  if (e.pessoas.A.permissoes.ia && e.pessoas.B.permissoes.ia) {
    // Sem conversa disponível, a dos dois acontece com as perguntas prontas.
    if (comecarConversa(e, t.convidou, 'aTres', id, agora, t.credito) === 'ok') t.conversa = id;
  }
  t.aceito = true;
  t.em = agora;
  e.casal.conversasATres = (e.casal.conversasATres ?? 0) + 1;
  return true;
}

/** Qualquer um encerra, sem explicar. */
export function encerrarTrio(e: Estado, q: Quem, agora: number, por: 'pessoa' | 'completa' = 'pessoa') {
  const t = e.casal.trio;
  if (!t) return;
  if (t.conversa) encerrarConversa(e, q, 'aTres', t.conversa, por, agora);
  e.casal.trio = undefined;
}

/** Tela de contatos igual para os dois. A conta registra só que o app encerrou. */
export function pararTrio(e: Estado, q: Quem, agora: number) {
  const t = e.casal.trio;
  if (!t?.aceito || t.fim) return;
  Object.assign(t, { fim: agora, contatos: true, falas: [], pergunta: undefined });
  if (t.conversa) encerrarConversa(e, q, 'aTres', t.conversa, 'app', agora);
}

export const passoDoTrio = (e: Estado, t: NonNullable<Estado['casal']['trio']>) => {
  const passo = roteiro(t, { A: e.pessoas.A.apelido, B: e.pessoas.B.apelido }, grupo(t.grupo).nome)[t.passo];
  return t.pergunta?.passo === t.passo ? { ...passo, pergunta: t.pergunta.texto } : passo;
};

export function trioAtual(e: Estado, agora: number) {
  const t = e.casal.trio;
  if (!t || (t.fim && !t.contatos) || (suspenso(e) && !t.contatos)) return undefined;
  const limite = t.aceito ? config.trio.retomarDias * DIA : config.trio.conviteHoras * 3_600_000;
  return agora - t.em > limite ? undefined : t;
}

export function falarNoTrio(e: Estado, q: Quem, texto: string, agora: number, id = novoId()): 'ok' | 'pausa' | 'contatos' | 'fora_da_vez' {
  const t = e.casal.trio;
  if (!t?.aceito || t.fim || (t.pausaAte && agora < t.pausaAte)) return 'fora_da_vez';
  const passo = passoDoTrio(e, t);
  if (passo.vez !== q && passo.tipo !== 'combinado') return 'fora_da_vez';
  const s = lerSinais(texto);
  if (s.violencia || s.vida) {
    pararTrio(e, q, agora);
    anotarRelato(q, agora);
    if (s.violencia) e.pessoas[q].checagemPendente = true;
    return 'contatos';
  }
  if (s.ofensa) {
    t.pausaAte = agora + config.trio.pausaMinutos * 60_000;
    return 'pausa';
  }
  t.pausaAte = undefined;
  t.falas.push({ quem: 'app', texto: passo.pergunta, em: agora }, { quem: q, texto: texto.trim(), em: agora });
  if (passo.tipo === 'combinado') {
    pedir(e, q, texto, 'tarefa', agora, undefined, false, id);
    t.fim = agora;
    if (t.conversa) encerrarConversa(e, q, 'aTres', t.conversa, 'completa', agora);
  } else t.passo++;
  return 'ok';
}

// ---------- Momentos ----------

/** Sol e nuvem só são guardados com a permissão própria. */
export function marcarMomento(e: Estado, q: Quem, valor: Momento['valor'], origem: Momento['origem'], agora: number) {
  if (!e.pessoas[q].permissoes.momentos) return;
  e.pessoas[q].momentos.push({ em: agora, valor, origem });
}

/**
 * Junta ao mapa os toques do widget. Sem aceite, nada entra. Um segundo toque logo depois corrige o primeiro,
 * e ler o mesmo toque duas vezes não o repete.
 */
export function guardarToquesDoWidget(e: Estado, q: Quem, toques: ToqueDoWidget[], agora: number) {
  const p = e.pessoas[q];
  if (!p.permissoes.momentos) return;
  for (const t of [...toques].sort((a, b) => a.em - b.em)) {
    if (t.em > agora) continue;
    const meus = p.momentos.filter((m) => m.origem === 'widget');
    if (meus.some((m) => m.em === t.em)) continue;
    const anterior = meus.find((m) => t.em > m.em && t.em - m.em <= config.avisos.widgetCorrigeSegundos * 1000);
    if (anterior) anterior.valor = t.valor;
    else p.momentos.push({ em: t.em, valor: t.valor, origem: 'widget' });
  }
  p.momentos.sort((a, b) => a.em - b.em);
}

/** Resposta a uma notificação: guarda também o primeiro envio, o motivo do horário e se foi adiada. */
export function responderAviso(e: Estado, q: Quem, enviadoEm: number, valor: RespostaAviso, agora: number) {
  const p = e.pessoas[q];
  if (!p.permissoes.momentos) return;
  const item = p.agenda.find((a) => a.em === enviadoEm);
  const fechada = p.momentos.find((m) => m.valor === 'sem_resposta' && m.em === enviadoEm);
  const de = item ?? (fechada && { ...fechada, porque: fechada.porque ?? 'sorteio', adiadaDe: fechada.adiada ? fechada.enviadoEm : undefined });
  if (!de) return;
  p.agenda = p.agenda.filter((a) => a !== item);
  p.momentos = p.momentos.filter((m) => m !== fechada);
  if (valor === 'adiar') {
    // Adia uma vez só. A volta não conta no limite do dia nem segue o intervalo mínimo.
    if (!de.adiadaDe) p.agenda.push({ em: agora + config.avisos.adiarMinutos * 60_000, tipo: 'momento', porque: de.porque, momento: de.momento, adiadaDe: enviadoEm });
    return;
  }
  p.momentos.push({ em: agora, valor, origem: 'notificacao', enviadoEm: de.adiadaDe ?? enviadoEm, porque: de.porque, momento: de.momento, adiada: !!de.adiadaDe || undefined });
}

/** Retira a permissão de sol e nuvem e apaga o mapa. As outras notificações continuam. */
export function retirarMomentos(e: Estado, q: Quem, agora: number) {
  mudarPermissao(e, q, 'momentos', false, agora);
  // Quem retirou já decidiu: a caixa do começo não volta a oferecer.
  e.pessoas[q].configurou ??= agora;
  e.pessoas[q].momentos = [];
  delete e.pessoas[q].ano;
  atualizarAgenda(e, q, agora);
}

/** Dados salvos por uma versão anterior recebem os campos novos. */
export function completar(e: Estado) {
  e.casal.conectou ??= { ...e.casal.confirmou };
  // Um campo que ainda não existia quando a pessoa guardou: sem ele, a tela que o usa daria erro toda vez que o app abrisse.
  const inicio = estadoInicial();
  e.casal = { ...inicio.casal, ...e.casal };
  for (const q of ['A', 'B'] as Quem[]) e.pessoas[q] = { ...inicio.pessoas[q], ...e.pessoas[q] };
  e.casal.juntos ??= [];
  if (e.casal.convite) e.casal.convite.de ??= e.casal.confirmou.B && !e.casal.confirmou.A ? 'B' : 'A';
  if (e.casal.marcarParaOutro.length < 2) tirarMarcadosParaOutro(e);
  for (const q of ['A', 'B'] as Quem[]) {
    const nova = novaPessoa();
    const p = e.pessoas[q];
    p.permissoes = { ...nova.permissoes, ...p.permissoes };
    // Quem aceitou quando a IA recebia menos precisa ler e aceitar de novo.
    if (p.iaVersao !== VERSAO_IA) p.permissoes.ia = false;
    p.ordemPerguntas ??= sortearOrdem();
    // O pedido antigo, de antes do código por e-mail, não tem como seguir.
    if (p.copia && !p.copia.situacao) delete p.copia;
    p.avisos = { ...nova.avisos, ...p.avisos };
    p.avisos.rotina = ajustarRotina(p.avisos.rotina, p.avisos.porDia);
    for (const m of p.momentos) if ((m.valor as string) === 'agora_nao') m.valor = 'pulou';
  }
  // Medições de antes de existirem só quatro posições: o lado sai das respostas guardadas.
  for (const h of e.casal.historico) {
    if (h.nivel !== 'afastando' || h.lado) continue;
    const [a, b] = (['A', 'B'] as Quem[]).map((q) => e.pessoas[q].grupos[h.grupo]?.rodadas.filter((r) => r.fim && r.fim <= h.em).at(-1));
    if (a && b) h.lado = ladoDoMeio(pontos(a), pontos(b));
  }
}

/** A escolha da pessoa fica guardada mesmo quando o celular não libera as notificações. */
export function guardarRotina(e: Estado, q: Quem, porDia: number, rotina: Pessoa['avisos']['rotina'], ligar: boolean, agora: number) {
  const a = e.pessoas[q].avisos;
  a.porDia = porDia;
  a.rotina = ajustarRotina(rotina, porDia).map((m) => ({ ...m, nome: m.nome.trim() || rotinaPadrao().find((r) => r.id === m.id)!.nome }));
  if (ligar && !a.ligados) Object.assign(a, { ligados: true, desde: agora, conferido: agora });
  atualizarAgenda(e, q, agora);
}

/** Fecha as notificações que passaram sem resposta e marca os próximos dias. */
export function atualizarAgenda(e: Estado, q: Quem, agora: number, dias = 7) {
  const p = e.pessoas[q];
  for (const l of p.lembretes) if (l.semanal && agora - l.quando > DIA) l.quando = semanasAdiante(l.quando, agora);
  acertarCombinados(e, q);
  for (const a of p.agenda) {
    if (a.em < agora && a.tipo === 'momento') p.momentos.push({ em: a.em, valor: 'sem_resposta', origem: 'notificacao', enviadoEm: a.adiadaDe ?? a.em, porque: a.porque, momento: a.momento, adiada: !!a.adiadaDe || undefined });
  }
  if (p.plano) {
    for (const a of p.agenda.filter((x) => x.tipo === 'plano' && x.em < agora)) p.plano.semResposta = agora - a.em > DIA ? p.plano.semResposta + 1 : 0;
  }
  const hoje = inicioDoDia(agora);
  // O que já saiu hoje conta no limite do dia, mesmo depois de respondido.
  const adiadas = p.agenda.filter((a) => a.adiadaDe && a.em >= agora);
  const jaHoje = [...p.momentos.map((m) => m.enviadoEm), ...adiadas.map((a) => a.adiadaDe)].filter((t): t is number => !!t && t >= hoje);
  p.agenda = [];
  if (!p.avisos.ligados || !p.logada || p.saiu) return;
  if (p.permissoes.momentos) p.agenda.push(...adiadas);
  const desde = p.avisos.desde ?? agora;
  const temPergunta = GRUPOS.some((g) => rodadaAberta(p.grupos[g.id]));
  const lembretes = lembretesVisiveis(e, q);
  const perguntas: Record<number, number> = {};
  // Tudo é marcado de uma vez no aparelho. Por isso, o que ainda não saiu conta como sem resposta:
  // quem não volta recebe cada vez menos avisos, e quem responde refaz a agenda.
  const supostos: Momento[] = [];
  const plano = planoGratis(e, q, agora);
  const agendadas = new Set<string>();
  const horas = p.avisos.rotina.map((r) => r.hora);
  let vagasPlano = p.plano ? config.plano.semRespostaPara - p.plano.semResposta : 0;
  for (let i = 0; i < dias; i++) {
    const d = new Date(hoje);
    d.setDate(d.getDate() + i);
    const dia = d.getTime();
    const semana = inicioDaSemana(dia);
    const ocupados = [...lembretes.filter((l) => !l.feito && !l.semAviso).map((l) => l.quando), ...(i === 0 ? jaHoje : [])]
      .filter((t) => inicioDoDia(t) === dia)
      .map((t) => (t - dia) / 3_600_000);
    const novo = previsaoDoDia(e, q, dia, agora);
    if (novo && ocupados.length < p.avisos.porDia) {
      if (novo.em > agora) p.agenda.push({ em: novo.em, tipo: 'previsao', porque: 'sorteio', g: novo.g });
      ocupados.push(config.previsao.hora);
    }
    const uniao = uniaoDoDia(e, q, dia, agora);
    if (uniao && uniao > agora && ocupados.length < p.avisos.porDia) {
      p.agenda.push({ em: uniao, tipo: 'uniao', porque: 'sorteio' });
      ocupados.push(config.previsao.hora);
    }
    const etapa = plano?.etapas.find((x) => !x.feita && x.em >= hoje && x.em <= dia && !agendadas.has(x.id)); // dia cheio: sai no seguinte
    const horaPlano = Math.min(Math.max(config.plano.hora, Math.min(...horas)), Math.max(...horas));
    if (etapa && vagasPlano > 0 && dia + horaPlano * 3_600_000 > agora && ocupados.length < p.avisos.porDia) {
      p.agenda.push({ em: dia + horaPlano * 3_600_000, tipo: 'plano', porque: 'sorteio' });
      ocupados.push(horaPlano);
      agendadas.add(etapa.id);
      vagasPlano--;
    }
    const junto = avisoDoDia(e, q, dia);
    if (junto && ocupados.length < p.avisos.porDia) {
      if (dia + junto.hora * 3_600_000 > agora) p.agenda.push({ em: dia + junto.hora * 3_600_000, tipo: 'junto', porque: 'sorteio', junto: junto.junto, vez: junto.vez });
      ocupados.push(junto.hora);
    }
    const doDia = planejarDia({
      base: `${q}-${p.avisos.desde}`,
      diasDesdeInicio: Math.max(0, Math.round((dia - inicioDoDia(desde)) / DIA)),
      porDia: p.permissoes.momentos ? p.avisos.porDia : 0,
      rotina: p.avisos.rotina,
      desde: p.avisos.conferido,
      ocupados,
      momentos: [...p.momentos, ...supostos],
      temPergunta,
      perguntasNaSemana: perguntas[semana] ?? 0,
    });
    for (const a of doDia.avisos) {
      const em = dia + a.hora * 3_600_000;
      if (em <= agora) continue;
      if (a.tipo === 'momento' && seguidasSemResposta([...p.momentos, ...supostos], p.avisos.conferido) >= config.avisos.semRespostaPausa) break;
      if (a.tipo === 'pergunta') perguntas[semana] = (perguntas[semana] ?? 0) + 1;
      p.agenda.push({ em, tipo: a.tipo, porque: a.porque, momento: a.momento });
      if (a.tipo === 'momento') supostos.push({ em, valor: 'sem_resposta', origem: 'notificacao', momento: a.momento });
    }
  }
}

/** Várias nuvens seguidas levam a um convite privado para conversar. O par não é avisado. */
export function muitasNuvens(p: Pessoa): { n: number; de: number; ate: number } | null {
  const l = p.momentos.filter((m) => m.valor === 'sol' || m.valor === 'nuvem');
  const seguidas = l.slice(l.findLastIndex((m) => m.valor === 'sol') + 1);
  return seguidas.length >= 4 ? { n: seguidas.length, de: seguidas[0].em, ate: seguidas.at(-1)!.em } : null;
}

// ---------- Limpeza por prazo ----------

export function limparVencidos(e: Estado, agora: number) {
  limparPercurso(e, agora);
  for (const q of ['A', 'B'] as Quem[]) {
    const p = e.pessoas[q];
    for (const g of Object.keys(p.conversas)) if (agora - p.conversas[+g].em > config.retencao.conversaDias * DIA) delete p.conversas[+g];
    for (const g of Object.keys(p.grupos)) for (const r of p.grupos[+g].rodadas) {
      esquecerRitmo(+g, r);
      if (!r.fim && agora - r.inicio > config.retencao.ritmoAbertoDias * DIA) apagarRitmo(r); // tema deixado pela metade
    }
    p.lembretes = p.lembretes.filter((l) => l.semanal || agora - l.quando <= config.retencao.lembreteDias * DIA);
    if (p.contestando && agora - p.contestando.em > config.retencao.conversaDias * DIA) delete p.contestando;
    // A senha do arquivo não fica no celular para sempre.
    if (p.copia && !copiaVale(p.copia, agora)) delete p.copia;
    p.conferencias = p.conferencias?.filter((x) => agora - x.em <= config.retencao.conversaDias * DIA);
    resumirDias(p, agora);
    if (p.rascunhos) for (const k of Object.keys(p.rascunhos)) if (agora - p.rascunhos[k].em > config.retencao.rascunhoDias * DIA) delete p.rascunhos[k];
  }
  limparJuntos(e, agora);
  limparCasamento(e, agora);
  // Combinado aceito faz parte da história do casal; o resto sai depois do prazo.
  e.casal.pedidos = e.casal.pedidos.filter((x) => (x.tipo === 'tarefa' && x.situacao === 'aceito') || agora - (x.quando ?? x.em) <= config.retencao.lembreteDias * DIA);
  const recente = (c: { em: number }) => agora - c.em <= 62 * DIA; // o suficiente para o mês do plano
  for (const q of ['A', 'B'] as Quem[]) {
    const p = e.pessoas[q];
    p.uso = p.uso?.filter(recente);
    if (p.creditos) p.creditos.usos = p.creditos.usos.filter(recente);
  }
  e.casal.conversas = e.casal.conversas?.filter(recente);
  const t = e.casal.trio;
  if (t && agora - t.em > config.retencao.conversaDias * DIA) e.casal.trio = undefined;
}

// ---------- Exemplos da prévia ----------

/** Na prévia as duas pessoas estão no mesmo aparelho: se as duas já entraram, não há a quem convidar. */
export function juntarNaPrevia(e: Estado, agora: number) {
  const c = e.casal;
  if (!e.pessoas.A.entrou || !e.pessoas.B.entrou || c.desfeito || c.recusado || c.conectou.A || c.conectou.B || (c.convite && conviteValido(e, c.convite.codigo, agora))) return;
  c.conectou = { A: true, B: true };
}

export type Perfil = 'alinhados' | 'alinhando' | 'desalinhando' | 'desalinhados' | 'fronteira';

/** Respostas inventadas para experimentar o app. Só existe na prévia. */
export function preencherExemplo(e: Estado, q: Quem, g: number, perfil: Perfil, agora: number, par?: [sente: Cena, faz: Cena]) {
  const r = sorteador(semente(`${q}${g}${perfil}${agora}`));
  const base: Record<Perfil, Record<Quem, number[]>> = {
    alinhados: { A: [3, 3, 3, 2], B: [3, 3, 2, 3] },
    alinhando: { A: [2, 2, 2, 1], B: [2, 1, 2, 2] },
    desalinhando: { A: [2, 1, 2, 1], B: [1, 2, 1, 2] },
    desalinhados: { A: [3, 3, 2, 3], B: [0, 1, 0, 1] },
    fronteira: { A: [2, 2, 2, 3], B: [2, 2, 2, 2] },
  };
  abrirRodada(e, q, g, agora);
  grupo(g).perguntas.forEach((p, i) => {
    let cena = par ? par[p.mede === 'sentimento' ? 0 : 1] : (base[perfil][q][i % 4] as Cena);
    // A pergunta de segurança sobe a nota do tema; duas respostas menores mantêm o perfil pedido.
    if (perfil === 'desalinhando' && !par && i < 2 && grupo(g).perguntas.some((x) => x.seguranca)) cena = 1;
    if (p.seguranca) cena = 3;
    responder(e, q, g, p.id, { cena, tipo: 'cena', posicao: Math.floor(r() * 4), ms: 9000 }, agora);
  });
  concluirRodada(e, q, g, agora);
}

export function casalDeExemplo(agora: number): Estado {
  const e = estadoInicial();
  const t0 = agora - 16 * DIA;
  (['A', 'B'] as Quem[]).forEach((q) => {
    entrar(e, q, { estatisticas: false, percurso: false }, t0);
    e.pessoas[q].logada = true;
    e.pessoas[q].apelido = q === 'A' ? 'Lua' : 'Teo';
    salvarChecagem(e, q, [], t0);
  });
  criarConvite(e, 'A', t0);
  confirmarVinculo(e, 'A', t0);
  confirmarVinculo(e, 'B', t0);
  const perfis: [number, Perfil][] = [[1, 'alinhados'], [2, 'desalinhando'], [11, 'desalinhados'], [13, 'fronteira']];
  // Os quatro temas do grátis, dois de cada um.
  e.pessoas.A.escolhidos = { temas: [1, 2], em: t0 };
  e.pessoas.B.escolhidos = { temas: [11, 13], em: t0 };
  // Sentir e fazer diferentes em alguns temas, sem mudar o nível do casal.
  const sentirFazer: Record<number, [Cena, Cena]> = { 2: [2, 1], 11: [3, 2] };
  perfis.forEach(([g, perfil], i) => (['A', 'B'] as Quem[]).forEach((q) => preencherExemplo(e, q, g, perfil, t0 + i * DIA, q === 'A' ? sentirFazer[g] : undefined)));
  (['A', 'B'] as Quem[]).forEach((q) => preencherExemplo(e, q, 2, 'alinhados', agora - 2 * DIA));
  // O exemplo fica dentro dos dias grátis, para mostrar o que vem neles.
  e.casal.comecou = agora - 5 * DIA;
  guardarRelatorio(e, agora - 5 * DIA);
  pedir(e, 'A', 'Cuidar da louça antes de dormir, de segunda a quinta', 'tarefa', agora - 5 * DIA);
  pedir(e, 'B', 'Uma hora sem telas no sábado', 'tarefa', agora - 4 * DIA);
  e.casal.pedidos.forEach((p) => (p.situacao = 'aceito'));
  e.casal.pedidos[1].feitaEm = agora - DIA;
  pedir(e, 'B', 'Olhar as contas comigo no domingo', 'tarefa', agora - DIA);
  podeLevar(e, 'A', 'Eu me canso de ser quem lembra de tudo.', 11, agora - 3 * DIA);
  e.pessoas.A.guardados.push({ id: novoId(), texto: 'Gostei de quando rimos da receita que deu errado.', em: agora - 12 * DIA });
  (['A', 'B'] as Quem[]).forEach((q) => {
    const p = e.pessoas[q];
    marcarVisto(p, 'chegada', 0);
    p.selos = combinados(e).map((x) => x.id);
    // O tema 2 fica com o retrato novo por abrir.
    for (const [g, n] of Object.entries(e.casal.niveis)) if (+g !== 2) abrirRetrato(p, +g, n.em);
  });
  e.pessoas.A.desejos.push({ id: novoId(), texto: 'Morar perto do mar', em: agora - 16 * DIA, situacao: 'aberto', doCasal: false });
  e.pessoas.A.avisos.ligados = true;
  e.pessoas.A.permissoes.momentos = e.pessoas.A.horarios = e.pessoas.A.quadroDoAno = e.pessoas.A.diaNoEscrito = true;
  const marcas: [number, number, Momento['valor']][] = [
    [13, 9, 'sol'], [12, 20, 'nuvem'], [11, 14, 'sol'], [10, 20, 'nuvem'], [9, 10, 'sol'], [8, 15, 'pulou'],
    [6, 20, 'nuvem'], [5, 9, 'sol'], [4, 13, 'sol'], [3, 20, 'nuvem'], [2, 10, 'sem_resposta'], [1, 19, 'sol'],
  ];
  marcas.forEach(([d, h, valor]) => {
    const em = inicioDoDia(agora - d * DIA) + h * 3_600_000 + 12 * 60_000;
    e.pessoas.A.momentos.push({ em, valor, origem: 'notificacao', enviadoEm: em - 12 * 60_000, porque: 'sorteio' });
  });
  juntosDeExemplo(e, agora);
  return e;
}
