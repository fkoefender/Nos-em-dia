import * as A from '../core/acoes';
import { suspenso } from '../core/casal';
import { COMANDOS, ehComando, rodar } from '../core/comandos';
import { aplicarConfig, config, structuredCloneSimples } from '../core/config';
import { pagoNoConvite } from '../core/pagar';
import type { Conferencia, Estado, Quem } from '../core/tipos';
import { apagarSuspensos, foraDoAr, temPercurso, tirarPercurso } from '../core/toques';
import { outra } from '../core/tipos';
import { aplicarVisao, minhasParaEnviar, type Visao } from '../core/visao';
import { gravar, ler } from '../nativo/guardar';
import { apagarConta, gravarConta, lerConta } from '../nativo/segredo';

type Bruto = Record<string, unknown>;
const ESPECIAIS = {
  conectar: (e: Estado, q: Quem, a: Bruto, em: number) => (A.conectar(e, q, String(a.codigo), em) ? 'ok' : 'nao_vale'),
  chegar: (e: Estado, q: Quem, _a: Bruto, em: number) => A.chegarNaPergunta(e, q, em),
  pagoNoConvite: (e: Estado, _q: Quem, a: Bruto, em: number) => (A.conviteValido(e, String(a.codigo), em) ? pagoNoConvite(e, em) : null),
  desfazer: (e: Estado) => A.desfazerVinculo(e),
  manterUso: (e: Estado, q: Quem, _a: Bruto, em: number) => A.decidirUso(e, q, true, em),
  retirarUso: (e: Estado, q: Quem, _a: Bruto, em: number) => A.decidirUso(e, q, false, em),
};
export type Nome = keyof typeof COMANDOS | keyof typeof ESPECIAIS;

export const rodarAqui = (e: Estado, q: Quem, nome: Nome, args: Bruto, em: number): unknown =>
  ehComando(nome) ? rodar(e, q, nome, args, em) : ESPECIAIS[nome](e, q, args, em);

type Envio = { op: string; nome: string; args: Bruto };
type Fila = { envios: Envio[]; aceites: number; minhas: string; apagar?: boolean; /** Quando a chave da conta foi trocada pela última vez. */ chaveEm?: number };
const CHAVE = 'fila-v1';
/** Toques não pedem pressa: vão junto do próximo envio, ou quando juntam este tanto. */
const TOQUES_ESPERAM = 40;
const vazia = (): Fila => ({ envios: [], aceites: 0, minhas: '' });

export const SEM_REDE = Symbol('sem rede');
class Erro extends Error {
  constructor(
    public estado: number,
    public motivo: string,
  ) {
    super(motivo);
  }
}

/** Aceites que o servidor não registra sozinho ao rodar um comando. */
const ACEITES_DAQUI = ['entrada', 'resultado', 'estatisticas', 'percurso', 'intimidade', 'momentos', 'checagem'];

/**
 * O aparelho roda o comando na hora e guarda uma cópia na fila. A fila vai em ordem, sobrevive sem internet
 * e só some quando o servidor confirma. A visão do servidor entra quando não há nada na frente dela.
 */
