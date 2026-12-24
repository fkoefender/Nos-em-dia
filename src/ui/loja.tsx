import { createContext, use, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as A from '../core/acoes';
import { config, structuredCloneSimples } from '../core/config';
import type { Estado, Pessoa, Quem } from '../core/tipos';
import { outra } from '../core/tipos';
import { podeRegistrar, registrarToque } from '../core/toques';
import { ligarVibracao, ouvirToques } from './toque';
import { gravar, ler } from '../nativo/guardar';
import { agendar, ouvirRespostas } from '../nativo/avisos';

const CHAVE = 'estado-v1';
/** O percurso fica guardado à parte das respostas. */
const CHAVE_PERCURSO = 'percurso-v1';

type Loja = {
  e: Estado;
  eu: Quem;
  par: Quem;
  p: Pessoa;
  agora: number;
  /** Aplica uma ação sobre uma cópia do estado, grava no aparelho e redesenha. Devolve o que a ação devolver. */
  agir: <T>(acao: (e: Estado, agora: number) => T) => T;
  trocarTudo: (e: Estado) => void;
};
const Contexto = createContext<Loja | null>(null);

export function ProvedorLoja({ children }: { children: ReactNode }) {
  const [e, setE] = useState<Estado | null>(null);
  const atual = useRef<Estado | null>(null);

  const valor = useMemo(() => {
    const aplicar = (novo: Estado) => {
      atual.current = novo;
      setE(novo);
      const { percurso, ...resto } = novo;
      gravar(CHAVE, JSON.stringify(resto)).catch(() => {});
      gravar(CHAVE_PERCURSO, JSON.stringify(percurso)).catch(() => {});
    };
    return {
      aplicar,
      agir<T>(acao: (e: Estado, agora: number) => T): T {
        const copia = structuredCloneSimples(atual.current!);
        const saida = acao(copia, Date.now() + copia.relogio);
        aplicar(copia);
        return saida;
      },
    };
  }, []);

  useEffect(() => {
    let vivo = true;
    (async () => {
      let inicial = A.estadoInicial();
      try {
        const salvo = await ler(CHAVE);
        const percurso = await ler(CHAVE_PERCURSO);
        if (salvo) inicial = { ...inicial, ...JSON.parse(salvo), ...(percurso ? { percurso: JSON.parse(percurso) } : {}) };
      } catch {
        // Sem leitura, começa do zero em vez de travar na abertura.
      }
      if (!vivo) return;
      A.completar(inicial);
      A.limparVencidos(inicial, Date.now() + inicial.relogio);
      A.atualizarAgenda(inicial, inicial.ativa, Date.now() + inicial.relogio);
      valor.aplicar(inicial);
      agendar(inicial, inicial.ativa).catch(() => {});
    })();
    return () => {
      vivo = false;
    };
  }, [valor]);

  useEffect(() => ouvirRespostas((em, v) => {
    if (!atual.current) return;
    const novo = valor.agir((x, agora) => {
      A.responderAviso(x, x.ativa, em, v, agora);
      A.atualizarAgenda(x, x.ativa, agora);
      return x;
    });
    agendar(novo, novo.ativa).catch(() => {});
  }), [valor]);

  useEffect(
    () =>
      ouvirToques((t) => {
        const x = atual.current;
        if (x && podeRegistrar(x, x.ativa, t.tela, t.sigilosa)) valor.agir((y, agora) => registrarToque(y, y.ativa, t, agora));
      }),
    [valor],
  );

  const efeitos = !e || e.pessoas[config.previa ? e.ativa : 'A'].efeitos !== false;
  useEffect(() => ligarVibracao(efeitos), [efeitos]);

  if (!e) return null;
  const eu = config.previa ? e.ativa : 'A';
  return (
    <Contexto value={{ e, eu, par: outra(eu), p: e.pessoas[eu], agora: Date.now() + e.relogio, agir: valor.agir, trocarTudo: valor.aplicar }}>{children}</Contexto>
  );
}

export function useLoja(): Loja {
  const l = use(Contexto);
  if (!l) throw new Error('useLoja fora do ProvedorLoja');
  return l;
}
