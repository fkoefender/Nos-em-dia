import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { ANO } from '../content/juntos';
import { PERMISSAO_MOMENTOS } from '../content/textos';
import { mudarPermissao } from '../core/acoes';
import { quadroDoAno, type Quadradinho } from '../core/ano';
import { useSemFoto } from '../nativo/semfoto';
import { Bloco, Botao, Escolha, Nuvem, Sol, T } from '../ui/base';
import { Seta } from '../ui/calendario';
import { useLoja } from '../ui/loja';
import { dataCurta } from '../ui/tempo';
import { Regras } from '../ui/regras';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';

const COLUNAS = 19;
const VAZIO = '#F1E7EB';

/** Metade sol, metade nuvem, quando o dia teve a mesma quantidade dos dois. */
const Quadrado = ({ v, lado, marcado }: { v?: Quadradinho['valor']; lado: number; marcado?: boolean }) => (
  <View style={{ width: lado, height: lado, borderRadius: lado / 4, overflow: 'hidden', flexDirection: 'row', backgroundColor: v === 'sol' ? cor.sol : v === 'nuvem' ? cor.ceu : VAZIO, borderWidth: marcado ? 2 : 0, borderColor: cor.tinta }}>
    {v === 'empate' ? <><View style={{ flex: 1, backgroundColor: cor.sol }} /><View style={{ flex: 1, backgroundColor: cor.ceu }} /></> : null}
  </View>
);

/** Só existe enquanto o quadro está descoberto: o resto do Retrato pode ser fotografado. */
function SemFoto() {
  useSemFoto();
  return null;
}

/** Um ano de sol e nuvem. Quem toca em “Meu ano” já vê o quadro (pedido do produto, 26/12/2026); ele some enquanto o app está atrás de outro, e dá para cobrir. Só mostra os dias: não conta, não compara e não conclui nada. */
export function QuadroDoAno() {
  const { p, eu, agora, agir } = useLoja();
  const naFrente = useIsFocused();
  const [coberto, setCoberto] = useState(false);
  const [noFundo, setNoFundo] = useState(false);
  const aberto = naFrente && !noFundo && !coberto;
  const [aceita, setAceita] = useState(false);
  const [largura, setLargura] = useState(0);
  const [i, setI] = useState<number | null>(null);
  useEffect(() => {
    const s = AppState.addEventListener('change', (x) => setNoFundo(x !== 'active'));
    return () => s.remove();
  }, []);
  const dias = quadroDoAno(p, agora);
  const vao = 3;
  const lado = Math.floor((largura - vao * (COLUNAS - 1)) / COLUNAS);
  const d = i === null ? undefined : dias[i];
  const comMarca = dias.flatMap((x, k) => (x.valor ? [k] : []));
  const antes = comMarca.findLast((k) => k < (i ?? dias.length));
  const depois = i === null ? undefined : comMarca.find((k) => k > i);
  const hora = (em: number) => { const x = new Date(em); return `${x.getHours()}h${String(x.getMinutes()).padStart(2, '0')}`; };
  return (
    <>
      {!p.quadroDoAno ? (
        <Bloco>
          <T>{ANO.aceitar}</T>
          <Escolha quadrado marcado={aceita} texto={PERMISSAO_MOMENTOS} onPress={() => setAceita(!aceita)} />
          <Botao texto="Aceitar e ver" desligado={!aceita} onPress={() => agir((x, em) => mudarPermissao(x, eu, 'momentos', true, em))} />
        </Bloco>
      ) : !aberto ? (
        <Bloco fundo={cor.cinza}>
          <T>{ANO.coberto}</T>
          <Botao texto="Mostrar meu ano" onPress={() => setCoberto(false)} />
        </Bloco>
      ) : (
        <>
          <SemFoto />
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
          <Regras o="solAno" de="meu ano" />
          <Botao jeito="contorno" texto="Cobrir" onPress={() => setCoberto(true)} />
        </>
      )}
    </>
  );
}
