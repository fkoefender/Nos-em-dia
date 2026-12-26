import { suspenso } from './casal';
import { config } from './config';
import { inicioDaSemana } from './momentos';
import { DIA, emRisco } from './seguranca';
import { type Estado, type EventoUso, type Percurso, type Quem, type RegistroToque, type TipoToque, type UltimaTela } from './tipos';

export const VERSAO_APP = '0.1.0';

const NUNCA = ['Checagem', 'Contatos', 'Entrada', 'Permissoes'];
const DO_CASAL = ['Inicio', 'Relatorio', 'Historia', 'Guardado', 'Grupo', 'Trio', 'Contestar', 'Combinados', 'Juntos', 'Cartao', 'Quem', 'Dias', 'Bodas', 'Retrospectiva', 'RelatorioEmTelas'];
const DA_PESSOA = ['Voce', 'Protecao', 'Escolher', 'Perguntas', 'Resumo', 'Login', 'Convite', 'Planos', 'Creditos', 'Conectar', 'Separada', 'Respostas', 'Momentos', 'Lembretes', 'Bom', 'Balanco', 'Ativar', 'Configurar', 'Grade', 'Olhar', 'Sonhos', 'Datas', 'MinhasMudancas', 'Ajustes', 'Preenchi', 'SolNuvem'];
/** Etapas cujo evento conta algo do casal: seguem a mesma regra das telas do casal. */
const ETAPAS_DO_CASAL = ['relatorio'];
const EVENTOS = ['entrada/aceite_concluido', 'grupo_1/inicio', 'grupo_1/fim', 'grupos/inicio', 'grupos/fim', 'conversa/perguntas_revistas', 'login/criado', 'convite/enviado', 'convite/entrou', 'plano/visto', 'plano/assinou', 'plano/recusou', 'relatorio/primeiro', 'relatorio/segundo'];
const TIPOS: TipoToque[] = ['botao', 'escolha', 'link', 'voltar', 'aba'];
const ABAS: Record<string, string> = { inicio: 'Inicio', relatorio: 'Relatorio', historia: 'Historia', voce: 'Voce' };
/** As quatro abas são uma rota só, mas cada uma entra no registro com o próprio nome. */
export const nomeDaTela = (rota?: { name: string; params?: object }) =>
  !rota ? 'Entrada' : rota.name === 'Casa' ? ABAS[(rota.params as { aba?: string } | undefined)?.aba ?? 'inicio'] : rota.name;

/** Com o par, vale a suspensão do casal. Sem o par, o cuidado é o mesmo com quem respondeu que corre risco: o caminho dela no app muda, e o registro contaria. */
export const foraDoAr = (e: Estado, q: Quem) => (e.casal.ativo ? suspenso(e) : emRisco(e.pessoas[q]) || e.pessoas[q].checagemPendente);

/**
 * Todo toque é registrado, menos onde o registro exporia alguém: segurança, contatos de ajuda,
 * resultado fora do ar e perguntas ligadas à segurança. Telas do casal exigem a permissão dos dois.
 * Com servidor, o aparelho não sabe se o par aceitou, e nunca fica sabendo: manda o que é da própria pessoa
 * e o servidor descarta ao chegar.
 */
export function podeRegistrar(e: Estado, q: Quem, tela: string, sigilosa = false, semSaberDoPar = !!config.servidor): boolean {
  if (!e.pessoas[q].permissoes.percurso || sigilosa || NUNCA.includes(tela)) return false;
  if (foraDoAr(e, q)) return false;
  if (!e.casal.ativo) return true;
  return !DO_CASAL.includes(tela) || semSaberDoPar || (e.pessoas.A.permissoes.percurso && e.pessoas.B.permissoes.percurso);
}

/**
 * Com o resultado fora do ar, a semana inteira sai do registro. Parar só em algumas telas deixaria uma falta que conta
 * o que aconteceu; sem nada, é igual a uma semana sem usar o app.
 */
