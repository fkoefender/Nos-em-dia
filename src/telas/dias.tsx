import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { BODAS } from '../content/bodas';
import { DIAS } from '../content/dias';
import { suspenso } from '../core/casal';
import { config } from '../core/config';
import { alemDe, comBarras, FORMATOS, lerDia, paraTela, proximasDatas, proximoFormato, tempoJuntos, type Dia, type Formato } from '../core/inicioJuntos';
import { fixarDias, podeFixar } from '../nativo/widget';
import { Bloco, Botao, Campo, Linha, T, Tela } from '../ui/base';
import { Xis, useFechados } from '../ui/aviso';
import { Coracao } from '../ui/coracao';
import { useNaTela } from '../ui/grafico';
import { useLoja } from '../ui/loja';
import { useMovimento } from '../ui/prazer';
import { Regras } from '../ui/regras';
import { cor, LARGURA } from '../ui/tema';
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

const NATIVO = Platform.OS !== 'web';
const suave = (t: number) => t * t * (3 - 2 * t);

/** O número do casal. Quando o formato muda, ele sobe do zero até o valor; quando o tempo vira, dá um pulinho. */
function Numero({ n, formato, tam, cresce, meio, sobe }: { n: number; formato: Formato; tam: number; /** Até quanto a letra grande do celular aumenta o número. */ cresce: number; meio?: boolean; /** Sobe também ao aparecer. */ sobe?: boolean }) {
  const mover = useMovimento();
  const [f, setF] = useState(sobe ? 0 : 1);
  const [v] = useState(() => new Animated.Value(1));
  const visto = useRef(sobe ? undefined : formato);
  const antes = useRef({ n, formato });
  useEffect(() => {
    const trocou = visto.current !== formato;
    visto.current = formato;
    if (!mover) return setF(1);
    if (!trocou) return;
    const inicio = Date.now();
    const id = setInterval(() => {
      const t = Math.min(1, (Date.now() - inicio) / 850);
      setF(1 - (1 - t) ** 3);
      if (t === 1) clearInterval(id);
    }, 33);
    return () => clearInterval(id);
  }, [formato, mover]);
  useEffect(() => {
    const virou = antes.current.formato === formato && antes.current.n !== n;
    antes.current = { n, formato };
    if (!virou || !mover) return;
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: 420, easing: Easing.linear, useNativeDriver: NATIVO });
    a.start();
    return () => { a.stop(); v.setValue(1); };
  }, [n, formato, mover, v]);
  const letra = { fontSize: tam, lineHeight: Math.round(tam * 1.16) };
  const certo = DIAS.numero(n, formato);
  return (
    <Animated.View style={{ transform: [{ scale: v.interpolate({ inputRange: [0, 0.35, 1], outputRange: [1, 1.12, 1] }) }] }}>
      {/* O valor final já guarda o lugar: enquanto o número sobe, nada em volta se mexe. */}
      <T tipo="grande" cresce={cresce} style={[letra, f < 1 && { opacity: 0 }]}>{certo}</T>
      {f < 1 ? <View style={{ position: 'absolute', top: 0, left: meio ? -30 : 0, right: -30 }}><T tipo="grande" cresce={cresce} style={[letra, meio && { textAlign: 'center' }]}>{DIAS.numero(Math.max(1, Math.round(n * f)), formato)}</T></View> : null}
    </Animated.View>
  );
}

/** A palavra do formato, com as setinhas de troca: cada toque leva ao próximo. O lugar do toque é maior que o desenho. */
function Trocar({ n, formato, tam, trocar }: { n: number; formato: Formato; tam: number; trocar: () => void }) {
  return (
    <Toque tipo="escolha" accessibilityRole="button" accessibilityLabel={DIAS.trocar(formato, proximoFormato(formato))} onPress={trocar} style={{ paddingVertical: 8, marginVertical: -8, paddingHorizontal: 6, marginHorizontal: -6 }}>
      {({ pressed }) => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 30, paddingLeft: 11, paddingRight: 9, borderRadius: 15, backgroundColor: pressed ? cor.ceu : cor.branco }}>
          <T tipo="forte" style={{ fontSize: tam, lineHeight: tam + 6 }}>{DIAS.unidade(n, formato)}</T>
          <Svg width={10} height={16} viewBox="0 0 10 16"><Path d="M1.5 6L5 2.5 8.5 6M1.5 10L5 13.5 8.5 10" stroke={cor.tinta} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
        </View>
      )}
    </Toque>
  );
}

