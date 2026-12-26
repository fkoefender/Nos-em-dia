import { useEffect, useRef, useState } from 'react';
import { View, type ScrollViewInstance } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { COMECO, QUAIS_TEMAS } from '../content/gratis';
import { DIVIDIDO, PAGAR, PRESENTE, TROCA } from '../content/pagar';
import { COMBINADOS, JUNTOS } from '../content/juntos';
import { QUEM } from '../content/quem';
import * as S from '../core/assinatura';
import { diasGratis, inicioDoGratis } from '../core/casal';
import { COBRANCA, CONVERSA, GRATIS, NOME_IA } from '../content/textos';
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
import { Toque } from '../ui/toque';
import { AvisosDoPlano, FormasDePagar, PararParte, Trocar } from './pagar';

type Plano = (typeof config.assinatura.planos)[number];
const vezes = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

const { historicoDepoisDias: graficoDepois, historicoGratisDias, semPlano } = config.assinatura;
const { gratis } = config.conversas;

/** O Essencial compara só com o último retrato. */
const datas = (p: Plano) => p.id !== 'essencial';
const sim = (x: boolean) => (x ? 'sim' : 'não');
/** Uma linha por item, com o Grátis e os três planos lado a lado. `ouvir` é a linha inteira para o leitor de tela. */
const LINHAS: { nome: string; cada?: string; gratis: string; plano: (p: Plano) => string; estrela?: boolean }[] = [
  { nome: 'Temas', cada: `com o nível de vocês em cada um. No Grátis e no Juntos, ${config.gratis.temas} são à escolha de vocês`, gratis: `${config.gratis.temas}`, plano: (p) => `${p.temas}` },
  { nome: `Conversas com ${NOME_IA}, a IA do app`, cada: 'por mês, para cada um', gratis: `${gratis.separadas}*`, plano: (p) => `${p.separadas}` },
  { nome: `Conversas a três com ${NOME_IA}`, cada: 'por mês', gratis: `${gratis.aTres}*`, plano: (p) => `${p.aTres}` },
  { nome: 'Retrato do casal', cada: 'por semana', gratis: 'só nos dias grátis*', plano: () => '1' },
  { nome: 'Retratos a mais', cada: 'por mês', gratis: 'não', plano: (p) => (p.relatoriosExtras ? `${p.relatoriosExtras}` : 'não') },
  { nome: 'Dias no gráfico', gratis: `${graficoDepois}`, plano: (p) => (p.historicoDias ? `${p.historicoDias}` : 'todos') },
  { nome: JUNTOS.pergunta.nome, cada: 'perguntas por semana', gratis: `${semPlano.perguntas}`, plano: (p) => `${p.perguntas}` },
  { nome: `Jogo “${QUEM.nome}”`, cada: 'rodadas', gratis: `${semPlano.jogo}`, plano: (p) => `${p.jogo}` },
  { nome: 'Rodadas novas do jogo', cada: 'por mês', gratis: '0', plano: (p) => `+${p.jogoPorMes}` },
  { nome: 'Ver o que mudou desde uma data', gratis: 'não', plano: (p) => sim(datas(p)) },
  { nome: `Gráfico “${COMBINADOS.grafico.titulo}”`, gratis: sim(semPlano.combinam), plano: (p) => sim(p.combinam) },
  { nome: 'Retrospectiva', cada: 'depois de 3 meses', gratis: 'não', plano: (p) => sim(p.id === config.retrospectiva.plano) },
];
const COLUNA = 1;
const Marca = ({ t, forte }: { t: string; forte?: boolean }) => (t === 'sim' || t === 'não' ? (
  <Svg width={18} height={18} viewBox="0 0 16 16"><Path d={t === 'sim' ? 'M3 8.5l3.5 3.5L13 5' : 'M4 8h8'} stroke={t === 'sim' ? cor.tinta : cor.neutro} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
) : <T tipo="forte" cresce={1.15} style={{ fontSize: t.length > 5 ? 12 : t.length > 3 ? 14 : forte ? 20 : 18, lineHeight: t.length > 5 ? 16 : 24, textAlign: 'center' }}>{t}</T>);

