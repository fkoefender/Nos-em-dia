import { useEffect, useId, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { CORACAO, QUADRO } from '../core/coracoes';

/** Os desenhos do fogo são nossos. A labareda curva cabe em 10 por 16, e a que se solta, em 6 por 16. */
const CURVA = 'M6.8 0 C8.8 3.6 8 6.6 7.7 9.2 C7.5 12.4 8.4 14.6 10 16 L0 16 C1.6 14.6 1.9 12.8 2.3 10.6 C3 7 7 4.8 6.8 0 Z';
const SOLTA = 'M4.6 0 C5.9 3.4 6 7.2 5 10.4 C4.3 12.8 3.2 14.4 1.6 16 C1.6 14 0.2 12.4 0.1 9.6 C0 5.8 3.4 4 4.6 0 Z';
const [AMARELO, LARANJA] = ['#FFD028', '#FF8A3C'];
const VOLTA = 1650;
/** Quantas vezes o fogo sobe em cada volta do relógio: uma a cada 0,55 segundo. */
const SUBIDAS = 3;
/** As labaredas presas ao fundo: centro, largura, altura, ritmo, atraso e para que lado a ponta vira. */
const PRESAS = [
  [13.4, 4.8, 5.2, 3, 0.1, 1], [26.9, 5, 6.4, 3, 0.6, -1], [17.2, 6.6, 8.4, 3, 0.35, 1], [22.6, 7, 10.2, 3, 0.8, -1],
] as const;
/** As que se soltam e sobem até o alto, uma de cada lado, sempre alternadas: onde nascem, quanto vão para o meio, atraso e lado. */
const SOLTAS = [[12.4, 1.2, 0, 1], [27.8, -1.4, 0.5, -1]] as const;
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
  const nivel = 31 - 4 * Math.sqrt(forca);
  // Perto da ponta o coração é estreito: com pouco fogo, as labaredas se juntam no meio.
  const abre = 0.42 + 0.58 * Math.sqrt(forca);
  const alto = 0.55 + 0.5 * Math.sqrt(forca);
  const parte = (x: number, y: number, l: number, a: number) => ({ position: 'absolute', left: (x - l / 2 - QUADRO.x) * k, top: (y - a - QUADRO.y) * k, width: l * k, height: a * k, transformOrigin: '50% 100%' }) as const;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: Math.min(1, forca * 8) }]}>
      <Svg width={QUADRO.l * k} height={QUADRO.a * k} viewBox={`${QUADRO.x} ${QUADRO.y} ${QUADRO.l} ${QUADRO.a}`} style={StyleSheet.absoluteFill}>
        <Defs>
          <ClipPath id={`c${id}`}><Path d={CORACAO.inteiro} /></ClipPath>
          <LinearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={LARANJA} stopOpacity={0} />
            <Stop offset="1" stopColor={LARANJA} stopOpacity={0.8} />
          </LinearGradient>
        </Defs>
        <G clipPath={`url(#c${id})`}>
          <Rect x={0} y={nivel - 7 * alto} width={40} height={7 * alto + 2} fill={`url(#b${id})`} />
          <Path d={`M0 ${nivel} H40 V40 H0 Z`} fill={AMARELO} />
        </G>
      </Svg>
      {forca > 0.12 ? SOLTAS.map(([x, desvio, atraso, lado]) => (
        <Animated.View
          key={x}
          style={{
            ...parte(20 + (x - 20) * abre, nivel - 0.6, 4.2, 9.4),
            opacity: subida(v, atraso, (p) => Math.min(1, p * 6, (1 - p) * 3)),
            transform: [
              { translateY: subida(v, atraso, (p) => -(nivel - 16) * alto * p * k) },
              { translateX: subida(v, atraso, (p) => desvio * p * k) },
              { rotate: `${lado * 6}deg` },
              { scaleX: subida(v, atraso, (p) => lado * (1 - 0.35 * p)) },
              { scaleY: subida(v, atraso, (p) => 1.05 - 0.4 * p) },
            ],
          }}
        >
          <Svg width={4.2 * k} height={9.4 * k} viewBox="0 0 6 16" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id={`s${id}${lado > 0 ? 'e' : 'd'}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#FFB765" />
                <Stop offset="1" stopColor="#FFE9A8" />
              </LinearGradient>
            </Defs>
            <Path d={SOLTA} fill={`url(#s${id}${lado > 0 ? 'e' : 'd'})`} />
          </Svg>
        </Animated.View>
      )) : null}
      {PRESAS.map(([x, l, a, ritmo, atraso, lado]) => (
        <Animated.View
          key={x}
          style={{
            ...parte(20 + (x - 20) * abre, nivel + 0.5, l, a * alto),
            transform: [
              { rotate: suave(v, (z) => `${(6 * onda(z, ritmo, atraso + 0.2)).toFixed(2)}deg`) },
              { scaleX: lado },
              { scaleY: suave(v, (z) => 0.86 + 0.26 * onda(z, ritmo, atraso) + 0.08 * onda(z, 2, atraso)) },
            ],
          }}
        >
          <Svg width={l * k} height={a * alto * k} viewBox="0 0 10 16" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id={`p${id}${x}`.replace('.', '_')} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={LARANJA} />
                <Stop offset="0.45" stopColor={AMARELO} />
              </LinearGradient>
            </Defs>
            <Path d={CURVA} fill={`url(#p${id}${x})`.replace('.', '_')} />
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
}

/** As chamas que saem por cima do coração acima de 90% de sol: desenho, centro, base, largura, altura, atraso e lado. A do meio flutua sobre a curva, para ele continuar com cara de coração. */
const DE_FORA = [[CURVA, 10, 12.6, 11, 9, 9.6, 0.1, 1], [CURVA, 10, 27.4, 11, 9, 8.8, 0.6, -1], [SOLTA, 6, 20.2, 7.6, 4.8, 9, 0.35, 1]] as const;
/** Uma camada das chamas de fora. Com `borda`, só o contorno, que fica atrás do coração; sem ela, só a cor, na frente. As duas se mexem juntas. */
export function ChamasDeFora({ v, k, borda }: { v: Animated.Value; k: number; borda?: string }) {
  const id = useId().replace(/\W/g, '');
  // O contorno passa do desenho: a folga evita que ele seja cortado.
  const [fl, fa] = [3, 3];
  return DE_FORA.map(([d, largo, x, base, l, a, atraso, lado], i) => (
    <Animated.View
      key={x}
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: (x - l / 2 - fl - QUADRO.x) * k,
        top: (base - a - fa - QUADRO.y) * k,
        width: (l + 2 * fl) * k,
        height: (a + 2 * fa) * k,
        transformOrigin: `50% ${Math.round((100 * (a + fa)) / (a + 2 * fa))}%`,
        transform: [
          { rotate: suave(v, (z) => `${(4 * onda(z, SUBIDAS, atraso + 0.2)).toFixed(2)}deg`) },
          { scaleX: lado },
          { scaleY: suave(v, (z) => 0.92 + 0.12 * onda(z, SUBIDAS, atraso) + 0.05 * onda(z, 2, atraso)) },
        ],
      }}
    >
      <Svg width={(l + 2 * fl) * k} height={(a + 2 * fa) * k} viewBox={`${-fl} ${-fa} ${l + 2 * fl} ${a + 2 * fa}`}>
        <Defs>
          <LinearGradient id={`f${id}${i}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFF0A6" />
            <Stop offset="0.6" stopColor="#FFD652" />
            {/* As dos lados somem dentro do coração, sem emenda. */}
            <Stop offset="1" stopColor="#FFC94C" stopOpacity={d === CURVA ? 0 : 1} />
          </LinearGradient>
        </Defs>
        <Path d={d} transform={`scale(${l / largo} ${a / 16})`} fill={borda ?? `url(#f${id}${i})`} stroke={borda} strokeWidth={borda ? 4.2 : 0} strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  ));
}
