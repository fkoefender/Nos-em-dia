import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View, type ScrollViewInstance } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { DESCOBERTAS } from '../content/descobertas';
import { GRUPOS } from '../content/grupos';
import { IAMIGO, ANALISE, ESPERA, FALTA_CONFIRMAR, LADOS, PRIMEIRA_MEDICAO, SENTIR_FAZER, SENTIR_FAZER_ANTES, SENTIR_FAZER_COMO, SENTIR_FAZER_LEGENDA, SENTIR_FAZER_NOME, SIGNIFICADO } from '../content/textos';
import * as A from '../core/acoes';
import { analisarCasal, analisarPessoa, EQUILIBRIOS, PASSOS, percentuais } from '../core/analise';
import { precisaAssinar } from '../core/assinatura';
import { config } from '../core/config';
import { abriuRelatorio, decidiuPlano } from '../core/contador';
import { cincoNovas, diasGratis, NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, NOME_NIVEL, rodadaAberta, rodadaPronta, suspenso, visaoDoGrupo } from '../core/casal';
import { diasDesde, haDias, tomDosDias } from '../core/dias';
import { limiteDeUso, podeRelatorio, saldo } from '../core/conversas';
import { combinados, contar, semFesta } from '../core/descobertas';
import { planoGratis } from '../core/plano';
import { chamadaDoTema, medirCasal, medirPessoa, type Medicao, type TemaMedido } from '../core/medicao';
import { lerCurso } from '../core/rascunhos';
import { fotoDoCasal, montarRelatorio, mudouPorUltimo, oQueMudou, semNovidade, type OQueMudou } from '../core/relatorio';
import { cartoesDoRelatorio, destaquesMeus, type Cartao } from '../core/cartoes';
import { Cartoes, type CartaoNaTela } from '../ui/cartoes';
import { AnaliseDoCasal, AnaliseMinha } from '../ui/analise';
import { Bloco, Botao, Circulos, Escolha, Linha, T, Tela } from '../ui/base';
import { MeuHorario, OpcoesDeLembrar, SEM_LEMBRAR, useGuardarLembrar } from '../ui/lembrar';
import { useLoja } from '../ui/loja';
import { Toque } from '../ui/toque';
import { Contagem, GraficoMeu, GraficoNiveis, fraseDoCaminho, LegendaSentirFazer, MinhasPistas, TodosAndando } from '../ui/grafico';
import { Descoberta } from '../ui/prazer';
import type { Rotas } from '../ui/rotas';
import { dataCurta } from '../ui/tempo';
import { cor } from '../ui/tema';
import { Apagar } from './historia';
import { SolENuvem } from './solNuvem';
import { DIA } from '../core/seguranca';
import { ConviteRelatorio } from './emTelas';
import { PodeFaltar } from './perguntas';

const maiuscula = (t: string) => t[0].toUpperCase() + t.slice(1);
const Secao = ({ t }: { t: string }) => <T tipo="sub" style={{ marginTop: 10 }}>{t}</T>;

/** O Retrato: a foto de agora. O caminho inteiro fica em História. No código, continua "relatorio". */
export function Relatorio() {
  const { e, agora } = useLoja();
  const temNosso = !!medirCasal(e, agora);
  // Quem vem de "Escrever só para mim" cai direto nos escritos.
  const sol = useRoute<RouteProp<Rotas, 'Casa'>>().params?.sol;
  const [lado, setLado] = useState<'nosso' | 'meu'>(temNosso && !sol ? 'nosso' : 'meu');
  const rolagem = useRef<ScrollViewInstance>(null);
  const chegou = useRef(Date.now());
  // Só ao chegar: o que está em cima ainda pode mudar de altura enquanto a tela monta.
  const aoMedir = (y: number) => { if (sol && Date.now() - chegou.current < 1500) rolagem.current?.scrollTo({ y: Math.max(0, y - 8), animated: false }); };
  return (
    <Tela rolagem={rolagem}>
      {/* A frase fica ao lado do título e desce só quando a tela é estreita demais. */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 4 }}>
        <T tipo="grande">Retrato</T>
        <T tipo="pequeno" style={{ flexGrow: 1, flexShrink: 1, flexBasis: 165, fontSize: 13, lineHeight: 17 }}><T tipo="forte" style={{ fontSize: 13, lineHeight: 17 }}>{LADOS.relatorio[lado][0]}</T>{LADOS.relatorio[lado][1]}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {(['meu', 'nosso'] as const).map((x) => (
          <View key={x} style={{ flex: 1 }}>
            <Escolha marcado={lado === x} texto={x === 'nosso' ? 'Do casal' : 'Só meu'} onPress={() => setLado(x)} />
          </View>
        ))}
      </View>
      {lado === 'nosso' ? <DoCasal /> : <SoMeu solNuvem={<View onLayout={(x) => aoMedir(x.nativeEvent.layout.y)}><SolENuvem inicial={sol} /></View>} />}
    </Tela>
  );
}

