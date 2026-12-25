import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ANALISE, SENTIR_FAZER_NOME } from '../content/textos';
import { PASSOS, percentuais, type analisarCasal, type analisarPessoa } from '../core/analise';
import { NOME_NIVEL } from '../core/casal';
import { config } from '../core/config';
import { Bloco, Botao, T } from './base';
import { BARRA, LegendaSentirFazer } from './grafico';
import { cor } from './tema';

const NIVEIS = PASSOS.map((p) => ({ nome: NOME_NIVEL[p], tom: BARRA[p].tom }));
const RUMO = [BARRA.alinhados.tom, cor.neutro, BARRA.desalinhando.tom];
const TOM_SENTIR_FAZER = { sente_mais: cor.sol, perto: cor.ceu, pratica_mais: cor.coral };
const EQUILIBRIO = (['perto', 'sente_mais', 'pratica_mais'] as const).map((id) => ({ nome: SENTIR_FAZER_NOME[id][0], tom: TOM_SENTIR_FAZER[id] }));
const juntar = (l: readonly string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0]);
/** Com poucos casos, só a contagem: um percentual de 2 parece mais do que é. */
const dizer = (n: number, total: number) => (total >= config.analise.minimoTemas ? `${Math.round((n / total) * 100)}%, ${n} de ${total}` : `${n} de ${total}`);

function Faixa({ partes, tons }: { partes: number[]; tons: string[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2, height: 16 }}>
      {partes.map((n, i) => (n ? <View key={tons[i]} style={{ flex: n, backgroundColor: tons[i], borderRadius: 4 }} /> : null))}
    </View>
  );
}

const Bola = ({ tom }: { tom: string }) => <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: tom }} />;

function Legenda({ itens }: { itens: { nome: string; tom: string }[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 }}>
      {itens.map((x) => (
        <View key={x.nome} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Bola tom={x.tom} /><T tipo="pequeno">{x.nome}</T></View>
      ))}
    </View>
  );
}

/** Uma faixa dividida e, embaixo, cada parte com o seu número. */
function Partes({ nomes, partes, tons }: { nomes: readonly string[]; partes: number[]; tons: string[] }) {
  const total = partes.reduce((a, b) => a + b, 0);
  const pct = percentuais(partes);
  return (
    <View style={{ gap: 8 }}>
      <Faixa partes={partes} tons={tons} />
      {nomes.map((nome, i) => (
        <View key={nome} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Bola tom={tons[i]} />
          <T style={{ flex: 1 }}>{nome}</T>
          <T tipo="forte">{total >= config.analise.minimoTemas ? `${pct[i]}%` : partes[i]}</T>
          {total >= config.analise.minimoTemas ? <T tipo="pequeno">{partes[i]} de {total}</T> : null}
        </View>
      ))}
    </View>
  );
}

function Areas({ areas, itens, direita, legenda }: { /** No lugar da legenda curta. */ legenda?: ReactNode; areas: { nome: string; total: number; partes: number[] }[]; itens: { nome: string; tom: string }[]; direita: (a: { total: number; partes: number[] }) => string }) {
  return (
    <>
      {legenda ?? <Legenda itens={itens} />}
      {areas.map((a) => (
        <View key={a.nome} accessible accessibilityLabel={`${a.nome}: ${a.partes.flatMap((n, i) => (n ? [`${n} em ${itens[i].nome}`] : [])).join(', ')}`} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <T tipo="forte" style={{ flex: 1 }}>{a.nome}</T>
            <T tipo="pequeno">{direita(a)}</T>
          </View>
          <Faixa partes={a.partes} tons={itens.map((x) => x.tom)} />
        </View>
      ))}
    </>
  );
}

const Secao = ({ t }: { t: string }) => <T tipo="sub" style={{ marginTop: 10 }}>{t}</T>;

export function AnaliseDoCasal({ a }: { a: ReturnType<typeof analisarCasal> }) {
  const antigos = a.comNivel >= config.analise.minimoTemas && a.recentes < a.comNivel;
  if (!a.areas.length && !a.movimento && !antigos) return null;
  return (
    <>
      <Secao t={ANALISE.casal} />
      {a.areas.length ? (
        <Bloco>
          <T tipo="forte">{ANALISE.area.titulo}</T>
          {a.destaque ? <T>{ANALISE.area.mais}<T tipo="forte">{juntar(a.destaque.mais)}</T>. {ANALISE.area.menos}<T tipo="forte">{juntar(a.destaque.menos)}</T>.</T> : null}
          <Areas areas={a.areas} itens={NIVEIS} direita={(x) => `Alinhados: ${dizer(x.partes[3], x.total)}`} />
        </Bloco>
      ) : null}
      {a.movimento ? (
        <Bloco>
          <T tipo="forte">{ANALISE.refez.titulo}</T>
          <T>{ANALISE.refez.sobre(a.movimento.total)}</T>
          <Partes nomes={ANALISE.refez.nomes} partes={a.movimento.partes} tons={RUMO} />
        </Bloco>
      ) : null}
      {antigos ? (
        <Bloco>
          <T tipo="forte">{ANALISE.emDia.titulo}: {Math.round((a.recentes / a.comNivel) * 100)}%</T>
          <Faixa partes={[a.recentes, a.comNivel - a.recentes]} tons={[cor.tinta, cor.linha]} />
          <T>{ANALISE.emDia.sobre(a.recentes, a.comNivel, config.diasValeAtualizar)}</T>
        </Bloco>
      ) : null}
    </>
  );
}

/** Só a própria pessoa vê. */
export function AnaliseMinha({ a }: { a: ReturnType<typeof analisarPessoa> }) {
  const nav = useNavigation();
  if (!a.respostas && !a.areas.length) return null;
  return (
    <>
      <Secao t={ANALISE.meu} />
      {a.respostas ? (
        <Bloco>
          <T tipo="forte">{ANALISE.respostas.titulo}</T>
          <T>{ANALISE.respostas.sobre(a.respostas.total)}</T>
          <Partes nomes={ANALISE.respostas.nomes} partes={a.respostas.partes} tons={RUMO} />
          <Botao jeito="contorno" texto={ANALISE.respostas.ver} onPress={() => nav.navigate('Casa', { aba: 'historia', lado: 'minha' })} />
        </Bloco>
      ) : null}
      {a.areas.length ? (
        <Bloco>
          <T tipo="forte">{ANALISE.equilibrio.titulo}</T>
          <Areas areas={a.areas} itens={EQUILIBRIO} legenda={<LegendaSentirFazer tons={TOM_SENTIR_FAZER} />} direita={(x) => `Parecidos: ${dizer(x.partes[0], x.total)}`} />
        </Bloco>
      ) : null}
    </>
  );
}
