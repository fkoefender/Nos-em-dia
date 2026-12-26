import { useNavigation } from '@react-navigation/native';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { FECHADO } from '../content/gratis';
import { USO } from '../content/textos';
import { nomePlano, planoDoCasal, planos } from '../core/assinatura';
import { semFesta } from '../core/descobertas';
import { usoDe, type QualUso, type Uso } from '../core/uso';
import { Bloco, Botao, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { dataCurta } from '../ui/tempo';
import { Regras } from '../ui/regras';
import { cor } from '../ui/tema';

const DESENHO: Record<QualUso, string> = {
  retrato: 'M4 5h16v14H4zM8 15l3-4 3 3 2-2 2 3',
  jogo: 'M6 4h9v14H6zM15 7l4 1-3 12-8-2',
  temas: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
};

/** Uma barra por item, com um pedaço para cada unidade do plano. */
function BarraDeUso({ u }: { u: Uso }) {
  const [nome, deQuem] = USO.nomes[u.qual];
  const cada = USO.cada[u.cada];
  // Sem nada no grátis, não há o que contar: a linha diz só como abre.
  const estado = !u.total ? FECHADO.curto : !u.acabou ? '' : u.cada === 'sempre' ? USO.completo : u.volta ? USO.volta(dataCurta(u.volta)) : USO.semVolta;
  return (
    <View accessible style={{ backgroundColor: u.acabou ? cor.solClaro : cor.branco, borderWidth: 1, borderColor: cor.linha, borderRadius: 20, padding: 16, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: cor.ceuClaro, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={26} height={26} viewBox="0 0 24 24"><Path d={DESENHO[u.qual]} stroke={cor.tinta} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
        </View>
        <View style={{ flex: 1 }}>
          <T tipo="forte">{nome}</T>
          <T tipo="pequeno">{deQuem}</T>
        </View>
        {u.total ? <T tipo="titulo">{USO.de(u.usou, u.total)}</T> : null}
      </View>
      {u.total ? (
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {Array.from({ length: u.total }, (_, i) => <View key={i} style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: i < u.usou ? (u.acabou ? cor.coral : cor.ceu) : cor.linha }} />)}
        </View>
      ) : null}
      {estado || cada ? <T tipo="pequeno">{[u.total > 0 && cada && cada[0].toUpperCase() + cada.slice(1), estado].filter(Boolean).join('. ')}</T> : null}
    </View>
  );
}

/** O que já foi usado, o que volta sozinho e, só para o que acabou, o que dá para fazer. */
export function TelaUso() {
  const nav = useNavigation();
  const { e, eu, agora } = useLoja();
  const usos = usoDe(e, eu, agora);
  const atual = planoDoCasal(e, agora);
  // Depois de um relato de medo ou de muita tristeza, nada é oferecido.
  const acabaram = semFesta(e, eu, agora) ? [] : usos.filter((u) => u.acabou && u.plano);
  return (
    <Tela voltar titulo={USO.titulo}>
      <T tipo="grande">{atual ? USO.plano(nomePlano(atual.plano)) : USO.gratis}</T>
      {usos.map((u) => <BarraDeUso key={u.qual} u={u} />)}
      <Regras o="uso" de={USO.titulo} />

      {acabaram.length ? (
        <Bloco fundo={cor.sol}>
          <T tipo="titulo">{USO.sugestao}</T>
          {acabaram.map((u) => {
            const x = planos().find((y) => y.id === u.plano)!;
            const n = { retrato: x.retratosPorSemana, jogo: x.jogo, temas: x.temas }[u.qual];
            return (
              <View key={u.qual} style={{ gap: 2 }}>
                <T tipo="forte">{USO.nomes[u.qual][0]}</T>
                <T>{USO.noPlano[u.qual](x.nome, n, x.jogoPorMes)}</T>
              </View>
            );
          })}
          <Botao texto={USO.verPlano(nomePlano(acabaram[0].plano!))} onPress={() => nav.navigate('Planos')} />
        </Bloco>
      ) : null}
    </Tela>
  );
}