/** Um desenho só, para a barra andar sem refazer o coração a cada passo. */
const CORACAO = <Coracao sol="calmo" t={26} />;
/** Em quantas partes a barra se divide: os 7 dias, ou os quartos da hora e do minuto. O mês não se divide em partes iguais. */
const PARTES: Record<Formato, number> = { dias: config.diasJuntos.passo, meses: 1, horas: 4, minutos: 4 };
/** Em segundos: quando uma hora ou um minuto se completa, o coração volta depressa ao começo, em vez de sumir de um lado e surgir do outro. */
const VOLTA = 0.45;

/**
 * A barra até o próximo número. Cada vez que o app abre ou o formato muda, ela sai do começo e anda até agora; na chegada, o coração bate.
 * Em dias, anda um dia por vez, e no primeiro fica parada. Em horas e minutos, depois de chegar, segue com o relógio.
 */
function AteOProximo({ dia, formato }: { dia: Dia; formato: Formato }) {
  const { e, eu, voltas } = useLoja();
  const { caixa, vista } = useNaTela();
  const mover = useMovimento();
  const { n, andou: hoje, passo } = tempoJuntos(dia, formato, Date.now() + e.relogio);
  const vivo = formato === 'horas' || formato === 'minutos';
  const chave = `${eu}${voltas}${formato}${vivo ? '' : `${n}.${hoje}`}`;
  const [largura, setLargura] = useState(0);
  const [saida, setSaida] = useState<string>();
  const [feito, setFeito] = useState({ de: '', f: 0 });
  const [, seguir] = useState(0);
  const [v] = useState(() => new Animated.Value(0));
  const { msPorDia, esperaMs, msAteAgora } = config.diasJuntos;
  const dura = formato === 'dias' ? hoje * msPorDia : msAteAgora;
  useEffect(() => { if (vista) setSaida(chave); }, [vista, chave]);
  useEffect(() => {
    if (!saida || !mover) return;
    const inicio = Date.now() + esperaMs;
    const id = setInterval(() => {
      const f = Math.max(0, Math.min(1, (Date.now() - inicio) / Math.max(1, dura)));
      setFeito({ de: saida, f });
      if (f === 1) clearInterval(id);
    }, 33);
    return () => clearInterval(id);
  }, [saida, mover, dura, esperaMs]);
  const f = !mover ? 1 : feito.de === chave ? feito.f : 0;
  const segundos = formato === 'minutos' ? hoje : hoje * 60;
  const voltando = vivo && f === 1 && mover && segundos < VOLTA ? passo * (1 - suave(segundos / VOLTA)) : 0;
  // Cada dia começa e termina devagar, para dar para ver um de cada vez.
  const andou = formato === 'dias' ? Math.floor(f * hoje) + suave((f * hoje) % 1) : Math.max(voltando, suave(f) * hoje);
  const chegou = f === 1 && (vivo || hoje > 0);
  const aoVivo = vivo && chegou && mover && vista;
  useEffect(() => {
    if (!aoVivo) return;
    let t: ReturnType<typeof setTimeout>;
    const andar = () => {
      const s = ((Date.now() + e.relogio) % 60_000) / 1000;
      t = setTimeout(() => { seguir((x) => x + 1); andar(); }, s < VOLTA ? 33 : Math.min(formato === 'minutos' ? 200 : 5000, (60 - s) * 1000 + 5));
    };
    andar();
    return () => clearTimeout(t);
  }, [aoVivo, formato, e.relogio]);
  // Em horas e minutos, cada número novo também faz o coração bater.
  useEffect(() => {
    v.setValue(0);
    if (!mover || !vista || !chegou) return;
    const ir = (duration: number) => Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: NATIVO });
    const [batida, brilho] = [ir(900), Animated.loop(ir(2200))];
    v.setValue(0.62);
    batida.start(({ finished }) => { if (finished && !vivo) brilho.start(); });
    return () => { batida.stop(); brilho.stop(); };
  }, [mover, vista, chegou, vivo, n, v]);
  const cheia = (largura * andou) / passo;
  const partes = PARTES[formato];
  return (
    <View ref={caixa} onLayout={(x) => setLargura(x.nativeEvent.layout.width)} style={{ flexGrow: 1, flexBasis: 40, height: 18, justifyContent: 'center' }}>
      <View style={{ height: 10, borderRadius: 5, backgroundColor: cor.branco, overflow: 'hidden' }}>
        <View style={{ height: 10, width: cheia, borderRadius: 5, backgroundColor: cor.coral, overflow: 'hidden' }}>
          {vivo ? null : <Animated.View style={{ width: 16, height: 10, backgroundColor: cor.branco, opacity: chegou ? 0.5 : 0, transform: [{ translateX: v.interpolate({ inputRange: [0, 0.7, 1], outputRange: [-16, Math.max(1, cheia), Math.max(1, cheia)] }) }] }} />}
        </View>
        {Array.from({ length: partes - 1 }, (_, k) => <View key={k} style={{ position: 'absolute', left: `${((k + 1) / partes) * 100}%`, width: 1.5, height: 10, backgroundColor: cor.ceuClaro }} />)}
      </View>
      {/* O coração anda o mesmo tanto a cada passo e sempre cobre a ponta cheia, sem sair da barra. */}
      <Animated.View style={{ position: 'absolute', left: -4 + ((largura - 18) * andou) / passo, transform: [{ scale: v.interpolate({ inputRange: [0, 0.62, 0.72, 0.82, 0.92, 1], outputRange: [1, 1, 1.25, 1, 1.15, 1] }) }] }}>{CORACAO}</Animated.View>
    </View>
  );
}

