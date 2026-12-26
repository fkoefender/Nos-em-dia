import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, useWindowDimensions, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import { BODAS } from '../content/bodas';
import { DIAS } from '../content/dias';
import { suspenso } from '../core/casal';
import { config } from '../core/config';
import { caminhoDaBarra, comBarras, diaDe, diasAte, diasJuntos, lerDia, paraTela, proximaConta, proximasDatas, type Dia, type Trecho } from '../core/inicioJuntos';
import { fixarDias, podeFixar } from '../nativo/widget';
import { Bloco, Botao, Campo, Linha, T, Tela } from '../ui/base';
import { Xis, useFechados } from '../ui/aviso';
import { Coracao } from '../ui/coracao';
import { useNaTela } from '../ui/grafico';
import { useLoja } from '../ui/loja';
import { useMovimento } from '../ui/prazer';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';
import { Fora } from './juntos';

/** Dois anéis entrelaçados. São outros, e não os círculos dos níveis, porque o número não fala de como a relação está. */
export function Aneis({ largura }: { largura: number }) {
  return (
    <Svg width={largura} height={largura * 0.62} viewBox="0 0 100 62">
      <Circle cx={36} cy={31} r={25} fill="none" stroke={cor.tinta} strokeWidth={5} />
      <Circle cx={64} cy={31} r={25} fill="none" stroke={cor.coral} strokeWidth={5} />
    </Svg>
  );
}

/** O texto da faixa com a barra de sete em sete dias. Quando a pessoa abre o app, a barra sai do último dia em que ela abriu e anda até hoje; na chegada, o coração bate. */
function AteAProxima({ dia, n, embaixo, aperta }: { dia: Dia; n: number; embaixo: string; aperta: boolean }) {
  const { eu, p, agora, agir, voltas } = useLoja();
  const { caixa, vista } = useNaTela();
  const mover = useMovimento();
  const chave = `${eu}${n}.${voltas}`;
  const [largura, setLargura] = useState(0);
  const [passeio, setPasseio] = useState<{ chave: string; trechos: Trecho[] }>();
  const [{ i, f }, setAnda] = useState({ i: 0, f: 0 });
  const [v] = useState(() => new Animated.Value(0));
  const trechos = passeio?.trechos ?? caminhoDaBarra(p.diasVistos ? diasAte(dia, p.diasVistos) : undefined, n);
  useEffect(() => {
    if (!vista || passeio?.chave === chave) return;
    const hoje = diaDe(agora);
    setAnda({ i: 0, f: 0 });
    setPasseio({ chave, trechos: caminhoDaBarra(p.diasVistos ? diasAte(dia, p.diasVistos) : undefined, n) });
    if (p.diasVistos !== hoje) agir((x) => void (x.pessoas[eu].diasVistos = hoje));
  }, [vista, chave, passeio, p, dia, n, eu, agora, agir]);
  useEffect(() => {
    if (!passeio) return;
    const { passo, msPorDia, minimoMs, esperaMs } = config.diasJuntos;
    const fim = passeio.trechos.length - 1;
    if (!mover) return setAnda({ i: fim, f: 1 });
    let [k, inicio] = [0, Date.now() + esperaMs];
    const id = setInterval(() => {
      const ms = Math.max(minimoMs, (passeio.trechos[k].ate - passeio.trechos[k].de) * passo * msPorDia);
      const t = Math.max(0, Math.min(1, (Date.now() - inicio) / ms));
      setAnda({ i: k, f: t * t * (3 - 2 * t) });
      if (t < 1) return;
      if (k === fim) return clearInterval(id);
      if (Date.now() - inicio > ms + esperaMs) [k, inicio] = [k + 1, Date.now()];
    }, 33);
    return () => clearInterval(id);
  }, [passeio, mover]);
  const chegou = !!passeio && f === 1;
  useEffect(() => {
    v.setValue(0);
    if (!mover || !vista || !chegou) return;
    const ir = (duration: number) => Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' });
    const [batida, brilho] = [ir(900), Animated.loop(ir(2200))];
    v.setValue(0.62);
    batida.start(({ finished }) => { if (finished) brilho.start(); });
    return () => { batida.stop(); brilho.stop(); };
  }, [mover, vista, chegou, v]);
  const { alvo, de, ate } = trechos[Math.min(i, trechos.length - 1)];
  const cheia = largura * Math.max(0.06, de + (ate - de) * f);
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 6 }}>
        <T tipo="forte" style={aperta ? { fontSize: 14 } : undefined}>{DIAS.embaixo(n)}</T>
        <T tipo="pequeno" style={{ fontSize: 12, lineHeight: 17, marginLeft: 'auto' }}>
          {/* O número da ponta é sempre o que ainda vai chegar, nunca o de hoje nem um que já passou. */}
          <T tipo="forte" style={{ fontSize: 13, lineHeight: 17 }}>{alvo > n ? DIAS.numero(alvo) : DIAS.completou}</T>{alvo > n ? ` ${DIAS.embaixo(alvo)}` : ''}
        </T>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
        <T tipo="pequeno" style={{ flexShrink: 1, fontSize: 12, lineHeight: 17 }}>{embaixo}</T>
        <View ref={caixa} onLayout={(x) => setLargura(x.nativeEvent.layout.width)} style={{ flexGrow: 1, flexBasis: 46, height: 18, justifyContent: 'center' }}>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: cor.branco, overflow: 'hidden' }}>
            <View style={{ height: 10, width: cheia, borderRadius: 5, backgroundColor: cor.coral, overflow: 'hidden' }}>
              <Animated.View style={{ width: 16, height: 10, backgroundColor: cor.branco, opacity: chegou ? 0.5 : 0, transform: [{ translateX: v.interpolate({ inputRange: [0, 0.7, 1], outputRange: [-16, Math.max(1, cheia), Math.max(1, cheia)] }) }] }} />
            </View>
            {Array.from({ length: config.diasJuntos.passo - 1 }, (_, k) => <View key={k} style={{ position: 'absolute', left: `${((k + 1) / config.diasJuntos.passo) * 100}%`, width: 1.5, height: 10, backgroundColor: cor.ceuClaro }} />)}
          </View>
          <Animated.View style={{ position: 'absolute', left: Math.max(-4, Math.min(largura - 22, cheia - 13)), transform: [{ scale: v.interpolate({ inputRange: [0, 0.62, 0.72, 0.82, 0.92, 1], outputRange: [1, 1, 1.25, 1, 1.15, 1] }) }] }}>
            <Coracao sol="calmo" t={26} />
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

