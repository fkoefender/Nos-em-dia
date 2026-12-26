import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { GRUPOS } from '../content/grupos';
import { ANALISE, FASE, SENTIR_FAZER_NOME } from '../content/textos';
import { mudaramDeNivel, PASSOS, percentuais, type analisarCasal, type analisarPessoa, type Area } from '../core/analise';
import { NOME_NIVEL } from '../core/casal';
import { config } from '../core/config';
import type { Medicao } from '../core/medicao';
import type { Passo } from '../core/tipos';
import { Bloco, Botao, T } from './base';
import { BARRA, LegendaSentirFazer } from './grafico';
import { useLoja } from './loja';
import type { Regra } from '../content/regras';
import { Regras } from './regras';
import { cor } from './tema';
import { diaMes } from './tempo';

const NIVEIS = PASSOS.map((p) => ({ nome: NOME_NIVEL[p], tom: BARRA[p].tom }));
export const RUMO = [BARRA.alinhados.tom, cor.neutro, BARRA.desalinhando.tom];
const TOM_SENTIR_FAZER = { sente_mais: cor.sol, perto: cor.ceu, pratica_mais: cor.coral };
const EQUILIBRIO = (['perto', 'sente_mais', 'pratica_mais'] as const).map((id) => ({ nome: SENTIR_FAZER_NOME[id][0], tom: TOM_SENTIR_FAZER[id] }));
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

/** Cada área com os seus temas pelo nome: assim dá para ver que os 15 estão ali e qual é cada pedaço da barra. */
function Areas({ areas, itens, direita, legenda, falta }: { /** No lugar da legenda curta. */ legenda?: ReactNode; areas: Area[]; itens: { nome: string; tom: string }[]; direita: (a: Area) => string; /** O que dizer do tema que ainda não entrou na conta. */ falta: string }) {
  const vazios = itens.filter((_, i) => !areas.some((a) => a.partes[i])).map((x) => x.nome);
  return (
    <>
      <T>{ANALISE.area.sobre}</T>
      {legenda ?? <Legenda itens={itens} />}
      {vazios.length ? <T tipo="pequeno">{ANALISE.area.vazios(vazios)}</T> : null}
      {areas.map((a) => (
        <View key={a.nome} accessible accessibilityLabel={`${a.nome}. ${a.temas.map((t) => `${t.nome}: ${t.lugar === undefined ? falta : itens[t.lugar].nome}`).join('. ')}`} style={{ gap: 6, marginTop: 6 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: 8 }}>
            <T tipo="forte">{a.nome}</T>
            {a.total ? <T tipo="pequeno">{direita(a)}</T> : null}
          </View>
          <View style={{ flexDirection: 'row', gap: 2, height: 16 }}>
            {a.partes.flatMap((n, i) => Array.from({ length: n }, (_, k) => <View key={`${i}-${k}`} style={{ flex: 1, backgroundColor: itens[i].tom, borderRadius: 4 }} />))}
            {Array.from({ length: a.temas.length - a.total }, (_, k) => <View key={k} style={{ flex: 1, borderWidth: 1, borderColor: cor.neutro, borderRadius: 4 }} />)}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 2 }}>
            {a.temas.map((t) => (
              <View key={t.nome} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, maxWidth: '100%' }}>
                {t.lugar === undefined ? <View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: cor.neutro }} /> : <Bola tom={itens[t.lugar].tom} />}
                <T tipo="pequeno" style={{ flexShrink: 1 }}>{t.nome}{t.lugar === undefined ? `, ${falta}` : ''}</T>
              </View>
            ))}
          </View>
        </View>
      ))}
    </>
  );
}

const Nivel = ({ p }: { p: Passo }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Bola tom={BARRA[p].tom} /><T tipo="pequeno" style={{ color: cor.tinta }}>{NOME_NIVEL[p]}</T></View>
);

/** Cada tema pelo nome, de onde saiu para onde foi. Um grupo sem tema vira uma frase só, no fim. */
function Refeitos({ m }: { m: NonNullable<ReturnType<typeof analisarCasal>['movimento']> }) {
  const nomes = ANALISE.refez.nomes;
  const vazios = nomes.filter((_, i) => !m.partes[i]);
  return (
    <>
      <Faixa partes={m.partes} tons={RUMO} />
      {nomes.map((nome, i) => (m.partes[i] ? (
        <View key={nome} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Bola tom={RUMO[i]} />
            <T tipo="forte" style={{ flex: 1 }}>{nome}</T>
            <T tipo="pequeno">{dizer(m.partes[i], m.total)}</T>
          </View>
          {m.temas[i].map((t) => {
            const mudou = !!t.de && t.de !== t.para;
            return (
              <View key={t.grupo} accessible accessibilityLabel={`${t.nome}: ${mudou ? `de ${NOME_NIVEL[t.de!]} para ${NOME_NIVEL[t.para]}` : `${ANALISE.refez.continua.toLowerCase()} ${NOME_NIVEL[t.para]}`}`} style={{ gap: 2, paddingLeft: 20 }}>
                <T>{t.nome}</T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 2 }}>
                  {mudou ? (
                    <>
                      <Nivel p={t.de!} />
                      <Svg width={18} height={12} viewBox="0 0 18 12"><Path d="M1 6h14M11 2l4 4-4 4" stroke={cor.tinta} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
                    </>
                  ) : <T tipo="pequeno">{ANALISE.refez.continua}</T>}
                  <Nivel p={t.para} />
                </View>
              </View>
            );
          })}
        </View>
      ) : null))}
      {vazios.length ? <T tipo="pequeno">{ANALISE.refez.nenhum(vazios)}</T> : null}
    </>
  );
}

