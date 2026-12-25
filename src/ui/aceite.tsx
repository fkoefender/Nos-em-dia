import { useState } from 'react';
import { View } from 'react-native';
import { ACEITE_CURTO } from '../content/textos';
import { Botao, Escolha, T } from './base';

/** A frase curta fica ao lado da caixa. "Ler tudo" abre o texto inteiro ali mesmo, sem marcar nada. */
export function AceiteCurto({ marcado, curto, inteiro, mudar }: { marcado: boolean; curto: string; inteiro: string; mudar: () => void }) {
  const [aberto, setAberto] = useState(false);
  return (
    <View style={{ gap: 2 }}>
      <Escolha quadrado marcado={marcado} texto={curto} onPress={mudar} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10 }}>
        <T tipo="pequeno">{ACEITE_CURTO.opcional}</T>
        <Botao jeito="texto" style={{ paddingHorizontal: 0 }} texto={aberto ? ACEITE_CURTO.fechar : ACEITE_CURTO.ler} onPress={() => setAberto(!aberto)} />
      </View>
      {aberto ? <T tipo="pequeno">{inteiro}</T> : null}
    </View>
  );
}
