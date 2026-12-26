import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MINHA_HISTORIA } from '../content/minhaHistoria';
import { SOL_E_NUVEM } from '../content/textos';
import { inicioDoDia } from '../core/momentos';
import { meusDias, meusNumeros, mudouPorTema, solPorMes, type FeitoNoDia, type TipoDoDia } from '../core/minhaHistoria';
import { pedeCuidado } from '../core/descobertas';
import type { ItemId, Preenchido } from '../core/tipos';
import { AntesHoje } from '../telas/historia';
import { RUMO } from './analise';
import { Bloco, Botao, Linha, T } from './base';
import { Calendario } from './calendario';
import { Coracao } from './coracao';
import { useNaTela } from './grafico';
import { Icone } from './icones';
import { useLoja } from './loja';
import { useSubir } from './prazer';
import { Olho } from './quadroDoSol';
import { Regras } from './regras';
import { mostrarSol, useSolAVista } from './solAVista';
import { cor } from './tema';
import { dataCurta, diaDaSemana, mesDe } from './tempo';
import { Toque } from './toque';

/** De 0 a 1 quando o quadro aparece na tela. */
function useEncher(ms: number, pode = true) {
  const { caixa, vista } = useNaTela();
  const [viu, setViu] = useState(false);
  useEffect(() => { if (vista) setViu(true); }, [vista]);
  return { caixa, f: useSubir(viu && pode, ms) };
}

type Numero = ReturnType<typeof meusNumeros>['itens'][number]['k'];
const DESENHO: Record<Numero, ItemId> = { perguntas: 'pergunta', escritos: 'frases', momentos: 'olhar', sonhos: 'sonhos', brincadeira: 'cartao', jogo: 'jogo' };

/** A página de cada coisa que a pessoa preenche. */
function useCaminhos(): Record<Preenchido, () => void> {
  const nav = useNavigation();
  return {
    temas: () => nav.navigate('Casa', { aba: 'inicio' }),
    combinados: () => nav.navigate('Combinados'),
    lembretes: () => nav.navigate('Lembretes', {}),
    sol_nuvem: () => nav.navigate('SolNuvem', { parte: 'semana' }),
    perguntas: () => nav.navigate('Juntos'),
    escritos: () => nav.navigate('SolNuvem', { parte: 'escritos' }),
    momentos: () => nav.navigate('Olhar'),
    sonhos: () => nav.navigate('Sonhos'),
    brincadeira: () => nav.navigate('Cartao'),
    jogo: () => nav.navigate('Quem'),
  };
}