/** No Início, em uma faixa: o número do casal. Sem data confirmada, o convite para marcar, que fecha no X e não volta. */
export function FaixaDosDias({ convida }: { /** Falso enquanto há coisa mais importante para começar. */ convida: boolean }) {
  const nav = useNavigation();
  const { e, eu, agora } = useLoja();
  const { fechou, fechar } = useFechados();
  const { width } = useWindowDimensions();
  if (!e.casal.ativo || suspenso(e)) return null;
  const { inicioJuntos: dia, inicioProposto: x } = e.casal;
  const chave = x ? `dias${x.dia}${x.de}` : 'fixo:dias';
  if (!dia && (!convida || fechou(chave))) return null;
  const n = dia ? diasJuntos(dia, agora) : 0;
  const especial = dia ? proximasDatas(dia, agora).find((y) => !y.faltam) : undefined;
  const embaixo = x ? (x.de === eu ? DIAS.resumoMarcada : DIAS.resumoConfirmar) : dia ? (especial ? DIAS.hoje(especial) : DIAS.desde(paraTela(dia))) : DIAS.marcar;
  // Em tela muito estreita, a barra tiraria o lugar da data.
  const barra = !!dia && !x && width >= 350;
  const aperta = barra && width < 380;
  const { alvo, faltam } = proximaConta(n);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: cor.ceuClaro, borderRadius: 20 }}>
      <Toque tipo="link" accessibilityRole="button" accessibilityLabel={`${dia ? DIAS.resumo(n) : DIAS.nome}. ${embaixo}${barra ? `. ${DIAS.proxima(faltam, alvo)}` : ''}`} onPress={() => nav.navigate('Dias')} style={({ pressed }) => ({ flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 10, paddingHorizontal: 14, opacity: pressed ? 0.6 : 1 })}>
        <Aneis largura={aperta ? 34 : 40} />
        {dia ? <T tipo="grande" style={{ fontSize: aperta ? 25 : 29, lineHeight: 36 }}>{DIAS.numero(n)}</T> : null}
        {barra ? <AteAProxima dia={dia} n={n} embaixo={embaixo} aperta={aperta} /> : (
          <View style={{ flex: 1 }}>
            <T tipo="forte">{dia ? DIAS.embaixo(n) : DIAS.nome}</T>
            <T tipo="pequeno">{embaixo}</T>
          </View>
        )}
      </Toque>
      {dia ? null : <Xis de={DIAS.nome} fechar={() => fechar(chave)} />}
    </View>
  );
}