/** Aparece, mas o toque passa por ele e o leitor de tela também: quem fala por tudo é o botão de trás. */
const Enfeite = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View pointerEvents="none" aria-hidden style={style}>{children}</View>;

/** No Início, em uma faixa: o número do casal, no formato que a pessoa escolheu. Sem data confirmada, o convite para marcar, que fecha no X e não volta. */
export function FaixaDosDias({ convida }: { /** Falso enquanto há coisa mais importante para começar. */ convida: boolean }) {
  const nav = useNavigation();
  const { e, eu, p, agora, agir } = useLoja();
  const { fechou, fechar } = useFechados();
  const { width, fontScale } = useWindowDimensions();
  const trocou = useRef(0);
  if (!e.casal.ativo || suspenso(e)) return null;
  const { inicioJuntos: dia, inicioProposto: x } = e.casal;
  const formato = p.formatoDosDias ?? 'dias';
  const trocar = () => {
    trocou.current = Date.now();
    agir((y) => void (y.pessoas[eu].formatoDosDias = proximoFormato(formato)));
  };
  // O botão de trocar muda de lugar com o tamanho do número. Um toque logo em seguida, que caia ao lado dele, ainda é de quem está trocando.
  const abrir = () => (Date.now() - trocou.current < 900 ? trocar() : nav.navigate('Dias'));
  if (!dia) {
    const chave = x ? `dias${x.dia}${x.de}` : 'fixo:dias';
    if (!convida || fechou(chave)) return null;
    const falta = x ? (x.de === eu ? DIAS.resumoMarcada : DIAS.resumoConfirmar) : DIAS.marcar;
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: cor.ceuClaro, borderRadius: 20 }}>
        <Toque tipo="link" accessibilityRole="button" accessibilityLabel={`${DIAS.nome}. ${falta}`} onPress={abrir} style={({ pressed }) => ({ flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 10, paddingHorizontal: 14, opacity: pressed ? 0.6 : 1 })}>
          <Aneis largura={40} />
          <View style={{ flex: 1 }}>
            <T tipo="forte">{DIAS.nome}</T>
            <T tipo="pequeno">{falta}</T>
          </View>
        </Toque>
        <Xis de={DIAS.nome} fechar={() => fechar(chave)} />
      </View>
    );
  }
  const { n, alvo, andou, passo } = tempoJuntos(dia, formato, agora);
  const especial = proximasDatas(dia, agora).find((y) => !y.faltam);
  const embaixo = x ? (x.de === eu ? DIAS.resumoMarcada : DIAS.resumoConfirmar) : especial ? DIAS.hoje(especial) : DIAS.desde(paraTela(dia));
  // Em tela muito estreita, a barra tiraria o lugar da data.
  const barra = !x && width >= 350;
  const aperta = width < 380;
  const letra = aperta ? 14 : 16;
  const primeiro = !n && formato === 'dias';
  // O número encolhe só o que precisa para a linha caber: em minutos, ele passa de um milhão. Se nem assim couber, saem as alianças.
  const sobra = Math.min(width, LARGURA) - 121 - letra * fontScale * 0.53 * (DIAS.unidade(n, formato).length + (primeiro ? DIAS.primeiro : DIAS.juntos).length);
  const alianca = aperta ? 32 : 38;
  const cabe = (x: number) => Math.min(aperta ? 26 : 29, x / (DIAS.numero(n, formato).length * 0.56 * Math.min(fontScale, 1.2)));
  const comAneis = cabe(sobra - alianca - 9) >= 17;
  const tam = Math.max(17, cabe(comAneis ? sobra - alianca - 9 : sobra));
  const mini = { fontSize: 12, lineHeight: 17 };
  // Com a letra grande do celular, a barra desce para a linha dela, e a data e o próximo número ficam lado a lado.
  const letraGrande = fontScale > 1.1;
  const palavra = (t: string) => <Enfeite><T tipo="forte" style={{ fontSize: letra }}>{t}</T></Enfeite>;
  return (
    <View style={{ backgroundColor: cor.ceuClaro, borderRadius: 20 }}>
      <Toque tipo="link" accessibilityRole="button" accessibilityLabel={`${DIAS.resumo(n, formato)}. ${embaixo}${barra && formato !== 'minutos' ? `. ${DIAS.proxima(Math.ceil(passo - andou), alvo, formato)}` : ''}`} onPress={abrir} style={({ pressed }) => [StyleSheet.absoluteFill, { borderRadius: 20, backgroundColor: pressed ? cor.linha : 'transparent' }]} />
      <View pointerEvents="box-none" style={{ paddingVertical: 9, paddingHorizontal: 14, gap: 3 }}>
        <View pointerEvents="box-none" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 7, minHeight: aperta ? 30 : 34 }}>
          <Enfeite style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            {comAneis ? <Aneis largura={alianca} /> : null}
            <Numero n={n} formato={formato} tam={tam} cresce={1.2} />
          </Enfeite>
          {primeiro ? palavra(DIAS.primeiro) : null}
          <Trocar n={n} formato={formato} tam={letra} trocar={trocar} />
          {primeiro ? null : palavra(DIAS.juntos)}
        </View>
        <Enfeite style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 9 }}>
          <T tipo="pequeno" style={barra ? mini : undefined}>{embaixo}</T>
          {barra && !letraGrande ? <AteOProximo dia={dia} formato={formato} /> : null}
          {barra ? <T tipo="pequeno" style={[mini, { marginLeft: 'auto' }]}><T tipo="forte" style={{ fontSize: 13, lineHeight: 17 }}>{DIAS.numero(alvo, formato)}</T>{` ${formato === 'minutos' || (aperta && formato === 'horas') ? DIAS.unidade(alvo, formato) : DIAS.embaixo(alvo, formato)}`}</T> : null}
          {barra && letraGrande ? <View style={{ width: '100%', flexDirection: 'row' }}><AteOProximo dia={dia} formato={formato} /></View> : null}
        </Enfeite>
      </View>
    </View>
  );
}

