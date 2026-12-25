import { useEffect, useState } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { CORACAO } from '../core/coracoes';
import { useMovimento } from './prazer';
import { cor } from './tema';

/** As chamas atrás do coração. Quem pediu menos movimento no celular as vê paradas. */
export function Fogo({ t, vivo }: { t: number; vivo?: boolean }) {
  const mover = useMovimento() && !!vivo;
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!mover) return;
    const ir = (toValue: number, duration: number) => Animated.timing(v, { toValue, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' });
    const a = Animated.loop(Animated.sequence([ir(1, 420), ir(0.3, 300), ir(0.8, 360), ir(0, 480)]));
    a.start();
    return () => { a.stop(); v.setValue(0); };
  }, [mover, v]);
  const alto = v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });
  const largo = v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.95] });
  return (
    <Animated.View style={{ transformOrigin: '50% 95%', transform: [{ scaleX: largo }, { scaleY: alto }] }}>
      <Svg width={t} height={t} viewBox="0 0 40 40">
        <Path d={CORACAO.fogo} fill={cor.coral} />
        <Path d={CORACAO.chama} fill={cor.sol} />
      </Svg>
    </Animated.View>
  );
}
