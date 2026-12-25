import { useRef, type ComponentRef } from 'react';
import type { ScrollViewInstance, View } from 'react-native';
import { useMovimento } from './prazer';

type Ponto = ComponentRef<typeof View>;
/** Leva a pessoa a uma parte mais abaixo da mesma página. `topo` vai no primeiro quadro da página e `alvo` onde ela deve chegar. */
export function useLevar() {
  const mover = useMovimento();
  const rolagem = useRef<ScrollViewInstance>(null);
  const topo = useRef<Ponto>(null);
  const alvo = useRef<Ponto>(null);
  const ir = () => topo.current?.measureInWindow((_x, comeco) => alvo.current?.measureInWindow((_a, y) => rolagem.current?.scrollTo({ y: Math.max(0, y - comeco), animated: mover })));
  return { rolagem, topo, alvo, ir };
}