/** Os dois extremos do que a pessoa sente, em um cartão só. Cada um abre as respostas dela naquele tema. */
function MaisEMenosPerto({ mais, menos }: { mais: string; menos: string }) {
  const nav = useNavigation();
  const lado = (rotulo: string, nome: string, tom: string, cheio: boolean) => (
    <Toque tipo="link" accessibilityRole="button" accessibilityLabel={`${rotulo}: ${nome}. Ver minhas respostas`} onPress={() => nav.navigate('Respostas', { g: GRUPOS.find((g) => g.nome === nome)!.id })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 4, borderColor: tom, backgroundColor: cheio ? tom : 'transparent' }} />
      <View style={{ flex: 1, gap: 2 }}>
        <T tipo="forte" style={{ color: tom }}>{rotulo}</T>
        <T tipo="titulo" style={{ color: cor.branco }}>{nome}</T>
        <T tipo="pequeno" style={{ color: cor.branco, textDecorationLine: 'underline' }}>Ver minhas respostas</T>
      </View>
    </Toque>
  );
  return (
    <View style={{ flexGrow: 1, justifyContent: 'center' }}>
      {lado('Você se sente mais perto em', mais, cor.sol, true)}
      <View style={{ height: 1, backgroundColor: cor.texto2 }} />
      {lado('E menos perto em', menos, cor.ceu, false)}
    </View>
  );
}

function SoMeu({ solNuvem }: { solNuvem: ReactNode }) {
  const nav = useNavigation();
  const { p, agora } = useLoja();
  const m = medirPessoa(p);
  const proximoPasso = useProximoPasso();
  if (!m) {
    const [aberta, respondeu] = [!!rodadaAberta(p.grupos[1]), !!rodadaPronta(p.grupos[1])];
    return (
      <>
        <T tipo="titulo">{respondeu ? 'Ainda faltam respostas para o seu retrato' : 'Seu retrato começa com o primeiro tema'}</T>
        <T>{respondeu ? 'Cada tema precisa de pelo menos 3 respostas sobre o que você sente e 3 sobre o que você faz.' : 'São 10 perguntas: 5 sobre o que você sente e 5 sobre o que você faz. Depois delas, cada tema ganha um gráfico aqui.'}</T>
        <Botao texto={respondeu ? 'Responder de novo' : aberta ? 'Continuar o primeiro tema' : 'Responder ao primeiro tema'} onPress={() => nav.navigate('Perguntas', { g: 1 })} />
        {solNuvem}
      </>
    );
  }
  const a = analisarPessoa(p, m);
  const pct = percentuais(EQUILIBRIOS.map((q) => m.contagem[q]));
  const { andou, mudou } = destaquesMeus(p, m);
  const cartoes: CartaoNaTela[] = [
    ...(m.extremos ? [{ id: 'extremos', nome: 'O que você sente', fundo: cor.tinta, corpo: <MaisEMenosPerto {...m.extremos} /> }] : []),
    ...(mudou ? [{ id: 'mudou', nome: 'Uma resposta que mudou', fundo: cor.solClaro, titulo: mudou.pergunta, corpo: (
      <View style={{ gap: 6 }}>
        <T><T tipo="forte">Em {dataCurta(mudou.em)}: </T>{mudou.antes}</T>
        <T><T tipo="forte">Hoje: </T>{mudou.hoje}</T>
      </View>
    ) }] : []),
    ...(andou ? [{ id: 'andou', nome: 'O que se aproximou', fundo: cor.ceu, titulo: `Em ${andou.nome}, o que você sente e o que você faz ficaram parecidos`, texto: SENTIR_FAZER_ANTES[andou.antes as 'sente_mais' | 'pratica_mais'] }] : []),
    { id: 'olhar', nome: 'Olhar primeiro', fundo: cor.sol, titulo: m.foco.nome, texto: SENTIR_FAZER[m.foco.hoje] },
    // Sempre a última: depois de ver tudo, a pergunta leva à conversa.
    { id: 'pergunta', nome: `Uma pergunta para você, sobre ${m.foco.nome}`, fundo: cor.ceuClaro, titulo: m.foco.pergunta, botao: <Botao texto={IAMIGO.conversar} onPress={() => nav.navigate('Separada', { g: m.foco.grupo, ia: true })} /> },
  ];
  return (
    <>
      <T>Retrato de hoje, com {m.temas.length} de {GRUPOS.length} temas.</T>
      <ConviteRelatorio lado="meu" />
      <Cartoes cartoes={cartoes} />
      {solNuvem}
      <Bloco fundo={cor.ceuClaro}>
        <T tipo="titulo">O que você sente e o que você faz</T>
        <T>{SENTIR_FAZER_COMO}</T>
        <Contagem total={m.temas.length} linhas={EQUILIBRIOS.map((q, i) => ({ nome: SENTIR_FAZER_NOME[q][0], explica: SENTIR_FAZER_LEGENDA[q], n: m.contagem[q], pct: a.percentual ? pct[i] : undefined }))} />
      </Bloco>
      <AnaliseMinha a={a} />
      <Secao t="Entre o que você sente e o que você faz" />
      <LegendaSentirFazer />
      <T tipo="pequeno">Ao lado de cada tema, o dia da sua última resposta. O traço mostra de onde a bolinha saiu. Toque no tema para abrir.</T>
      <MinhasPistas
        temas={m.temas}
        faltam={m.faltam}
        acao={proximoPasso}
        quadro={(g) => {
          const t = m.temas.find((x) => x.grupo === g)!;
          return (
            <Bloco>
              <T tipo="sub">{t.nome}</T>
              <GraficoMeu hoje={t.hoje} antes={t.antes} lugar={t.lugar} vinha={t.vinha} em={t.em} agora={agora} nome={t.nome} />
              <T>{SENTIR_FAZER[t.hoje]}</T>
              <Botao jeito="contorno" texto="Ver minhas respostas" embaixo={t.nome} leitura={`Ver minhas respostas de ${t.nome}`} onPress={() => nav.navigate('Respostas', { g: t.grupo })} />
            </Bloco>
          );
        }}
      />
    </>
  );
}

