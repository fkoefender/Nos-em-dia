import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { CORACAO, estadoDoCoracao } from '../core/coracoes';
import { useMovimento } from './prazer';
import { cor } from './tema';

const [FOGO, CLARO] = ['#FF6B4A', '#FFB52E'];
const mistura = (a: number[], b: number[], t: number) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')})`;

/** O coração que queima, apaga, racha e parte, conforme a parte de sol, de 0 a 1. */
export function Coracao({ sol, t = 54 }: { sol: number; t?: number }) {
  const { fogo, frio, racha, aberto } = estadoDoCoracao(sol);
  const mover = useMovimento() && fogo > 0;
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!mover) return;
    const ir = (toValue: number, duration: number) => Animated.timing(v, { toValue, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' });
    const a = Animated.loop(Animated.sequence([ir(1, 420), ir(0.3, 300), ir(0.8, 360), ir(0, 480)]));
    a.start();
    return () => { a.stop(); v.setValue(0); };
  }, [mover, v]);
  const tom = mistura([217, 46, 76], [131, 150, 171], frio);
  const contorno = { stroke: cor.tinta, strokeWidth: 2.4, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
  const brilho = <Path d={CORACAO.brilho} fill="none" stroke={mistura([255, 124, 134], [185, 199, 212], frio)} strokeWidth={2.6} strokeLinecap="round" />;
  const quadro = { width: t, height: t * 1.2, viewBox: '0 0 60 72' };
  const frente = Math.max(0, Math.min(1, (fogo - 0.25) / 0.35));
  const lado = (g: 1 | -1) => `translate(${g * 2.2 * aberto} 0) rotate(${g * 9 * aberto} 20 35)`;
  return (
    <View style={{ width: t, height: t * 1.2 }}>
      {fogo > 0 ? (
        <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: '50% 95%', transform: [{ scaleX: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] }) }, { scaleY: v.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.03] }) }] }]}>
          <Svg {...quadro}>
            <G opacity={Math.min(1, fogo * 4)} transform={`translate(30 70) scale(${1.05 + 0.32 * fogo} ${1 + 0.62 * fogo}) translate(-20 -38.5)`}>
              <Path d={CORACAO.fogo} fill={FOGO} />
              <Path d={CORACAO.chama} fill={CLARO} />
            </G>
          </Svg>
        </Animated.View>
      ) : null}
      <Svg {...quadro} style={StyleSheet.absoluteFill}>
        <G transform="translate(10 30)">
          {aberto > 0 ? (
            <>
              <G transform={lado(-1)}><Path d={CORACAO.esquerda} fill={tom} {...contorno} />{brilho}</G>
              <G transform={lado(1)}><Path d={CORACAO.direita} fill={tom} {...contorno} /></G>
            </>
          ) : (
            <>
              <Path d={CORACAO.inteiro} fill={tom} {...contorno} />
              {brilho}
              {racha > 0 ? <Path d={CORACAO.racha} fill="none" {...contorno} strokeDasharray={[28 * racha, 60]} /> : null}
            </>
          )}
        </G>
        {frente > 0 ? (
          <G opacity={frente} transform={`translate(30 70) scale(${0.8 + 0.2 * frente} ${0.45 + 0.55 * frente}) translate(-30 -70)`}>
            <Path d={CORACAO.frente} fill={FOGO} />
            <Path d={CORACAO.frenteClara} fill={CLARO} />
          </G>
        ) : null}
      </Svg>
    </View>
  );
}