export function Dias() {
  const nav = useNavigation();
  const { e, eu, par, agora, fazer } = useLoja();
  const [texto, setTexto] = useState('');
  const [editando, setEditando] = useState(false);
  const [erro, setErro] = useState(false);
  const [tirando, setTirando] = useState(false);
  const [recado, setRecado] = useState('');
  if (!e.casal.ativo || suspenso(e)) return <Fora titulo={DIAS.nome} />;
  const { inicioJuntos: dia, inicioProposto: proposta } = e.casal;
  const n = dia ? diasJuntos(dia, agora) : 0;
  const noWidget = dia ? n : 1000;
  const guardar = () => {
    const lido = lerDia(texto, agora);
    if (!lido) return setErro(true);
    fazer('proporInicio', { dia: lido });
    setTexto('');
    setErro(false);
    setEditando(false);
  };
  const escrever = editando || (!dia && !proposta);
  return (
    <Tela voltar ajuda titulo={DIAS.nome}>
      {dia ? (
        <View accessible style={{ backgroundColor: cor.ceuClaro, borderRadius: 28, padding: 24, alignItems: 'center', gap: 4 }}>
          <Aneis largura={110} />
          <T tipo="grande" style={{ fontSize: 60, lineHeight: 68, marginTop: 8 }}>{DIAS.numero(n)}</T>
          <T tipo="sub">{DIAS.embaixo(n)}</T>
          <T tipo="pequeno">{DIAS.desde(paraTela(dia))}</T>
        </View>
      ) : null}

      {proposta && !editando ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="forte">{proposta.de === eu ? DIAS.espera(paraTela(proposta.dia)) : DIAS.confirme(e.pessoas[par].apelido, paraTela(proposta.dia))}</T>
          {proposta.de === eu ? null : <Botao texto={DIAS.sim} onPress={() => fazer('confirmarInicio', { dia: proposta.dia })} />}
          <Botao jeito="contorno" texto={proposta.de === eu ? DIAS.outra : DIAS.nao} onPress={() => setEditando(true)} />
          {proposta.de === eu ? <Botao jeito="texto" texto={DIAS.desistir} onPress={() => fazer('cancelarInicio')} /> : null}
        </Bloco>
      ) : null}

      {escrever ? (
        <Bloco>
          <T tipo="sub">{DIAS.quando}</T>
          <T>{DIAS.como}</T>
          <Campo numeros rotulo={DIAS.quando} valor={texto} mudar={(t) => { setErro(false); setTexto(comBarras(t)); }} dica={DIAS.dica} linhas={1} maximo={10} />
          {erro ? <T tipo="forte">{DIAS.invalida}</T> : null}
          <Botao texto={DIAS.guardar} desligado={texto.length < 10} onPress={guardar} />
          {editando ? <Botao jeito="texto" texto="Voltar" onPress={() => { setEditando(false); setErro(false); }} /> : null}
        </Bloco>
      ) : null}

      {dia ? (
        <>
          <T tipo="sub" style={{ marginTop: 6 }}>{DIAS.datas}</T>
          {proximasDatas(dia, agora).map((x) => (
            <View key={x.tipo} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: cor.linha, paddingBottom: 12 }}>
              <View style={{ flex: 1 }}>
                <T tipo="forte">{DIAS.data(x)}</T>
                <T tipo="pequeno">{paraTela(x.dia)}</T>
              </View>
              <T tipo={x.faltam ? 'corpo' : 'forte'}>{DIAS.faltam(x.faltam)}</T>
            </View>
          ))}
        </>
      ) : null}

      {config.previa || podeFixar ? (
        <>
          <T tipo="sub" style={{ marginTop: 6 }}>{DIAS.widget.titulo}</T>
          <T>{DIAS.widget.explica}{dia ? '' : ` ${DIAS.widget.semData}`}</T>
          <View accessible style={{ alignSelf: 'center', width: 160, height: 160, borderRadius: 24, padding: 14, backgroundColor: cor.ceuClaro, alignItems: 'center', justifyContent: 'center' }}>
            <Aneis largura={56} />
            <T tipo="titulo" style={{ fontSize: 34, lineHeight: 40, marginTop: 4 }}>{DIAS.numero(noWidget)}</T>
            <T tipo="pequeno" style={{ color: cor.tinta }}>{DIAS.embaixo(noWidget)}</T>
          </View>
          {podeFixar ? <Botao jeito="contorno" texto={DIAS.widget.botao} onPress={() => fixarDias().then((ok) => setRecado(ok ? '' : DIAS.widget.como), () => setRecado(DIAS.widget.como))} /> : <T tipo="pequeno">{DIAS.widget.previa}</T>}
          {recado ? <T tipo="pequeno">{recado}</T> : null}
        </>
      ) : null}

      {e.casal.uniao ? null : <Linha titulo={BODAS.nome} detalhe={BODAS.linha} onPress={() => nav.navigate('Bodas')} />}

      {dia && !proposta && !escrever ? (
        <View style={{ marginTop: 6 }}>
          <Botao jeito="contorno" texto={DIAS.mudar} onPress={() => { setTexto(paraTela(dia)); setEditando(true); }} />
          {tirando ? (
            <Bloco fundo={cor.solClaro} style={{ marginTop: 10 }}>
              <T>{DIAS.tirarAviso}</T>
              <Botao jeito="contorno" texto={DIAS.tirarMesmo} onPress={() => { fazer('tirarInicio'); setTirando(false); }} />
              <Botao jeito="texto" texto="Voltar" onPress={() => setTirando(false)} />
            </Bloco>
          ) : <Botao jeito="texto" texto={DIAS.tirar} onPress={() => setTirando(true)} />}
        </View>
      ) : null}
    </Tela>
  );
}
