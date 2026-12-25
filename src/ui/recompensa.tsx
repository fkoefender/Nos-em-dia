import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import { grupo } from '../content/grupos';
import { MIMO, RECOMPENSA } from '../content/juntos';
import { medidasDe, recusouTudo, rodadaPronta } from '../core/casal';
import { config } from '../core/config';
import { abrirSurpresa, semFesta, seguidasEmAlinhados, temSurpresa } from '../core/descobertas';
import { festejar } from '../nativo/vibrar';
import { Botao, T } from './base';
import { useNaTela } from './grafico';
import { useLoja } from './loja';
import { Desenho, Entra, useDescoberta, useMovimento } from './prazer';
import { dataCurta } from './tempo';
import { cor } from './tema';

const NATIVO = Platform.OS !== 'web';
const CORES = [cor.coral, cor.ceu, cor.tinta, cor.branco, cor.sol];
/** Cada papelzinho tem o seu caminho, sempre o mesmo, para a chuva não depender de sorteio. */
const PAPEIS = Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * 2 * Math.PI + (i % 3) * 0.2;
  const longe = 90 + ((i * 37) % 70);
  return { x: Math.cos(a) * longe, y: Math.sin(a) * longe * 0.7 - 50, gira: `${((i * 97) % 540) - 270}deg`, tom: CORES[i % CORES.length], l: 6 + (i % 3) * 3, redondo: i % 4 === 0 };
});

