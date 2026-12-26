import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View, type ScrollViewInstance } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { ESCOLHER, FECHADO } from '../content/gratis';
import { GRUPOS } from '../content/grupos';
import { DUANIMA, ANALISE, ESPERA, FALTA_CONFIRMAR, LADOS, PAUSA, PARA_PENSAR, PRIMEIRA_MEDICAO, SENTIR_FAZER, SENTIR_FAZER_ANTES, SENTIR_FAZER_COMO, SENTIR_FAZER_LEGENDA, SENTIR_FAZER_NOME, SIGNIFICADO, SOL_E_NUVEM } from '../content/textos';
import * as A from '../core/acoes';
import { analisarCasal, analisarPessoa, EQUILIBRIOS, PASSOS, percentuais } from '../core/analise';
import { precisaAssinar } from '../core/assinatura';
import { config } from '../core/config';
import { abriuRelatorio, decidiuPlano } from '../core/contador';
import { cincoNovas, diasGratis, NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, NOME_NIVEL, rodadaAberta, rodadaPronta, suspenso, visaoDoGrupo } from '../core/casal';
import { diasDesde, haDias, tomDosDias } from '../core/dias';
import { limiteDeUso, podeRelatorio, saldo } from '../core/conversas';
import { contar, semFesta } from '../core/descobertas';
import { inicioDoDia } from '../core/momentos';
import { proximoDeDomingo } from '../core/plano';
import { chamadaDoTema, medirCasal, medirPessoa, type Medicao, type TemaMedido } from '../core/medicao';
import { acessoAo, faltaDoPar, noGratis, oQueAbre, planosQueAbrem, podeResponder } from '../core/gratis';
import { lerCurso } from '../core/rascunhos';
import { fotoDoCasal, montarRelatorio, mudouPorUltimo, oQueMudou, semNovidade, type OQueMudou } from '../core/relatorio';
import { cartoesDoRelatorio, destaquesMeus, type Cartao } from '../core/cartoes';
import { Cartoes, type CartaoNaTela } from '../ui/cartoes';
import { AnaliseDoCasal, AnaliseMinha, Recente } from '../ui/analise';
import { Bloco, Botao, Circulos, DoisLados, Linha, Sol, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { Toque } from '../ui/toque';
import { Contagem, GraficoMeu, GraficoNiveis, fraseDoCaminho, LegendaSentirFazer, MinhasPistas, TodosAndando } from '../ui/grafico';
import { Descoberta } from '../ui/prazer';
import { DISTANCIA, DoisCirculos } from '../ui/telas';
import type { Rotas } from '../ui/rotas';
import { dataCurta, diaMes } from '../ui/tempo';
import { Regras } from '../ui/regras';
import { cor } from '../ui/tema';
import { useProximo } from './escolher';
import { DIA } from '../core/seguranca';
import { ConviteRelatorio } from './emTelas';
import { PodeFaltar } from './perguntas';

const maiuscula = (t: string) => t[0].toUpperCase() + t.slice(1);
const Secao = ({ t }: { t: string }) => <T tipo="sub" style={{ marginTop: 10 }}>{t}</T>;

/** O Retrato: a foto de agora. O caminho inteiro fica em História. No código, continua "relatorio". */
export function Relatorio() {
  const { e, agora } = useLoja();
  const temNosso = !!medirCasal(e, agora);
  const [lado, setLado] = useState<'nosso' | 'meu'>(temNosso ? 'nosso' : 'meu');
  return (
    <Tela>
      <DoisLados titulo="Retrato" frase={LADOS.relatorio[lado]} lados={[['meu', 'Só meu'], ['nosso', 'Do casal']]} lado={lado} mudar={setLado} />
      {lado === 'nosso' ? <DoCasal soMeu={() => setLado('meu')} /> : <SoMeu />}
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

function SoMeu() {
  const nav = useNavigation();
  const solNuvem = <Linha titulo={SOL_E_NUVEM.titulo} detalhe={SOL_E_NUVEM.linha} esquerda={<Sol t={30} />} onPress={() => nav.navigate('SolNuvem')} />;
  const { e, eu, p, agora } = useLoja();
  const m = medirPessoa(p, agora);
  const proximo = useProximo();
  const proximoPasso = useProximoPasso();
  if (!m) {
    const pronto = GRUPOS.find((g) => rodadaPronta(p.grupos[g.id]) && podeResponder(e, eu, g.id, agora));
    const [aberta, respondeu] = [!!proximo?.parou, !!pronto];
    return (
      <>
        <T tipo="titulo">{respondeu ? 'Ainda faltam respostas para o seu retrato' : 'Seu retrato começa com o primeiro tema'}</T>
        <T>{respondeu ? 'Cada tema precisa de pelo menos 3 respostas sobre o que você sente e 3 sobre o que você faz.' : 'São 10 perguntas: 5 sobre o que você sente e 5 sobre o que você faz. Depois delas, cada tema ganha um gráfico aqui.'}</T>
        <Botao texto={aberta ? 'Continuar o primeiro tema' : proximo ? (proximo.g ? (respondeu ? 'Responder ao próximo tema' : 'Responder ao primeiro tema') : ESCOLHER.chamada(proximo.escolher)) : 'Responder de novo'} onPress={() => (proximo ? proximo.ir() : nav.navigate('Perguntas', { g: pronto?.id ?? 1 }))} />
        {solNuvem}
      </>
    );
  }
  const a = analisarPessoa(p, m);
  const pct = percentuais(EQUILIBRIOS.map((q) => m.contagem[q]));
  const { andou, mudou } = destaquesMeus(p, m, agora);
  const cartoes: CartaoNaTela[] = [
    ...(m.extremos ? [{ id: 'extremos', nome: 'O que você sente', fundo: cor.tinta, corpo: <MaisEMenosPerto {...m.extremos} /> }] : []),
    ...(mudou ? [{ id: 'mudou', nome: 'Uma resposta que mudou', fundo: cor.solClaro, titulo: mudou.pergunta, corpo: (
      <View style={{ gap: 6 }}>
        <T><T tipo="forte">Em {dataCurta(mudou.em)}: </T>{mudou.antes}</T>
        <T><T tipo="forte">Hoje: </T>{mudou.hoje}</T>
      </View>
    ) }] : []),
    ...(andou ? [{ id: 'andou', nome: 'O que se aproximou', fundo: cor.ceu, titulo: `Em ${andou.nome}, o que você sente passou a aparecer no que você faz`, texto: SENTIR_FAZER_ANTES[andou.antes as 'sente_mais' | 'pratica_mais'] }] : []),
    { id: 'olhar', nome: 'Olhar primeiro', fundo: cor.sol, titulo: m.foco.nome, texto: SENTIR_FAZER[m.foco.hoje] },
    // Sempre a última: depois de ver tudo, a pergunta leva à conversa.
    { id: 'pergunta', nome: `Uma pergunta para você, sobre ${m.foco.nome}`, fundo: cor.ceuClaro, titulo: m.foco.pergunta, texto: PARA_PENSAR.voce, botao: <Botao texto={DUANIMA.conversar} onPress={() => nav.navigate('Separada', { g: m.foco.grupo, ia: true })} /> },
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
        <Regras o={['sentir', 'sentirContagem']} de="O que você sente e o que você faz" />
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
              <Regras o={['sentir', 'sentirPista']} de={t.nome} />
              <T>{SENTIR_FAZER[t.hoje]}</T>
              <Botao jeito="contorno" texto="Ver minhas respostas" embaixo={t.nome} leitura={`Ver minhas respostas de ${t.nome}`} onPress={() => nav.navigate('Respostas', { g: t.grupo })} />
            </Bloco>
          );
        }}
      />
      <Regras o={['sentir', 'sentirPista']} de="Entre o que você sente e o que você faz" />
    </>
  );
}

