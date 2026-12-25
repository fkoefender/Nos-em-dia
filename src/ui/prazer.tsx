import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { Ocasiao } from '../content/descobertas';
import { marcarVisto, semFesta, sortear, type Dados } from '../core/descobertas';
import { Bloco, Botao, T, Tela } from './base';
import { useLoja } from './loja';
import { cor } from './tema';

/** Falso quando a pessoa desligou os efeitos no app ou pediu menos movimento no celular. */
export function useMovimento() {
  const { p } = useLoja();
  const [reduzir, setReduzir] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduzir, () => {});
    const s = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduzir);
    return () => s.remove();
  }, []);
  return p.efeitos !== false && !reduzir;
}

/** Entrada curta de um conteúdo. Troque a `key` para repetir. */
export function Entra({ children, de = 'baixo', ms = 260, espera = 0, style }: { children: ReactNode; de?: 'lado' | 'outroLado' | 'baixo' | 'dentro'; ms?: number; espera?: number; style?: StyleProp<ViewStyle> }) {
  const mover = useMovimento();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!mover) return v.setValue(1);
    const a = Animated.timing(v, { toValue: 1, duration: ms, delay: espera, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' });
    a.start();
    return () => a.stop();
  }, [mover, v, ms, espera]);
  const passo = (inicio: number, fim: number) => v.interpolate({ inputRange: [0, 1], outputRange: [inicio, fim] });
  const transform = de === 'lado' || de === 'outroLado' ? [{ translateX: passo(de === 'lado' ? 28 : -28, 0) }] : de === 'baixo' ? [{ translateY: passo(14, 0) }] : [{ scale: passo(0.7, 1) }];
  return <Animated.View style={[{ opacity: v, transform }, style]}>{children}</Animated.View>;
}

/** Vai de 0 a 1 depois que o quadro aparece na tela, para números e barras. */
export function useSubir(ligado: boolean, ms: number) {
  const mover = useMovimento();
  const [f, setF] = useState(0);
  useEffect(() => {
    if (!ligado) return;
    if (!mover) return setF(1);
    const inicio = Date.now();
    const id = setInterval(() => {
      const t = Math.min(1, (Date.now() - inicio) / ms);
      setF(1 - (1 - t) ** 3);
      if (t === 1) clearInterval(id);
    }, 33);
    return () => clearInterval(id);
  }, [ligado, mover, ms]);
  return f;
}

/** Ilustração que se completa: dois círculos e dez raios, um por resposta, iguais para qualquer resposta. */
export function Desenho({ feitas, t = 72 }: { feitas: number; t?: number }) {
  return (
    <Svg width={t} height={t} viewBox="0 0 100 100" accessibilityLabel={`Desenho com ${feitas} de 10 partes`}>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * 2 * Math.PI - Math.PI / 2;
        const [x, y] = [Math.cos(a), Math.sin(a)];
        return <Path key={i} d={`M${50 + x * 35} ${50 + y * 35}L${50 + x * 45} ${50 + y * 45}`} stroke={i < feitas ? (i % 2 ? cor.ceu : cor.sol) : cor.linha} strokeWidth={6} strokeLinecap="round" />;
      })}
      <Circle cx={42} cy={50} r={15} fill={cor.sol} />
      <Circle cx={58} cy={50} r={15} fill={cor.ceu} opacity={0.85} />
    </Svg>
  );
}

/** Sorteia o texto uma vez por visita e anota que ele já apareceu. */
export function useDescoberta(o: Ocasiao, dados: Dados = {}): string | null {
  const { e, eu, p, agora, agir } = useLoja();
  const [x] = useState(() => (semFesta(e, eu, agora) ? null : sortear(p, o, dados)));
  const anotado = useRef(false);
  useEffect(() => {
    if (!x || anotado.current) return;
    anotado.current = true;
    agir((s) => marcarVisto(s.pessoas[eu], o, x.i));
  }, [x, o, eu, agir]);
  return x?.texto ?? null;
}

/** Cartão de descoberta. Some inteiro quando não há o que mostrar. */
export function Descoberta({ o, dados, fundo = cor.solClaro, children }: { o: Ocasiao; dados?: Dados; fundo?: string; /** Com função, o conteúdo sabe o que a frase já disse e não repete. */ children?: ReactNode | ((texto: string) => ReactNode) }) {
  const texto = useDescoberta(o, dados);
  if (!texto) return null;
  return (
    <Entra de="dentro">
      <Bloco fundo={fundo}>
        <T tipo="sub">{texto}</T>
        {typeof children === 'function' ? children(texto) : children}
      </Bloco>
    </Entra>
  );
}

/** Tela de celebração. O movimento dura menos de 2 segundos, e "Continuar" já funciona desde o início. */
export function Celebracao({ o, dados, arte, seguir, children }: { o: Ocasiao; dados?: Dados; arte: ReactNode; seguir: () => void; children?: ReactNode }) {
  const texto = useDescoberta(o, dados);
  return (
    <Tela fundo={cor.ceuClaro} rodape={<Botao texto="Continuar" onPress={seguir} />}>
      <View style={{ alignItems: 'center', paddingVertical: 24 }}>{arte}</View>
      <Entra espera={500} ms={400}>
        <T tipo="grande" style={{ textAlign: 'center' }}>{texto ?? 'Pronto.'}</T>
      </Entra>
      {children}
    </Tela>
  );
}

/** Os dois apelidos chegam de lados opostos e se encontram. */
export function Encontro({ a, b }: { a: string; b: string }) {
  const mover = useMovimento();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!mover) return v.setValue(1);
    const x = Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.out(Easing.back(1.4)), useNativeDriver: Platform.OS !== 'web' });
    x.start();
    return () => x.stop();
  }, [mover, v]);
  const lado = (n: string, fundo: string, dx: number) => (
    <Animated.View style={{ flexShrink: 1, backgroundColor: fundo, borderRadius: 40, paddingVertical: 22, paddingHorizontal: 24, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [dx, 0] }) }] }}>
      <T tipo="titulo">{n}</T>
    </Animated.View>
  );
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', maxWidth: '100%' }}>
      {lado(a, cor.sol, -90)}
      {lado(b, cor.ceu, 90)}
    </View>
  );
}
