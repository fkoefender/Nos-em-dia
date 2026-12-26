import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SEM_CONEXAO } from '../content/textos';
import { Xis } from './aviso';
import { T } from './base';
import { useLoja } from './loja';
import { cor } from './tema';

/** Só para quem tem par ou convite: sem os dois, o que a pessoa faz não precisa sair do celular. Fechada, volta na próxima queda. */
export function SemConexao() {
  const { e, semRede } = useLoja();
  const { ativo, convite, conectou } = e.casal;
  const [fechou, setFechou] = useState(false);
  useEffect(() => {
    if (!semRede) setFechou(false);
  }, [semRede]);
  if (!semRede || fechou || !(ativo || convite || conectou.A || conectou.B)) return null;
  return (
    <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 6, backgroundColor: cor.cinza, borderBottomWidth: 1, borderBottomColor: cor.linha }}>
      <T tipo="pequeno" style={{ flex: 1, paddingVertical: 8, color: cor.tinta }}>{SEM_CONEXAO}</T>
      <Xis de="Sem conexão" fechar={() => setFechou(true)} />
    </View>
  );
}
