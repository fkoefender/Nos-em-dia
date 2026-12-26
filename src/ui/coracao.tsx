import { useId } from 'react';
import { Animated, StyleSheet } from 'react-native';
import Svg, { Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';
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
  const contorno = { fill: 'none', stroke: cor.tinta, strokeWidth: 2.3, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
  const tom = `url(#t${id})`;
  const lado = (g: 1 | -1) => `translate(${g * 2.2 * aberto} 0) rotate(${g * 9 * aberto} 20 35)`;
  return (
    <Animated.View style={{ width: t, height: quadro.height, transform: [{ scale: mover && pulsa ? batida(v, fogo) : 1 }] }}>
      <Svg {...quadro}>
        <Defs>
          {/* Mais claro perto da borda e mais vivo no meio: o volume vem da luz, sem risco branco. */}
          <RadialGradient id={`t${id}`} gradientUnits="userSpaceOnUse" cx="21" cy="21" r="19">
            <Stop offset="0" stopColor={mistura([238, 58, 142], [118, 60, 176], frio)} />
            <Stop offset="0.55" stopColor={mistura([241, 86, 160], [138, 84, 198], frio)} />
            <Stop offset="1" stopColor={mistura([252, 164, 208], [192, 158, 236], frio)} />
          </RadialGradient>
        </Defs>
        {aberto > 0 ? (
          <>
            <G transform={lado(-1)}><Path d={CORACAO.esquerda} {...contorno} fill={tom} /></G>
            <G transform={lado(1)}><Path d={CORACAO.direita} {...contorno} fill={tom} /></G>
          </>
        ) : (
          <>
            {/* A sombra do contorno, para baixo e para a esquerda, dá o relevo. */}
            <Path d={CORACAO.inteiro} {...contorno} fill={cor.tinta} transform="translate(-0.9 0.6)" />
            <Path d={CORACAO.inteiro} fill={tom} />
          </>
        )}
      </Svg>
      {fogo > 0 ? <Fogo v={v} forca={fogo} k={k} /> : null}
      {/* O contorno vem por cima, para o fogo ficar sempre dentro. */}
      {aberto > 0 ? null : (
        <Svg {...quadro}>
          <Path d={CORACAO.inteiro} {...contorno} />
          {racha > 0 ? <Path d={CORACAO.racha} {...contorno} strokeWidth={2.2} strokeDasharray={[28 * racha, 60]} /> : null}
        </Svg>
      )}
    </Animated.View>
  );
}
