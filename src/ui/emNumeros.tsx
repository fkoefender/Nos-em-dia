import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { COMBINADOS, JUNTOS } from '../content/juntos';
import type { Regra } from '../content/regras';
import { config } from '../core/config';
import type { DeQuem } from '../core/juntos';
import { combinadosEmNumeros, conversasEmNumeros } from '../core/preencher';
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

export function Coracao({ t, tom }: { t: number; tom: string }) {
  return (
    <Svg width={t} height={t} viewBox="0 0 24 24">
      <Path d="M12 20.5C5.5 16.4 2.5 12.8 2.5 8.9A5 5 0 0 1 7.6 3.8c1.8 0 3.4.9 4.4 2.5 1-1.6 2.6-2.5 4.4-2.5a5 5 0 0 1 5.1 5.1c0 3.9-3 7.5-9.5 11.6z" fill={tom} />
    </Svg>
  );
}

type Parte = { n: number; nome: string; tom: string };

/** O anel cheio de uma vez, com um pedaço para cada parte. */
function Anel({ total, partes, embaixo, f }: { total: number; partes: Parte[]; embaixo: string; f: number }) {
  const r = (LADO - GROSSO) / 2;
  const vao = partes.length > 1 ? 5 : 0;
  let de = 0;
  return (
    <View style={{ width: LADO, height: LADO, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={LADO} height={LADO} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={LADO / 2} cy={LADO / 2} r={r} fill="none" stroke={cor.cinza} strokeWidth={GROSSO} />
        {partes.map(({ n, nome, tom }) => {
          const comeco = de * VOLTA + vao / 2;
          de += n / total;
          const tamanho = Math.max(0, Math.min(f * VOLTA, de * VOLTA - vao / 2) - comeco);
          return tamanho ? <Circle key={nome} cx={LADO / 2} cy={LADO / 2} r={r} fill="none" stroke={tom} strokeWidth={GROSSO} strokeDasharray={[tamanho, VOLTA]} strokeDashoffset={-comeco} /> : null;
        })}
      </Svg>
      <T style={{ fontFamily: fonte.titulo, fontSize: 40, lineHeight: 42 }}>{Math.round(total * f)}</T>
      <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 16 }}>{embaixo}</T>
    </View>
  );
}

