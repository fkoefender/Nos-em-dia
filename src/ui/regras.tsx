import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { REGRAS, type Regra } from '../content/regras';
import { T } from './base';
import { Toque } from './toque';
import { cor } from './tema';

/** Uma linha pequena com setinha, que abre um texto curto ali mesmo. */
export function Abre({ nome, leitura, linhas, tom }: { nome: string; leitura?: string; linhas: readonly string[]; /** Em fundo colorido, a letra pequena precisa ser escura. */ tom?: string }) {
  const [aberta, setAberta] = useState(false);
  return (
    <View style={{ alignSelf: 'stretch' }}>
      <Toque sigiloso accessibilityRole="button" accessibilityLabel={leitura} aria-expanded={aberta} hitSlop={{ left: 8, right: 8 }} onPress={() => setAberta(!aberta)} style={({ pressed }) => ({ alignSelf: 'flex-start', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 5, opacity: pressed ? 0.6 : 1 })}>
        <T tipo="pequeno" style={tom ? { color: tom } : undefined}>{nome}</T>
        <Svg width={14} height={14} viewBox="0 0 18 18"><Path d={aberta ? 'M4 11l5-5 5 5' : 'M4 7l5 5 5-5'} stroke={tom ?? cor.texto2} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
      </Toque>
      {aberta ? <View style={{ gap: 6, paddingBottom: 6 }}>{linhas.map((t) => <T key={t} tipo="pequeno" style={tom ? { color: tom } : undefined}>{t}</T>)}</View> : null}
    </View>
  );
}

/** Embaixo de todo gráfico: como ele é calculado. `de` diz qual gráfico, só para o leitor de tela. */
export const Regras = ({ o, de, tom }: { o: Regra | Regra[]; de?: string; tom?: string }) => (
  <Abre nome="Regras" leitura={`Regras${de ? `: ${de}` : ' deste gráfico'}`} linhas={[o].flat().flatMap((x) => REGRAS[x] as readonly string[])} tom={tom} />
);
