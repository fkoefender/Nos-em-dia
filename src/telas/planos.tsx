import { useEffect, useRef, useState } from 'react';
import { View, type ScrollViewInstance } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { COMECO, QUAIS_TEMAS } from '../content/gratis';
import { DIVIDIDO, PAGAR, PRESENTE, TROCA } from '../content/pagar';
import { COMBINADOS, JUNTOS } from '../content/juntos';
import { QUEM } from '../content/quem';
import * as S from '../core/assinatura';
import { diasGratis } from '../core/casal';
import { COBRANCA, GRATIS } from '../content/textos';
import { config } from '../core/config';
import { decidiuPlano } from '../core/contador';
import { valorDoItem } from '../core/itens';
import { planoGratis } from '../core/plano';
import { parteDe, situacaoDividido, situacaoPresente } from '../core/pagar';
import { umaVez } from '../core/toques';
import type { Ciclo, PlanoId } from '../core/tipos';
import { Aviso } from '../ui/aviso';
import { Bloco, Botao, Escolha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import type { Rotas } from '../ui/rotas';
import { dataCurta } from '../ui/tempo';
import { Tabela } from '../ui/tabela';
import { cor } from '../ui/tema';
import { AvisosDoPlano, DescontoDoAno, FormasDePagar, PararParte, Trocar } from './pagar';

type Plano = (typeof config.assinatura.planos)[number];

const { historicoDepoisDias: graficoDepois, historicoGratisDias, semPlano } = config.assinatura;

/** O Essencial compara só com o último retrato. */
const datas = (p: Plano) => p.id !== 'essencial';
/** Um item por linha. O que o número conta fica à esquerda, embaixo do nome. */
const LINHAS: { nome: string; como?: string; gratis: boolean | string; plano: (p: Plano) => boolean | string }[] = [
  { nome: 'Temas', como: 'com o nível de vocês em cada um', gratis: `${config.gratis.temas}`, plano: (p) => `${p.temas}` },
  { nome: 'Retrato do casal', gratis: 'só nos dias grátis*', plano: (p) => valorDoItem('retrato', p.id, 0) },
  { nome: 'Dias no gráfico', gratis: `${graficoDepois}*`, plano: (p) => (p.historicoDias ? `${p.historicoDias}` : 'todos') },
  { nome: JUNTOS.pergunta.nome, como: 'perguntas por semana', gratis: `${semPlano.perguntas}`, plano: (p) => `${p.perguntas}` },
  { nome: QUEM.nome, como: 'rodadas do jogo', gratis: `${semPlano.jogo}`, plano: (p) => `${p.jogo}` },
  { nome: 'Rodadas novas', como: 'do jogo, por mês', gratis: '0', plano: (p) => `+${p.jogoPorMes}` },
  { nome: 'O que mudou desde uma data', gratis: false, plano: datas },
  { nome: COMBINADOS.grafico.titulo, como: 'em gráfico', gratis: semPlano.combinam, plano: (p) => p.combinam },
  { nome: 'Retrospectiva', como: 'depois de 3 meses', gratis: false, plano: (p) => p.id === config.retrospectiva.plano },
];

/** O Grátis e os três planos lado a lado. Tocar no nome escolhe a coluna. */
function LadoALado({ ciclo, plano, atual, escolher }: { ciclo: Ciclo; plano: PlanoId | null; atual?: PlanoId; escolher?: (p: PlanoId) => void }) {
  const cara = (id: PlanoId | null) => ({ fundo: id && id === plano ? cor.sol : id === (atual ?? null) ? cor.ceuClaro : undefined, selo: id === (atual ?? null) ? 'vocês têm' : undefined });
  return (
    <Tabela
      legenda={ciclo === 'mes' ? 'Por mês, para os dois' : 'Por ano, para os dois'}
      colunas={[
        { nome: GRATIS.nome, preco: S.reais(0), ...cara(null) },
        ...S.planos().map((x) => ({ nome: x.nome, preco: S.reais(x[ciclo]), ...cara(x.id), escolher: escolher && { marcada: plano === x.id, leitura: `${x.nome}, ${S.precoDe(x.id, ciclo)} para os dois`, onPress: () => escolher(x.id) } })),
      ]}
      linhas={LINHAS.map((l) => ({ nome: l.nome, como: l.como, valores: [l.gratis, ...S.planos().map(l.plano)] }))}
    />
  );
}

const comAno = (em: number) => `${dataCurta(em)} de ${new Date(em).getFullYear()}`;

export function Planos() {
  const nav = useNavigation();
  const { presente, forma } = useRoute<RouteProp<Rotas, 'Planos'>>().params ?? {};
  const { e, eu, agora, agir, fazer } = useLoja();
  // Mensal aberto e nenhum plano marcado: a escolha é sempre da pessoa.
  // A exceção é quem tocou em "Quero mais um ano": a página já abre no anual do mesmo plano, com o botão de pagar.
  const oferta = S.precisaAssinar(e, agora);
  const atual = S.planoDoCasal(e, agora);
  const renovar = atual?.de === eu && atual.ciclo === 'ano' && atual.resposta === 'mais_um_ano';
  // Um ano a mais a partir do fim do atual, com a mesma conta de quem assina.
  const novoFim = atual?.fim ? S.fimDoPlano({ plano: atual.plano, ciclo: 'ano', em: atual.fim })! : 0;
  const [ciclo, setCiclo] = useState<Ciclo>(renovar ? 'ano' : 'mes');
  const [plano, setPlano] = useState<PlanoId | null>(null);
  const rolagem = useRef<ScrollViewInstance>(null);
  const [regras, setRegras] = useState(false);
  useEffect(() => agir((x, em) => umaVez(x, eu, 'plano', 'visto', em)), [agir, eu]);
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
  // Pago e à espera do fim dos dias grátis: não há o que comprar de novo.
  const pagoAntes = !atual && !dividindo && !comPresente && S.temPlanoPago(e, agora);
  const escolher = !pagoAntes && !dividindo && !comPresente && (!atual || (soPresente && presentear));
  const ate = planoGratis(e, eu, agora)?.ate;
  const gratisAte = diasGratis(e);
  const atualDividido = situacaoDividido(e, agora) === 'valendo';

  return (
    <Tela voltar titulo="Planos e preços" rolagem={rolagem}>
      {/* Com uma parte paga ou um presente à espera, o aviso embaixo já diz como está. */}
      {!atual && (dividindo || comPresente || pagoAntes) ? null : oferta ? (
        <>
          <T tipo="grande">Vocês já começaram uma história aqui.</T>
          <T>Querem continuar?</T>
        </>
      ) : atual ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">Vocês têm o plano {S.nomePlano(atual.plano)}</T>
          <T>{sp === 'valendo' && atual.de === undefined && !atualDividido ? PRESENTE.valendo(atual.fim === null ? null : comAno(atual.fim)) : atual.fim !== null ? `Vai até ${comAno(atual.fim)} e não renova sozinho.` : atual.de ? 'Renova todo mês, até quem assinou cancelar nos ajustes da loja.' : DIVIDIDO.valendo}</T>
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
          <T tipo="pequeno">{PAGAR.umaVez}</T>
        </>
      )}
      <AvisosDoPlano emPlanos />
      {renovar && atual.fim !== null ? (
        <>
          <FormasDePagar plano={atual.plano} ciclo="ano" renovar={PAGAR.renovar.quando(comAno(atual.fim), comAno(novoFim))} feito={() => { setTrocou(PAGAR.renovar.pronto(comAno(novoFim))); rolagem.current?.scrollTo({ y: 0, animated: false }); }} />
          <T tipo="forte">{PAGAR.renovar.desistir}</T>
          <Botao jeito="contorno" texto="Agora não" onPress={() => nav.goBack()} />
          <Botao jeito="texto" texto={PAGAR.renovar.outro} onPress={() => agir((x) => S.responderAnual(x, eu))} />
        </>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {([['mes', 'Mensal'], ['ano', `Anual, ${S.menosNoAno()}% menos`]] as const).map(([c, t]) => (
          <View key={c} style={{ flex: 1 }}><Escolha marcado={ciclo === c} texto={t} onPress={() => setCiclo(c)} /></View>
        ))}
      </View>
      <T tipo="forte">{ciclo === 'mes' ? 'O plano mensal renova todo mês, até você cancelar.' : 'O plano anual é pago de uma vez e não renova sozinho.'}</T>

      <LadoALado ciclo={ciclo} plano={plano} atual={atual?.plano} escolher={escolher || trocando ? setPlano : undefined} />
      <View style={{ gap: 4 }}>
        <T tipo="forte">Quais temas</T>
        {QUAIS_TEMAS.map((t) => <T key={t} tipo="pequeno">{t}</T>)}
      </View>
      <T tipo="pequeno">{GRATIS.asterisco(gratisAte, historicoGratisDias, graficoDepois)}</T>
      <T tipo="pequeno">{GRATIS.sempre}</T>
      {escolher && !plano ? <T tipo="forte" style={{ textAlign: 'center' }}>{GRATIS.toque}</T> : null}
      {plano && (escolher || trocando) ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">{S.nomePlano(plano)}</T>
          <T tipo="titulo">{PAGAR.total(S.precoDe(plano, ciclo))}</T>
          {/* Na troca, a regra de desistir é a da diferença, e está embaixo. */}
          {trocando ? null : <><T tipo="pequeno">{PAGAR.cada(S.reais(parteDe(plano, ciclo)))}</T><T tipo="forte">{PAGAR.desistirCurto}</T></>}
        </Bloco>
      ) : null}
      {trocando && plano ? (atual!.plano === plano && atual!.ciclo === ciclo ? <T tipo="forte">{TROCA.este}</T> : <Trocar key={`${plano}${ciclo}`} plano={plano} ciclo={ciclo} feito={(recado) => { setTrocando(false); setPlano(null); setTrocou(recado); rolagem.current?.scrollTo({ y: 0, animated: false }); }} />) : null}
      {escolher && plano ? <FormasDePagar key={`${plano}${ciclo}${soPresente}`} plano={plano} ciclo={ciclo} soPresente={soPresente || !!presente} inicial={forma} feito={() => { setPlano(null); setPresentear(false); rolagem.current?.scrollTo({ y: 0, animated: false }); }} /> : null}
      {escolher ? (
        <>
          <Botao jeito="contorno" texto="Agora não" onPress={() => { if (oferta) { fazer('adiarOferta'); agir((x, em) => decidiuPlano(x, eu, 'recusou', em)); } nav.goBack(); }} />
          {config.previa && !plano ? <T tipo="pequeno">{PAGAR.previa}</T> : null}
        </>
      ) : null}

      <Botao jeito="texto" texto={regras ? 'Fechar as regras' : PAGAR.regras} onPress={() => setRegras(!regras)} />
      {regras ? (
        <Bloco>
          {COBRANCA.itens.map(([a, b]) => <View key={a}><T tipo="forte">{a}</T><T>{b}</T></View>)}
          <T>{PAGAR.desistir}</T>
          <T>{TROCA.regra}</T>
          <T>No gráfico, o plano muda só o que aparece. Os registros de vocês continuam completos e grátis para ver.</T>
          <T>Sem assinar, tudo o que vocês já salvaram continua aqui, grátis, para ver, baixar e apagar. As perguntas de segurança, os contatos de ajuda e a contestação nunca dependem de plano.</T>
        </Bloco>
      ) : null}
    </Tela>
  );
}

/** Aviso do fim do anual, só para quem assinou. Sem resposta, o plano termina e nada é cobrado. */
export function CartaoAnual() {
  const nav = useNavigation();
  const { e, eu, agora, agir } = useLoja();
  const aviso = S.avisoDoAnual(e, eu, agora);
  if (!aviso) return null;
  const { plano, resposta } = e.pessoas[eu].assinatura!;
  return (
    <Aviso fundo={cor.ceuClaro} titulo={`Seu plano anual vai até ${comAno(aviso.fim)}`} fechar={() => agir((x) => void (x.pessoas[eu].assinatura!.avisoVisto = aviso.qual))}>
      <T>{PAGAR.renovar[resposta ? 'falta' : 'quer'](S.nomePlano(plano))}</T>
      <DescontoDoAno plano={plano} fim={aviso.fim} />
      <T>{PAGAR.renovar[resposta ? 'semPagar' : 'semResposta']}</T>
      <Botao jeito="contorno" texto={resposta ? PAGAR.renovar.seguir : 'Quero mais um ano'} onPress={() => { agir((x) => S.responderAnual(x, eu, 'mais_um_ano')); nav.navigate('Planos'); }} />
      <Botao jeito="contorno" texto="Não quero" onPress={() => agir((x) => S.responderAnual(x, eu, 'nao'))} />
    </Aviso>
  );
}
