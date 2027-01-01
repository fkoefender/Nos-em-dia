import { createContext, use, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import * as A from '../core/acoes';
import { acompanharEtapas } from '../core/contador';
import { contarParado } from '../core/parado';
import { acompanharPreenchidos } from '../core/preencher';
import { config, structuredCloneSimples } from '../core/config';
import type { Estado, Pessoa, Quem } from '../core/tipos';
import { outra } from '../core/tipos';
import { abrirTela, apagarSuspensos, mesmaTela, podeRegistrar, registrarToque, semanaParaApagar } from '../core/toques';
import { ligarVibracao, ouvirTelas, ouvirToques } from './toque';
import { perguntaDoAviso } from '../core/momentos';
import { gravar, ler, recomecar } from '../nativo/guardar';
import { tirarFalha } from './falhas';
import { Abrindo, NaoAbriu } from './naoabriu';
import { configurarDias, configurarWidget, descartarToques, lerToques } from '../nativo/widget';
import { avisoDoDia, marcarNaSemana } from '../core/juntos';
import { retratoParaVer } from '../core/previsao';
import { agendar, esquecerGuardadas, ouvirRespostas, respostasGuardadas } from '../nativo/avisos';
import { criarSinc, esperandoPar, rodarAqui, SEM_REDE, type Nome, type Sinc } from './sinc';

// A simulação guarda em outro lugar, para não apagar o que a pessoa já fez na prévia.
const CHAVE = config.previa && (globalThis as { simulacao?: boolean }).simulacao ? 'simulacao-v1' : 'estado-v1';
/** O percurso fica guardado à parte das respostas. */
const CHAVE_PERCURSO = 'percurso-v1';
/** O contador anônimo também. Ele não sai do aparelho. */
const CHAVE_CONTADOR = 'contador-v1';

/** O banco pode falhar por um instante, logo depois de o celular ligar. */
async function insistir<T>(f: () => Promise<T>, vezes = 3): Promise<T> {
  try {
    return await f();
  } catch (erro) {
    if (vezes <= 1) throw erro;
    await new Promise((r) => setTimeout(r, 400));
    return insistir(f, vezes - 1);
  }
}

type Loja = {
  e: Estado;
  eu: Quem;
  par: Quem;
  p: Pessoa;
  agora: number;
  /** Aplica uma ação sobre uma cópia do estado, grava no aparelho e redesenha. Devolve o que a ação devolver. */
  agir: <T>(acao: (e: Estado, agora: number) => T) => T;
  /** Mexe no que é do casal ou da conta: roda aqui na hora e segue para o servidor, quando há um. */
  fazer: (nome: Nome, args?: Record<string, unknown>) => unknown;
  /** Igual, mas espera a palavra do servidor. `SEM_REDE` quando não deu para falar com ele. */
  perguntar: (nome: Nome, args?: Record<string, unknown>) => Promise<unknown>;
  sinc: Sinc;
  semRede: boolean;
  /** Quantas vezes a pessoa voltou ao app sem ele ter saído da memória. Voltar também é abrir. */
  voltas: number;
  trocarTudo: (e: Estado) => void;
};
const Contexto = createContext<Loja | null>(null);

export function ProvedorLoja({ children }: { children: ReactNode }) {
  const [e, setE] = useState<Estado | null>(null);
  const atual = useRef<Estado | null>(null);
  const [semRede, setSemRede] = useState(false);
  const [voltas, setVoltas] = useState(0);
  const [falhou, setFalhou] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  // As telas mostram horários: sem isto, um app parado aberto ficaria com a hora de quando foi tocado. Bate no começo e no meio de cada minuto, para quem conta minutos ver o número virar na hora certa.
  const [, bater] = useState(0);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const marcar = () => {
      const passou = (Date.now() + (atual.current?.relogio ?? 0)) % 30_000;
      t = setTimeout(() => { bater((n) => n + 1); marcar(); }, 30_000 - passou + 20);
    };
    marcar();
    return () => clearTimeout(t);
  }, []);

  const valor = useMemo(() => {
    const aplicar = (novo: Estado) => {
      acompanharEtapas(novo, novo.ativa, Date.now() + novo.relogio);
      acompanharPreenchidos(novo, novo.ativa, Date.now() + novo.relogio);
      apagarSuspensos(novo, Date.now() + novo.relogio);
      atual.current = novo;
      setE(novo);
      const { percurso, contador, ...resto } = novo;
      const gravou = gravar(CHAVE, JSON.stringify(resto));
      gravou.catch(() => {});
      gravar(CHAVE_PERCURSO, JSON.stringify(percurso)).catch(() => {});
      if (contador) gravar(CHAVE_CONTADOR, JSON.stringify(contador)).catch(() => {});
      return gravou;
    };
    const sinc = criarSinc({ estado: () => atual.current, trocar: (x) => void aplicar(x), avisar: setSemRede });
    /** Com o servidor, quem conta os dias parados é ele. */
    const contar = (x: Estado) => { if (!sinc.ligado) contarParado(x, Date.now() + x.relogio); };
    const aqui = <T,>(acao: (e: Estado, agora: number) => T): T => {
      const copia = structuredCloneSimples(atual.current!);
      const saida = acao(copia, Date.now() + copia.relogio);
      contar(copia);
      aplicar(copia);
      return saida;
    };
    return {
      aplicar,
      sinc,
      fazer(nome: Nome, args: Record<string, unknown> = {}) {
        const completo = { id: A.novoId(), ...args };
        const saida = aqui((x, em) => rodarAqui(x, x.ativa, nome, completo, em));
        sinc.mandar(nome, completo);
        return saida;
      },
      async perguntar(nome: Nome, args: Record<string, unknown> = {}) {
        const completo = { id: A.novoId(), ...args };
        return sinc.ligado ? sinc.perguntar(nome, completo) : aqui((x, em) => rodarAqui(x, x.ativa, nome, completo, em));
      },
      agir<T>(acao: (e: Estado, agora: number) => T): T {
        const copia = structuredCloneSimples(atual.current!);
        const saida = acao(copia, Date.now() + copia.relogio);
        contar(copia);
        aplicar(copia);
        sinc.mudou();
        return saida;
      },
      /** Os toques só saem do widget depois de gravados no banco do app. */
      async colherWidget() {
        const toques = await lerToques();
        if (!toques.length || !atual.current) return;
        const copia = structuredCloneSimples(atual.current);
        A.guardarToquesDoWidget(copia, copia.ativa, toques, Date.now());
        await aplicar(copia);
        await descartarToques(toques.map((t) => t.id));
      },
    };
  }, []);

  useEffect(() => {
    let vivo = true;
    (async () => {
      let inicial = A.estadoInicial();
      try {
        const salvo = await insistir(() => ler(CHAVE));
        if (salvo) inicial = { ...inicial, ...JSON.parse(salvo) };
      } catch {
        // Sem leitura, nada é gravado: seguir com um estado vazio apagaria o que a pessoa já respondeu.
        if (vivo) setFalhou('');
        return;
      }
      // O percurso é só o registro de uso. Sem ele, o app abre do mesmo jeito.
      const percurso = await ler(CHAVE_PERCURSO).then((x) => x && JSON.parse(x)).catch(() => null);
      if (percurso) inicial = { ...inicial, percurso };
      const contador = await ler(CHAVE_CONTADOR).then((x) => x && JSON.parse(x)).catch(() => null);
      if (contador) inicial = { ...inicial, contador };
      const guardadas = await respostasGuardadas().catch(() => []);
      if (!vivo) return;
      try {
        A.completar(inicial);
        for (const r of guardadas) A.responderAviso(inicial, inicial.ativa, r.enviadoEm, r.valor, r.em);
        if (config.previa) A.juntarNaPrevia(inicial, Date.now() + inicial.relogio);
        A.limparVencidos(inicial, Date.now() + inicial.relogio);
        A.atualizarAgenda(inicial, inicial.ativa, Date.now() + inicial.relogio);
        valor.aplicar(inicial);
        if (guardadas.length) void esquecerGuardadas();
      } catch (erro) {
        // Um dado guardado que o app não entende: melhor uma tela com saída do que uma tela em branco.
        if (vivo) setFalhou(erro instanceof Error ? erro.message : String(erro));
        return;
      }
      valor.colherWidget().catch(() => {});
      agendar(inicial, inicial.ativa).catch(() => {});
      valor.sinc.abrir().catch(() => {});
      // Segue a permissão dos toques: sem ela, ou numa tela que nunca entra no registro, a falha é só esquecida.
      const falha = await tirarFalha();
      if (falha && podeRegistrar(inicial, inicial.ativa, falha.tela)) valor.sinc.falhou(falha);
    })();
    return () => {
      vivo = false;
    };
  }, [valor, tentativa]);

  // Só ouve depois de ler o que estava guardado: uma resposta que chegasse antes não teria onde entrar.
  const leu = !!e;
  useEffect(() => (!leu ? undefined : ouvirRespostas((em, v) => {
    if (!atual.current) return;
    const novo = valor.agir((x, agora) => {
      A.responderAviso(x, x.ativa, em, v, agora);
      A.atualizarAgenda(x, x.ativa, agora);
      return x;
    });
    agendar(novo, novo.ativa).catch(() => {});
  }, (vez) => {
    if (atual.current) valor.agir((x, agora) => marcarNaSemana(x, x.ativa, vez, 1, agora));
  })), [valor, leu]);

  useEffect(
    () =>
      ouvirToques((t) => {
        const x = atual.current;
        if (x && (podeRegistrar(x, x.ativa, t.tela, t.sigilosa) || semanaParaApagar(x, x.ativa, Date.now() + x.relogio))) valor.agir((y, agora) => registrarToque(y, y.ativa, t, agora));
      }),
    [valor],
  );

  useEffect(
    () =>
      ouvirTelas((tela) => {
        const x = atual.current;
        if (!x) return;
        const em = Date.now() + x.relogio;
        if ((podeRegistrar(x, x.ativa, tela) && !mesmaTela(x, x.ativa, tela, em)) || semanaParaApagar(x, x.ativa, em)) valor.agir((y, agora) => abrirTela(y, y.ativa, tela, agora));
      }),
    [valor],
  );

  useEffect(() => {
    let fora = false;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') fora = true;
      if (s !== 'active') return;
      // Quem deixou o app aberto de um dia para o outro vê o dia de hoje, e não o de ontem.
      if (fora) setVoltas((x) => x + 1);
      fora = false;
      valor.colherWidget().catch(() => {});
      valor.sinc.olhar();
    });
    return () => sub.remove();
  }, [valor]);

  const espera = !!e && esperandoPar(e);
  useEffect(() => {
    if (!valor.sinc.ligado) return;
    const t = setInterval(() => {
      if (AppState.currentState === 'active') valor.sinc.olhar();
    }, (espera ? config.sincronizar.esperando : config.sincronizar.segundos) * 1000);
    return () => clearInterval(t);
  }, [valor, espera]);

  const dono = e?.ativa;
  const comWidget = !!dono && e.pessoas[dono].permissoes.momentos && !e.pessoas[dono].saiu;
  const pergunta = dono ? perguntaDoAviso(e.pessoas[dono], e.pessoas[outra(dono)].apelido) : '';
  useEffect(() => {
    if (dono) configurarWidget(comWidget, pergunta).catch(() => {});
  }, [dono, comWidget, pergunta]);

  // Fica igual com o resultado fora do ar, para o widget não contar nada sobre ele.
  const inicio = e?.casal.ativo ? e.casal.inicioJuntos : undefined;
  // O widget só vira de tempos em tempos: ele acompanha dias e meses. Horas e minutos ficariam atrasados nele.
  const emMeses = !!dono && e.pessoas[dono].formatoDosDias === 'meses';
  useEffect(() => void (dono && configurarDias(inicio, emMeses).catch(() => {})), [dono, inicio, emMeses]);

  // O aceite do par pode chegar pelo servidor: o horário do combinado passa a valer na hora, e sai quando ele acaba.
  const doCombinado = dono ? A.lembretesVisiveis(e, dono).filter((l) => l.origem === 'tarefa' && !l.feito && !l.semAviso).map((l) => `${l.id} ${l.quando}`).join() : '';
  // Quem já respondeu ou fechou a semana não recebe o aviso daquilo.
  const hoje = new Date().setHours(0, 0, 0, 0);
  const deJuntos = dono && e.pessoas[dono].avisos.juntos?.length ? [0, 1, 2, 3, 4, 5, 6].map((d) => avisoDoDia(e, dono, new Date(hoje).setDate(new Date(hoje).getDate() + d))?.junto ?? '').join() : '';
  const retrato = dono && e.pessoas[dono].avisos.ligados ? retratoParaVer(e, dono, Date.now() + e.relogio) : null;
  const uniao = dono && e.casal.casamento?.partes[outra(dono)] && !e.casal.casamento.partes[dono] ? e.casal.casamento.ate : '';
  const marca = `${uniao}|${doCombinado}|${deJuntos}|${retrato ? `${retrato.g} ${retrato.em}` : ''}`;
  const agendado = useRef<string | null>(null);
  useEffect(() => {
    if (!dono || agendado.current === marca) return;
    const primeira = agendado.current === null;
    agendado.current = marca;
    if (primeira) return;
    const novo = valor.agir((x, em) => { A.atualizarAgenda(x, x.ativa, em); return x; });
    agendar(novo, novo.ativa).catch(() => {});
  }, [valor, dono, marca]);

  const efeitos = !e || e.pessoas[e.ativa].efeitos !== false;
  useEffect(() => ligarVibracao(efeitos), [efeitos]);

  const tentar = () => { setFalhou(null); setTentativa((n) => n + 1); };
  if (falhou !== null) return <NaoAbriu detalhe={config.previa ? falhou : undefined} tentar={tentar} recomecar={() => void recomecar().then(tentar, tentar)} />;
  if (!e) return <Abrindo />;
  const eu = e.ativa;
  return (
    <Contexto value={{ e, eu, par: outra(eu), p: e.pessoas[eu], agora: Date.now() + e.relogio, agir: valor.agir, fazer: valor.fazer, perguntar: valor.perguntar, sinc: valor.sinc, semRede, voltas, trocarTudo: (x) => void valor.aplicar(x) }}>{children}</Contexto>
  );
}

export { SEM_REDE };
export function useLoja(): Loja {
  const l = use(Contexto);
  if (!l) throw new Error('useLoja fora do ProvedorLoja');
  return l;
}
