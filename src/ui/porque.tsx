import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { PORQUE } from '../content/textos';
import type { VisaoGrupo } from '../core/casal';
import { porqueDoNivel, type Faixa } from '../core/porque';
import { T } from './base';
import { useNaTela } from './grafico';
import { useLoja } from './loja';
import { useMovimento } from './prazer';
import { Regras } from './regras';
import { cor } from './tema';

/** O número grande, o que ele quer dizer e onde fica na régua de 0 a 100. */
function Regua({ f, texto, pontas, tom }: { f: Faixa; texto: string; pontas: readonly string[]; tom: string }) {
  const mover = useMovimento();
  const { caixa, vista } = useNaTela();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!mover) return v.setValue(1);
    if (!vista) return;
    const a = Animated.timing(v, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [mover, vista, v]);
  const largura = v.interpolate({ inputRange: [0, 1], outputRange: ['0%', `${f.ate - f.de}%`] });
  return (
    <View ref={caixa} accessible accessibilityLabel={`${f.numero} ${texto}`} style={{ gap: 6 }}>
      <T><T tipo="sub">{f.numero[0].toUpperCase() + f.numero.slice(1)}</T> {texto}</T>
      <View style={{ height: 14, borderRadius: 7, backgroundColor: cor.cinza, overflow: 'hidden' }}>
        {/* Cresce a partir da ponta em que a faixa encosta. */}
        <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, width: largura, backgroundColor: tom, ...(f.ate === 100 ? { right: 0 } : { left: 0 }) }} />
        {f.cortes.map((c) => <View key={c} style={{ position: 'absolute', top: 0, bottom: 0, left: `${c}%`, width: 2, backgroundColor: cor.branco }} />)}
      </View>
      <View style={{ height: 18 }}>
        <T tipo="pequeno" style={{ position: 'absolute', left: 0, fontSize: 13, lineHeight: 17 }}>{pontas[0]}</T>
        {f.cortes.map((c) => <T key={c} tipo="pequeno" style={{ position: 'absolute', left: `${c}%`, width: 40, marginLeft: -20, textAlign: 'center', fontSize: 13, lineHeight: 17 }}>{c}%</T>)}
        <T tipo="pequeno" style={{ position: 'absolute', right: 0, fontSize: 13, lineHeight: 17 }}>{pontas[1]}</T>
      </View>
    </View>
  );
}

/** Por que o tema está neste nível, em números. */
export function PorQue({ g, v }: { g: number; v: VisaoGrupo }) {
  const { e, eu } = useLoja();
  const x = porqueDoNivel(e, eu, g, v);
  if (!x) return null;
  return (
    <View style={{ alignSelf: 'stretch', backgroundColor: cor.branco, borderRadius: 16, padding: 14, gap: 12 }}>
      <T tipo="sub">{PORQUE.titulo(v.rotulo)}</T>
      <Regua f={x.perto} texto={x.liga === 'ou' ? PORQUE.perto.alguem : PORQUE.perto.todos} pontas={PORQUE.perto.pontas} tom={cor.sol} />
      <T tipo="forte">{PORQUE.liga[x.liga]}</T>
      <Regua f={x.diferenca} texto={PORQUE.diferenca.texto} pontas={PORQUE.diferenca.pontas} tom={cor.ceu} />
      {x.subiu || x.desceu ? <T>{x.subiu ? PORQUE.subiu : PORQUE.desceu}</T> : null}
      {x.falta ? <T>{PORQUE.falta(x.falta.perto, x.falta.diferenca, x.falta.queda)}</T> : null}
      <T tipo="pequeno">{x.cercaDe ? `${PORQUE.cercaDe} ` : ''}{PORQUE.privado}</T>
      <Regras o="nivel" de={PORQUE.titulo(v.rotulo)} />
    </View>
  );
}
