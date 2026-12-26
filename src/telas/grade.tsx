import { View } from 'react-native';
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
import { Tabela } from '../ui/tabela';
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
          <Tabela
            legenda={GRADE.porMes}
            colunas={colunas().map((c) => ({ nome: nomeDa(c), preco: S.reais(c === 'gratis' ? 0 : config.assinatura.planos.find((x) => x.id === c)!.mes), fundo: undefined }))}
            linhas={(lista as ItemId[]).map((x) => ({ nome: ITENS[x].nome, valores: colunas().map((c) => valorDoItem(x, c, dias)), leitura: `${ondeVem(x, dias)}. ${colunas().map((c) => { const v = valorDoItem(x, c, dias); return `${nomeDa(c)}: ${typeof v === 'string' ? v : v ? GRADE.sim : GRADE.nao}`; }).join('. ')}` }))}
          />
        </View>
      ))}
      <T tipo="sub" style={{ marginTop: 8 }}>{GRADE.bomSaber}</T>
      {GRADE.notas.map((t) => <T key={t} tipo="pequeno">{t}</T>)}
    </Tela>
  );
}
