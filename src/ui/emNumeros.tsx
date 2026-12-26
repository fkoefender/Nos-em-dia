import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { COMBINADOS } from '../content/juntos';
import { config } from '../core/config';
import { combinadosEmNumeros } from '../core/preencher';
import { Barra } from './barraQueAbre';
import { Bloco, T } from './base';
import { useNaTela } from './grafico';
import { useLoja } from './loja';
import { Entra, useSubir } from './prazer';
import { Regras } from './regras';
import { cor, fonte } from './tema';
import { diaMes } from './tempo';

const LADO = 132;
const GROSSO = 18;
const VOLTA = Math.PI * (LADO - GROSSO);
/** Quantos corações cabem em uma semana, antes do "+2". */
const CABEM = 5;

function Coracao({ t, tom }: { t: number; tom: string }) {
  return (
    <Svg width={t} height={t} viewBox="0 0 24 24">
      <Path d="M12 20.5C5.5 16.4 2.5 12.8 2.5 8.9A5 5 0 0 1 7.6 3.8c1.8 0 3.4.9 4.4 2.5 1-1.6 2.6-2.5 4.4-2.5a5 5 0 0 1 5.1 5.1c0 3.9-3 7.5-9.5 11.6z" fill={tom} />
    </Svg>
  );
}

/** O anel cheio de uma vez, com a parte que vale em amarelo e a que terminou em rosa. */
function Anel({ total, valendo, f }: { total: number; valendo: number; f: number }) {
  const r = (LADO - GROSSO) / 2;
  const vao = valendo && valendo < total ? 5 : 0;
  const parte = (de: number, quanto: number, tom: string) => {
    const comeco = de * VOLTA + vao / 2;
    const tamanho = Math.max(0, Math.min(f * VOLTA, (de + quanto) * VOLTA - vao / 2) - comeco);
    return tamanho ? <Circle cx={LADO / 2} cy={LADO / 2} r={r} fill="none" stroke={tom} strokeWidth={GROSSO} strokeDasharray={[tamanho, VOLTA]} strokeDashoffset={-comeco} /> : null;
  };
  return (
    <View style={{ width: LADO, height: LADO, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={LADO} height={LADO} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={LADO / 2} cy={LADO / 2} r={r} fill="none" stroke={cor.cinza} strokeWidth={GROSSO} />
        {parte(0, valendo / total, cor.sol)}
        {parte(valendo / total, 1 - valendo / total, cor.ceu)}
      </Svg>
      <T style={{ fontFamily: fonte.titulo, fontSize: 40, lineHeight: 42 }}>{Math.round(total * f)}</T>
      <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 16 }}>{COMBINADOS.numeros.embaixo(total)}</T>
    </View>
  );
}

/**
 * Os combinados do casal em um anel e semana por semana, enchendo quando a pessoa chega neles.
 * As barras de baixo são só de quem está com o celular: o par tem as dele, e nenhum vê as do outro.
 */
export function EmNumeros() {
  const { e, eu, par, agora } = useLoja();
  const { caixa, vista } = useNaTela();
  const [viu, setViu] = useState(false);
  useEffect(() => { if (vista) setViu(true); }, [vista]);
  const f = useSubir(viu, 1100);
  const n = combinadosEmNumeros(e, eu, agora);
  const N = COMBINADOS.numeros;
  if (!n.total) return null;
  const partes = ([[n.valendo, N.vale(n.valendo), cor.sol], [n.terminaram, N.fim(n.terminaram), cor.ceu]] as const).filter(([k]) => k);
  const barras: [string, number, number, string][] = [
    [N.horario, n.comHorario, n.total, cor.sol],
    [N.calendario, n.calendario, n.total, cor.sol],
    [N.feito, n.feitos, n.comigo, cor.ceu],
    [N.semMarca, n.semMarca, n.comigo, cor.neutro],
  ];
  const maior = Math.min(CABEM, Math.max(...n.semanas.map((s) => s.valem.length)));
  let ordem = 0;
  return (
    <View ref={caixa} style={{ marginTop: 10 }}>
      <Bloco style={{ gap: 16 }}>
        <View>
          <T tipo="sub">{N.titulo}</T>
          <T tipo="pequeno">{N.dias}</T>
        </View>
        <View accessible accessibilityLabel={N.casal(n.total, n.valendo, n.terminaram)} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
          <Anel total={n.total} valendo={n.valendo} f={f} />
          <View style={{ flexGrow: 1, flexBasis: 130, flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {partes.map(([k, nome, tom]) => (
              <View key={nome} style={{ flexGrow: 1, flexBasis: 108, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Coracao t={30} tom={tom} />
                <View style={{ flex: 1 }}>
                  <T tipo="titulo" style={{ fontSize: 26, lineHeight: 30 }}>{Math.round(k * f)}</T>
                  <T tipo="pequeno">{nome}</T>
                </View>
              </View>
            ))}
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <T tipo="forte">{N.semanas}</T>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {n.semanas.map((s) => (
              <View key={s.de} accessible accessibilityLabel={`Semana de ${diaMes(s.de)}: ${s.valem.length}`} style={{ flex: 1, gap: 6 }}>
                <View style={{ height: maior * 30 + (n.semanas.some((x) => x.valem.length > CABEM) ? 20 : 0) + 12, borderRadius: 12, backgroundColor: s.valem.length ? cor.ceuClaro : cor.cinza, alignItems: 'center', justifyContent: 'flex-end', paddingVertical: 6 }}>
                  {s.valem.length > CABEM ? <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 18 }}>+{s.valem.length - CABEM}</T> : null}
                  {viu ? s.valem.slice(0, CABEM).map((vale, i) => <Entra key={i} de="dentro" ms={320} espera={300 + 130 * ordem++} style={{ height: 30, justifyContent: 'center' }}><Coracao t={26} tom={vale ? cor.sol : cor.ceu} /></Entra>).reverse() : null}
                </View>
                <T tipo="pequeno" style={{ fontSize: 12, lineHeight: 15, textAlign: 'center' }}>{diaMes(s.de)}</T>
              </View>
            ))}
          </View>
        </View>
        {n.total >= config.analise.minimoTemas ? (
          <View style={{ gap: 12, borderTopWidth: 1, borderTopColor: cor.linha, paddingTop: 16 }}>
            <T tipo="forte">{N.soSeu(e.pessoas[par].apelido)}</T>
            {barras.map(([nome, x, total, tom]) => (total ? <Barra key={nome} nome={nome} conta={N.conta(x, total)} parte={(x / total) * f} tom={tom} /> : null))}
            <T tipo="pequeno">{N.nota(n.comigo)}</T>
          </View>
        ) : null}
        <Regras o="combinados" de={N.titulo} />
      </Bloco>
    </View>
  );
}