/** O próximo passo de quem ainda não tem medição no tema. */
function useProximoPasso() {
  const nav = useNavigation();
  const { e, p } = useLoja();
  return (g: number): { texto: string; ir: () => void } => {
    if (rodadaPronta(p.grupos[g]) && !rodadaPronta(p.grupos[g])!.pulada) return { texto: 'Ver minhas respostas', ir: () => nav.navigate('Respostas', { g }) };
    if (!A.temaLiberado(e, g)) return { texto: 'Conhecer este tema', ir: () => nav.navigate('Grupo', { g }) };
    return { texto: rodadaAberta(p.grupos[g]) ? 'Voltar de onde parei' : 'Responder agora', ir: () => nav.navigate('Perguntas', { g }) };
  };
}

/** Tirar a dúvida: só para quem ainda não reviu as próprias respostas. */
function useTirarDuvida() {
  const nav = useNavigation();
  const { e, eu, p, agora } = useLoja();
  return (g: number) => (cincoNovas(e, eu, g, visaoDoGrupo(e, g, agora)) !== 'fazer' ? undefined : { texto: lerCurso(p, g) ? 'Voltar de onde parei' : FALTA_CONFIRMAR.botao, ir: () => nav.navigate('Separada', { g, direto: !lerCurso(p, g) }) });
}

/** O retrato pelos níveis: quantos temas em cada um, em percentual dos que já têm nível, e como era no começo da janela do plano. */
function Retrato({ m, a }: { m: Medicao; a: ReturnType<typeof analisarCasal> }) {
  const c = m.contagem;
  const pct = percentuais(a.partes);
  const parte = (n: number, total: number) => `${Math.round((n / total) * 100)}%`;
  return (
    <Bloco fundo={cor.ceuClaro}>
      <T tipo="titulo">Como vocês estão</T>
      {a.percentual ? <T><T tipo="grande">{pct[3]}%</T>{ANALISE.titulo(a.partes[3], a.comNivel)}</T> : null}
      {a.antes ? <T>{ANALISE.antes(a.antes.total, dataCurta(a.antes.em), parte(a.antes.antes, a.antes.total), parte(a.antes.hoje, a.antes.total))}</T> : null}
      {a.comNivel ? <Contagem total={a.comNivel} linhas={([3, 2, 1, 0] as const).map((i) => ({ nome: NOME_NIVEL[PASSOS[i]], n: a.partes[i], pct: a.percentual ? pct[i] : undefined, detalhe: SIGNIFICADO[PASSOS[i]] }))} /> : null}
      {c.a_confirmar || c.sem ? (
        <Contagem
          total={m.temas.length}
          linhas={[
            ...(c.a_confirmar ? [{ nome: 'Falta confirmar', n: c.a_confirmar, detalhe: FALTA_CONFIRMAR.curto, neutra: true }] : []),
            ...(c.sem ? [{ nome: 'Ainda sem retrato', n: c.sem, neutra: true }] : []),
          ]}
        />
      ) : null}
    </Bloco>
  );
}