export function apagarSemanaSuspensa(e: Estado, q: Quem, agora: number): boolean {
  if (!foraDoAr(e, q)) return false;
  const p = e.percurso[q];
  const semana = inicioDaSemana(agora);
  if (pedeAoServidor(e, q)) Object.assign(p, { apagar: semana, apagouSemana: true });
  apagarSemana(p, semana);
  return true;
}
function apagarSemana(p: Percurso, semana: number) {
  p.toques = p.toques.filter((x) => x.semana !== semana);
  p.eventos = p.eventos.filter((x) => x.semana !== semana);
  delete p.ultimaMinha;
  if (p.ultima?.semana === semana) voltarUltima(p);
}
/** Toques sem nenhuma última tela só aconteceriam com quem teve algo apagado. Vale a tela do último toque que sobrou. */
function voltarUltima(p: Percurso) {
  const t = p.toques.at(-1);
  if (t) p.ultima = { tela: t.tela, semana: t.semana, versao: t.versao };
  else delete p.ultima;
}
/** Com o par, o servidor já sabe que o resultado saiu do ar. Sem o par, o aparelho pede uma vez que ele apague a semana, sem dizer por quê. */
const pedeAoServidor = (e: Estado, q: Quem) => !!config.servidor && !e.casal.ativo && e.pessoas[q].permissoes.percurso && !e.percurso[q].apagouSemana;

/** Há algo desta semana para apagar? Evita gravar de novo a cada toque. */
export const semanaParaApagar = (e: Estado, q: Quem, agora: number) =>
  foraDoAr(e, q) && (pedeAoServidor(e, q) || [...e.percurso[q].toques, ...e.percurso[q].eventos, e.percurso[q].ultima].some((x) => x?.semana === inicioDaSemana(agora)));
/** Roda a cada mudança: a semana some na hora, e não na próxima ação de cada um. */
export function apagarSuspensos(e: Estado, agora: number) {
  for (const q of ['A', 'B'] as Quem[]) if (semanaParaApagar(e, q, agora)) apagarSemanaSuspensa(e, q, agora);
}

/** Guarda só tela, tipo de botão, ordem, segundos na tela, semana e versão. Nunca o que foi escolhido. */
export function registrarToque(e: Estado, q: Quem, t: { tela: string; tipo: TipoToque; segundos: number; sigilosa?: boolean }, agora: number): boolean {
  if (apagarSemanaSuspensa(e, q, agora)) return false;
  if (!podeRegistrar(e, q, t.tela, t.sigilosa)) return false;
  delete e.percurso[q].apagouSemana;
  const lista = e.percurso[q].toques;
  lista.push({ tela: t.tela, tipo: t.tipo, ordem: (lista.at(-1)?.ordem ?? 0) + 1, segundos: Math.max(0, Math.round(t.segundos)), semana: inicioDaSemana(agora), versao: VERSAO_APP });
  return true;
}

/** Onde a pessoa está: quem abre uma tela e sai sem tocar também precisa aparecer. Tela sem registro não troca o valor nem deixa marca. */
export function abrirTela(e: Estado, q: Quem, tela: string, agora: number): boolean {
  if (apagarSemanaSuspensa(e, q, agora) || !podeRegistrar(e, q, tela)) return false;
  const p = e.percurso[q];
  const nova = { tela, semana: inicioDaSemana(agora), versao: VERSAO_APP };
  if (config.servidor && !DO_CASAL.includes(tela)) p.ultimaMinha = nova;
  p.ultima = nova;
  delete p.apagouSemana;
  return true;
}
/** Já é esta a última tela? Evita gravar de novo. */
export const mesmaTela = (e: Estado, q: Quem, tela: string, agora: number) => e.percurso[q].ultima?.tela === tela && e.percurso[q].ultima.semana === inicioDaSemana(agora) && e.percurso[q].ultima.versao === VERSAO_APP;

/** Quando um dos dois retira a permissão, ou o vínculo acaba, o que havia das telas do casal some. A ordem é refeita para não mostrar a falta. */
export function apagarTelasDoCasal(p: Percurso) {
  p.toques = p.toques.filter((x) => !DO_CASAL.includes(x.tela)).map((x, i) => ({ ...x, ordem: i + 1 }));
  p.eventos = p.eventos.filter((x) => !ETAPAS_DO_CASAL.includes(x.etapa));
  if (p.ultima && DO_CASAL.includes(p.ultima.tela)) voltarUltima(p);
}

// ---------- Do aparelho para o servidor ----------

export type EnvioPercurso = { toques: RegistroToque[]; eventos: EventoUso[]; /** Da mais antiga para a mais nova. */ telas: UltimaTela[]; /** Uma semana que deve sair inteira do servidor. */ apagar?: number };
export const POR_ENVIO = 500;

export const temPercurso = (p: Percurso) => p.toques.length > 0 || p.eventos.length > 0 || !!p.ultima || !!p.apagar;