const Secao = ({ t }: { t: string }) => <T tipo="sub" style={{ marginTop: 10 }}>{t}</T>;

/** Um número só, com a barra e uma frase. */
const BarraSimples = ({ titulo, n, total, frase, regra }: { titulo: string; n: number; total: number; frase: string; regra: Regra }) => (
  <Bloco>
    <T tipo="forte">{titulo}: {Math.round((n / total) * 100)}%</T>
    <Faixa partes={[n, total - n]} tons={[cor.tinta, cor.linha]} />
    <T>{frase}</T>
    <Regras o={regra} de={titulo} />
  </Bloco>
);
/** Embaixo dos cartões em tela cheia do Retrato. */
export function Recente({ a }: { a: ReturnType<typeof analisarCasal> }) {
  if (a.comNivel < config.analise.minimoTemas || a.recentes >= a.comNivel) return null;
  return <BarraSimples titulo={ANALISE.emDia.titulo} n={a.recentes} total={a.comNivel} frase={ANALISE.emDia.sobre(a.recentes, a.comNivel, config.temaAtualizado.amarelo)} regra="recentes" />;
}
/** Embaixo da Retrospectiva, na História. */
export function MudouNaHistoria({ m }: { m: Medicao }) {
  const { e, agora } = useLoja();
  const x = mudaramDeNivel(e, m, agora);
  return x ? <BarraSimples titulo={ANALISE.historia.titulo} n={x.n} total={x.total} frase={ANALISE.historia.sobre(x.n, x.total, diaMes(x.desde))} regra="historia" /> : null;
}

export function AnaliseDoCasal({ a }: { a: ReturnType<typeof analisarCasal> }) {
  if (!a.areas.length && !a.movimento) return null;
  return (
    <>
      <Secao t={ANALISE.casal} />
      {a.areas.length ? (
        <Bloco>
          <T tipo="forte">{ANALISE.area.titulo}</T>
          <Areas areas={a.areas} itens={NIVEIS} falta={ANALISE.area.semNivel} direita={(x) => `Alinhados: ${dizer(x.partes[3], x.total)}`} />
          <Regras o="area" de={ANALISE.area.titulo} />
        </Bloco>
      ) : null}
      {a.movimento ? (
        <Bloco>
          <T tipo="forte">{ANALISE.refez.titulo}</T>
          <T>{ANALISE.refez.sobre(a.movimento.total, GRUPOS.length)}</T>
          <Refeitos m={a.movimento} />
          <Regras o="refez" de={ANALISE.refez.titulo} />
        </Bloco>
      ) : null}
    </>
  );
}

/** Só a própria pessoa vê. */
export function AnaliseMinha({ a }: { a: ReturnType<typeof analisarPessoa> }) {
  const nav = useNavigation();
  const [ideia, setIdeia] = useState(0);
  if (!a.respostas && !a.areas.length) return null;
  return (
    <>
      <Secao t={ANALISE.meu} />
      {a.respostas ? (
        <Bloco>
          <T tipo="forte">{ANALISE.respostas.titulo}</T>
          <T>{ANALISE.respostas.sobre(a.respostas.total)}</T>
          <Partes nomes={ANALISE.respostas.nomes} partes={a.respostas.partes} tons={RUMO} />
          <Regras o="respostas" de={ANALISE.respostas.titulo} />
          <Botao jeito="contorno" texto={ANALISE.respostas.ver} onPress={() => nav.navigate('MinhasMudancas')} />
        </Bloco>
      ) : null}
      {a.respostas && a.respostas.partes[2] > a.respostas.partes[0] ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">{FASE.titulo}</T>
          <T>{FASE.texto}</T>
          <T tipo="forte">{FASE.ideias[ideia % FASE.ideias.length]}</T>
          <Botao jeito="contorno" texto={FASE.outra} onPress={() => setIdeia(ideia + 1)} />
          <T>{FASE.ajuda}</T>
          <Botao jeito="texto" sigiloso style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto="Ajuda" onPress={() => nav.navigate('Contatos')} />
        </Bloco>
      ) : null}
      {a.areas.length ? (
        <Bloco>
          <T tipo="forte">{ANALISE.equilibrio.titulo}</T>
          <Areas areas={a.areas} itens={EQUILIBRIO} falta={ANALISE.area.semResposta} legenda={<LegendaSentirFazer tons={TOM_SENTIR_FAZER} />} direita={(x) => `${SENTIR_FAZER_NOME.perto[0]}: ${dizer(x.partes[0], x.total)}`} />
          <Regras o={['sentirArea', 'sentir']} de={ANALISE.equilibrio.titulo} />
        </Bloco>
      ) : null}
    </>
  );
}