/** Os quatro formatos, na página. O fundo escuro desliza até o que foi tocado. */
function Formatos({ formato }: { formato: Formato }) {
  const { eu, agir } = useLoja();
  const mover = useMovimento();
  const { width } = useWindowDimensions();
  const [largura, setLargura] = useState(0);
  const i = FORMATOS.indexOf(formato);
  const [v] = useState(() => new Animated.Value(i));
  useEffect(() => {
    if (!mover) return v.setValue(i);
    const a = Animated.timing(v, { toValue: i, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVO });
    a.start();
    return () => a.stop();
  }, [i, mover, v]);
  const cada = largura / FORMATOS.length;
  return (
    <View style={{ alignSelf: 'stretch', marginTop: 14, padding: 4, borderRadius: 26, backgroundColor: cor.branco }}>
      <View accessibilityRole="radiogroup" accessibilityLabel={DIAS.verEm} onLayout={(x) => setLargura(x.nativeEvent.layout.width)} style={{ flexDirection: 'row' }}>
        {largura ? <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: cada, borderRadius: 22, backgroundColor: cor.tinta, transform: [{ translateX: Animated.multiply(v, cada) }] }} /> : null}
        {FORMATOS.map((x) => (
          <Toque key={x} tipo="escolha" accessibilityRole="radio" accessibilityState={{ checked: x === formato }} aria-checked={x === formato} onPress={() => agir((y) => void (y.pessoas[eu].formatoDosDias = x))} style={({ pressed }) => ({ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: !largura && x === formato ? cor.tinta : 'transparent', opacity: pressed ? 0.6 : 1 })}>
            <T tipo="forte" cresce={1.1} style={{ fontSize: width < 350 ? 13 : 15, lineHeight: 20, color: x === formato ? cor.branco : cor.tinta }}>{DIAS.formatos[x]}</T>
          </Toque>
        ))}
      </View>
    </View>
  );
}