/** Um anel com as partes ao lado e um coração por vez, semana por semana, enchendo quando a pessoa chega neles. */
function EmPartes({ titulo, embaixo, leitura, partes: todas, tituloSemanas, semanas, regra, children }: { titulo: string; embaixo: string; /** O anel e as partes em uma frase, para o leitor de tela. */ leitura: string; partes: Parte[]; tituloSemanas: string; semanas: { de: number; tons: string[] }[]; regra: Regra; /** O que vem depois das semanas. `f` vai de 0 a 1, enquanto enche. */ children?: (f: number) => ReactNode }) {
  const { caixa, vista } = useNaTela();
  const [viu, setViu] = useState(false);
  useEffect(() => { if (vista) setViu(true); }, [vista]);
  const f = useSubir(viu, 1100);
  const partes = todas.filter((x) => x.n);
  const maior = Math.min(CABEM, Math.max(...semanas.map((s) => s.tons.length)));
  const alto = maior * 30 + (semanas.some((s) => s.tons.length > CABEM) ? 20 : 0) + 12;
  let ordem = 0;
  return (
    <View ref={caixa} style={{ marginTop: 10 }}>
      <Bloco style={{ gap: 16 }}>
        <View>
          <T tipo="sub">{titulo}</T>
          <T tipo="pequeno">{COMBINADOS.numeros.dias}</T>
        </View>
        <View accessible accessibilityLabel={leitura} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
          <Anel total={partes.reduce((s, x) => s + x.n, 0)} partes={partes} embaixo={embaixo} f={f} />
          <View style={{ flexGrow: 1, flexBasis: 130, flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {partes.map(({ n, nome, tom }) => (
              <View key={nome} style={{ flexGrow: 1, flexBasis: 108, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Coracao t={30} tom={tom} />
                <View style={{ flex: 1 }}>
                  <T tipo="titulo" style={{ fontSize: 26, lineHeight: 30 }}>{Math.round(n * f)}</T>
                  <T tipo="pequeno">{nome}</T>
                </View>
              </View>
            ))}
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <T tipo="forte">{tituloSemanas}</T>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {semanas.map((s) => (
              <View key={s.de} accessible accessibilityLabel={`Semana de ${diaMes(s.de)}: ${s.tons.length}`} style={{ flex: 1, gap: 6 }}>
                <View style={{ height: alto, borderRadius: 12, backgroundColor: s.tons.length ? cor.ceuClaro : cor.cinza, alignItems: 'center', justifyContent: 'flex-end', paddingVertical: 6 }}>
                  {s.tons.length > CABEM ? <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 18 }}>+{s.tons.length - CABEM}</T> : null}
                  {viu ? s.tons.slice(0, CABEM).map((tom, i) => <Entra key={i} de="dentro" ms={320} espera={300 + 130 * ordem++} style={{ height: 30, justifyContent: 'center' }}><Coracao t={26} tom={tom} /></Entra>).reverse() : null}
                </View>
                <T tipo="pequeno" style={{ fontSize: 12, lineHeight: 15, textAlign: 'center' }}>{diaMes(s.de)}</T>
              </View>
            ))}
          </View>
        </View>
        {children?.(f)}
        <Regras o={regra} de={titulo} />
      </Bloco>
    </View>
  );
}

/** Os combinados do casal. As barras de baixo são só de quem está com o celular: o par tem as dele, e nenhum vê as do outro. */
export function EmNumeros() {
  const { e, eu, par, agora } = useLoja();
  const n = combinadosEmNumeros(e, eu, agora);
  const N = COMBINADOS.numeros;
  if (!n.total) return null;
  const barras: [string, number, number, string][] = [
    [N.horario, n.comHorario, n.total, cor.sol],
    [N.calendario, n.calendario, n.total, cor.sol],
    [N.feito, n.feitos, n.comigo, cor.ceu],
    [N.semMarca, n.semMarca, n.comigo, cor.neutro],
  ];
  return (
    <EmPartes
      titulo={N.titulo} embaixo={N.embaixo(n.total)} leitura={N.casal(n.total, n.valendo, n.terminaram)} regra="combinados"
      partes={[{ n: n.valendo, nome: N.vale(n.valendo), tom: cor.sol }, { n: n.terminaram, nome: N.fim(n.terminaram), tom: cor.ceu }]}
      tituloSemanas={N.semanas} semanas={n.semanas.map((s) => ({ de: s.de, tons: s.valem.map((vale) => (vale ? cor.sol : cor.ceu)) }))}
    >
      {(f) => (n.total >= config.analise.minimoTemas ? (
        <View style={{ gap: 12, borderTopWidth: 1, borderTopColor: cor.linha, paddingTop: 16 }}>
          <T tipo="forte">{N.soSeu(e.pessoas[par].apelido)}</T>
          {barras.map(([nome, x, total, tom]) => (total ? <Barra key={nome} nome={nome} conta={N.conta(x, total)} parte={(x / total) * f} tom={tom} /> : null))}
          <T tipo="pequeno">{N.nota(n.comigo)}</T>
        </View>
      ) : null)}
    </EmPartes>
  );
}

/** A cor de cada assunto, no gráfico e no coração de cada conversa guardada. */
export const TOM_DA_CONVERSA: Record<DeQuem, string> = { dois: cor.sol, par: cor.ceu, cada: cor.tinta };

/** As conversas do casal que a pessoa já abriu. */
export function ConversasEmNumeros() {
  const { e, eu, agora } = useLoja();
  const n = conversasEmNumeros(e, eu, agora);
  const N = JUNTOS.pergunta.numeros;
  if (!n.total) return null;
  const partes = (['dois', 'par', 'cada'] as const).map((de) => ({ n: n[de], nome: N[de], tom: TOM_DA_CONVERSA[de] }));
  return (
    <EmPartes
      titulo={N.titulo} embaixo={N.embaixo(n.total)} leitura={N.leitura(n.total, partes.filter((x) => x.n).map((x) => `${x.n} ${x.nome}`))} regra="conversas"
      partes={partes} tituloSemanas={N.semanas} semanas={n.semanas.map((s) => ({ de: s.de, tons: s.falam.map((de) => TOM_DA_CONVERSA[de]) }))}
    >
      {(f) => (n.combinadas ? <Barra nome={N.combinadas(n.combinadas)} conta={COMBINADOS.numeros.conta(n.combinadas, n.total)} parte={(n.combinadas / n.total) * f} tom={cor.sol} /> : null)}
    </EmPartes>
  );
}
