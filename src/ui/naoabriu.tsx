import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { cor } from './tema';

const Botao = ({ texto, cheio, onPress }: { texto: string; cheio?: boolean; onPress: () => void }) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 52, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, borderRadius: 26, borderWidth: 1.5, borderColor: cor.tinta, backgroundColor: cheio ? cor.tinta : cor.branco }}>
    <Text style={{ color: cheio ? cor.branco : cor.tinta, fontSize: 17, fontWeight: '600', textAlign: 'center' }}>{texto}</Text>
  </Pressable>
);

/** Aparece no lugar do app quando o aparelho não conseguiu ler o que está guardado, ou quando uma tela deu erro. Não usa a loja, que ainda não existe. */
export function NaoAbriu({ tentar, recomecar, detalhe, naTela }: { tentar: () => void; recomecar: () => void; /** O erro foi em uma página, e é a primeira vez: voltar ao Início costuma bastar. */ naTela?: boolean; /** O texto do erro. Só na prévia. */ detalhe?: string }) {
  const [certeza, setCerteza] = useState(false);
  return (
    <ScrollView style={{ backgroundColor: cor.branco }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
      <Text accessibilityRole="header" style={{ color: cor.tinta, fontSize: 28, fontWeight: '600' }}>{certeza ? 'Apagar o que está neste celular?' : naTela ? 'Esta página parou de funcionar' : 'Não deu para abrir o que você guardou'}</Text>
      <Text style={{ color: cor.tinta, fontSize: 17, lineHeight: 25 }}>
        {certeza ? 'As respostas, os sonhos e o sol e nuvem guardados só neste celular serão apagados. Não dá para desfazer.' : naTela ? 'O erro foi do app. O que você já guardou continua aqui.' : 'Nada foi apagado. Tente de novo. Se continuar assim, feche o app e reinicie o celular.'}
      </Text>
      {detalhe ? <Text selectable style={{ color: cor.tinta, fontSize: 13, lineHeight: 18 }}>Detalhe do erro: {detalhe}</Text> : null}
      <View style={{ gap: 10, marginTop: 8 }}>
        <Botao cheio texto={certeza ? 'Não, voltar' : naTela ? 'Voltar ao Início' : 'Tentar de novo'} onPress={certeza ? () => setCerteza(false) : tentar} />
        {naTela ? null : <Botao texto={certeza ? 'Sim, apagar e começar do zero' : 'Começar do zero'} onPress={certeza ? recomecar : () => setCerteza(true)} />}
      </View>
    </ScrollView>
  );
}

/** Enquanto o app abre. Só aparece se demorar, para não piscar na abertura normal. */
export function Abrindo() {
  const [demorou, setDemorou] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setDemorou(true), 500);
    return () => clearTimeout(t);
  }, []);
  return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: cor.fundo }}>{demorou ? <Text style={{ color: cor.tinta, fontSize: 17 }}>Abrindo Nós em Dia…</Text> : null}</View>;
}