const caminho = (x: OQueMudou['temas'][number]) => (x.de === x.para ? `continua em ${NOME_NIVEL[x.para]}` : `de ${NOME_NIVEL[x.de!]} para ${NOME_NIVEL[x.para]}`);
const FRASE_MUDOU = {
  primeira: (x: OQueMudou['temas'][number]) => `primeiro retrato, em ${NOME_NIVEL[x.para]}.`,
  perto: (x: OQueMudou['temas'][number]) => `${caminho(x)}. Mais perto.`,
  longe: (x: OQueMudou['temas'][number]) => `${caminho(x)}. Mais longe.`,
  igual: (x: OQueMudou['temas'][number]) => `vocês responderam de novo, e continua em ${NOME_NIVEL[x.para]}.`,
  revista: (x: OQueMudou['temas'][number]) => (x.de === x.para ? `com as respostas revistas, continua em ${NOME_NIVEL[x.para]}.` : `com as respostas revistas, está em ${NOME_NIVEL[x.para]}.`),
};
/** O que há de novo desde o relatório anterior: temas, combinados e frases, nesta ordem. Sem novidade, o quadro não aparece. */
export function MudouNaSemana({ m, abrir }: { m: OQueMudou; abrir?: (g: number) => void }) {
  const longe = m.temas.find((x) => x.direcao === 'longe');
  if (semNovidade(m)) return null;
  return (
    <Bloco fundo={cor.solClaro}>
      <T tipo="titulo">{m.desde ? `O que mudou desde ${dataCurta(m.desde)}` : 'O que há neste primeiro retrato'}</T>
      {m.desde ? <T tipo="pequeno">Em comparação com o retrato desse dia.</T> : null}
      {m.temas.map((x) => <T key={x.grupo}><T tipo="forte">{x.nome}: </T>{FRASE_MUDOU[x.direcao](x)}</T>)}
      {m.combinados.map((t) => <T key={t}><T tipo="forte">Combinado novo: </T>{t}</T>)}
      {m.frases.map((f) => <T key={f.texto}><T tipo="forte">{f.de} trouxe: </T>“{f.texto}”</T>)}
      {longe && abrir ? <Botao texto="Alinhar este tema" leitura={`Alinhar este tema: ${longe.nome}`} onPress={() => abrir(longe.grupo)} /> : null}
    </Bloco>
  );
}

/** O tema aberto dentro da lista. Só abre quem já tem medição. */
function CartaoTema({ t }: { t: TemaMedido }) {
  const nav = useNavigation();
  const { e, eu, p, agora } = useLoja();
  const cinco = cincoNovas(e, eu, t.grupo, visaoDoGrupo(e, t.grupo, agora));
  const confirmar = !!cinco;
  const semNivel = t.situacao === 'sem_nivel';
  const minha = rodadaPronta(p.grupos[t.grupo]);
  const parou = cinco === 'fazer' && !!lerCurso(p, t.grupo);
  const acao = useTirarDuvida()(t.grupo);
  return (
    <Bloco>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <T tipo="sub" style={{ flex: 1 }}>{t.nome}</T>
        <Circulos visao={{ situacao: t.situacao, passo: t.passo }} largura={58} />
      </View>
      <T tipo="forte">{t.rotulo}</T>
      <GraficoNiveis medicoes={t.medicoes} agora={agora} nome={t.nome} atual={t.passo} vazio={t.rotulo} />
      {parou ? <T tipo="forte">{FALTA_CONFIRMAR.comecou}</T> : null}
      {confirmar ? <T>{cinco === 'feita' ? (semNivel ? FALTA_CONFIRMAR.semNivelFeita : FALTA_CONFIRMAR.feita) : semNivel ? FALTA_CONFIRMAR.semNivel : FALTA_CONFIRMAR.minha}</T> : null}
      {t.direcao ? <T tipo="pequeno">{t.direcao === 'primeira' ? PRIMEIRA_MEDICAO : fraseDoCaminho(t.direcao, t.passo!, t.medicoes.at(-2)?.passo)}{t.valeAtualizar ? ` Atualizado ${haDias(diasDesde(t.medicoes.at(-1)!.em, agora))}.` : ''}</T> : null}
      {confirmar && acao ? <Botao texto={acao.texto} leitura={`${acao.texto}: ${t.nome}`} onPress={acao.ir} /> : null}
      {t.valeAtualizar && !confirmar && minha && !rodadaAberta(p.grupos[t.grupo]) && tomDosDias(diasDesde(minha.fim!, agora)) ? <Botao texto={`Atualizar ${t.nome}`} onPress={() => nav.navigate('Perguntas', { g: t.grupo })} /> : null}
      {confirmar && acao ? null : <Botao jeito="contorno" texto={chamadaDoTema(t)} leitura={`${chamadaDoTema(t)}: ${t.nome}`} onPress={() => nav.navigate('Grupo', { g: t.grupo })} />}
    </Bloco>
  );
}

