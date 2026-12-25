import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { FundoForte, T } from './base';
import { cor } from './tema';
import { Toque } from './toque';

export type CartaoNaTela = {
  id: string;
  /** A linha pequena do alto. */
  nome: string;
  fundo: string;
  titulo?: string;
  texto?: string;
  /** Fica ao lado do nome, como os dois círculos do tema. */
  arte?: ReactNode;
  /** Um desenho, ou o miolo quando título e texto não bastam. Vem antes do título. */
  corpo?: ReactNode;
  /** Fora da área que passa o cartão, para o toque nele não virar a página. */
  botao?: ReactNode;
};

/** O resumo do retrato, um cartão por vez. Passar o dedo ou tocar leva ao próximo; no último, o toque volta ao primeiro. */
export function Cartoes({ cartoes }: { cartoes: CartaoNaTela[] }) {
  const [largura, setLargura] = useState(0);
  // Todos ficam da altura do maior, para o marcador de baixo cair sempre dentro do cartão.
  const [altura, setAltura] = useState(300);
  const [i, setI] = useState(0);
  const rolo = useRef<ComponentRef<typeof ScrollView>>(null);
  if (!cartoes.length) return null;
  const ir = (k: number) => {
    setI(k);
    rolo.current?.scrollTo({ x: k * largura, animated: true });
  };
  const varios = cartoes.length > 1;
  const escuro = (k: number) => cartoes[k]?.fundo === cor.tinta;
  return (
    <View style={{ gap: 6 }}>
      <View onLayout={(x) => setLargura(x.nativeEvent.layout.width)} style={{ borderRadius: 28, overflow: 'hidden' }}>
        <ScrollView ref={rolo} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32}
          onScroll={(x) => largura && setI(Math.max(0, Math.min(cartoes.length - 1, Math.round(x.nativeEvent.contentOffset.x / largura))))}>
          {cartoes.map((c, k) => {
            const tinta = escuro(k) ? { color: cor.branco } : undefined;
            const longo = (c.titulo?.length ?? 0) > 90;
            const miolo = (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 24 }}>
                  <T tipo="forte" style={[{ flex: 1 }, tinta]}>{c.nome}</T>
                  {c.arte}
                </View>
                <FundoForte fundo={c.fundo}>{c.corpo}</FundoForte>
                {c.titulo ? <T tipo="titulo" style={[{ fontSize: longo ? 22 : 29, lineHeight: longo ? 28 : 35 }, tinta]}>{c.titulo}</T> : null}
                {c.texto ? <T style={tinta}>{c.texto}</T> : null}
              </>
            );
            const arruma = { flexGrow: 1, justifyContent: 'space-between', gap: 16 } as const;
            return (
              <View key={c.id} onLayout={(x) => { const h = Math.ceil(x.nativeEvent.layout.height); setAltura((a) => Math.max(a, h)); }}
                style={{ width: largura || 300, minHeight: altura, padding: 22, paddingBottom: 44, gap: 16, backgroundColor: c.fundo }}>
                {varios ? <Toque tipo="link" accessibilityRole="button" accessibilityHint="Toque para ver o próximo cartão" onPress={() => ir((k + 1) % cartoes.length)} style={arruma}>{miolo}</Toque> : <View style={arruma}>{miolo}</View>}
                {c.botao}
              </View>
            );
          })}
        </ScrollView>
        {varios ? (
          <View pointerEvents="none" accessible accessibilityLabel={`Cartão ${i + 1} de ${cartoes.length}`} style={{ position: 'absolute', left: 22, right: 22, bottom: 20, flexDirection: 'row', gap: 6 }}>
            {cartoes.map((c, k) => <View key={c.id} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: escuro(i) ? cor.branco : cor.tinta, opacity: k === i ? 1 : 0.25 }} />)}
          </View>
        ) : null}
      </View>
      {varios ? <T tipo="pequeno">Passe para o lado ou toque para ver o próximo. O retrato completo está abaixo.</T> : null}
    </View>
  );
}
