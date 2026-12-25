import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { T } from './base';
import { cor } from './tema';

/** Um caminho de cima para baixo: o que já foi, o passo de agora e o que vem. */
export function Passos({ lista, feitos }: { lista: readonly (string | readonly [string, string])[]; feitos: number }) {
  return (
    <View>
      {lista.map((x, i) => {
        const [nome, como] = typeof x === 'string' ? [x, ''] : x;
        const feito = i < feitos;
        const agora = i === feitos;
        return (
          <View key={nome} accessible accessibilityLabel={`${nome}. ${feito ? 'Feito' : agora ? 'É o passo de agora' : 'Vem depois'}. ${como}`} style={{ flexDirection: 'row', gap: 14 }}>
            <View style={{ alignItems: 'center', width: 32 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: feito ? cor.coral : agora ? cor.sol : cor.branco, borderWidth: feito || agora ? 0 : 2, borderColor: cor.neutro }}>
                {feito ? <Svg width={16} height={16} viewBox="0 0 16 16"><Path d="M3 8.5l3.5 3.5L13 5" stroke={cor.tinta} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg> : <T tipo="forte" style={{ fontSize: 15, lineHeight: 20 }}>{i + 1}</T>}
              </View>
              {i < lista.length - 1 ? <View style={{ flex: 1, width: 3, minHeight: 14, backgroundColor: feito ? cor.coral : cor.linha }} /> : null}
            </View>
            <View style={{ flex: 1, paddingTop: 4, paddingBottom: 16, gap: 2 }}>
              <T tipo={feito ? 'corpo' : 'forte'}>{nome}</T>
              {como ? <T tipo="pequeno">{como}</T> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