const CARA: Record<Cartao['tipo'], { nome: string; fundo: string }> = {
  bom: { nome: 'O que está bom', fundo: cor.ceu },
  olhar: { nome: 'Olhar primeiro', fundo: cor.sol },
  pergunta: { nome: 'Uma pergunta', fundo: cor.ceuClaro },
  juntos: { nome: 'O que os níveis mostram juntos', fundo: cor.solClaro },
  dividiram: { nome: 'O que vocês dividiram', fundo: cor.tinta },
  combinado: { nome: 'Um combinado', fundo: cor.coral },
};

/** O que os níveis dizem quando são vistos juntos. Com um tema alinhado de exemplo, os dois aparecem lado a lado, com a seta de um para o outro. */
function Juntos({ c, de, para }: { c: NonNullable<Medicao['cruzamento']>; de?: TemaMedido; para?: TemaMedido }) {
  const lado = (t: TemaMedido) => (
    <View style={{ flex: 1, alignItems: 'center', gap: 4, borderRadius: 16, alignSelf: 'stretch', backgroundColor: cor.branco, padding: 10 }}>
      <Circulos visao={{ situacao: t.situacao, passo: t.passo }} largura={76} />
      <T tipo="forte" style={{ textAlign: 'center', fontSize: 15, lineHeight: 19 }}>{t.nome}</T>
      <T tipo="pequeno" style={{ textAlign: 'center' }}>{t.passo ? NOME_NIVEL[t.passo] : ''}</T>
    </View>
  );
  return (
    <View style={{ gap: 14 }}>
      {de && para ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {lado(de)}
          <Svg width={26} height={18} viewBox="0 0 26 18" accessibilityLabel="pode ajudar em">
            <Path d="M2 9h20M15 2l7 7-7 7" stroke={cor.tinta} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
          {lado(para)}
        </View>
      ) : <T>{c.texto}</T>}
      <T tipo="sub">{c.pergunta}</T>
    </View>
  );
}

