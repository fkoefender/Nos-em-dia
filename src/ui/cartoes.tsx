import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, View } from 'react-native';
import type { Cartao } from '../core/cartoes';
import { T } from './base';
import { dataCurta } from './tempo';
import { cor } from './tema';
import { Toque } from './toque';

const CARA: Record<Cartao['tipo'], { nome: string; fundo: string }> = {
  bom: { nome: 'O que está bom', fundo: cor.ceu },
  conversa: { nome: 'O que pede conversa', fundo: cor.sol },
  dividiram: { nome: 'O que vocês dividiram', fundo: cor.solClaro },
  pergunta: { nome: 'Uma pergunta', fundo: cor.ceuClaro },
  combinado: { nome: 'Um combinado', fundo: cor.coral },
};

/** O resumo do relatório, um cartão por vez. Passar o dedo ou tocar leva ao próximo; no último, o toque volta ao primeiro. */
export function Cartoes({ cartoes }: { cartoes: Cartao[] }) {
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
  return (
    <View style={{ gap: 6 }}>
      <View onLayout={(x) => setLargura(x.nativeEvent.layout.width)} style={{ borderRadius: 28, overflow: 'hidden' }}>
        <ScrollView ref={rolo} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32}
          onScroll={(x) => largura && setI(Math.max(0, Math.min(cartoes.length - 1, Math.round(x.nativeEvent.contentOffset.x / largura))))}>
          {cartoes.map((c, k) => (
            <Toque key={c.tipo} tipo="link" accessibilityRole="button" accessibilityHint={cartoes.length > 1 ? 'Toque para ver o próximo cartão' : undefined} disabled={cartoes.length < 2} onLayout={(x) => { const h = Math.ceil(x.nativeEvent.layout.height); setAltura((a) => Math.max(a, h)); }} onPress={() => ir((k + 1) % cartoes.length)}
              style={{ width: largura || 300, minHeight: altura, padding: 22, paddingBottom: 44, justifyContent: 'space-between', gap: 18, backgroundColor: CARA[c.tipo].fundo }}>
              <T tipo="forte">{CARA[c.tipo].nome}</T>
              <T tipo="titulo" style={{ fontSize: c.titulo.length > 90 ? 22 : 29, lineHeight: c.titulo.length > 90 ? 28 : 35 }}>{c.titulo}</T>
              <T>{c.detalhe.texto}{c.detalhe.em ? ` ${dataCurta(c.detalhe.em)}.` : ''}</T>
            </Toque>
          ))}
        </ScrollView>
        {cartoes.length > 1 ? (
          <View pointerEvents="none" accessible accessibilityLabel={`Cartão ${i + 1} de ${cartoes.length}`} style={{ position: 'absolute', left: 22, right: 22, bottom: 20, flexDirection: 'row', gap: 6 }}>
            {cartoes.map((c, k) => <View key={c.tipo} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: cor.tinta, opacity: k === i ? 1 : 0.2 }} />)}
          </View>
        ) : null}
      </View>
      {cartoes.length > 1 ? <T tipo="pequeno">Passe para o lado ou toque para ver o próximo. O relatório completo está abaixo.</T> : null}
    </View>
  );
}
