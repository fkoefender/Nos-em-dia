import { useNavigation } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { grupo } from '../content/grupos';
import { CONTESTAR } from '../content/textos';
import * as A from '../core/acoes';
import { config } from '../core/config';
import type { Conferencia } from '../core/tipos';
import { Aviso, useFechados } from './aviso';
import { Bloco, Botao, T } from './base';
import { useLoja } from './loja';
import { cor } from './tema';
import { dataCurta } from './tempo';

const C = CONTESTAR.pedido;
export const nomeDoTema = (g: number) => (g ? grupo(g).nome : CONTESTAR.semUmTema);

/** Ao abrir e a cada volta ao app, pergunta se a resposta chegou. Os pedidos apagados em outro celular também somem daqui. */
function useRespostas() {
  const { eu, p, agir, sinc, voltas } = useLoja();
  useEffect(() => {
    if (p.conferencias?.length) void sinc.conferencia.ver().then((l) => { if (l) agir((x) => void (x.pessoas[eu].conferencias = l)); });
  }, [voltas]);
}
const avisoDe = (x: Conferencia) => `resposta-${x.id}`;

/** No Início, até a pessoa abrir ou fechar. */
export function AvisoDaResposta() {
  const nav = useNavigation();
  const { p } = useLoja();
  const { fechou, fechar } = useFechados();
  useRespostas();
  const x = p.conferencias?.find((y) => y.resposta && !fechou(avisoDe(y)));
  if (!x) return null;
  return <Aviso titulo={C.aviso} fechar={() => fechar(avisoDe(x))}><Botao sigiloso jeito="contorno" texto={C.abrir} onPress={() => nav.navigate('Contestar')} /></Aviso>;
}

function Pedido({ x, novo }: { x: Conferencia; /** Acabou de ser enviado, e o título da página já diz até quando. */ novo?: boolean }) {
  const { eu, agora, agir, sinc } = useLoja();
  const { fechou, fechar } = useFechados();
  const [aberto, setAberto] = useState(false);
  const [certeza, setCerteza] = useState(false);
  const [falhou, setFalhou] = useState(false);
  // Quem já leu aqui não precisa do aviso no Início.
  useEffect(() => { if (x.resposta && !fechou(avisoDe(x))) fechar(avisoDe(x)); }, [!!x.resposta]);
  const apagar = async () => {
    const foi = await sinc.conferencia.apagar(x.id);
    if (foi) agir((y) => A.apagarConferencia(y, eu, x.id));
    else setFalhou(true);
  };
  const semMargem = { alignSelf: 'flex-start', paddingHorizontal: 0 } as const;
  return (
    <Bloco fundo={x.resposta ? cor.solClaro : undefined}>
      <T tipo="pequeno">{nomeDoTema(x.grupo)}, {dataCurta(x.em)}</T>
      {x.resposta ? <><T tipo="sub">{C.resposta}</T><T>{x.resposta.texto}</T></> : novo ? null : <T tipo="forte">{agora > x.ate ? C.passou : C.ate(dataCurta(x.ate))}</T>}
      {aberto ? <T>“{x.texto}”</T> : null}
      {certeza ? (
        <>
          <T>{C.certeza}</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Botao sigiloso style={{ flex: 1 }} texto={C.agora} onPress={() => void apagar()} />
            <Botao sigiloso style={{ flex: 1 }} jeito="contorno" texto={C.voltar} onPress={() => { setCerteza(false); setFalhou(false); }} />
          </View>
          {falhou ? <T tipo="forte">{C.falhou}</T> : null}
        </>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 22 }}>
          <Botao sigiloso jeito="texto" style={semMargem} texto={aberto ? C.fechar : C.ver} onPress={() => setAberto(!aberto)} />
          <Botao sigiloso jeito="texto" style={semMargem} texto={C.apagar} onPress={() => setCerteza(true)} />
        </View>
      )}
      {config.previa && !x.resposta ? <Botao sigiloso jeito="contorno" texto={C.exemplo} onPress={() => agir((y, em) => void (y.pessoas[eu].conferencias!.find((z) => z.id === x.id)!.resposta = { texto: C.exemploTexto, em }))} /> : null}
    </Bloco>
  );
}

/** Os pedidos enviados, do mais novo ao mais antigo. `so`: apenas o que acabou de sair. */
export function PedidosEnviados({ so }: { so?: string }) {
  const { p } = useLoja();
  useRespostas();
  const lista = (p.conferencias ?? []).filter((x) => !so || x.id === so).reverse();
  if (!lista.length) return null;
  return (
    <>
      {so ? null : <T tipo="sub">{C.titulo}</T>}
      {lista.map((x) => <Pedido key={x.id} x={x} novo={!!so} />)}
    </>
  );
}