/** O Grátis e os três planos lado a lado. Tocar no nome escolhe a coluna. */
function LadoALado({ ciclo, plano, atual, escolher }: { ciclo: Ciclo; plano: PlanoId | null; atual?: PlanoId; escolher?: (p: PlanoId) => void }) {
  const naCor = (id: PlanoId | null) => (id && id === plano ? cor.sol : id === (atual ?? null) ? cor.ceuClaro : 'transparent');
  const colunas = [{ id: null, nome: GRATIS.nome, valor: S.reais(0) }, ...S.planos().map((x) => ({ id: x.id, nome: x.nome, valor: S.reais(x[ciclo]) }))];
  return (
    <View style={{ borderWidth: 1, borderColor: cor.linha, borderRadius: 24, padding: 8, gap: 2 }}>
      <View accessibilityRole={escolher ? 'radiogroup' : undefined} style={{ flexDirection: 'row', gap: 4 }}>
        {colunas.map((c) => {
          const dentro = (
            <>
              <T tipo="forte" cresce={1.15} style={{ fontSize: 14, lineHeight: 18, textAlign: 'center' }}>{c.nome}</T>
              <T tipo="forte" cresce={1.15} style={{ fontSize: 15, lineHeight: 20, textAlign: 'center' }}>{c.valor.replace(' ', '\u00a0')}</T>
              {c.id === (atual ?? null) ? <T tipo="pequeno" cresce={1.15} style={{ fontSize: 11, lineHeight: 14, textAlign: 'center' }}>vocês têm</T> : null}
            </>
          );
          const cara = { flex: COLUNA, minHeight: 76, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingVertical: 8, paddingHorizontal: 2, gap: 2, justifyContent: 'center', alignItems: 'center', backgroundColor: naCor(c.id) } as const;
          return c.id && escolher ? (
            <Toque key={c.nome} accessibilityRole="radio" aria-checked={plano === c.id} accessibilityLabel={`${c.nome}, ${S.precoDe(c.id, ciclo)} para os dois`} onPress={() => escolher(c.id!)} style={({ pressed }) => [cara, { borderWidth: 1.5, borderColor: cor.tinta, opacity: pressed ? 0.7 : 1 }]}>{dentro}</Toque>
          ) : <View key={c.nome} accessible style={cara}>{dentro}</View>;
        })}
      </View>
      <T tipo="pequeno" style={{ textAlign: 'center', paddingVertical: 4 }}>{ciclo === 'mes' ? 'Por mês, para os dois' : 'Por ano, para os dois'}</T>
      {LINHAS.map((l) => {
        const valores = [l.gratis, ...S.planos().map(l.plano)];
        return (
          <View key={l.nome} accessible accessibilityLabel={`${l.nome}${l.cada ? `, ${l.cada}` : ''}. ${colunas.map((c, i) => `${c.nome}: ${valores[i].replace('*', '')}`).join('. ')}`} style={{ borderTopWidth: 1, borderColor: cor.linha, paddingTop: 8 }}>
            <T tipo="pequeno" style={{ color: cor.tinta, textAlign: 'center' }}><T tipo="forte" style={{ fontSize: 14, lineHeight: 20 }}>{l.nome}</T>{l.cada ? `, ${l.cada}` : ''}</T>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {valores.map((v, i) => <View key={colunas[i].nome} style={{ flex: COLUNA, minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: naCor(colunas[i].id) }}><Marca t={v} forte={!!plano && colunas[i].id === plano} /></View>)}
            </View>
          </View>
        );
      })}
    </View>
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
  const inicio = inicioDoGratis(e);
  const dias = inicio === null ? 0 : Math.round((agora - inicio) / DIA);
  const ate = planoGratis(e, eu, agora)?.ate;
  const trios = e.casal.conversasATres ?? 0;
  const gratisAte = diasGratis(e);
  const atualDividido = situacaoDividido(e, agora) === 'valendo';

  return (
    <Tela voltar titulo="Planos e preços" rolagem={rolagem}>
      {/* Com uma parte paga ou um presente à espera, o aviso embaixo já diz como está. */}
      {!atual && (dividindo || comPresente || pagoAntes) ? null : oferta ? (
        <>
          <T tipo="grande">Vocês já começaram uma história aqui.</T>
          <T>{trios ? `${vezes(trios, 'conversa a três', 'conversas a três')} em ${dias} dias. ` : ''}Querem continuar?</T>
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
          <T tipo="forte">{PAGAR.desistirCurto}</T>
          <Botao jeito="contorno" texto="Agora não" onPress={() => nav.goBack()} />
          <Botao jeito="texto" texto={PAGAR.renovar.outro} onPress={() => agir((x) => S.responderAnual(x, eu))} />
        </>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {([['mes', 'Mensal'], ['ano', 'Anual, 20% menos']] as const).map(([c, t]) => (
          <View key={c} style={{ flex: 1 }}><Escolha marcado={ciclo === c} texto={t} onPress={() => setCiclo(c)} /></View>
        ))}
      </View>
      <T tipo="forte">{ciclo === 'mes' ? 'O plano mensal renova todo mês, até você cancelar.' : 'O plano anual é pago de uma vez e não renova sozinho.'}</T>

      <LadoALado ciclo={ciclo} plano={plano} atual={atual?.plano} escolher={escolher || trocando ? setPlano : undefined} />
      <View style={{ gap: 4 }}>
        <T tipo="forte">Quais temas</T>
        {QUAIS_TEMAS.map((t) => <T key={t} tipo="pequeno">{t}</T>)}
      </View>
      <T tipo="pequeno">{GRATIS.asterisco(gratisAte, gratis.separadas, gratis.aTres, historicoGratisDias)}</T>
      <T tipo="pequeno">{CONVERSA.cabe(config.conversas.falasMaximo)}</T>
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
          <T>Nos dias grátis e em todos os planos, há um intervalo de {config.assinatura.intervaloHoras} horas entre conversas do mesmo tipo.</T>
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
  const valor = S.reais(S.planos().find((x) => x.id === plano)!.ano);
  return (
    <Aviso fundo={cor.ceuClaro} titulo={`Seu plano anual vai até ${comAno(aviso.fim)}`} fechar={() => agir((x) => void (x.pessoas[eu].assinatura!.avisoVisto = aviso.qual))}>
      <T>{resposta ? PAGAR.renovar.falta(S.nomePlano(plano), valor) : `Quer mais um ano do ${S.nomePlano(plano)} por ${valor}? Sem resposta, o plano termina e nada é cobrado.`}</T>
      <Botao jeito="contorno" texto={resposta ? PAGAR.renovar.seguir : 'Quero mais um ano'} onPress={() => { agir((x) => S.responderAnual(x, eu, 'mais_um_ano')); nav.navigate('Planos'); }} />
      <Botao jeito="contorno" texto="Não quero" onPress={() => agir((x) => S.responderAnual(x, eu, 'nao'))} />
    </Aviso>
  );
}