/** O próximo passo de quem ainda não tem medição no tema. */
function useProximoPasso() {
  const nav = useNavigation();
  const { e, eu, p, agora } = useLoja();
  return (g: number): { texto: string; ir: () => void } => {
    if (rodadaPronta(p.grupos[g]) && !rodadaPronta(p.grupos[g])!.pulada) return { texto: 'Ver minhas respostas', ir: () => nav.navigate('Respostas', { g }) };
    const acesso = acessoAo(e, eu, g, agora);
    if (acesso !== 'aberto') return { texto: acesso === 'escolher' ? ESCOLHER.este : acesso === 'par' ? ESCOLHER.doPar(faltaDoPar(e, eu, agora)) : FECHADO.abre(planosQueAbrem(e, g, agora).map((x) => x.nome)), ir: () => nav.navigate('Grupo', { g }) };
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
      {m.temas.some((t) => t.confirmar) ? <T tipo="pequeno">{FALTA_CONFIRMAR.noRetrato(m.temas.filter((t) => t.confirmar).length)}</T> : null}
      {c.a_confirmar || c.sem ? (
        <Contagem
          total={m.temas.length}
          linhas={[
            ...(c.a_confirmar ? [{ nome: 'Falta confirmar', n: c.a_confirmar, detalhe: FALTA_CONFIRMAR.curto, neutra: true }] : []),
            ...(c.sem ? [{ nome: 'Ainda sem retrato', n: c.sem, neutra: true }] : []),
          ]}
        />
      ) : null}
      {a.comNivel ? <Regras o="contagem" de="Como vocês estão" /> : null}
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
/** No último retrato guardado: o que havia de novo naquele dia. No retrato de agora ele repetia o gráfico dos temas e os combinados. */
function MudouNaSemana({ m }: { m: OQueMudou }) {
  if (semNovidade(m)) return null;
  return (
    <Bloco fundo={cor.solClaro}>
      <T tipo="titulo">{m.desde ? `O que mudou desde ${dataCurta(m.desde)}` : 'O que há neste primeiro retrato'}</T>
      {m.desde ? <T tipo="pequeno">Em comparação com o retrato desse dia.</T> : null}
      {m.temas.map((x) => <T key={x.grupo}><T tipo="forte">{x.nome}: </T>{FRASE_MUDOU[x.direcao](x)}</T>)}
      {m.combinados.map((t) => <T key={t}><T tipo="forte">Combinado novo: </T>{t}</T>)}
      {m.frases.map((f) => <T key={f.texto}><T tipo="forte">{f.de} trouxe: </T>“{f.texto}”</T>)}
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
  const desde = t.medicoes.at(-1)?.em;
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
      {t.medicoes.length ? <Regras o="caminho" de={t.nome} /> : null}
      {parou ? <T tipo="forte">{FALTA_CONFIRMAR.comecou}</T> : null}
      {t.confirmar && desde ? <><T tipo="forte">Falta confirmar</T><T>{FALTA_CONFIRMAR[cinco === 'feita' ? 'mantemFeita' : cinco ? 'mantem' : 'mantemSo'](dataCurta(desde))}</T></> : confirmar ? <T>{cinco === 'feita' ? (semNivel ? FALTA_CONFIRMAR.semNivelFeita : FALTA_CONFIRMAR.feita) : semNivel ? FALTA_CONFIRMAR.semNivel : FALTA_CONFIRMAR.minha}</T> : null}
      {t.direcao ? <T tipo="pequeno">{t.direcao === 'primeira' ? PRIMEIRA_MEDICAO : fraseDoCaminho(t.direcao, t.passo!, t.medicoes.at(-2)?.passo)}{t.valeAtualizar ? ` Atualizado ${haDias(diasDesde(t.medicoes.at(-1)!.em, agora))}.` : ''}</T> : null}
      {confirmar && acao ? <Botao texto={acao.texto} leitura={`${acao.texto}: ${t.nome}`} onPress={acao.ir} /> : null}
      {t.valeAtualizar && !confirmar && minha && !rodadaAberta(p.grupos[t.grupo]) && tomDosDias(diasDesde(minha.fim!, agora)) && podeResponder(e, eu, t.grupo, agora) ? <Botao texto={`Atualizar ${t.nome}`} onPress={() => nav.navigate('Perguntas', { g: t.grupo })} /> : null}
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

/** O tema que está bom: os círculos andam de onde estavam até onde estão. O texto é o mesmo dos outros cartões. */
function DesenhoDoBom({ t }: { t: TemaMedido }) {
  const antes = t.medicoes.at(-2);
  const de = t.direcao === 'perto' && antes ? antes.passo : t.passo!;
  const raios = Array.from({ length: 28 }, (_, i) => (i * Math.PI) / 14);
  return (
    <View style={{ backgroundColor: cor.branco, borderRadius: 22, height: 148, justifyContent: 'center', overflow: 'hidden' }}>
      <Svg width="100%" height="100%" viewBox="0 0 300 178" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute' }}>
        {raios.map((a, i) => <Path key={i} d={`M150 89L${150 + Math.cos(a - 0.056) * 260} ${89 + Math.sin(a - 0.056) * 260}L${150 + Math.cos(a + 0.056) * 260} ${89 + Math.sin(a + 0.056) * 260}z`} fill={cor.solClaro} />)}
      </Svg>
      <DoisCirculos de={DISTANCIA[de]} para={DISTANCIA[t.passo!]} raio={46} />
    </View>
  );
}

function DoCasal({ soMeu }: { soMeu: () => void }) {
  const nav = useNavigation();
  const { e, eu, p, agora, agir, fazer } = useLoja();
  const proximoPasso = useProximoPasso();
  const tirarDuvida = useTirarDuvida();
  const r = montarRelatorio(e, agora);
  const m = medirCasal(e, agora);
  const proximo = useProximo();
  // Só conta quando o relatório aparece mesmo, e não a tela de espera nem a dos planos.
  const naTela = r && m && !precisaAssinar(e, agora) ? Math.max(0, ...e.casal.relatorios) : 0;
  useEffect(() => {
    if (naTela) agir((x, em) => abriuRelatorio(x, eu, em));
  }, [naTela, agir, eu]);
  if (!r || !m) {
    const fora = e.casal.ativo && suspenso(e);
    return (
      <>
        <View style={{ alignItems: 'center' }}><Circulos visao={{ situacao: 'comecar' }} largura={220} /></View>
        <T tipo="titulo">{fora ? NAO_DISPONIVEL : 'O retrato do casal chega com o primeiro nível'}</T>
        <T>{fora ? NAO_DISPONIVEL_EXPLICA : 'Ele mostra onde vocês estão em cada tema, de Desalinhados a Alinhados, e quais estão alinhando ou desalinhando. O primeiro é grátis.'}</T>
        <PodeFaltar />
        {fora ? <Botao texto={PAUSA.soMeu} onPress={soMeu} /> : A.faltaNaConexao(e, eu) ? (
          <Botao texto="Ver o que falta" onPress={() => nav.navigate('Convite')} />
        ) : !e.casal.ativo && !e.casal.conectou[eu] ? (
          <Botao texto="Convidar meu par" onPress={() => nav.navigate('Convite')} />
        ) : proximo && !GRUPOS.some((g) => rodadaPronta(p.grupos[g.id])) ? (
          <Botao texto={proximo.g ? 'Responder ao primeiro tema' : ESCOLHER.chamada(proximo.escolher)} onPress={proximo.ir} />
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
        {m.temas.filter((t) => t.passo).map((t) => {
          const primeiro = t.medicoes[0]?.passo;
          return (
            <View key={t.grupo}>
              <T tipo="forte">{t.nome}</T>
              <T>{primeiro && primeiro !== t.passo ? `De ${NOME_NIVEL[primeiro]} para ${NOME_NIVEL[t.passo!]}.` : `Continua em ${NOME_NIVEL[t.passo!]}.`}</T>
            </View>
          );
        })}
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
    const bom = m.temas.find((t) => t.passo && t.grupo === c.grupo);
    return {
      ...base,
      titulo: c.titulo,
      texto: c.detalhe ? `${c.detalhe.texto}${c.detalhe.em ? ` ${dataCurta(c.detalhe.em)}.` : ''}` : undefined,
      // No amarelo, o círculo amarelo só aparece sobre o branco.
      arte: c.tipo === 'olhar' && foco ? <View style={{ backgroundColor: cor.branco, borderRadius: 18, paddingVertical: 8, paddingHorizontal: 4 }}><Circulos visao={{ situacao: foco.situacao, passo: foco.passo }} largura={112} /></View> : undefined,
      corpo: bom ? <DesenhoDoBom t={bom} /> : undefined,
      botao: bom ? <Botao texto="Ver como vocês chegaram aqui" leitura={`Ver como vocês chegaram aqui: ${bom.nome}`} onPress={() => nav.navigate('Grupo', { g: bom.grupo })} /> : c.tipo === 'pergunta' && foco ? <Botao texto={chamadaDoTema(foco)} leitura={`Olhar primeiro. ${chamadaDoTema(foco)}: ${foco.nome}`} onPress={() => nav.navigate((foco.situacao === 'a_confirmar' || foco.confirmar) && cincoNovas(e, eu, foco.grupo, visaoDoGrupo(e, foco.grupo, agora)) === 'fazer' ? 'Separada' : 'Grupo', { g: foco.grupo })} /> : undefined,
    };
  });
  // As frases antigas ficam na História.
  const importantes = r.importantes.filter((f) => agora - f.em < config.fraseNoRelatorioDias * DIA);
  return (
    <>
      {oQueAbre(e, agora) ? <T>{ESCOLHER.retrato(m.temas.filter((t) => t.passo).length, noGratis(e, agora))}</T> : null}
      <ConviteRelatorio lado="nosso" />
      <Recente a={a} />
      <Cartoes cartoes={cartoes} />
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
        temas={m.temas.map((t) => ({ ...t, confirmar: visaoDoGrupo(e, t.grupo, agora).confirmar?.em }))}
        agora={agora}
        espera={(g) => { const minha = rodadaPronta(p.grupos[g]); return m.temas.find((t) => t.grupo === g)!.situacao === 'a_confirmar' ? (minha?.revisadoEm ? 'falta confirmar, você já reviu' : 'falta confirmar') : minha && !minha.pulada ? 'você já respondeu' : ''; }}
        acao={(g) => { const s = m.temas.find((t) => t.grupo === g)!.situacao; return s === 'a_confirmar' || s === 'sem_nivel' || s === 'nivel' ? tirarDuvida(g) : s === 'comecar' ? proximoPasso(g) : undefined; }}
        quadro={(g) => <CartaoTema t={m.temas.find((t) => t.grupo === g)!} />}
      />
      <Regras o="caminho" de="De onde cada tema veio e onde está" />
      {importantes.length || !r.importantes.length ? <Secao t="Importante para nós" /> : null}
      {r.importantes.length ? null : <T>Só entra aqui o que cada um liberou com “Pode levar”.</T>}
      {importantes.map((f) => (
        <View key={f.id}>
          <T>“{f.texto}”</T>
          <T tipo="pequeno">{f.de}, sobre {f.tema}, {dataCurta(f.em)}</T>
        </View>
      ))}
      <GuardarRelatorio />
    </>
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
  const guardar = (credito: boolean) => fazer('relatorio', { credito });
  const temCredito = !semFesta(e, eu, agora) && saldo(p) > 0 && !limiteDeUso(p, agora);
  if (!e.casal.relatorios.length) return <Botao texto="Tirar o retrato de hoje" onPress={() => guardar(false)} />;
  // Um quadro só, com duas datas: a deste retrato e a do próximo. Um por dia, e o quadro diz quando o botão volta.
  const ultimo = Math.max(...e.casal.relatorios);
  const amanha = inicioDoDia(agora) + DIA;
  const hoje = ultimo >= inicioDoDia(agora);
  const depois = podeRelatorio(e, amanha);
  const proximo = proximoDeDomingo(e, agora);
  const volta = 'quando' in depois ? depois.quando : undefined;
  return (
    <Bloco fundo={cor.ceuClaro}>
      <T tipo="sub">Retrato atualizado em: {diaMes(ultimo)}</T>
      {proximo ? <T>O próximo sai sozinho no domingo, {diaMes(proximo)}, às {config.plano.domingoHora}h.</T> : null}
      {hoje && depois.pode ? <T>Ele já foi atualizado hoje. O botão para atualizar volta amanhã.</T> : null}
      {hoje && (depois.pode || depois.motivo === 'plano') ? null : vez.pode && !hoje ? <Botao texto="Atualizar o retrato" onPress={() => guardar(false)} /> : !vez.pode && vez.motivo === 'plano' ? (
        <Botao jeito="contorno" texto="Ver os planos" onPress={() => nav.navigate('Planos')} />
      ) : (
        <>
          {proximo && volta && volta < proximo - DIA ? <T>Antes disso, dá para atualizar a partir de {diaMes(volta)}.</T> : null}
          {temCredito && !hoje ? <Botao jeito="contorno" texto="Usar 1 crédito agora" onPress={() => guardar(true)} /> : null}
        </>
      )}
    </Bloco>
  );
}
