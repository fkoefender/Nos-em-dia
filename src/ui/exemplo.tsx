import { View } from 'react-native';
import { EXEMPLO } from '../content/textos';
import { nasPrimeirasSemanas } from '../core/casal';
import { Bloco, T } from './base';
import { useLoja } from './loja';
import { cor } from './tema';

/** Um exemplo por pergunta, em rodízio, só nas primeiras semanas da pessoa no app. */
export function Exemplo({ vez }: { vez: number }) {
  const { p, agora } = useLoja();
  if (!nasPrimeirasSemanas(p, agora)) return null;
  const caso = EXEMPLO.casos[vez % EXEMPLO.casos.length];
  return (
    <Bloco fundo={cor.cinza} style={{ gap: 10 }}>
      <T tipo="pequeno">{EXEMPLO.rotulo}</T>
      <T tipo="forte">{caso.titulo}</T>
      <T tipo="pequeno">{EXEMPLO.pergunta}</T>
      {caso.cenas.map((cena, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: i ? cor.ceu : cor.sol }} />
          <T tipo="pequeno" style={{ flex: 1 }}>{EXEMPLO.pessoas[i]}: “{cena}”</T>
        </View>
      ))}
      <T>{caso.conta}</T>
      <T tipo="pequeno">{EXEMPLO.rodape}</T>
    </Bloco>
  );
}