/** O que sai do aparelho sai de vez: o registro fica vazio, sem esperar os 30 dias. */
export function tirarPercurso(p: Percurso): EnvioPercurso {
  const { ultima, ultimaMinha, apagar } = p;
  delete p.apagar;
  delete p.ultima;
  delete p.ultimaMinha;
  return { toques: p.toques.splice(0, POR_ENVIO), eventos: p.eventos.splice(0, POR_ENVIO), telas: [ultimaMinha, ultima].filter((x, i, t): x is UltimaTela => !!x && x.tela !== t[i + 1]?.tela), ...(apagar ? { apagar } : {}) };
}

/**
 * Chegada ao servidor. O que não pode ser guardado é descartado aqui, antes de qualquer gravação, e ninguém fica sabendo:
 * a resposta é a mesma. A ordem é refeita, para o que foi descartado não aparecer como um buraco.
 */
export function receberPercurso(e: Estado, q: Quem, bruto: Partial<Record<keyof EnvioPercurso, unknown>>, agora: number) {
  const p = e.percurso[q];
  /** Aqui os dois aceites são conhecidos, e valem sempre. */
  const pode = (tela: string) => podeRegistrar(e, q, tela, false, false);
  const lista = (x: unknown) => (Array.isArray(x) ? x.slice(0, POR_ENVIO).filter((y) => y && typeof y === 'object') : []) as Record<string, unknown>[];
  /** O começo da semana depende do fuso do aparelho. O meio dela cai na mesma semana em qualquer fuso. */
  const semanaDe = (x: unknown) => {
    const s = typeof x === 'number' && Number.isFinite(x) ? inicioDaSemana(x + 3 * DIA) : NaN;
    return s <= agora && s >= agora - config.retencao.percursoDias * DIA ? s : undefined;
  };
  const versao = (x: unknown) => (typeof x === 'string' && /^[\w.-]{1,20}$/.test(x) ? x : '');
  const conhecida = (x: unknown): x is string => typeof x === 'string' && (DO_CASAL.includes(x) || DA_PESSOA.includes(x));
  const sai = semanaDe(bruto.apagar);
  if (sai) apagarSemana(p, sai);
  for (const x of lista(bruto.toques)) {
    const semana = semanaDe(x.semana);
    const tipo = TIPOS.find((t) => t === x.tipo);
    if (!semana || !tipo || !conhecida(x.tela) || typeof x.segundos !== 'number' || !(x.segundos >= 0) || !pode(x.tela)) continue;
    p.toques.push({ tela: x.tela, tipo, ordem: (p.toques.at(-1)?.ordem ?? 0) + 1, segundos: Math.min(86_400, Math.round(x.segundos)), semana, versao: versao(x.versao) });
  }
  for (const x of lista(bruto.eventos)) {
    const semana = semanaDe(x.semana);
    const [etapa, evento] = [String(x.etapa), String(x.evento)];
    if (!semana || !EVENTOS.includes(`${etapa}/${evento}`) || !pode(ETAPAS_DO_CASAL.includes(etapa) ? 'Relatorio' : 'Voce')) continue;
    p.eventos.push({ etapa, evento, semana });
  }
  for (const x of lista(bruto.telas)) {
    const semana = semanaDe(x.semana);
    if (semana && conhecida(x.tela) && pode(x.tela)) p.ultima = { tela: x.tela, semana, versao: versao(x.versao) };
  }
}

/** Um evento que conta uma vez por pessoa. Com `tela` do casal, só entra com o aceite dos dois. */
export function umaVez(e: Estado, q: Quem, etapa: string, evento: string, agora: number, tela = 'Voce') {
  const p = e.percurso[q];
  const marco = `${etapa}/${evento}`;
  if (p.marcos?.includes(marco) || !podeRegistrar(e, q, tela)) return;
  p.eventos.push({ etapa, evento, semana: inicioDaSemana(agora) });
  (p.marcos ??= []).push(marco);
}

/** Só a semana é guardada, então o corte usa o fim dela para nunca passar de 30 dias. */
export function limparPercurso(e: Estado, agora: number) {
  const vale = (x: { semana: number }) => agora - x.semana <= (config.retencao.percursoDias - 1) * DIA;
  for (const q of ['A', 'B'] as Quem[]) {
    e.percurso[q].toques = e.percurso[q].toques.filter(vale);
    e.percurso[q].eventos = e.percurso[q].eventos.filter(vale);
    const p = e.percurso[q];
    if (p.ultima && !vale(p.ultima)) delete p.ultima;
    if (p.ultimaMinha && !vale(p.ultimaMinha)) delete p.ultimaMinha;
    apagarSemanaSuspensa(e, q, agora);
  }
}