export function criarSinc({ estado, trocar, avisar }: { estado: () => Estado | null; trocar: (e: Estado) => void; avisar: (semRede: boolean) => void }) {
  let fila = vazia();
  let conta: string | null = null;
  /** Quem espera a palavra do servidor. A resposta pode vir num envio que já estava em curso. */
  const esperados = new Map<string, (x: unknown) => void>();
  let correndo: Promise<void> | null = null;
  const ligado = !!config.servidor;
  const guardarFila = () => gravar(CHAVE, JSON.stringify(fila)).catch(() => {});

  async function chamar<T>(metodo: string, rota: string, dados?: unknown, segundos = 15): Promise<T> {
    const corta = new AbortController();
    const t = setTimeout(() => corta.abort(), segundos * 1000);
    try {
      const r = await fetch(config.servidor + rota, {
        method: metodo,
        signal: corta.signal,
        headers: { ...(dados ? { 'content-type': 'application/json' } : {}), ...(conta ? { authorization: `Bearer ${conta}` } : {}) },
        body: dados ? JSON.stringify(dados) : undefined,
      });
      const corpo = await r.json().catch(() => {});
      if (!r.ok) throw new Erro(r.status, corpo.erro ?? 'falha');
      return corpo as T;
    } finally {
      clearTimeout(t);
    }
  }

  function receber(v: Visao) {
    const e = estado();
    if (!e || fila.envios.length) return;
    const novo = structuredCloneSimples(e);
    aplicarVisao(novo, v);
    if (JSON.stringify(novo) !== JSON.stringify(e)) trocar(novo);
  }

  /**
   * O registro de uso sai do aparelho e entra na fila, que some quando o servidor confirma.
   * O servidor descarta o que não pode guardar e responde sempre igual, então nada aqui diz se foi guardado.
   */
  function juntarPercurso() {
    const e = estado();
    if (!e) return;
    const p = e.pessoas[e.ativa];
    if (!p.permissoes.percurso || foraDoAr(e, e.ativa)) fila.envios = fila.envios.filter((x) => x.nome !== 'percurso');
    if (!p.permissoes.percurso || !temPercurso(e.percurso[e.ativa])) return;
    const novo = structuredCloneSimples(e);
    apagarSuspensos(novo, Date.now() + novo.relogio);
    if (temPercurso(novo.percurso[novo.ativa])) fila.envios.push({ op: A.novaOp(), nome: 'percurso', args: tirarPercurso(novo.percurso[novo.ativa]) });
    trocar(novo);
  }

  /** Respostas e aceites entram na fila sozinhos, e só depois de os dois permitirem os níveis. */
  function juntarMeus() {
    const e = estado();
    if (!e || !conta) return;
    const novos = e.aceites.slice(fila.aceites).filter((a) => ACEITES_DAQUI.includes(a.texto));
    fila.aceites = e.aceites.length;
    for (const a of novos) fila.envios.push({ op: A.novaOp(), nome: 'aceite', args: { texto: a.texto, aceito: a.aceito, versao: a.versao } });
    if (!e.casal.ativo) return void (fila.minhas = '');
    const meus = minhasParaEnviar(e.pessoas[e.ativa]);
    const marca = JSON.stringify(meus);
    if (marca === fila.minhas) return;
    fila.minhas = marca;
    fila.envios = fila.envios.filter((x) => x.nome !== 'minhas');
    fila.envios.push({ op: A.novaOp(), nome: 'minhas', args: meus as unknown as Bruto });
  }

  let criando: Promise<void> | null = null;
  /** Uma conta só, mesmo que dois envios peçam ao mesmo tempo. */
  const criarConta = () =>
    (criando ??= chamar<{ chave: string }>('POST', '/v1/entrar')
      .then(async ({ chave }) => {
        conta = chave;
        fila.aceites = 0;
        await gravarConta(chave);
      })
      .finally(() => { criando = null; }));

  async function enviarTudo(): Promise<void> {
    if (fila.apagar) {
      if (conta) await chamar('POST', '/v1/apagar').catch((x) => { if (!(x instanceof Erro && x.estado === 401)) throw x; });
      conta = null;
      await apagarConta();
      fila = { ...vazia(), envios: fila.envios, aceites: fila.aceites };
    }
    if (!conta) {
      // Quem aceitou o percurso já pode ter toques para mandar, mesmo antes de convidar o par.
      const e = estado();
      if (!fila.envios.length && !(e?.pessoas[e.ativa].permissoes.percurso && temPercurso(e.percurso[e.ativa]))) return;
      await criarConta();
    }
    juntarMeus();
    juntarPercurso();
    let tamanho = 50;
    do {
      const lote = fila.envios.slice(0, tamanho);
      let r: { visao: Visao; resultados: Bruto };
      try {
        r = lote.length ? await chamar('POST', '/v1/fazer', { pedidos: lote }, 60) : { ...(await chamar<{ visao: Visao }>('GET', '/v1/ver')), resultados: {} };
      } catch (x) {
        // Um pedido que o servidor não entende não pode prender os outros: manda um por vez e larga só o defeituoso.
        if (!(x instanceof Erro) || !lote.length || ![400, 413].includes(x.estado)) throw x;
        if (tamanho === 1) fila.envios.shift();
        tamanho = 1;
        continue;
      }
      for (const [op, x] of Object.entries(r.resultados)) esperados.get(op)?.(x);
      const feitos = new Set(lote.map((x) => x.op));
      fila.envios = fila.envios.filter((x) => !feitos.has(x.op));
      receber(r.visao);
      juntarMeus();
      guardarFila();
    } while (fila.envios.length);
  }

  /** A conta não existe mais, por prazo ou por exclusão. O que é da pessoa continua no aparelho, e o vínculo acabou. */
  async function semConta(x: unknown): Promise<void> {
    if (x instanceof Erro && x.estado === 401 && conta) {
      conta = null;
      await apagarConta();
      const e = estado();
      if (e) {
        const novo = structuredCloneSimples(e);
        if (novo.casal.ativo || novo.casal.convite) A.desfazerVinculo(novo);
        trocar(novo);
      }
    }
    throw x;
  }

  function sincronizar(): Promise<void> {
    if (!ligado) return Promise.resolve();
    // Quem chega no meio de um envio espera por ele e manda o que faltou.
    correndo = (correndo ?? Promise.resolve()).catch(() => {}).then(enviarTudo).catch(semConta);
    const este = correndo;
    este.then(() => avisar(false), () => avisar(true)).finally(() => { if (correndo === este) correndo = null; });
    return este;
  }

  const entrarNaFila = (nome: string, args: Bruto) => {
    const op = A.novaOp();
    fila.envios.push({ op, nome, args });
    guardarFila();
    return op;
  };

  return {
    ligado,
    async abrir() {
      if (!ligado) return;
      const salva = await ler(CHAVE).catch(() => null);
      if (salva) fila = { ...vazia(), ...JSON.parse(salva) };
      conta = await lerConta().catch(() => null);
      await chamar<{ ajustes: Parameters<typeof aplicarConfig>[0] }>('GET', '/v1/config').then((r) => aplicarConfig(r.ajustes)).catch(() => {});
      if (!conta) return;
      await chamar('POST', '/v1/abrir').catch(() => {});
      // A chave velha vale até a nova ser usada: uma queda no meio da troca não tranca ninguém para fora.
      if (Date.now() - (fila.chaveEm ??= Date.now()) > config.chaveDias * 86_400_000) {
        await chamar<{ chave: string }>('POST', '/v1/renovar').then(async ({ chave }) => { await gravarConta(chave); conta = chave; fila.chaveEm = Date.now(); }).catch(() => {});
      }
      guardarFila();
      await sincronizar().catch(() => {});
    },
    mandar(nome: Nome, args: Bruto) {
      if (!ligado) return;
      entrarNaFila(nome, args);
      sincronizar().catch(() => {});
    },
    /** Para o que só o servidor pode responder. Sem internet, o pedido sai da fila e nada acontece depois. */
    async perguntar(nome: Nome, args: Bruto): Promise<unknown> {
      const op = entrarNaFila(nome, args);
      let resposta: unknown;
      esperados.set(op, (x) => (resposta = x));
      try {
        await sincronizar();
        return resposta;
      } catch {
        fila.envios = fila.envios.filter((x) => x.op !== op);
        guardarFila();
        return SEM_REDE;
      } finally {
        esperados.delete(op);
      }
    },
    /** Depois de qualquer mudança no aparelho: manda respostas novas, se for a hora delas. */
    mudou() {
      if (!ligado) return;
      const e = estado();
      if (e && e.pessoas[e.ativa].permissoes.percurso && e.percurso[e.ativa].toques.length >= TOQUES_ESPERAM) return void sincronizar().catch(() => {});
      if (!conta) return;
      const antes = fila.envios.length;
      juntarMeus();
      if (fila.envios.length === antes) return;
      guardarFila();
      sincronizar().catch(() => {});
    },
    olhar() {
      if (ligado && (conta || estado()?.pessoas[estado()!.ativa].permissoes.percurso || fila.envios.length || fila.apagar) && !correndo) sincronizar().catch(() => {});
    },
    apagar() {
      if (!ligado) return;
      fila = { ...vazia(), apagar: true };
      guardarFila();
      sincronizar().catch(() => {});
    },
    /** A cópia completa por e-mail. Sem servidor, na prévia, tudo dá certo e nada sai do aparelho. */
    copia: {
      pedir: (contato: string): Promise<string> => (ligado && conta ? chamar('POST', '/v1/copia', { contato }).then(() => 'ok', (x) => (x instanceof Erro ? x.motivo : 'sem_rede')) : Promise.resolve(config.previa ? 'ok' : 'sem_rede')),
      confirmar: (codigo: string): Promise<boolean> => chamar('POST', '/v1/copia/codigo', { codigo }).then(() => true, () => false),
      mandar: (arquivo: string): Promise<boolean> => (ligado && conta ? chamar('POST', '/v1/copia/arquivo', { arquivo }, 90).then(() => true, () => false) : Promise.resolve(config.previa)),
      /** O que aconteceu com o envio, se já houve algo. */
      ver: (): Promise<'enviada' | 'falhou' | null> => (ligado && conta ? chamar<{ situacao: string | null }>('GET', '/v1/copia').then(({ situacao: s }) => (s === 'enviada' || s === 'falhou' ? s : null), () => null) : Promise.resolve(null)),
      cancelar() {
        if (ligado && conta) chamar('POST', '/v1/copia', { contato: null }).catch(() => {});
      },
    },
    /** Pedidos para uma pessoa ler. Fora da fila: só valem depois que o servidor confirma, porque a tela promete uma resposta. */
    conferencia: {
      /** `ajuda`: o texto fala de violência ou de risco e não segue. */
      async enviar(x: { id: string; tema: number; texto: string; versao: string; conta?: 'igual' | 'mudou'; aceite: string }): Promise<{ em: number; ate: number } | 'ajuda' | null> {
        if (!ligado) return null;
        try {
          if (!conta) await criarConta();
          return await chamar<{ em: number; ate: number }>('POST', '/v1/conferencia', x);
        } catch (y) {
          return y instanceof Erro && y.motivo === 'ajuda' ? 'ajuda' : null;
        }
      },
      /** `null`: não deu para perguntar. */
      ver: (): Promise<Conferencia[] | null> => (ligado && conta ? chamar<{ pedidos: Conferencia[] }>('GET', '/v1/conferencia').then((x) => x.pedidos, () => null) : Promise.resolve(null)),
      apagar: (id: string): Promise<boolean> => (ligado && conta ? chamar('POST', '/v1/conferencia/apagar', { id }).then(() => true, () => false) : Promise.resolve(true)),
    },
    falhou(x: { tela: string; tipo: string; versao: string }) {
      if (ligado) chamar('POST', '/v1/falha', x).catch(() => {});
    },
    /** `null`: não há nada no servidor. `undefined`: há, mas não deu para trazer agora. */
    baixar: () => (ligado && conta ? chamar<unknown>('GET', '/v1/baixar').catch(() => undefined) : Promise.resolve(null)),
  };
}
export type Sinc = ReturnType<typeof criarSinc>;
/** Está esperando algo do outro celular: pergunta mais vezes. */
export const esperandoPar = (e: Estado) => (e.casal.ativo && !Object.keys(e.casal.niveis).length && !suspenso(e)) || (!!e.casal.convite && !e.casal.ativo) || (e.casal.conectou[outra(e.ativa)] && !e.casal.ativo);
