import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { ANO } from '../content/juntos';
import { PERMISSAO_MOMENTOS } from '../content/textos';
import { mudarPermissao } from '../core/acoes';
import { quadroDoAno, type Quadradinho } from '../core/ano';
import { useSemFoto } from '../nativo/semfoto';
import { Bloco, Botao, Escolha, Nuvem, Sol, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { dataCurta } from '../ui/tempo';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';
import { Seta } from './historia';

const COLUNAS = 19;
const VAZIO = '#E6ECF2';

/** Metade sol, metade nuvem, quando o dia teve a mesma quantidade dos dois. */
const Quadrado = ({ v, lado, marcado }: { v?: Quadradinho['valor']; lado: number; marcado?: boolean }) => (
  <View style={{ width: lado, height: lado, borderRadius: lado / 4, overflow: 'hidden', flexDirection: 'row', backgroundColor: v === 'sol' ? cor.sol : v === 'nuvem' ? cor.ceu : VAZIO, borderWidth: marcado ? 2 : 0, borderColor: cor.tinta }}>
    {v === 'empate' ? <><View style={{ flex: 1, backgroundColor: cor.sol }} /><View style={{ flex: 1, backgroundColor: cor.ceu }} /></> : null}
  </View>
);

/** Um ano de sol e nuvem. Abre coberto e volta a ficar coberto ao sair. Só mostra os dias: não conta, não compara e não conclui nada. */
export function MeuAno() {
  useSemFoto();
  const nav = useNavigation();
  const { p, eu, agora, agir } = useLoja();
  const naFrente = useIsFocused();
  const [aberto, setAberto] = useState(false);
  const [aceita, setAceita] = useState(false);
  const [largura, setLargura] = useState(0);
  const [i, setI] = useState<number | null>(null);
  useEffect(() => {
    if (!naFrente) setAberto(false);
    const s = AppState.addEventListener('change', (x) => x !== 'active' && setAberto(false));
    return () => s.remove();
  }, [naFrente]);
  const dias = quadroDoAno(p, agora);
  const vao = 3;
  const lado = Math.floor((largura - vao * (COLUNAS - 1)) / COLUNAS);
  const d = i === null ? undefined : dias[i];
  const comMarca = dias.flatMap((x, k) => (x.valor ? [k] : []));
  const antes = comMarca.findLast((k) => k < (i ?? dias.length));
  const depois = i === null ? undefined : comMarca.find((k) => k > i);
  const hora = (em: number) => { const x = new Date(em); return `${x.getHours()}h${String(x.getMinutes()).padStart(2, '0')}`; };
  return (
    <Tela voltar ajuda titulo={ANO.titulo}>
      <T tipo="forte">{ANO.privado}</T>
      {!p.permissoes.momentos ? (
        <>
          <T>{ANO.coberto}</T>
          <Botao texto="Saber mais" onPress={() => nav.navigate('Ativar')} />
        </>
      ) : !p.quadroDoAno ? (
        <Bloco>
          <T>{ANO.aceitar}</T>
          <Escolha quadrado marcado={aceita} texto={PERMISSAO_MOMENTOS} onPress={() => setAceita(!aceita)} />
          <Botao texto="Aceitar e ver" desligado={!aceita} onPress={() => agir((x, em) => mudarPermissao(x, eu, 'momentos', true, em))} />
        </Bloco>
      ) : !aberto ? (
        <Bloco fundo={cor.cinza}>
          <T>{ANO.coberto}</T>
          <Botao texto="Mostrar meu ano" onPress={() => setAberto(true)} />
        </Bloco>
      ) : (
        <>
          <T tipo="pequeno">{dataCurta(dias[0].em)} de {new Date(dias[0].em).getFullYear()} a hoje</T>
          {/* O leitor de tela usa as setas, dia a dia, em vez de 365 quadradinhos. */}
          <View onLayout={(x) => setLargura(x.nativeEvent.layout.width)} aria-hidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: vao }}>
            {lado > 0 ? dias.map((x, k) => (
              <Toque key={x.em} sigiloso focusable={false} onPress={() => setI(k)} hitSlop={1}><Quadrado v={x.valor} lado={lado} marcado={k === i} /></Toque>
            )) : null}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, rowGap: 6 }}>
            {([['sol', 'Sol'], ['nuvem', 'Nuvem'], ['empate', ANO.empate], [undefined, ANO.semMarca]] as const).map(([v, nome]) => (
              <View key={nome} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Quadrado v={v} lado={14} /><T tipo="pequeno">{nome}</T></View>
            ))}
          </View>
          <Bloco>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <T tipo="sub" style={{ flex: 1 }}>{d ? dataCurta(d.em) : ANO.toque}</T>
              <Seta lado="antes" desligada={antes === undefined} onPress={() => setI(antes!)} />
              <Seta lado="depois" desligada={depois === undefined} onPress={() => setI(depois!)} />
            </View>
            {!d ? null : d.marcas.length ? d.marcas.map((m) => (
              <View key={m.em} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                {m.valor === 'sol' ? <Sol t={26} /> : <Nuvem t={26} />}
                <T>{m.valor === 'sol' ? 'Sol' : 'Nuvem'}, às {hora(m.em)}</T>
              </View>
            )) : <T>{d.valor ? { sol: 'Sol', nuvem: 'Nuvem', empate: ANO.empate }[d.valor] : ANO.semMarca}</T>}
          </Bloco>
          <T tipo="pequeno">{ANO.prazo}</T>
          <Botao jeito="contorno" texto="Cobrir de novo" onPress={() => setAberto(false)} />
        </>
      )}
    </Tela>
  );
}
