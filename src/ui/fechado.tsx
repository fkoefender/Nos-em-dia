import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import { FECHADO } from '../content/gratis';
import { grupo } from '../content/grupos';
import { planos, precoDe } from '../core/assinatura';
import { Bloco, Botao, T } from './base';
import { cor } from './tema';

export function Cadeado({ tamanho = 18 }: { tamanho?: number }) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24">
      <Rect x={5} y={11} width={14} height={9} rx={2.5} fill={cor.texto2} />
      <Path d="M8 11V8a4 4 0 0 1 8 0v3" stroke={cor.texto2} strokeWidth={2.4} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

/** Riscos finos no fundo de um quadro fechado. */
export function Rasura() {
  const [t, setT] = useState({ l: 0, a: 0 });
  return (
    <View pointerEvents="none" onLayout={(x) => setT({ l: x.nativeEvent.layout.width, a: x.nativeEvent.layout.height })} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', borderRadius: 15 }}>
      {t.l ? (
        <Svg width={t.l} height={t.a}>
          <Path d={Array.from({ length: Math.ceil((t.l + t.a) / 12) }, (_, i) => `M${i * 12} 0L${i * 12 - t.a} ${t.a}`).join('')} stroke={cor.linha} strokeWidth={1.5} />
        </Svg>
      ) : null}
    </View>
  );
}

/** O que aparece no lugar das perguntas de um tema que só abre com um plano. O toque leva aos preços. */
export function TemaFechado({ g, jaTem }: { g: number; jaTem?: boolean }) {
  const nav = useNavigation();
  const G = grupo(g);
  const menor = [...planos()].sort((a, b) => a.mes - b.mes)[0];
  return (
    <Bloco fundo={cor.cinza}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Cadeado tamanho={24} />
        <T tipo="sub" style={{ flex: 1 }}>{FECHADO.curto}</T>
      </View>
      {jaTem ? <T>{FECHADO.ver}</T> : <T>{G.opcional ? FECHADO.intimidade : FECHADO.texto}</T>}
      <T>{FECHADO.preco(precoDe(menor.id, 'mes'))}</T>
      <Botao texto={FECHADO.botao} onPress={() => nav.navigate('Planos')} />
    </Bloco>
  );
}
