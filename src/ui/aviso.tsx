import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Bloco, T } from './base';
import { useLoja } from './loja';
import { cor } from './tema';
import { Toque } from './toque';

/** Os que têm nome fixo valem para sempre. Dos outros, bastam os mais novos. */
const FIXO = 'fixo:';
const guardarFechado = (l: string[], id: string) => [...l.filter((x) => x.startsWith(FIXO) && x !== id), ...l.filter((x) => !x.startsWith(FIXO)).slice(-60), id];

/** Os avisos que a pessoa já fechou, para eles não voltarem. Fica no aparelho. */
export function useFechados() {
  const { eu, p, agir } = useLoja();
  return {
    fechou: (id: string) => !!p.avisosFechados?.includes(id),
    fechar: (id: string) => void agir((x) => void (x.pessoas[eu].avisosFechados = guardarFechado(x.pessoas[eu].avisosFechados ?? [], id))),
  };
}

/** O X de fechar. `de` diz ao leitor de tela o que ele fecha. */
export function Xis({ de, fechar }: { de?: string; fechar: () => void }) {
  return (
    <Toque accessibilityRole="button" accessibilityLabel={`Fechar: ${de}`} onPress={fechar} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
      <Svg width={18} height={18} viewBox="0 0 18 18"><Path d="M3 3l12 12M15 3L3 15" stroke={cor.tinta} strokeWidth={2.4} strokeLinecap="round" /></Svg>
    </Toque>
  );
}

/** Um aviso do Início: o que aconteceu, quando, o que dá para fazer e o X para fechar. */
export function Aviso({ titulo, quando, fundo = cor.solClaro, fechar, children }: { titulo?: string; /** A data, em uma linha pequena em cima. */ quando?: string; /** `null`: branco, com borda. */ fundo?: string | null; /** Sem ele, o aviso só some com a resposta. */ fechar?: () => void; children?: ReactNode }) {
  return (
    <Bloco fundo={fundo ?? undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
        <View style={{ flex: 1, gap: 4 }}>
          {quando ? <T tipo="pequeno">{quando}</T> : null}
          {titulo ? <T tipo="sub">{titulo}</T> : null}
        </View>
        {fechar ? (
          <View style={{ marginTop: -8, marginRight: -10 }}><Xis de={titulo ?? quando} fechar={fechar} /></View>
        ) : null}
      </View>
      {children}
    </Bloco>
  );
}