function DoCasal() {
  const nav = useNavigation();
  const { e, eu, par, p, agora, agir, fazer } = useLoja();
  const proximoPasso = useProximoPasso();
  const tirarDuvida = useTirarDuvida();
  const r = montarRelatorio(e, agora);
  const m = medirCasal(e, agora);
  // Só conta quando o relatório aparece mesmo, e não a tela de espera nem a dos planos.
  const naTela = r && m && !precisaAssinar(e, agora) ? Math.max(0, ...e.casal.relatorios) : 0;
  useEffect(() => {
    if (naTela) agir((x, em) => abriuRelatorio(x, eu, em));
  }, [naTela, agir, eu]);
  const minhaVez = (id: string) => e.casal.pedidos.find((x) => x.id === id)!;
  if (!r || !m) {
    const fora = e.casal.ativo && suspenso(e);
    const proximo = GRUPOS.find((g) => !g.opcional && !rodadaPronta(e.pessoas[eu].grupos[g.id]));
    return (
      <>
        <Circulos visao={{ situacao: 'comecar' }} largura={220} />
        <T tipo="titulo">{fora ? NAO_DISPONIVEL : 'O retrato do casal chega com o primeiro nível'}</T>
        <T>{fora ? NAO_DISPONIVEL_EXPLICA : 'Ele mostra onde vocês estão em cada um dos 15 temas, de Desalinhados a Alinhados, e quais estão alinhando ou desalinhando. O primeiro é grátis.'}</T>
        <PodeFaltar />
        {fora ? null : A.faltaNaConexao(e, eu) ? (
          <Botao texto="Ver o que falta" onPress={() => nav.navigate('Convite')} />
        ) : !e.casal.ativo && !e.casal.conectou[eu] ? (
          <Botao texto="Convidar meu par" onPress={() => nav.navigate('Convite')} />
        ) : proximo?.id === 1 ? (
          <Botao texto="Responder ao primeiro tema" onPress={() => nav.navigate('Perguntas', { g: 1 })} />
        ) : (
          <T>{ESPERA}</T>
        )}
      </>
    );
  }
  const a = analisarCasal(e, m, agora);
  if (precisaAssinar(e, agora)) {
    return (
      <>
        <Retrato m={m} a={a} />
        <T tipo="titulo">O que mudou desde o primeiro retrato</T>
        {r.niveis.map((n) => (
          <View key={n.grupo}>
            <T tipo="forte">{n.nome}</T>
            <T>{maiuscula(n.frase)}</T>
          </View>
        ))}
        {e.casal.ofertaAdiada ? (
          <Botao jeito="contorno" texto="Tirar outro retrato" onPress={() => nav.navigate('Planos')} />
        ) : (
          <Bloco fundo={cor.solClaro}>
            <T tipo="sub">Querem continuar com os retratos e as conversas?</T>
            <T>Os primeiros {diasGratis(e)} dias foram grátis. Nada é cobrado sem você escolher assinar.</T>
            <Botao texto="Ver os planos" onPress={() => nav.navigate('Planos')} />
            <Botao jeito="contorno" texto="Agora não" onPress={() => { fazer('adiarOferta'); agir((x, em) => decidiuPlano(x, eu, 'recusou', em)); }} />
          </Bloco>
        )}
        {/* Sem assinatura, este é o único caminho até o relatório que o casal já recebeu. */}
        {e.casal.relatorios.length ? <Linha titulo="Ver o último retrato" detalhe={dataCurta(e.casal.relatorios.at(-1)!)} onPress={() => nav.navigate('Guardado', { em: e.casal.relatorios.at(-1)! })} /> : null}
        <T tipo="pequeno">O que já foi salvo continua visível, com ou sem assinatura.</T>
      </>
    );
  }
  const mudou = mudouPorUltimo(e, agora);
  const foco = m.temas.find((t) => t.grupo === m.foco?.grupo);
  const cartoes = cartoesDoRelatorio(e, eu, m, r, agora).map((c): CartaoNaTela => {
    const base = { id: c.tipo, ...CARA[c.tipo], ...(c.tipo === 'pergunta' && foco ? { nome: `Uma pergunta sobre ${foco.nome}` } : {}) };
    if (c.tipo === 'juntos') return { ...base, corpo: <Juntos c={m.cruzamento!} de={m.temas.find((t) => t.grupo === m.cruzamento?.de)} para={m.temas.find((t) => t.grupo === m.cruzamento?.para)} /> };
    return {
      ...base,
      titulo: c.titulo,
      texto: c.detalhe ? `${c.detalhe.texto}${c.detalhe.em ? ` ${dataCurta(c.detalhe.em)}.` : ''}` : undefined,
      // No amarelo, o círculo amarelo só aparece sobre o branco.
      arte: c.tipo === 'olhar' && foco ? <View style={{ backgroundColor: cor.branco, borderRadius: 18, paddingVertical: 8, paddingHorizontal: 4 }}><Circulos visao={{ situacao: foco.situacao, passo: foco.passo }} largura={112} /></View> : undefined,
      botao: c.tipo === 'pergunta' && foco ? <Botao texto={chamadaDoTema(foco)} leitura={`Olhar primeiro. ${chamadaDoTema(foco)}: ${foco.nome}`} onPress={() => nav.navigate(foco.situacao === 'a_confirmar' ? 'Separada' : 'Grupo', { g: foco.grupo })} /> : undefined,
    };
  });
  // A frase que já apareceu em "O que mudou" não se repete, e as antigas ficam na História.
  const importantes = r.importantes.filter((f) => agora - f.em < config.fraseNoRelatorioDias * DIA && !mudou?.frases.some((x) => x.texto === f.texto));
  return (
    <>
      <T>{dataCurta(agora - 6 * 86_400_000)} a {dataCurta(agora)}, com os últimos dados que vocês salvaram.</T>
      <ConviteRelatorio lado="nosso" />
      <Cartoes cartoes={cartoes} />
      {mudou ? <MudouNaSemana m={mudou} abrir={(g) => nav.navigate('Grupo', { g })} /> : null}
      {!mudou || semNovidade(mudou) ? (
        <Descoberta
          o="relatorio"
          dados={{
            combinados: contar(r.tarefas.length, 'combinado', 'combinados'),
            temaNovo: r.niveis.find((n) => n.nivel && n.em && agora - n.em < 7 * 86_400_000)?.nome,
            frase: r.importantes.at(-1)?.texto,
          }}
        />
      ) : null}
      <Retrato m={m} a={a} />
      <AnaliseDoCasal a={a} />
      <Secao t="De onde cada tema veio e onde está" />
      <TodosAndando
        temas={m.temas}
        agora={agora}
        espera={(g) => { const minha = rodadaPronta(p.grupos[g]); return m.temas.find((t) => t.grupo === g)!.situacao === 'a_confirmar' ? (minha?.revisadoEm ? 'falta confirmar, você já reviu' : 'falta confirmar') : minha && !minha.pulada ? 'você já respondeu' : ''; }}
        acao={(g) => { const s = m.temas.find((t) => t.grupo === g)!.situacao; return s === 'a_confirmar' || s === 'sem_nivel' ? tirarDuvida(g) : s === 'comecar' ? proximoPasso(g) : undefined; }}
        quadro={(g) => <CartaoTema t={m.temas.find((t) => t.grupo === g)!} />}
      />
      <Secao t="Combinados" />
      {r.tarefas.length || combinados(e).length ? null : <T>Nenhum pedido aceito ainda. Os combinados nascem de um pedido de vocês.</T>}
      {!r.tarefas.length && combinados(e).length ? <T>Nenhum combinado valendo agora. Vocês já criaram {combinados(e).length} desde o começo.</T> : null}
      {r.tarefas.map((t) => {
        const x = minhaVez(t.id);
        const minha = x.de === par;
        return (
          <Bloco key={t.id}>
            <T tipo="forte">{t.texto}</T>
            <T tipo="pequeno">{minha ? `Pedido de ${t.de}, com você` : `Seu pedido, com ${e.pessoas[par].apelido}`}. Criado em {dataCurta(t.em)}, vale até {dataCurta(t.ate)}.</T>
            {agora - t.em >= config.combinadoComoFoiDias * DIA ? <T>Como está sendo este combinado para cada um de vocês?</T> : null}
            {minha ? (
              <>
                <Escolha quadrado marcado={!!x.feitaEm} texto="Feito" onPress={() => fazer('marcarTarefa', { id: t.id })} />
                <T tipo="pequeno">Só você vê esta marca.</T>
              </>
            ) : x.obrigado ? (
              <T>Você enviou: “{x.obrigado.texto}”</T>
            ) : (
              <Agradecer id={t.id} />
            )}
            <MeuHorario id={t.id} />
            <Apagar tipo="combinado" id={t.id} nome={t.texto} />
          </Bloco>
        );
      })}
      <PedirDeNovo />
      {importantes.length || !r.importantes.length ? <Secao t="Importante para nós" /> : null}
      {r.importantes.length ? null : <T>Só entra aqui o que cada um liberou com Pode levar.</T>}
      {importantes.map((f) => (
        <View key={f.id}>
          <T>“{f.texto}”</T>
          <T tipo="pequeno">{f.de}, sobre {f.tema}, {dataCurta(f.em)}</T>
        </View>
      ))}
      <GuardarRelatorio />
      <T tipo="pequeno">
        {planoGratis(e, eu, agora) ? 'O próximo retrato da semana chega 7 dias depois do primeiro.' : `O retrato da semana sai sozinho aos domingos, às ${config.plano.domingoHora}h, quando um de vocês abre o app. O quadro “O que mudou” compara com o anterior.`}
      </T>
    </>
  );
}