/** As respostas em destaque e um quadrinho para cada outra coisa que a pessoa já fez. O toque leva até ela. */
export function EmNumerosMeus() {
  const { e, eu, p, agora } = useLoja();
  const { caixa, f } = useEncher(1100);
  const ir = useCaminhos();
  const { respostas, temas, itens } = meusNumeros(e, eu, agora);
  // Com um sinal de cuidado, o exercício de rever momentos fica fechado.
  const cuidado = pedeCuidado(e, eu, agora);
  const N = MINHA_HISTORIA.numeros;
  if (!respostas && !itens.length) return <T>{MINHA_HISTORIA.vazio}</T>;
  return (
    <View ref={caixa}>
      <Bloco fundo={cor.ceuClaro} style={{ gap: 12 }}>
        <View>
          <T tipo="titulo">{N.titulo}</T>
          {p.desde ? <T tipo="pequeno">{N.desde(dataCurta(p.desde))}</T> : null}
        </View>
        {respostas ? (
          <View accessible accessibilityLabel={`${respostas} ${N.respostas(temas)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Icone qual="temas" t={48} />
            <T tipo="grande">{Math.round(respostas * f)}</T>
            <T style={{ flex: 1 }}>{N.respostas(temas)}</T>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {itens.filter((x) => x.k !== 'momentos' || !cuidado).map(({ k, n }) => {
            const nome = N[k][n === 1 ? 0 : 1];
            return (
              <Toque key={k} tipo="link" accessibilityRole="button" accessibilityLabel={`${n} ${nome}`} onPress={ir[k]} style={({ pressed }) => ({ flexBasis: '30%', flexGrow: 1, minHeight: 104, borderRadius: 16, backgroundColor: cor.branco, padding: 10, gap: 2, alignItems: 'center', opacity: pressed ? 0.6 : 1 })}>
                <Icone qual={DESENHO[k]} t={34} />
                <T tipo="titulo" style={{ fontSize: 25, lineHeight: 30 }}>{Math.round(n * f)}</T>
                <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 16, textAlign: 'center' }}>{nome}</T>
              </Toque>
            );
          })}
        </View>
        <Regras o="meusNumeros" de={N.titulo} />
      </Bloco>
    </View>
  );
}

/** O que a pessoa começou e parou no meio. */
export function DaParaContinuar() {
  const { e, eu, agora } = useLoja();
  const ir = useCaminhos();
  const { meio } = meusNumeros(e, eu, agora);
  const C = MINHA_HISTORIA.continuar;
  if (!meio.length) return null;
  return (
    <Bloco fundo={cor.solClaro}>
      <T tipo="sub">{C.titulo}</T>
      <T>{C.sobre}</T>
      {meio.map((k) => <Linha key={k} titulo={C.itens[k]} onPress={ir[k]} />)}
    </Bloco>
  );
}

/** Os quadradinhos de um lado, um por resposta. */
const Quadradinhos = ({ n, tom, fim }: { n: number; tom: string; fim?: boolean }) => (
  <View style={{ flex: 1, flexDirection: 'row', gap: 2, justifyContent: fim ? 'flex-end' : 'flex-start' }}>
    {Array.from({ length: n }, (_, i) => <View key={i} style={{ flexGrow: 0, flexShrink: 1, width: 9, height: 16, borderRadius: 3, backgroundColor: tom }} />)}
  </View>
);

/** O que mudou nas respostas, tema por tema: para a direita, mais perto; para a esquerda, mais longe. */
export function MudouEmMim() {
  const { p } = useLoja();
  const { caixa, f } = useEncher(1300);
  const [aberto, setAberto] = useState<number>();
  const M = MINHA_HISTORIA.mudou;
  const l = mudouPorTema(p);
  const comConta = l.filter((x) => !x.semConta);
  const [perto, longe] = [comConta.reduce((s, x) => s + x.perto, 0), comConta.reduce((s, x) => s + x.longe, 0)];
  return (
    <View ref={caixa}>
      <Bloco style={{ gap: 8 }}>
        <T tipo="titulo">{M.titulo}</T>
        {l.length ? (
          <>
            {comConta.length ? <T>{M.resumo(perto, longe)}</T> : null}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ width: 122 }} />
              <T tipo="pequeno" style={{ flex: 1, textAlign: 'right' }}>{M.longe}</T>
              <T tipo="pequeno" style={{ flex: 1 }}>{M.perto}</T>
            </View>
            {l.map((x) => (
              <View key={x.grupo} style={{ gap: 8 }}>
                <Toque sigiloso accessibilityRole="button" accessibilityLabel={x.semConta ? `${x.nome}: ${M.semConta}` : M.leitura(x.nome, x.perto, x.longe)} aria-expanded={aberto === x.grupo} onPress={() => setAberto(aberto === x.grupo ? undefined : x.grupo)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 38, opacity: pressed ? 0.6 : 1 })}>
                  <T tipo={aberto === x.grupo ? 'forte' : 'corpo'} style={{ width: 122, fontSize: 14, lineHeight: 17 }}>{x.nome}</T>
                  {x.semConta ? <T tipo="pequeno" style={{ flex: 1, textAlign: 'center' }}>{M.semConta}</T> : (
                    <>
                      <Quadradinhos fim n={Math.round(x.longe * f)} tom={RUMO[2]} />
                      <View style={{ width: 2, marginHorizontal: -6, alignSelf: 'stretch', backgroundColor: cor.linha }} />
                      <Quadradinhos n={Math.round(x.perto * f)} tom={RUMO[0]} />
                    </>
                  )}
                </Toque>
                {aberto === x.grupo ? x.mudancas.map((m) => <AntesHoje key={m.pergunta} m={m} />) : null}
              </View>
            ))}
            <T tipo="pequeno">{M.toque}</T>
            <Regras o="mudouTema" de={M.titulo} />
          </>
        ) : <T>{M.vazio}</T>}
      </Bloco>
    </View>
  );
}

const ALTO = 120;
/** Uma coluna por mês. Começa coberto, como no Início: alguém pode estar olhando a tela. */
export function SolPorMes() {
  const nav = useNavigation();
  const { p, agora } = useLoja();
  const aberto = useSolAVista();
  const { caixa, f } = useEncher(1000, aberto);
  const meses = p.permissoes.momentos && p.quadroDoAno ? solPorMes(p, agora).slice(-6) : [];
  if (meses.length < 2) return null;
  const S = MINHA_HISTORIA.sol;
  return (
    <View ref={caixa}>
      <Bloco fundo={cor.cinza} style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <T tipo="titulo">{S.titulo}</T>
            <T tipo="pequeno">{S.sobre}</T>
          </View>
          <Olho oculto={!aberto} trocar={() => mostrarSol(!aberto)} />
        </View>
        <View accessible={!aberto} accessibilityLabel={aberto ? undefined : SOL_E_NUVEM.oculto} style={{ flexDirection: 'row', justifyContent: 'space-around', gap: 10 }}>
          {meses.map((m) => {
            const parte = m.sol / (m.sol + m.nuvem);
            const pc = Math.round(parte * 100);
            return (
              <View key={m.em} accessible={aberto} accessibilityLabel={aberto ? `${mesDe(m.em)}: sol ${pc}%, nuvem ${100 - pc}%` : undefined} style={{ flex: 1, maxWidth: 64, alignItems: 'center', gap: 4 }}>
                <T tipo="forte">{aberto ? `${Math.round(pc * f)}%` : ' '}</T>
                <View style={{ width: '100%', height: ALTO, justifyContent: 'flex-end', gap: 3 }}>
                  {aberto ? (
                    <>
                      <View style={{ height: Math.max(0, (ALTO - 3) * (1 - parte) * f), borderRadius: 7, backgroundColor: cor.ceu }} />
                      <View style={{ height: Math.max(0, (ALTO - 3) * parte * f), borderRadius: 7, backgroundColor: cor.sol }} />
                      <View style={{ position: 'absolute', alignSelf: 'center', bottom: Math.max(2, Math.min(ALTO - 36, (ALTO - 3) * parte * f - 18)) }}><Coracao t={38} sol={parte} /></View>
                    </>
                  ) : <View style={{ height: ALTO, borderRadius: 7, backgroundColor: cor.linha }} />}
                </View>
                <T tipo="pequeno">{mesDe(m.em).slice(0, 3)}</T>
              </View>
            );
          })}
        </View>
        {aberto ? <Regras o="solMeses" de={S.titulo} /> : null}
        <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto={S.ver} onPress={() => nav.navigate('SolNuvem')} />
      </Bloco>
    </View>
  );
}

function Feito({ x }: { x: FeitoNoDia }) {
  const D = MINHA_HISTORIA.dias;
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Icone qual={x.tipo} t={34} />
      <View style={{ flex: 1 }}>
        <T tipo="forte">{x.nome ?? (x.depois ? D.realizado : D.tipos[x.tipo])}</T>
        {x.nome ? <T tipo="pequeno">{x.depois ? D.novas : D.tipos.temas}</T> : null}
        {x.texto ? <T>“{x.texto}”</T> : null}
      </View>
    </View>
  );
}

/** O mês da pessoa, com o desenho do que ela fez em cada dia. O toque abre o dia, com o que ela escreveu. */
export function MeusDias() {
  const { e, eu, agora } = useLoja();
  const l = meusDias(e, eu);
  if (!l.length) return null;
  const D = MINHA_HISTORIA.dias;
  const dias = new Map<number, FeitoNoDia[]>();
  for (const x of l) dias.set(inicioDoDia(x.em), [...(dias.get(inicioDoDia(x.em)) ?? []), x]);
  const tipos = (em: number): TipoDoDia[] => [...new Set((dias.get(em) ?? []).map((x) => x.tipo))];
  return (
    <Bloco style={{ gap: 10 }}>
      <View>
        <T tipo="titulo">{D.titulo}</T>
        <T tipo="pequeno">{D.como}</T>
      </View>
      <Calendario
        agora={agora}
        desde={Math.min(...dias.keys())}
        dia={(em) => {
          const t = tipos(em);
          return t.length ? {
            leitura: t.map((x) => D.tipos[x]).join(', '),
            arte: <View style={{ flexDirection: 'row', marginHorizontal: -4 }}>{t.slice(0, 2).map((x, i) => <View key={x} style={{ marginLeft: i ? -6 : 0 }}><Icone qual={x} t={t.length > 1 ? 26 : 30} /></View>)}</View>,
            texto: t.length > 2 ? `+${t.length - 2}` : undefined,
            fundo: cor.cinza,
          } : null;
        }}
        aberto={(em) => (
          <Bloco fundo={cor.cinza}>
            <T tipo="forte">{diaDaSemana(em)}</T>
            {(dias.get(em) ?? []).map((x) => <Feito key={`${x.em}${x.tipo}${x.depois}`} x={x} />)}
          </Bloco>
        )}
      />
      <Regras o="meusDias" de={D.titulo} />
    </Bloco>
  );
}
