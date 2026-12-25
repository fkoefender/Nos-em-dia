import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { config } from '../core/config';
import type { Passo } from '../core/tipos';
import { FundoForte, T } from './base';
import { Entra, useMovimento } from './prazer';
import { cor, fonte, LARGURA } from './tema';
import { Toque } from './toque';

const NATIVO = Platform.OS !== 'web';
/** Metade da distância entre os centros, em raios. É a mesma ideia dos círculos de cada tema. */
export const DISTANCIA: Record<Passo, number> = { desalinhados: 1.12, desalinhando: 0.95, alinhando: 0.68, alinhados: 0.42 };

/** Os dois círculos andando de uma distância a outra. A parte em comum se forma sozinha, dentro do círculo azul. */
export function DoisCirculos({ de, para, raio, espera = 300 }: { de: number; para: number; raio: number; espera?: number }) {
  const mover = useMovimento();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!mover) return v.setValue(1);
    const a = Animated.timing(v, { toValue: 1, duration: 1400, delay: espera, easing: Easing.inOut(Easing.cubic), useNativeDriver: NATIVO });
    a.start();
    return () => a.stop();
  }, [mover, v, espera]);
  const x = (k: number) => v.interpolate({ inputRange: [0, 1], outputRange: [de * raio * k, para * raio * k] });
  const bola = { position: 'absolute', width: raio * 2, height: raio * 2, borderRadius: raio } as const;
  return (
    <View style={{ width: raio * 4.4, height: raio * 2, alignSelf: 'center', alignItems: 'center' }}>
      <Animated.View style={[bola, { backgroundColor: cor.sol, transform: [{ translateX: x(-1) }] }]} />
      <Animated.View style={[bola, { backgroundColor: cor.ceu, overflow: 'hidden', transform: [{ translateX: x(1) }] }]}>
        <Animated.View style={[bola, { backgroundColor: cor.coral, transform: [{ translateX: x(-2) }] }]} />
      </Animated.View>
    </View>
  );
}

/** O número sobe até o valor. */
export function Conta({ ate, espera, style }: { ate: number; espera: number; style: object }) {
  const mover = useMovimento();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!mover) return setN(ate);
    const inicio = Date.now() + espera;
    const id = setInterval(() => {
      const f = Math.max(0, Math.min(1, (Date.now() - inicio) / 900));
      setN(Math.round(ate * (1 - (1 - f) ** 3)));
      if (f === 1) clearInterval(id);
    }, 33);
    return () => clearInterval(id);
  }, [ate, espera, mover]);
  return <T style={style}>{n}</T>;
}

export const gigante = { fontFamily: fonte.titulo, fontSize: 132, lineHeight: 138, color: cor.tinta } as const;
export const grande = { fontSize: 40, lineHeight: 45 } as const;

/** Uma bolinha por item, cheia ou vazia, entrando uma a uma. */
export function Pontos({ cheios, total, espera = 1300 }: { cheios: number; total: number; espera?: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
      {Array.from({ length: total }, (_, i) => (
        <Entra key={i} de="dentro" ms={220} espera={espera + i * Math.min(70, 1400 / total)}>
          <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2.5, borderColor: cor.tinta, backgroundColor: i < cheios ? cor.tinta : 'transparent' }} />
        </Entra>
      ))}
    </View>
  );
}

export type TelaCurta = { id: string; fundo: string; claro?: boolean; corpo: ReactNode };

