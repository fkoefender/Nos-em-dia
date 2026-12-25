import { useEffect, useId, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { CORACAO, QUADRO } from '../core/coracoes';

/** Os desenhos do fogo são nossos. A labareda curva cabe em 10 por 16, e a que se solta, em 6 por 16. */
const CURVA = 'M7.6 0 C6.6 4.6 10 6.6 9.4 11.4 C9 14.6 7.2 16 5 16 C2.4 16 0.4 14.4 0.4 11.6 C0.4 7.4 6 6.4 7.6 0 Z';
const SOLTA = 'M3.8 0 C3.6 4 5.8 6 5.4 10 C5.2 13 4 14.4 2.6 16 C2.8 13.6 0.6 12 0.6 8.8 C0.6 5.4 3.2 3.6 3.8 0 Z';
const [AMARELO, LARANJA, PALHA] = ['#FFD21F', '#FF7A2E', '#FFE79A'];
const VOLTA = 1650;
/** Quantas vezes o fogo sobe em cada volta do relógio: uma a cada 0,55 segundo. */
const SUBIDAS = 3;
/** As labaredas presas ao fundo: centro, largura, altura, ritmo, atraso e para que lado a ponta vira. */
const PRESAS = [
  [12.4, 4.2, 5.4, 3, 0.1, 1], [27.6, 4.2, 5.4, 3, 0.6, -1], [16.4, 5.6, 9, 3, 0.35, 1], [23.8, 5.6, 9, 3, 0.85, -1], [20.2, 4.6, 5, 5, 0.2, 1],
] as const;
/** As que se soltam e sobem, uma de cada lado, sempre alternadas: onde nascem, quanto vão para o meio, atraso e lado. */
const SOLTAS = [[12.2, 1.6, 0, 1], [27.8, -1.6, 0.5, -1]] as const;
const onda = (z: number, ritmo: number, atraso: number) => Math.sin(2 * Math.PI * (z * ritmo + atraso));

/** Um relógio só para todo o coração. Cada parte lê dele o próprio ritmo, e a volta fecha sem salto. */
export function useChamas(mover: boolean) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!mover) return;
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: VOLTA, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
    a.start();
    return () => { a.stop(); v.setValue(0); };
  }, [mover, v]);
  return v;
}

const IGUAIS = Array.from({ length: 37 }, (_, i) => i / 36);
const suave = <S extends number | string>(v: Animated.Value, f: (z: number) => S) => v.interpolate({ inputRange: IGUAIS, outputRange: IGUAIS.map(f) as number[] });
/** O batimento, no mesmo ritmo do fogo. */
export const batida = (v: Animated.Value, forca: number) => suave(v, (z) => 1 + 0.045 * Math.min(1, forca * 2) * onda(z, SUBIDAS, 0));

/** Lê `f` do caminho de cada subida, de 0 a 1. O recomeço cai entre dois pontos quase juntos, com a labareda apagada. */
function subida(v: Animated.Value, atraso: number, f: (p: number) => number) {
  const quebras = Array.from({ length: SUBIDAS + 1 }, (_, i) => (i + 1 - atraso) / SUBIDAS).filter((z) => z > 0 && z < 1);
  const pontos = [...IGUAIS.filter((z) => quebras.every((q) => Math.abs(z - q) > 0.002)), ...quebras.flatMap((q) => [q - 0.001, q + 0.001])].sort((a, b) => a - b);
  return v.interpolate({ inputRange: pontos, outputRange: pontos.map((z) => f((z * SUBIDAS + atraso) % 1)) });
}

/** O fogo dentro do coração: o fundo aceso, as labaredas presas a ele e as que se soltam e somem lá em cima. `k` é o tamanho de um ponto do desenho. */
export function Fogo({ v, forca, k }: { v: Animated.Value; forca: number; k: number }) {
  const id = useId().replace(/\W/g, '');
  const nivel = 30.6 - 5.4 * Math.sqrt(forca);
  // Perto da ponta o coração é estreito: com pouco fogo, as labaredas se juntam no meio.
  const abre = (31.8 - nivel) / 6.6;
  const alto = 0.62 + 0.5 * Math.sqrt(forca);
  const parte = (x: number, y: number, l: number, a: number) => ({ position: 'absolute', left: (x - l / 2 - QUADRO.x) * k, top: (y - a - QUADRO.y) * k, width: l * k, height: a * k, transformOrigin: '50% 100%' }) as const;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: Math.min(1, forca * 8) }]}>
      <Svg width={QUADRO.l * k} height={QUADRO.a * k} viewBox={`${QUADRO.x} ${QUADRO.y} ${QUADRO.l} ${QUADRO.a}`} style={StyleSheet.absoluteFill}>
        <Defs>
          <ClipPath id={`c${id}`}><Path d={CORACAO.inteiro} /></ClipPath>
          <LinearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={LARANJA} stopOpacity={0} />
            <Stop offset="1" stopColor={LARANJA} stopOpacity={0.95} />
          </LinearGradient>
        </Defs>
        <G clipPath={`url(#c${id})`}>
          <Rect x={0} y={nivel - 7 * alto} width={40} height={7 * alto + 0.6} fill={`url(#b${id})`} />
          <Path d={`M0 ${nivel} Q10 ${nivel + 1.6} 20 ${nivel + 0.8} T40 ${nivel} V40 H0 Z`} fill={AMARELO} />
        </G>
      </Svg>
      {forca > 0.12 ? SOLTAS.map(([x, desvio, atraso, lado]) => (
        <Animated.View
          key={x}
          style={{
            ...parte(20 + (x - 20) * Math.min(1, abre), nivel + 1, 3.6, 8.6),
            opacity: subida(v, atraso, (p) => Math.min(1, p * 5, (1 - p) * 2.2)),
            transform: [
              { translateY: subida(v, atraso, (p) => -(nivel - 17.5) * alto * p * k) },
              { translateX: subida(v, atraso, (p) => desvio * p * k) },
              { rotate: `${lado * 10}deg` },
              { scaleX: subida(v, atraso, (p) => lado * (1 - 0.35 * p)) },
              { scaleY: subida(v, atraso, (p) => 1.05 - 0.45 * p) },
            ],
          }}
        >
          <Svg width={3.6 * k} height={8.6 * k} viewBox="0 0 6 16" preserveAspectRatio="none"><Path d={SOLTA} fill={PALHA} /></Svg>
        </Animated.View>
      )) : null}
      {PRESAS.map(([x, l, a, ritmo, atraso, lado]) => (
        <Animated.View
          key={x}
          style={{
            ...parte(20 + (x - 20) * Math.min(1, abre), nivel + 1.8, l, a * alto),
            transform: [
              { rotate: suave(v, (z) => `${(6 * onda(z, ritmo, atraso + 0.2)).toFixed(2)}deg`) },
              { scaleX: lado },
              { scaleY: suave(v, (z) => 0.86 + 0.26 * onda(z, ritmo, atraso) + 0.08 * onda(z, 2, atraso)) },
            ],
          }}
        >
          <Svg width={l * k} height={a * alto * k} viewBox="0 0 10 16" preserveAspectRatio="none"><Path d={CURVA} fill={AMARELO} /></Svg>
        </Animated.View>
      ))}
    </View>
  );
}
