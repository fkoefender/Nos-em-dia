import { useNavigation } from '@react-navigation/native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { grupo } from '../content/grupos';
import { CHAT, CONVERSA } from '../content/textos';
import type { Cena, Etapa } from '../core/tipos';
import { contarFala, falasQueRestam } from '../core/conversas';
import { Botao } from '../ui/base';
import { Balao, Chat, Compositor, Digitando, Recado } from '../ui/chat';
import { useLoja } from '../ui/loja';
import type { FalaDoServidor } from '../ui/sinc';
import { Denunciar } from './denunciar';

export type FalaIA = { de: 'app' | 'pessoa'; texto: string; em?: number };
export type Fecho = { textos: string[]; fala: string; cena: Cena | null };

/** As mensagens de um passo, na ordem em que foram escritas. */
export const Mensagens = ({ falas }: { falas: FalaIA[] }) => <>{falas.map((f, i) => <Balao key={i} minha={f.de === 'pessoa'} em={f.em}>{f.texto}</Balao>)}</>;

export function ForaDoTema({ voltar, sair }: { voltar: () => void; sair: () => void }) {
  return (
    <>
      <Botao texto="Voltar ao tema" onPress={voltar} />
      <Botao jeito="contorno" texto="Encerrar" onPress={sair} />
    </>
  );
}

/**
 * Um passo da conversa com a IA: ela pergunta até entender, e quem decide é a pessoa.
 * Cada fala passa primeiro pela conferência do aparelho; texto com sinal de violência ou de risco não sai dele.
 */
export function Dialogo({ titulo, voltar, historia, pular, g, passo, inicio, antes, respostas, conversa, dica, etapa, mudou, seguro, risco, fora, sair, falhou, fim }: {
  titulo: string;
  voltar: () => void;
  /** O que veio antes na mesma conversa. */
  historia?: ReactNode;
  pular: { texto: string; ir: () => void };
  g: number;
  passo: number;
  inicio: string;
  antes: Cena | null;
  /** As da própria pessoa neste tema, já com o que ela mudou nesta conversa. */
  respostas: Record<number, Cena>;
  conversa: string;
  dica: string;
  /** Como a pessoa deixou este passo. */
  etapa?: Etapa;
  mudou: (x: { falas: FalaIA[]; texto: string }) => void;
  seguro: (t: string) => boolean;
  risco: (r: 'violencia' | 'vida') => void;
  /** A última fala não era sobre a relação: ela sai da conversa guardada. */
  fora: () => void;
  sair: () => void;
  falhou: (textos: string[]) => void;
  fim: (f: Fecho) => void;
}) {
  const nav = useNavigation();
  const { eu, p, agir, sinc } = useLoja();
  const esta = p.uso?.find((c) => c.id === conversa);
  const restam = esta ? falasQueRestam(esta) : undefined;
  // Quem saiu enquanto a IA lia volta com a própria fala no campo, pronta para enviar de novo.
  const soltas = etapa?.falas?.at(-1)?.de === 'pessoa' ? etapa.falas.at(-1)!.texto : '';
  const [falas, setFalas] = useState<FalaIA[]>(() => { const l = etapa?.falas?.slice(0, soltas ? -1 : undefined) ?? []; return l.length ? l : [{ de: 'app', texto: inicio, em: Date.now() }]; });
  const [texto, setTexto] = useState(etapa?.texto || soltas);
  const avisar = useRef(mudou);
  avisar.current = mudou;
  useEffect(() => avisar.current({ falas, texto }), [falas, texto]);
  const [espera, setEspera] = useState(false);
  const [longe, setLonge] = useState(false);

  /** Na prévia nada é enviado: entra uma pergunta pronta e o passo fecha. */
  const simular = (n: number): FalaDoServidor => {
    if (restam === 0) return { fala: CONVERSA.fimDasFalas, proximo: true, cena: null, motivo: null, risco: 'nenhum', restam: 0 };
    agir((x) => contarFala(x, eu, 'separada', conversa));
    // Mostra que a conversa parte das respostas da pessoa, como a IA faz: uma de outra pergunta do mesmo tema.
    const outras = grupo(g).perguntas.filter((q) => respostas[q.id] != null && !grupo(g).revisao.some((x) => x.pergunta === q.id));
    const q = outras[passo % (outras.length || 1)];
    const pronta = passo < 3 && n === 1 ? (q ? CHAT.tambem(q.tela, q.cenas[respostas[q.id]]) : CONVERSA.seguir[passo]) : '';
    return { fala: pronta, proximo: !pronta, cena: null, motivo: null, risco: 'nenhum', restam: 9 };
  };
  const enviar = async () => {
    const t = texto.trim();
    if (!seguro(t)) return;
    const novas: FalaIA[] = [...falas, { de: 'pessoa', texto: t, em: Date.now() }];
    const textos = novas.filter((f) => f.de === 'pessoa').map((f) => f.texto);
    setFalas(novas);
    setTexto('');
    setEspera(true);
    const r = sinc.ligado ? await sinc.falar({ tipo: 'separada', g, passo, antes, respostas, falas: novas.map((f) => ({ de: f.de, texto: f.texto })), conversa }) : await new Promise<FalaDoServidor>((ok) => setTimeout(() => ok(simular(textos.length)), 1100));
    setEspera(false);
    if (!r) return falhou(textos);
    if (r.risco !== 'nenhum') return risco(r.risco);
    if (r.fora) {
      fora();
      setFalas(falas);
      return r.restam > 0 ? setLonge(true) : sair();
    }
    if (r.proximo) return fim({ textos, fala: r.fala, cena: r.cena });
    setFalas([...novas, { de: 'app', texto: r.fala, em: Date.now() }]);
  };
  const ultima = falas.at(-1)!;
  return (
    <Chat
      titulo={titulo}
      sub={espera ? CHAT.digitando : CHAT.sub}
      voltar={voltar}
      rodape={longe ? <ForaDoTema voltar={() => setLonge(false)} sair={sair} /> : espera ? null : (
        <>
          <Botao jeito="texto" style={{ minHeight: 36, paddingVertical: 4 }} texto={pular.texto} onPress={pular.ir} />
          <Compositor rotulo="Sua resposta" valor={texto} mudar={setTexto} dica={dica} maximo={1200} enviar={() => void enviar()} />
        </>
      )}
    >
      {historia}
      <Mensagens falas={falas} />
      {restam !== undefined && restam <= 5 && !espera ? <Recado>{restam ? CONVERSA.restam(restam) : CONVERSA.fimDasFalas}</Recado> : null}
      {restam === 0 && !espera ? <Botao jeito="contorno" sigiloso texto="Preciso de ajuda agora" onPress={() => nav.navigate('Contatos')} /> : null}
      {longe ? <Balao minha={false}>{CONVERSA.fora}</Balao> : null}
      {espera ? <Digitando /> : !longe && falas.length > 1 && ultima.de === 'app' ? <Denunciar key={falas.length} fala={ultima.texto} /> : null}
    </Chat>
  );
}