/** Sai do meio, abre e cai. Dura menos de 2 segundos e não atrapalha os toques. */
export function Confete({ vez }: { vez: number }) {
  const mover = useMovimento();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!vez || !mover) return;
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: 1700, easing: Easing.out(Easing.quad), useNativeDriver: NATIVO });
    a.start();
    return () => a.stop();
  }, [vez, mover, v]);
  if (!vez || !mover) return null;
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, right: 0, top: 70, alignItems: 'center', zIndex: 2 }}>
      {PAPEIS.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute', width: p.l, height: p.redondo ? p.l : p.l * 1.7, borderRadius: p.redondo ? p.l : 2, backgroundColor: p.tom,
            opacity: v.interpolate({ inputRange: [0, 0.05, 0.7, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, p.x] }) },
              { translateY: v.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0, p.y, p.y + 130] }) },
              { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', p.gira] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

function Vale({ rotulo, texto, embaixo }: { rotulo: string; texto: string; embaixo?: string }) {
  return (
    <Entra de="dentro" ms={420} style={{ alignSelf: 'stretch' }}>
      <View style={{ backgroundColor: cor.branco, borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: cor.coral, padding: 16, gap: 6, alignItems: 'center', transform: [{ rotate: '-1.5deg' }] }}>
        <T tipo="pequeno">{rotulo}</T>
        <T tipo="sub" style={{ textAlign: 'center' }}>{texto}</T>
        {embaixo ? <T tipo="pequeno" style={{ textAlign: 'center' }}>{embaixo}</T> : null}
      </View>
    </Entra>
  );
}

/**
 * O fim das 10 perguntas: o desenho acende um raio por resposta, vem a festa e uma ideia simples do tema para abrir.
 * A festa e o mimo seguem o mesmo sorteio da recompensa, para a falta deles não dizer nada a quem olhar a tela.
 * Na prévia, o sorteio sempre sai.
 */
export function FimDoTema({ g, em, primeiro }: { g: number; em: number; primeiro: boolean }) {
  const { e, eu, p, agora } = useLoja();
  const mover = useMovimento();
  const [recusou] = useState(() => { const r = rodadaPronta(p.grupos[g]); return !!r && recusouTudo(r); });
  const [festa] = useState(() => !recusou && (config.previa || temSurpresa(eu, g, em)) && !semFesta(e, eu, agora));
  const frase = useDescoberta(primeiro ? 'fimGrupo1' : 'resumo', { tema: grupo(g).nome });
  const [feitas, setFeitas] = useState(0);
  const [vez, setVez] = useState(0);
  /** Quantas ideias já abriu. Zero é o botão ainda fechado. */
  const [aberta, setAberta] = useState(0);
  const [pulo] = useState(() => new Animated.Value(1));
  const animar = festa && mover;
  useEffect(() => {
    if (!animar) return;
    let n = 0;
    const t = setInterval(() => {
      setFeitas(++n);
      if (n < 10) return;
      clearInterval(t);
      setVez(1);
      festejar();
      Animated.sequence([
        Animated.timing(pulo, { toValue: 1.18, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: NATIVO }),
        Animated.timing(pulo, { toValue: 1, duration: 520, easing: Easing.out(Easing.back(3)), useNativeDriver: NATIVO }),
      ]).start();
    }, 90);
    return () => clearInterval(t);
  }, [animar, pulo]);
  // Ao refazer o tema vem a ideia seguinte, e cada um dos dois começa por uma diferente.
  const ideias = MIMO.ideias[g];
  const n = (p.grupos[g]?.rodadas.filter((x) => x.fim && !x.pulada).length ?? 0) + (eu === 'B' ? 1 : 0) + aberta;
  return (
    <View style={{ backgroundColor: festa ? cor.sol : cor.branco, borderRadius: 28, padding: 22, gap: 14, alignItems: 'center' }}>
      <Confete vez={vez} />
      {recusou ? null : <Animated.View style={{ transform: [{ scale: pulo }] }}>
        <View style={{ width: 172, height: 172, borderRadius: 86, backgroundColor: cor.branco, alignItems: 'center', justifyContent: 'center' }}><Desenho feitas={animar ? feitas : 10} t={148} /></View>
      </Animated.View>}
      <T tipo="titulo" style={{ textAlign: 'center' }}>{(festa && frase) || (recusou ? 'Guardado. Não responder também vale.' : 'Suas respostas estão guardadas.')}</T>
      {!festa ? null : aberta ? (
        <>
          <Vale key={aberta} rotulo={MIMO.vale(grupo(g).nome)} texto={ideias[n % ideias.length]} embaixo={MIMO.nota} />
          <Botao jeito="texto" texto={MIMO.outra} onPress={() => setAberta(aberta + 1)} />
        </>
      ) : (
        <Botao texto={MIMO.abrir} style={{ alignSelf: 'stretch' }} onPress={() => { setAberta(1); setVez((x) => x + 1); if (mover) festejar(); }} />
      )}
    </View>
  );
}

/**
 * O tema está Alinhado: no lugar de mais uma conversa, uma comemoração e uma surpresa para abrir.
 * Sem sorteio ou com relato de sofrimento, fica só a frase, sem festa. Com risco, o resultado inteiro já saiu para os dois.
 */
export function Recompensa({ g, em }: { g: number; em: number }) {
  const { e, eu, p, agora, agir } = useLoja();
  const mover = useMovimento();
  const { caixa, vista } = useNaTela();
  const [vez, setVez] = useState(0);
  const [pulo] = useState(() => new Animated.Value(0));
  const festa = temSurpresa(eu, g, em) && !semFesta(e, eu, agora);
  useEffect(() => {
    if (!mover) return pulo.setValue(1);
    if (!vista || !festa) return;
    setVez((n) => n || 1);
    const a = Animated.timing(pulo, { toValue: 1, duration: 900, easing: Easing.out(Easing.back(2.2)), useNativeDriver: NATIVO });
    a.start();
    return () => a.stop();
  }, [mover, vista, pulo, festa]);
  const { vezes, desde, chegou } = seguidasEmAlinhados(medidasDe(e, g));
  const medalhas = (animar: boolean) => (
    <View accessible={false} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
      {Array.from({ length: Math.min(vezes, 12) }, (_, i) => {
        const m = <View key={i} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: cor.branco, alignItems: 'center', justifyContent: 'center' }}><Desenho feitas={10} t={28} /></View>;
        return animar ? <Entra key={i} de="dentro" espera={500 + i * 140}>{m}</Entra> : m;
      })}
    </View>
  );
  const conta = RECOMPENSA.conta(vezes, dataCurta(desde ?? em));
  if (!festa) {
    return (
      <View style={{ backgroundColor: cor.solClaro, borderRadius: 28, padding: 18, gap: 10, alignItems: 'center' }}>
        {medalhas(false)}
        <T style={{ textAlign: 'center' }}>{conta}</T>
      </View>
    );
  }
  const aberta = p.surpresas?.[g]?.em === em ? RECOMPENSA.vales[p.surpresas[g].i] : undefined;
  const abrir = () => {
    agir((x) => abrirSurpresa(x.pessoas[eu], g, em));
    setVez((n) => n + 1);
    if (mover) festejar();
  };
  return (
    <View ref={caixa} style={{ backgroundColor: cor.sol, borderRadius: 28, padding: 22, gap: 12, alignItems: 'center' }}>
      <Confete vez={vez} />
      <Animated.View style={{ transform: [{ scale: pulo.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }}>
        <View style={{ width: 116, height: 116, borderRadius: 58, backgroundColor: cor.branco, alignItems: 'center', justifyContent: 'center' }}><Desenho feitas={10} t={92} /></View>
      </Animated.View>
      <T tipo="titulo" style={{ textAlign: 'center' }}>{vezes > 1 ? RECOMPENSA.mantem : chegou ? RECOMPENSA.chegou : RECOMPENSA.primeira}</T>
      <T style={{ textAlign: 'center' }}>{conta}</T>
      {vezes > 1 ? medalhas(true) : null}
      {aberta ? (
        <Vale key={aberta} rotulo={RECOMPENSA.vale} texto={aberta} embaixo={RECOMPENSA.guardada} />
      ) : <Botao texto={RECOMPENSA.abrir} onPress={abrir} style={{ alignSelf: 'stretch' }} />}
    </View>
  );
}