/** O último combinado que terminou volta como convite. Quem recebe continua podendo dizer não. */
function PedirDeNovo() {
  const { e, par, agora, fazer } = useLoja();
  const [abrir, setAbrir] = useState(false);
  const [lembrar, setLembrar] = useState(SEM_LEMBRAR);
  const guardarLembrar = useGuardarLembrar();
  const validade = config.combinadoDias * DIA;
  const x = combinados(e).filter((y) => agora - y.em > validade && agora - y.em < 2 * validade).at(-1);
  if (!x) return null;
  const texto = x.proposta ?? x.texto;
  if (e.casal.pedidos.some((y) => y.em > x.em && (y.proposta ?? y.texto) === texto)) return null;
  const nome = e.pessoas[par].apelido;
  return (
    <Bloco>
      <T tipo="pequeno">Terminou em {dataCurta(x.em + validade)}</T>
      <T tipo="forte">{texto}</T>
      <T>Vocês podem combinar de novo, mudar ou deixar para trás.</T>
      {abrir ? (
        <>
          <T>{nome} vai ler: “{texto}”. E pode aceitar, propor outra coisa ou dizer não.</T>
          <OpcoesDeLembrar v={lembrar} mudar={setLembrar} espera={nome} />
          <Botao texto={`Enviar para ${nome}`} onPress={() => { const id = A.novoId(); fazer('pedir', { id, texto, tipo: 'tarefa' }); void guardarLembrar(id, lembrar); }} />
          <Botao jeito="texto" texto="Voltar" onPress={() => setAbrir(false)} />
        </>
      ) : <Botao jeito="contorno" texto="Combinar de novo" onPress={() => setAbrir(true)} />}
    </Bloco>
  );
}

