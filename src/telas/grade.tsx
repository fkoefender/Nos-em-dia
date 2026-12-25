import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { StackActions, useNavigation } from '@react-navigation/native';
import { GRADE, ITENS } from '../content/itens';
import { GRATIS } from '../content/textos';
import * as S from '../core/assinatura';
import { diasGratis } from '../core/casal';
import { config } from '../core/config';
import { colunas, igualEmTodos, marcadosEm, noGratisFica, planosDoItem, quantoNoResumo, TODOS_OS_ITENS, valorDoItem, type Coluna } from '../core/itens';
import type { ItemId } from '../core/tipos';
import { Bloco, Botao, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { cor } from '../ui/tema';

const nomeDa = (c: Coluna) => (c === 'gratis' ? GRATIS.nome : S.nomePlano(c));
const ondeVem = (x: ItemId, dias: number) => {
  const fica = noGratisFica(x);
  if (fica === 'plano') return GRADE.em.plano(planosDoItem(x));
  if (fica === 'comeco') return GRADE.em.comeco(dias, planosDoItem(x).length < S.planos().length ? planosDoItem(x) : undefined);
  return igualEmTodos(x) ? GRADE.em.sim : GRADE.em.menor;
};

/** Depois da configuração: o que a pessoa marcou, o que não marcou e de que plano é cada coisa. Só informa: os dois botões têm o mesmo peso, e nenhum plano vem marcado. */
export function Grade() {
  const nav = useNavigation();
  const { e, p, agora } = useLoja();
  const dias = diasGratis(e);
  const plano = S.planoDoCasal(e, agora);
  const meus = marcadosEm(p.quero);
  const resto = TODOS_OS_ITENS.filter((x) => !meus.includes(x));
  const sair = () => (nav.canGoBack() ? nav.goBack() : nav.reset({ index: 0, routes: [{ name: 'Casa' }] }));
  const grupos = ([[GRADE.vem, 'sim'], [GRADE.comeco(dias), 'comeco'], [GRADE.fora, 'plano']] as const).map(([titulo, como]) => ({ titulo, como, itens: meus.filter((x) => noGratisFica(x) === como) })).filter((g) => g.itens.length);
  return (
    <Tela
      voltar
      titulo={GRADE.nome}
      rodape={plano ? <Botao texto="Continuar" onPress={sair} /> : (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Botao jeito="contorno" style={{ flex: 1, paddingHorizontal: 10 }} texto={GRADE.seguir} onPress={sair} />
          <Botao jeito="contorno" style={{ flex: 1, paddingHorizontal: 10 }} texto={GRADE.ver} onPress={() => nav.dispatch(StackActions.replace('Planos'))} />
        </View>
      )}
    >
      <T tipo="titulo">{meus.length ? GRADE.titulo : GRADE.nome}</T>
      <T>{plano ? GRADE.tem(S.nomePlano(plano.plano)) : `${meus.length ? '' : `${GRADE.nada} `}${GRADE.livre(dias)}`}</T>
      {plano || !meus.length ? null : (
        <Bloco fundo={cor.ceuClaro}>
          {grupos.length === 1 && grupos[0].como === 'sim' && meus.every(igualEmTodos) ? <T tipo="forte">{GRADE.todos}</T> : grupos.map((g) => (
            <View key={g.titulo} style={{ gap: 2 }}>
              <T tipo="forte">{g.titulo}</T>
              {g.como === 'comeco' ? <T tipo="pequeno">{GRADE.comecoComo(dias)}</T> : null}
              <T>{g.itens.map((x) => { const v = quantoNoResumo(x, dias); return v ? GRADE.com(ITENS[x].nome, v) : ITENS[x].nome; }).join(', ')}</T>
            </View>
          ))}
        </Bloco>
      )}

      <T tipo="pequeno">{GRADE.precos}{plano || meus.some((x) => noGratisFica(x) === 'comeco') ? '' : ` ${GRADE.comecoComo(dias)}`}</T>
      {[[GRADE.marcou, meus], [GRADE.resto, resto]].filter(([, l]) => l.length).map(([titulo, lista]) => (
        <View key={titulo as string} style={{ gap: 8, marginTop: 8 }}>
          <T tipo="sub">{meus.length ? titulo as string : GRADE.tudo}</T>
          <View style={{ borderWidth: 1, borderColor: cor.linha, borderRadius: 20, overflow: 'hidden' }}>
            <Colunas fundo={cor.solClaro} celula={(c) => (
              <>
                <T tipo="forte" style={{ fontSize: 13, lineHeight: 18 }}>{nomeDa(c)}</T>
                <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 18 }}>{S.reais(c === 'gratis' ? 0 : config.assinatura.planos.find((x) => x.id === c)!.mes)}{c === 'gratis' ? '' : `\n${GRADE.porMes}`}</T>
              </>
            )} />
            {(lista as ItemId[]).map((x) => (
              <View key={x} style={{ borderTopWidth: 1, borderTopColor: cor.linha, paddingTop: 12 }}>
                <View style={{ paddingHorizontal: 12 }}>
                  <T tipo="forte">{ITENS[x].nome}</T>
                  <T tipo="pequeno">{ondeVem(x, dias)}</T>
                </View>
                <Colunas celula={(c) => <Celula v={valorDoItem(x, c, dias)} />} />
              </View>
            ))}
          </View>
        </View>
      ))}
      <T tipo="sub" style={{ marginTop: 8 }}>{GRADE.bomSaber}</T>
      {GRADE.notas.map((t) => <T key={t} tipo="pequeno">{t}</T>)}
    </Tela>
  );
}

function Colunas({ celula, fundo }: { celula: (c: Coluna) => ReactNode; fundo?: string }) {
  return (
    <View style={{ flexDirection: 'row', paddingHorizontal: 6, paddingVertical: 10, backgroundColor: fundo }}>
      {colunas().map((c) => <View key={c} style={{ flex: 1, paddingHorizontal: 5, alignItems: 'flex-start' }}>{celula(c)}</View>)}
    </View>
  );
}

function Celula({ v }: { v: boolean | string }) {
  if (typeof v === 'string') return <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 17, color: cor.tinta }}>{v}</T>;
  return (
    <Svg width={20} height={20} viewBox="0 0 16 16" accessibilityLabel={v ? GRADE.sim : GRADE.nao}>
      <Path d={v ? 'M3 8.5l3.5 3.5L13 5' : 'M4.5 8h7'} stroke={v ? cor.tinta : cor.texto2} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
