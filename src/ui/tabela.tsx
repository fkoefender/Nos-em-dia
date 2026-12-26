import { useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { GRADE } from '../content/itens';
import { T } from './base';
import { cor } from './tema';
import { Toque } from './toque';

type Valor = boolean | string;
export type ColunaDaTabela = {
  nome: string;
  /** Só o valor, como "R$ 19,90". */
  preco: string;
  /** Embaixo do preço, como "vocês têm". */
  selo?: string;
  fundo?: string;
  escolher?: { marcada: boolean; leitura: string; onPress: () => void };
};
export type LinhaDaTabela = { nome: string; como?: string; valores: Valor[]; /** Para o leitor de tela, quando as colunas não bastam. */ leitura?: string };

const ESQUERDA = '33%';
const JUNTO = '\u00a0';

/** O número grande e, embaixo, o que ele conta. Sem número na frente, o texto inteiro fica pequeno. */
const partes = (v: string) => {
  const [, n, resto] = v.match(/^(?:Os )?(\+?\d+\*?)(?:,?\s+(.*))?$/) ?? [];
  return n ? { n, resto } : { resto: v };
};

function Celula({ v, menor }: { v: Valor; menor: number }) {
  if (typeof v !== 'string') {
    return (
      <Svg width={22} height={22} viewBox="0 0 16 16">
        <Path d={v ? 'M3 8.5l3.5 3.5L13 5' : 'M4.5 8h7'} stroke={v ? cor.tinta : cor.neutro} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    );
  }
  const { n, resto } = partes(v);
  return (
    <>
      {n ? <T tipo="forte" cresce={1.2} style={{ fontSize: 21, lineHeight: 26, textAlign: 'center' }}>{n}</T> : null}
      {resto ? <T tipo={n ? 'pequeno' : 'forte'} cresce={1.1} style={{ fontSize: 13 - menor, lineHeight: 17 - menor, color: cor.tinta, textAlign: 'center' }}>{resto}</T> : null}
    </>
  );
}

/** Os itens em uma coluna à esquerda e, à direita, uma coluna por plano. O que vale igual em todos aparece uma vez só. */
export function Tabela({ legenda, colunas, linhas }: { legenda: string; colunas: ColunaDaTabela[]; linhas: LinhaDaTabela[] }) {
  const { width } = useWindowDimensions();
  // Em tela estreita, as cinco colunas só cabem com a letra um pouco menor.
  const menor = width < 340 ? 2 : width < 380 ? 1 : 0;
  const lado = { width: ESQUERDA, paddingLeft: menor ? 10 : 14, paddingRight: 4, paddingVertical: 12, justifyContent: 'center' } as const;
  return (
    <View style={{ marginHorizontal: menor ? -16 : -12, borderWidth: 1, borderColor: cor.linha, borderRadius: 20, overflow: 'hidden', backgroundColor: cor.branco }}>
      <View accessibilityRole={colunas.some((c) => c.escolher) ? 'radiogroup' : undefined} style={{ flexDirection: 'row' }}>
        <View style={lado}><T tipo="pequeno">{legenda}</T></View>
        {colunas.map((c) => {
          const [moeda, valor] = c.preco.split(' ');
          const dentro = (
            <>
              <T tipo="forte" cresce={1.05} style={{ fontSize: 13 - menor, lineHeight: 18, textAlign: 'center' }}>{c.nome}</T>
              <T tipo="pequeno" cresce={1.05} style={{ fontSize: 11, lineHeight: 13, textAlign: 'center' }}>{moeda}</T>
              <T tipo="forte" cresce={1.05} style={{ fontSize: 17 - menor * 1.5, lineHeight: 21, textAlign: 'center' }}>{valor}</T>
              {c.selo ? <T tipo="pequeno" cresce={1.05} style={{ fontSize: 11 - menor / 2, lineHeight: 14, textAlign: 'center' }}>{c.selo.replace(' ', JUNTO)}</T> : null}
            </>
          );
          const cara = { flex: 1, paddingVertical: 12, alignItems: 'center', backgroundColor: c.fundo } as const;
          return c.escolher ? (
            <Toque key={c.nome} accessibilityRole="radio" aria-checked={c.escolher.marcada} accessibilityLabel={c.escolher.leitura} onPress={c.escolher.onPress} style={({ pressed }) => ({ ...cara, opacity: pressed ? 0.6 : 1 })}>
              {dentro}
              <View style={{ width: 20, height: 20, marginTop: 6, borderRadius: 10, borderWidth: 2, borderColor: cor.tinta, alignItems: 'center', justifyContent: 'center', backgroundColor: cor.branco }}>
                {c.escolher.marcada ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: cor.tinta }} /> : null}
              </View>
            </Toque>
          ) : <View key={c.nome} accessible style={cara}>{dentro}</View>;
        })}
      </View>
      {linhas.map((l) => {
        const igual = l.valores.every((v) => v === l.valores[0]);
        const dito = (v: Valor) => (typeof v === 'string' ? v.replace('*', '') : v ? GRADE.sim : GRADE.nao);
        return (
          <View key={l.nome} accessible accessibilityLabel={`${l.nome}. ${l.leitura ?? `${l.como ? `${l.como}. ` : ''}${colunas.map((c, i) => `${c.nome}: ${dito(l.valores[i])}`).join('. ')}`}`} style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: cor.linha }}>
            <View style={lado}>
              <T tipo="forte" style={{ fontSize: 15 - menor, lineHeight: 20 - menor }}>{l.nome}</T>
              {l.como ? <T tipo="pequeno" style={{ fontSize: 13 - menor / 2, lineHeight: 17 }}>{l.como}</T> : null}
            </View>
            {igual ? (
              <View style={{ flex: 1, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' }}>
                <T tipo="forte" style={{ fontSize: 15, lineHeight: 20, textAlign: 'center' }}>{typeof l.valores[0] === 'string' ? l.valores[0] : GRADE.todosTem}</T>
              </View>
            ) : l.valores.map((v, i) => (
              <View key={colunas[i].nome} style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colunas[i].fundo }}><Celula v={v} menor={menor} /></View>
            ))}
          </View>
        );
      })}
    </View>
  );
}
