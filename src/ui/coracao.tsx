import { useId } from 'react';
import { Animated, StyleSheet } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { CORACAO, estadoDoCoracao, QUADRO } from '../core/coracoes';
import { batida, Fogo, useChamas } from './fogo';
import { useMovimento } from './prazer';
import { cor } from './tema';

const mistura = (a: number[], b: number[], t: number) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')})`;

/** O coração rosa que pulsa e queima por dentro, para, apaga, racha e fica roxo, conforme a parte de sol, de 0 a 1. `t` é a largura. */
export function Coracao({ sol, t = 46 }: { sol: number; t?: number }) {
  const { pulsa, fogo, frio, racha, aberto } = estadoDoCoracao(sol);
  const mover = useMovimento() && fogo > 0;
  const v = useChamas(mover);
  const id = useId().replace(/\W/g, '');
  const k = t / QUADRO.l;
  const quadro = { width: t, height: QUADRO.a * k, viewBox: `${QUADRO.x} ${QUADRO.y} ${QUADRO.l} ${QUADRO.a}`, style: StyleSheet.absoluteFill };
  const contorno = { fill: 'none', stroke: cor.tinta, strokeWidth: 2.8, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
  const tom = `url(#t${id})`;
  const brilho = (d: string) => <Path d={d} fill="none" stroke={mistura([255, 196, 224], [222, 205, 246], frio)} strokeWidth={2.2} strokeLinecap="round" />;
  const lado = (g: 1 | -1) => `translate(${g * 2.2 * aberto} 0) rotate(${g * 9 * aberto} 20 35)`;
  return (
    <Animated.View style={{ width: t, height: quadro.height, transform: [{ scale: mover && pulsa ? batida(v, fogo) : 1 }] }}>
      <Svg {...quadro}>
        <Defs>
          <LinearGradient id={`t${id}`} x1="0" y1="0" x2="0.35" y2="1">
            <Stop offset="0" stopColor={mistura([255, 133, 194], [186, 150, 236], frio)} />
            <Stop offset="1" stopColor={mistura([230, 30, 126], [98, 44, 156], frio)} />
          </LinearGradient>
        </Defs>
        {aberto > 0 ? (
          <>
            <G transform={lado(-1)}><Path d={CORACAO.esquerda} {...contorno} fill={tom} />{brilho(CORACAO.brilho)}</G>
            <G transform={lado(1)}><Path d={CORACAO.direita} {...contorno} fill={tom} /></G>
          </>
        ) : <><Path d={CORACAO.inteiro} fill={tom} />{brilho(CORACAO.brilho)}{brilho(CORACAO.brilhoDireito)}</>}
      </Svg>
      {fogo > 0 ? <Fogo v={v} forca={fogo} k={k} /> : null}
      {/* O contorno vem por cima, para o fogo ficar sempre dentro. */}
      {aberto > 0 ? null : (
        <Svg {...quadro}>
          <Path d={CORACAO.inteiro} {...contorno} />
          {racha > 0 ? <Path d={CORACAO.racha} {...contorno} strokeWidth={2.4} strokeDasharray={[28 * racha, 60]} /> : null}
        </Svg>
      )}
    </Animated.View>
  );
}