/** Um relatório de outro dia, com o que valia naquele momento. */
export function Guardado() {
  const { em } = useRoute<RouteProp<Rotas, 'Guardado'>>().params;
  const { e } = useLoja();
  const f = fotoDoCasal(e, em);
  if (!f) return <Tela voltar titulo="Último retrato"><T tipo="titulo">{NAO_DISPONIVEL}</T><T>{NAO_DISPONIVEL_EXPLICA}</T></Tela>;
  return (
    <Tela voltar titulo="Último retrato">
      <T tipo="grande">{dataCurta(f.em)}</T>
      <T>Como vocês estavam nesse dia. O que alguém apagou depois não aparece.</T>
      <MudouNaSemana m={oQueMudou(e, em)!} />
      <Secao t="Como estavam os temas" />
      {f.niveis.length ? null : <T>Nenhum tema tinha nível ainda.</T>}
      {f.niveis.map((n) => (
        <View key={n.grupo} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Circulos visao={{ situacao: 'nivel', passo: n.passo }} largura={76} />
          <View style={{ flex: 1 }}>
            <T tipo="forte">{n.nome}</T>
            <T tipo="pequeno">{NOME_NIVEL[n.passo]}</T>
          </View>
        </View>
      ))}
      <Secao t="Combinados daquela época" />
      {f.combinados.length ? f.combinados.map((t) => <T key={t}>{t}</T>) : <T>Nenhum.</T>}
      <Secao t="Importante para nós" />
      {f.frases.length ? f.frases.map((x) => <T key={x.texto}>“{x.texto}” ({x.de})</T>) : <T>Nenhuma frase tinha sido trazida.</T>}
    </Tela>
  );
}

function GuardarRelatorio() {
  const nav = useNavigation();
  const { e, eu, p, agora, fazer } = useLoja();
  const vez = podeRelatorio(e, agora);
  const hoje = e.casal.relatorios.find((r) => agora - r < DIA / 2);
  const guardar = (credito: boolean) => fazer('relatorio', { credito });
  if (hoje) return <Bloco fundo={cor.ceuClaro}><T tipo="sub">O retrato de hoje já foi tirado</T><T>Os números acima continuam se atualizando.</T></Bloco>;
  if (vez.pode) return <Botao texto="Tirar o retrato de hoje" onPress={() => guardar(false)} />;
  if (vez.motivo === 'plano') return <Botao jeito="contorno" texto="Ver os planos" onPress={() => nav.navigate('Planos')} />;
  const temCredito = !semFesta(e, eu, agora) && saldo(p) > 0 && !limiteDeUso(p, agora);
  return (
    <Bloco fundo={cor.ceuClaro}>
      <T tipo="sub">Dá para tirar outro retrato em {dataCurta(vez.quando)}</T>
      <T>Ele já faz parte do plano. Os números acima continuam se atualizando.</T>
      {temCredito ? <Botao jeito="contorno" texto="Usar 1 crédito agora" onPress={() => guardar(true)} /> : null}
    </Bloco>
  );
}

function Agradecer({ id }: { id: string }) {
  const { fazer } = useLoja();
  const [abrir, setAbrir] = useState(false);
  const [palavra, setPalavra] = useState('Obrigado');
  if (!abrir) return <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto="Agradecer" onPress={() => setAbrir(true)} />;
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {['Obrigado', 'Obrigada'].map((x) => (
          <View key={x} style={{ flex: 1 }}>
            <Escolha marcado={palavra === x} texto={x} onPress={() => setPalavra(x)} />
          </View>
        ))}
      </View>
      <T tipo="pequeno">Toque em uma frase para enviar.</T>
      {DESCOBERTAS.agradecer.map((t) => {
        const texto = t.replace('{obrigado}', palavra);
        return <Botao key={t} jeito="contorno" texto={texto} onPress={() => fazer('agradecer', { id, texto })} />;
      })}
    </>
  );
}