/** O que já passou do número cheio. Em minutos, são os segundos, que correm enquanto a página está aberta. */
function EMais({ dia, formato }: { dia: Dia; formato: Formato }) {
  const { e } = useLoja();
  const naFrente = useIsFocused();
  const [, seguir] = useState(0);
  const corre = naFrente && formato === 'minutos';
  useEffect(() => {
    if (!corre) return;
    let t: ReturnType<typeof setTimeout>;
    const marcar = () => { t = setTimeout(() => { seguir((x) => x + 1); marcar(); }, 1000 - ((Date.now() + e.relogio) % 1000) + 10); };
    marcar();
    return () => clearTimeout(t);
  }, [corre, e.relogio]);
  return <T tipo="pequeno" style={{ color: cor.tinta, minHeight: 20, textAlign: 'center' }}>{DIAS.eMais(alemDe(dia, formato, Date.now() + e.relogio))}</T>;
}

export function Dias() {
  const nav = useNavigation();
  const { e, eu, par, p, agora, fazer } = useLoja();
  const { width } = useWindowDimensions();
  const [texto, setTexto] = useState('');
  const [editando, setEditando] = useState(false);
  const [erro, setErro] = useState(false);
  const [tirando, setTirando] = useState(false);
  const [recado, setRecado] = useState('');
  if (!e.casal.ativo || suspenso(e)) return <Fora titulo={DIAS.nome} />;
  const { inicioJuntos: dia, inicioProposto: proposta } = e.casal;
  const formato = p.formatoDosDias ?? 'dias';
  const n = dia ? tempoJuntos(dia, formato, agora).n : 0;
  // O widget acompanha dias e meses. Horas e minutos ficariam atrasados nele.
  const doWidget: Formato = formato === 'meses' ? 'meses' : 'dias';
  const noWidget = dia ? tempoJuntos(dia, doWidget, agora).n : doWidget === 'meses' ? 12 : 1000;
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
        <View>
          <View style={{ backgroundColor: cor.ceuClaro, borderRadius: 28, padding: 20, paddingTop: 24, alignItems: 'center' }}>
            <View accessible accessibilityLabel={`${DIAS.resumo(n, formato)}. ${DIAS.desde(paraTela(dia))}`} style={{ alignItems: 'center', gap: 4 }}>
              <Aneis largura={110} />
              <View style={{ marginTop: 8, height: 70, justifyContent: 'center' }}><Numero meio sobe n={n} formato={formato} cresce={1} tam={Math.min(60, (Math.min(width, LARGURA) - 80) / (DIAS.numero(n, formato).length * 0.56))} /></View>
              <T tipo="sub">{DIAS.embaixo(n, formato)}</T>
              <EMais dia={dia} formato={formato} />
              <T tipo="pequeno">{DIAS.desde(paraTela(dia))}</T>
            </View>
            <Formatos formato={formato} />
          </View>
          <Regras o="juntos" de={DIAS.nome} />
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
            <T tipo="titulo" style={{ fontSize: 34, lineHeight: 40, marginTop: 4 }}>{DIAS.numero(noWidget, doWidget)}</T>
            <T tipo="pequeno" style={{ color: cor.tinta }}>{DIAS.embaixo(noWidget, doWidget)}</T>
          </View>
          {dia && formato !== doWidget ? <T tipo="pequeno" style={{ textAlign: 'center' }}>{DIAS.widget.soNoApp}</T> : null}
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
