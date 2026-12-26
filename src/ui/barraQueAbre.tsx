import { useState } from 'react';
import { View } from 'react-native';
import { OLHAR } from '../content/juntos';
import { config } from '../core/config';
import { Botao, T } from './base';
import { cor } from './tema';
import { dataCurta } from './tempo';
import { Toque } from './toque';

function Desenho({ nome, conta, parte, tom }: { nome: string; conta: string; parte: number; tom: string }) {
  return (
    <>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
        <T tipo="forte" style={{ flexShrink: 1 }}>{nome}</T>
        <T tipo="pequeno" style={{ flexShrink: 0 }}>{conta}</T>
      </View>
      <View style={{ height: 14, borderRadius: 4, backgroundColor: cor.cinza }}>
        <View style={{ height: 14, borderRadius: 4, width: `${parte * 100}%`, backgroundColor: tom }} />
      </View>
    </>
  );
}

/** Só a barra, sem nada para abrir. `parte` vai de 0 a 1. */
export function Barra(x: { nome: string; conta: string; parte: number; tom: string }) {
  return <View accessible accessibilityLabel={`${x.nome}: ${x.conta}`} style={{ gap: 6 }}><Desenho {...x} /></View>;
}

/** Uma barra por coisa que aparece nos textos. Ao tocar, abre de onde ela saiu, e a pessoa pode tirar o que o app leu errado. */
export function BarraQueAbre({ nome, n, total, tom, vezes, errado }: { nome: string; n: number; total: number; tom: string; vezes: { id: string; em: number; textos: string[] }[]; /** Sem ele, não há o que tirar. */ errado?: (id: string) => void }) {
  const [aberta, setAberta] = useState(false);
  const conta = OLHAR.grafico.conta(n, total, total >= config.analise.minimoTemas);
  return (
    <View>
      <Toque sigiloso accessibilityRole="button" accessibilityLabel={`${nome}: ${conta}`} accessibilityState={{ expanded: aberta }} onPress={() => setAberta(!aberta)} style={({ pressed }) => [{ gap: 6, minHeight: 48, justifyContent: 'center' }, pressed && { opacity: 0.7 }]}>
        <Desenho nome={nome} conta={conta} parte={n / total} tom={tom} />
      </Toque>
      {aberta ? vezes.map((v) => (
        <View key={v.id} style={{ paddingLeft: 12, borderLeftWidth: 3, borderLeftColor: cor.linha, marginVertical: 8 }}>
          <T tipo="pequeno">{dataCurta(v.em)}</T>
          {v.textos.map((f, i) => <T key={i}>“{f}”</T>)}
          {errado ? <Botao jeito="texto" sigiloso style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto={OLHAR.grafico.errado} leitura={`${OLHAR.grafico.errado}: tirar ${nome} de ${dataCurta(v.em)}`} onPress={() => errado(v.id)} /> : null}
        </View>
      )) : null}
    </View>
  );
}