/** Telas curtas que passam sozinhas: tocar à direita avança, à esquerda volta, segurar para. `fim` é o que fica embaixo da última. */
export function TelasCurtas({ titulo, telas, fim }: { titulo: string; telas: TelaCurta[]; fim: (deNovo: () => void) => ReactNode }) {
  const nav = useNavigation();
  const mover = useMovimento();
  const [i, setI] = useState(0);
  const [leitor, setLeitor] = useState(false);
  const [segura, setSegura] = useState(false);
  const [v] = useState(() => new Animated.Value(0));
  const passou = useRef(0);
  const segurou = useRef(false);

  // Com leitor de tela, nada passa sozinho. No navegador, a resposta é sempre sim, então não serve.
  useEffect(() => {
    if (!NATIVO) return;
    AccessibilityInfo.isScreenReaderEnabled().then(setLeitor, () => {});
    const s = AccessibilityInfo.addEventListener('screenReaderChanged', setLeitor);
    return () => s.remove();
  }, []);

  const ultima = i === telas.length - 1;
  const sozinha = mover && !leitor && !ultima;

  const ir = (k: number) => {
    if (k < 0 || k >= telas.length) return;
    passou.current = 0;
    v.setValue(0);
    setSegura(false);
    setI(k);
  };
  useEffect(() => {
    if (!sozinha || segura) return;
    const a = Animated.timing(v, { toValue: 1, duration: config.retrospectiva.telaMs * (1 - passou.current), easing: Easing.linear, useNativeDriver: false });
    a.start(({ finished }) => {
      if (!finished) return;
      passou.current = 0;
      v.setValue(0);
      setI(i + 1);
    });
    return () => v.stopAnimation((x) => void (passou.current = x));
  }, [i, sozinha, segura, v]);

  const t = telas[i];
  const tom = t.claro ? cor.branco : cor.tinta;
  const lado = (nome: string, k: number, largura: `${number}%`) => (
    <Toque tipo="link" accessibilityRole="button" accessibilityLabel={nome} disabled={k < 0} delayLongPress={250}
      onPress={() => ir(k)}
      onLongPress={() => { segurou.current = true; setSegura(true); }}
      onPressOut={() => { if (segurou.current) setSegura(false); segurou.current = false; }}
      style={{ width: largura }} />
  );
  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: t.fundo }}>
      <View style={{ flex: 1, width: '100%', maxWidth: LARGURA, alignSelf: 'center', paddingHorizontal: 24 }}>
        <View accessible accessibilityLabel={`Tela ${i + 1} de ${telas.length}`} style={{ flexDirection: 'row', gap: 5, paddingTop: 12 }}>
          {telas.map((x, k) => (
            <View key={x.id} style={{ flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' }}>
              <View style={[StyleSheet.absoluteFill, { backgroundColor: tom, opacity: 0.25 }]} />
              {k < i || (k === i && !sozinha) ? <View style={[StyleSheet.absoluteFill, { backgroundColor: tom }]} /> : null}
              {k === i && sozinha ? <Animated.View style={{ height: 4, backgroundColor: tom, width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} /> : null}
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
          <T tipo="forte" style={{ flex: 1, color: tom }}>{titulo}</T>
        </View>
        <View key={t.id} style={{ flex: 1, justifyContent: 'center', gap: 6, paddingBottom: ultima ? 12 : 48 }}><FundoForte fundo={t.fundo}>{t.corpo}</FundoForte></View>
        {/* As áreas de toque ficam por cima do conteúdo e abaixo dos botões. */}
        {ultima ? null : <View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>{lado('Tela anterior', i - 1, '32%')}{lado('Próxima tela', i + 1, '68%')}</View>}
        {ultima ? <View style={{ gap: 6, paddingBottom: 12 }}>{fim(() => ir(0))}</View> : null}
        <Toque tipo="voltar" accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={8} onPress={() => nav.goBack()} style={{ position: 'absolute', top: 18, right: 14, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M6 6l12 12M18 6L6 18" stroke={tom} strokeWidth={2.4} strokeLinecap="round" /></Svg>
        </Toque>
      </View>
    </SafeAreaView>
  );
}

/** O convite para assistir: diz o que é antes de abrir. */
export function ConviteTelas({ titulo, detalhe, claro, onPress }: { titulo: string; detalhe: string; /** Para ficar ao lado de um cartão escuro. */ claro?: boolean; onPress: () => void }) {
  const tom = claro ? cor.tinta : cor.branco;
  return (
    <Toque tipo="link" accessibilityRole="button" accessibilityLabel={`${titulo}. ${detalhe}`} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: claro ? cor.coral : cor.tinta, borderRadius: 28, padding: 20, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: claro ? cor.tinta : cor.sol, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z" fill={claro ? cor.sol : cor.tinta} /></Svg>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T tipo="sub" style={{ color: tom }}>{titulo}</T>
        <T style={{ color: tom }}>{detalhe}</T>
      </View>
    </Toque>
  );
}
