import { useEffect, useRef, useState } from 'react';
import { View, type ScrollViewInstance } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { COMECO } from '../content/gratis';
import { DIVIDIDO, PAGAR, PRESENTE, TROCA } from '../content/pagar';
import { COMBINADOS, JUNTOS } from '../content/juntos';
import { QUEM, RODADAS } from '../content/quem';
import * as S from '../core/assinatura';
import { diasGratis, inicioDoGratis } from '../core/casal';
import { GRATIS, NOME_IA } from '../content/textos';
import { config } from '../core/config';
import { decidiuPlano } from '../core/contador';
import { DIA } from '../core/seguranca';
import { planoGratis } from '../core/plano';
import { parteDe, situacaoDividido, situacaoPresente } from '../core/pagar';
import { umaVez } from '../core/toques';
import type { Ciclo, PlanoId } from '../core/tipos';
import { Aviso } from '../ui/aviso';
import { Bloco, Botao, Escolha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import type { Rotas } from '../ui/rotas';
import { dataCurta } from '../ui/tempo';
import { cor } from '../ui/tema';
import { AvisosDoPlano, FormasDePagar, PararParte, Trocar } from './pagar';

type Plano = (typeof config.assinatura.planos)[number];
const vezes = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

const { historicoDepoisDias: graficoDepois, semPlano } = config.assinatura;
const rodadas = (n: number) => `Jogo “${QUEM.nome}”: ${n === RODADAS.length ? `as ${n}` : n} rodadas`;
const porSemana = (n: number) => `${vezes(n, 'pergunta', 'perguntas')} por semana`;
const conversas = (n: number) => `${JUNTOS.pergunta.nome}: ${porSemana(n)}`;
const grafico = (dias: number | null) => (dias ? `O gráfico mostra os últimos ${dias} dias` : 'O gráfico mostra tudo, desde o começo');

/** O Essencial compara só com o último retrato. */
const datas = (p: Plano) => p.id !== 'essencial';
const doTempo = [rodadas(semPlano.jogo), conversas(semPlano.perguntas)];

/** O que o plano já tinha no degrau de baixo e segue igual nele. */
const continua = (p: Plano, antes?: Plano) => [
  ...(antes ? [GRATIS.todos] : []),
  ...GRATIS.itens,
  ...(antes ? ['Retrato do casal toda semana'] : []),
  ...(p.historicoDias === (antes?.historicoDias ?? graficoDepois) ? [grafico(p.historicoDias)] : []),
  ...(antes && datas(antes) ? ['Tocar numa data do gráfico'] : []),
  ...(antes?.combinam ? [`Gráfico “${COMBINADOS.grafico.titulo}”`] : []),
];
/** Só o que muda em relação ao degrau de baixo, com o número de antes ao lado. */
const extras = (p: Plano, antes?: Plano) => {
  const era = (n?: number) => (n ? `, no lugar de ${n}` : '');
  return [
    ...(antes ? [] : [`${GRATIS.todos}, no lugar de ${config.gratis.temas}`]),
    `${vezes(p.separadas, `conversa com ${NOME_IA}, a IA do app,`, `conversas com ${NOME_IA}, a IA do app,`)} por mês para cada um${era(antes?.separadas)}`,
    `${vezes(p.aTres, `conversa a três com ${NOME_IA}`, `conversas a três com ${NOME_IA}`)} por mês${era(antes?.aTres)}`,
    ...(antes ? [] : ['Retrato do casal toda semana']),
    ...(p.relatoriosExtras ? [`Mais ${p.relatoriosExtras} retratos por mês, quando quiserem${era(antes?.relatoriosExtras)}`] : []),
    ...(p.historicoDias === (antes?.historicoDias ?? graficoDepois) ? [] : [`${grafico(p.historicoDias)}${era(antes?.historicoDias ?? graficoDepois)}${p.historicoDias ? '' : ' dias'}`]),
    ...(datas(p) && !(antes && datas(antes)) ? ['Tocar numa data do gráfico e ver o que mudou desde ela'] : []),
    ...(p.combinam && !antes?.combinam ? [`Gráfico “${COMBINADOS.grafico.titulo}”`] : []),
    `${rodadas(p.jogo)}${era((antes ?? semPlano).jogo)}`,
    `${conversas(p.perguntas)}${era((antes ?? semPlano).perguntas)}`,
    ...(p.id === config.retrospectiva.plano ? ['Retrospectiva para compartilhar, depois de 3 meses'] : []),
  ];
};
/** Um item por linha. `extra` leva o sinal de mais e a letra forte; o resto, o de certo. */
function Itens({ lista, extra }: { lista: readonly string[]; extra?: boolean }) {
  return lista.map((t) => (
    <View key={t} style={{ flexDirection: 'row', gap: 10 }}>
      <Svg width={16} height={16} viewBox="0 0 16 16" style={{ marginTop: 4 }}>
        <Path d={extra ? 'M8 3v10M3 8h10' : 'M3 8.5l3.5 3.5L13 5'} stroke={extra ? cor.tinta : cor.texto2} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
      <T tipo={extra ? 'forte' : 'corpo'} style={{ flex: 1 }}>{t}</T>
    </View>
  ));
}
const LINHAS: [string, (p: Plano) => string][] = [
  ['Temas', () => 'Os 15'],
  [`Conversas com ${NOME_IA}, a IA do app, para cada um`, (p) => `${p.separadas} por mês`],
  [`Conversas a três com ${NOME_IA}`, (p) => `${p.aTres} por mês`],
  ['Retratos além do semanal', (p) => (p.relatoriosExtras ? `${p.relatoriosExtras} por mês` : 'Não')],
  ['O que o gráfico mostra', (p) => (p.historicoDias ? `Últimos ${p.historicoDias} dias` : 'Tudo, desde o começo')],
  ['Tocar numa data e ver o que mudou', (p) => (datas(p) ? 'Sim' : 'Não')],
  [COMBINADOS.grafico.titulo, (p) => (p.combinam ? 'Sim' : 'Não')],
  [`Rodadas do jogo “${QUEM.nome}”`, (p) => (p.jogo === RODADAS.length ? `As ${p.jogo}` : `${p.jogo}`)],
  [JUNTOS.pergunta.nome, (p) => porSemana(p.perguntas)],
  ['Retrospectiva, depois de 3 meses', (p) => (p.id === config.retrospectiva.plano ? 'Sim' : 'Não')],
  ['Lembretes e widget', () => 'Sim'],
];
/** O que não custa nada hoje, na mesma ordem de `LINHAS`. Os números vêm da configuração. */
const { gratis } = config.conversas;
const noComeco = (dias: number) => `nos ${dias} primeiros dias`;
const LINHAS_GRATIS: ((dias: number) => string)[] = [
  () => `${config.gratis.temas} dos 15, à escolha de vocês`,
  (d) => `${gratis.separadas} por semana, ${noComeco(d)}`,
  (d) => `${gratis.aTres} por semana, ${noComeco(d)}`,
  (d) => `Livres ${noComeco(d)}`,
  (d) => `Últimos ${config.assinatura.historicoGratisDias} dias, ${noComeco(d)}. Depois, ${graficoDepois}`,
  (d) => `Sim, ${noComeco(d)}`,
  () => (semPlano.combinam ? 'Sim' : 'Não'),
  () => `${semPlano.jogo}`,
  () => porSemana(semPlano.perguntas),
  () => 'Não',
  () => 'Sim',
];
const RITMOS: [string, PlanoId][] = [['A cada 15 dias', 'essencial'], ['Toda semana', 'juntos'], ['Duas vezes por semana', 'completo']];

export function Planos() {
  const nav = useNavigation();
  const presente = useRoute<RouteProp<Rotas, 'Planos'>>().params?.presente;
  const { e, eu, agora, agir, fazer } = useLoja();
  // Mensal aberto e nenhum plano marcado: a escolha é sempre da pessoa.
  const [ciclo, setCiclo] = useState<Ciclo>('mes');
  const [plano, setPlano] = useState<PlanoId | null>(null);
  const rolagem = useRef<ScrollViewInstance>(null);
  const [ajuda, setAjuda] = useState(false);
  const [ritmo, setRitmo] = useState<number | null>(null);
  const [comparar, setComparar] = useState(false);
  useEffect(() => agir((x, em) => umaVez(x, eu, 'plano', 'visto', em)), [agir, eu]);
  const oferta = S.precisaAssinar(e, agora);
  const atual = S.planoDoCasal(e, agora);
  const renovar = atual?.de === eu && atual.resposta === 'mais_um_ano';
  const dividindo = situacaoDividido(e, agora) === 'espera';
  const sp = situacaoPresente(e, agora);
  const comPresente = sp === 'enviado' || sp === 'vai_comecar';
  // Com um plano que já tem data para acabar, dá para presentear o tempo seguinte. Com um que renova, não: seriam dois pagamentos.
  const soPresente = !!atual && !renovar && atual.fim !== null && !comPresente && sp !== 'valendo';
  const [presentear, setPresentear] = useState(!!presente);
  // Só quem assinou troca. Presente e plano dividido ficam de fora.
  const minha = !!atual && atual.de === eu && !renovar;
  const [trocando, setTrocando] = useState(false);
  const [trocou, setTrocou] = useState('');
  const marcada = minha ? S.vigente(e.pessoas[eu].assinatura, agora)?.depois : undefined;
  const escolher = !dividindo && !comPresente && (!atual || renovar || (soPresente && presentear));
  const inicio = inicioDoGratis(e);
  const dias = inicio === null ? 0 : Math.round((agora - inicio) / DIA);
  const ate = planoGratis(e, eu, agora)?.ate;
  const trios = e.casal.conversasATres ?? 0;
  const horas = config.assinatura.intervaloHoras;
  const gratisAte = diasGratis(e);
  const atualDividido = situacaoDividido(e, agora) === 'valendo';

  return (
    <Tela voltar titulo="Planos e preços" rolagem={rolagem}>
      {/* Com uma parte paga ou um presente à espera, o aviso embaixo já diz como está. */}
      {!atual && (dividindo || comPresente) ? null : oferta ? (
        <>
          <T tipo="grande">Vocês já começaram uma história aqui.</T>
          <T>{trios ? `${vezes(trios, 'conversa a três', 'conversas a três')} em ${dias} dias. ` : ''}Querem continuar?</T>
        </>
      ) : atual ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">Vocês têm o plano {S.nomePlano(atual.plano)}</T>
          <T>{sp === 'valendo' && atual.de === undefined && !atualDividido ? PRESENTE.valendo(atual.fim === null ? null : dataCurta(atual.fim)) : atual.fim !== null ? `Vai até ${dataCurta(atual.fim)} e não renova sozinho.` : atual.de ? 'Renova todo mês, até quem assinou cancelar nos ajustes da loja.' : DIVIDIDO.valendo}</T>
          {trocou ? <T tipo="forte">{trocou}</T> : null}
          {marcada ? (
            <>
              <T tipo="forte">{TROCA.marcada(S.nomePlano(marcada.plano), dataCurta(marcada.em))}</T>
              <Botao jeito="contorno" texto={TROCA.manter(S.nomePlano(atual.plano))} onPress={() => agir((x) => S.manterPlano(x, eu))} />
            </>
          ) : null}
          {atualDividido ? <T tipo="pequeno">{TROCA.dividido}</T> : atual.de && !minha && atual.de !== eu ? <T tipo="pequeno">{TROCA.soQuemAssinou}</T> : null}
          {minha ? <Botao jeito="contorno" texto={trocando ? TROCA.fechar : TROCA.botao} onPress={() => { setTrocando(!trocando); setPresentear(false); setPlano(null); setTrocou(''); }} /> : null}
          {trocando ? <T>{TROCA.escolha}</T> : null}
          <PararParte />
          {soPresente && !presentear ? <Botao jeito="texto" texto={PAGAR.presente.dar} onPress={() => setPresentear(true)} /> : null}
        </Bloco>
      ) : (
        <>
          <T tipo="grande">Comecem grátis, sem cartão</T>
          <T>{COMECO.oferta(config.assinatura.diasGratis)} {ate ? `Vocês têm ${diasGratis(e)} dias, até ${dataCurta(ate)}.` : `Os dias começam quando os dois terminarem o primeiro tema.${diasGratis(e) > config.assinatura.diasGratis ? ` Vocês têm ${diasGratis(e)}.` : ''}`}</T>
        </>
      )}
      <AvisosDoPlano emPlanos />

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {([['mes', 'Mensal'], ['ano', 'Anual, 20% menos']] as const).map(([c, t]) => (
          <View key={c} style={{ flex: 1 }}><Escolha marcado={ciclo === c} texto={t} onPress={() => setCiclo(c)} /></View>
        ))}
      </View>
      <T tipo="forte">{ciclo === 'mes' ? 'O plano mensal renova todo mês, até você cancelar.' : 'O plano anual é pago de uma vez e não renova sozinho.'}</T>

      <Bloco fundo={atual || plano ? undefined : cor.ceuClaro}>
        <T tipo="sub">{GRATIS.nome}</T>
        <T tipo="titulo">{S.reais(0)}</T>
        <T tipo="pequeno">{GRATIS.para}{atual ? '' : ` ${GRATIS.aqui}`}</T>
        <T tipo="forte">{oferta ? GRATIS.acabou(gratisAte) : GRATIS.comeco(gratisAte)}</T>
        {oferta ? null : (
          <Itens
            lista={[
              `${vezes(gratis.separadas, `conversa com ${NOME_IA}, a IA do app,`, `conversas com ${NOME_IA}, a IA do app,`)} por semana para cada um`,
              `${vezes(gratis.aTres, `conversa a três com ${NOME_IA}`, `conversas a três com ${NOME_IA}`)} por semana`,
              'Retrato do casal quando quiserem',
              grafico(config.assinatura.historicoGratisDias),
              GRATIS.temas,
              ...doTempo,
              ...GRATIS.itens,
            ]}
          />
        )}
        <T tipo="forte">{GRATIS.depois(gratisAte)}</T>
        <Itens lista={[GRATIS.temas, ...doTempo, ...GRATIS.itens, grafico(graficoDepois)]} />
      </Bloco>
      {S.planos().map((x, i, todos) => (
        <Bloco key={x.id} fundo={plano === x.id ? cor.ceuClaro : undefined}>
          <T tipo="sub">{x.nome}</T>
          <T tipo="titulo">{PAGAR.total(S.precoDe(x.id, ciclo))}</T>
          <T tipo="pequeno">{PAGAR.cada(S.reais(parteDe(x.id, ciclo)))}</T>
          <T tipo="forte">{GRATIS.continua(todos[i - 1]?.nome ?? GRATIS.nome)}</T>
          <Itens lista={continua(x, todos[i - 1])} />
          <View style={{ backgroundColor: cor.solClaro, borderRadius: 14, padding: 14, gap: 8 }}>
            <T tipo="forte">{GRATIS.extras(x.nome)}</T>
            <Itens extra lista={extras(x, todos[i - 1])} />
          </View>
          {escolher ? <Escolha marcado={plano === x.id} texto={`Escolher ${x.nome}`} onPress={() => setPlano(x.id)} /> : null}
          {trocando ? (atual!.plano === x.id && atual!.ciclo === ciclo ? <T tipo="forte">{TROCA.este}</T> : <Escolha marcado={plano === x.id} texto={`Trocar para o ${x.nome}`} onPress={() => setPlano(x.id)} />) : null}
          {trocando && plano === x.id ? <Trocar key={ciclo} plano={x.id} ciclo={ciclo} feito={(recado) => { setTrocando(false); setPlano(null); setTrocou(recado); rolagem.current?.scrollTo({ y: 0, animated: false }); }} /> : null}
          {escolher && plano === x.id ? <FormasDePagar key={`${ciclo}${soPresente}`} plano={x.id} ciclo={ciclo} soPresente={soPresente || !!presente} feito={() => { setPlano(null); setPresentear(false); rolagem.current?.scrollTo({ y: 0, animated: false }); }} /> : null}
        </Bloco>
      ))}
      <T>Nos dias grátis e em todos os planos, há um intervalo de {horas} horas entre conversas do mesmo tipo.</T>
      <T>No gráfico, o plano muda só o que aparece. Os registros de vocês continuam completos e grátis para ver.</T>

      {escolher ? (
        <>
          <Botao jeito="contorno" texto="Agora não" onPress={() => { if (oferta) { fazer('adiarOferta'); agir((x, em) => decidiuPlano(x, eu, 'recusou', em)); } nav.goBack(); }} />
          {config.previa ? <T tipo="pequeno">{PAGAR.previa}</T> : null}
        </>
      ) : null}

      <Botao jeito="texto" texto="Não sabe qual escolher?" onPress={() => setAjuda(!ajuda)} />
      {ajuda ? (
        <Bloco fundo={cor.ceuClaro}>
          <T tipo="forte">De quanto em quanto tempo vocês querem conversar com {NOME_IA}, a IA do app?</T>
          {RITMOS.map(([t], i) => <Escolha key={t} marcado={ritmo === i} texto={t} onPress={() => setRitmo(i)} />)}
          {ritmo !== null ? <T>Esse ritmo cabe no {S.nomePlano(RITMOS[ritmo][1])}. O app não guarda esta resposta.</T> : null}
        </Bloco>
      ) : null}
      <Botao jeito="texto" texto={comparar ? 'Fechar a comparação' : 'Comparar os planos'} onPress={() => setComparar(!comparar)} />
      {comparar ? LINHAS.map(([t, f], i) => (
        <View key={t} style={{ borderTopWidth: 1, borderColor: cor.linha, paddingTop: 10, gap: 6 }}>
          <T tipo="forte">{t}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <View style={{ flexBasis: '45%', flexGrow: 1 }}><T tipo="pequeno">{GRATIS.nome}</T><T>{LINHAS_GRATIS[i](gratisAte)}</T></View>
            {S.planos().map((x) => (
              <View key={x.id} style={{ flexBasis: '45%', flexGrow: 1 }}><T tipo="pequeno">{x.nome}</T><T>{f(x)}</T></View>
            ))}
          </View>
        </View>
      )) : null}

      <T tipo="pequeno">O mensal pode ser cancelado nos ajustes da loja. No anual, avisamos antes do fim, e vocês decidem. {PAGAR.desistir}</T>
      <T tipo="pequeno">{TROCA.regra}</T>
      <T tipo="pequeno">Sem assinar, tudo o que vocês já salvaram continua aqui, grátis, para ver, baixar e apagar. A checagem privada, os contatos de ajuda e a contestação nunca dependem de plano.</T>
    </Tela>
  );
}

/** Aviso do fim do anual, só para quem assinou. Sem resposta, o plano termina e nada é cobrado. */
export function CartaoAnual() {
  const nav = useNavigation();
  const { e, eu, agora, agir } = useLoja();
  const aviso = S.avisoDoAnual(e, eu, agora);
  if (!aviso) return null;
  const { plano } = e.pessoas[eu].assinatura!;
  return (
    <Aviso fundo={cor.ceuClaro} titulo={`Seu plano anual vai até ${dataCurta(aviso.fim)}`} fechar={() => agir((x) => void (x.pessoas[eu].assinatura!.avisoVisto = aviso.qual))}>
      <T>Quer mais um ano do {S.nomePlano(plano)} por {S.reais(S.planos().find((x) => x.id === plano)!.ano)}? Sem resposta, o plano termina e nada é cobrado.</T>
      <Botao jeito="contorno" texto="Quero mais um ano" onPress={() => { agir((x) => S.responderAnual(x, eu, 'mais_um_ano')); nav.navigate('Planos'); }} />
      <Botao jeito="contorno" texto="Não quero" onPress={() => agir((x) => S.responderAnual(x, eu, 'nao'))} />
    </Aviso>
  );
}
