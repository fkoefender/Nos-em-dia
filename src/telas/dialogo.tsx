import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { CONVERSA } from '../content/textos';
import type { Cena, Etapa } from '../core/tipos';
import { contarFala } from '../core/conversas';
import { Botao, Campo, T } from '../ui/base';
import { useLoja } from '../ui/loja';
import type { FalaDoServidor } from '../ui/sinc';
import { cor } from '../ui/tema';
import { Denunciar } from './denunciar';

export type FalaIA = { de: 'app' | 'pessoa'; texto: string };
export type Fecho = { textos: string[]; fala: string; cena: Cena | null };

export function Fala({ minha, children }: { minha: boolean; children: string }) {
  return minha ? (
    <View style={{ maxWidth: '88%', alignSelf: 'flex-end', backgroundColor: cor.sol, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 }}>
      <T>{children}</T>
    </View>
  ) : (
    <T tipo="forte" style={{ color: cor.texto2 }}>{children}</T>
  );
}

export function ForaDoTema({ voltar, sair }: { voltar: () => void; sair: () => void }) {
  return (
    <>
      <T tipo="forte">{CONVERSA.fora}</T>
      <Botao texto="Voltar ao tema" onPress={voltar} />
      <Botao jeito="contorno" texto="Encerrar" onPress={sair} />
    </>
  );
}

/**
 * Um passo da conversa com a IA: ela pergunta até entender, e quem decide é a pessoa.
 * Cada fala passa primeiro pela conferência do aparelho; texto com sinal de violência ou de risco não sai dele.
 */
export function Dialogo({ g, passo, inicio, antes, conversa, dica, etapa, mudou, seguro, risco, fora, sair, falhou, fim }: {
  g: number;
  passo: number;
  inicio: string;
  antes: Cena | null;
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
  const { eu, agir, sinc } = useLoja();
  // Quem saiu enquanto a IA lia volta com a própria fala no campo, pronta para enviar de novo.
  const soltas = etapa?.falas?.at(-1)?.de === 'pessoa' ? etapa.falas.at(-1)!.texto : '';
  const [falas, setFalas] = useState<FalaIA[]>(() => { const l = etapa?.falas?.slice(0, soltas ? -1 : undefined) ?? []; return l.length ? l : [{ de: 'app', texto: inicio }]; });
  const [texto, setTexto] = useState(etapa?.texto || soltas);
  const avisar = useRef(mudou);
  avisar.current = mudou;
  useEffect(() => avisar.current({ falas, texto }), [falas, texto]);
  const [espera, setEspera] = useState(false);
  const [longe, setLonge] = useState(false);

  /** Na prévia nada é enviado: entra uma pergunta pronta e o passo fecha. */
  const simular = (n: number): FalaDoServidor => {
    agir((x) => contarFala(x, eu, 'separada', conversa));
    const pronta = passo < 3 && n === 1 ? CONVERSA.seguir[passo] : '';
    return { fala: pronta, proximo: !pronta, cena: null, motivo: null, risco: 'nenhum', restam: 9 };
  };
  const enviar = async () => {
    const t = texto.trim();
    if (!seguro(t)) return;
    const novas: FalaIA[] = [...falas, { de: 'pessoa', texto: t }];
    const textos = novas.filter((f) => f.de === 'pessoa').map((f) => f.texto);
    setFalas(novas);
    setTexto('');
    setEspera(true);
    const r = sinc.ligado ? await sinc.falar({ tipo: 'separada', g, passo, antes, falas: novas, conversa }) : simular(textos.length);
    setEspera(false);
    if (!r) return falhou(textos);
    if (r.risco !== 'nenhum') return risco(r.risco);
    if (r.fora) {
      fora();
      setFalas(falas);
      return r.restam > 0 ? setLonge(true) : sair();
    }
    if (r.proximo) return fim({ textos, fala: r.fala, cena: r.cena });
    setFalas([...novas, { de: 'app', texto: r.fala }]);
  };
  if (longe) return <ForaDoTema voltar={() => setLonge(false)} sair={sair} />;
  return (
    <>
      {falas.slice(0, -1).map((f, i) => <Fala key={i} minha={f.de === 'pessoa'}>{f.texto}</Fala>)}
      {espera ? (
        <>
          <Fala minha>{falas.at(-1)!.texto}</Fala>
          <T tipo="pequeno">A IA está lendo…</T>
        </>
      ) : (
        <>
          <T tipo="titulo">{falas.at(-1)!.texto}</T>
          {falas.length > 1 ? <Denunciar key={falas.length} fala={falas.at(-1)!.texto} /> : null}
          <Campo rotulo="Sua resposta" valor={texto} mudar={setTexto} dica={dica} linhas={4} maximo={1200} />
          <Botao texto="Enviar" desligado={!texto.trim()} onPress={() => void enviar()} />
        </>
      )}
    </>
  );
}
