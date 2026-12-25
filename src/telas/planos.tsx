import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import * as S from '../core/assinatura';
import { diasGratis } from '../core/casal';
import { GRATIS, NOME_IA } from '../content/textos';
import { config } from '../core/config';
import { decidiuPlano } from '../core/contador';
import { DIA } from '../core/seguranca';
import { umaVez } from '../core/toques';
import type { Ciclo, PlanoId } from '../core/tipos';
import { Bloco, Botao, Escolha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { dataCurta } from '../ui/tempo';
import { cor } from '../ui/tema';

type Plano = (typeof config.assinatura.planos)[number];
const vezes = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Sem assinar, os gráficos mostram o mesmo que no menor plano. */
const graficoDepois = Math.min(...S.planos().map((x) => x.historicoDias));
const grafico = (dias: number) => `O gráfico mostra os últimos ${dias} dias`;

/** O que o plano já tinha no degrau de baixo e segue igual nele. */
const continua = (p: Plano, antes?: Plano) => [
  ...GRATIS.itens,
  ...(antes ? ['Retrato do casal toda semana'] : []),
  ...(p.historicoDias === (antes?.historicoDias ?? graficoDepois) ? [grafico(p.historicoDias)] : []),
];
/** Só o que muda em relação ao degrau de baixo, com o número de antes ao lado. */
const extras = (p: Plano, antes?: Plano) => {
  const era = (n?: number) => (n ? `, no lugar de ${n}` : '');
  return [
    `${vezes(p.separadas, `conversa com ${NOME_IA}, a IA do app,`, `conversas com ${NOME_IA}, a IA do app,`)} por mês para cada um${era(antes?.separadas)}`,
    `${vezes(p.aTres, `conversa a três com ${NOME_IA}`, `conversas a três com ${NOME_IA}`)} por mês${era(antes?.aTres)}`,
    ...(antes ? [] : ['Retrato do casal toda semana']),
    ...(p.relatoriosExtras ? [`Mais ${p.relatoriosExtras} retratos por mês, quando quiserem${era(antes?.relatoriosExtras)}`] : []),
    ...(p.historicoDias === (antes?.historicoDias ?? graficoDepois) ? [] : [`${grafico(p.historicoDias)}${era(antes?.historicoDias)}`]),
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
  [`Conversas com ${NOME_IA}, a IA do app, para cada um`, (p) => `${p.separadas} por mês`],
  [`Conversas a três com ${NOME_IA}`, (p) => `${p.aTres} por mês`],
  ['Retratos além do semanal', (p) => (p.relatoriosExtras ? `${p.relatoriosExtras} por mês` : 'Não')],
  ['O que o gráfico mostra', (p) => `Últimos ${p.historicoDias} dias`],
  ['Retrospectiva, depois de 3 meses', (p) => (p.id === config.retrospectiva.plano ? 'Sim' : 'Não')],
  ['Todos os temas, lembretes e widget', () => 'Sim'],
];
/** O que não custa nada hoje, na mesma ordem de `LINHAS`. Os números vêm da configuração. */
const { gratis } = config.conversas;
const noComeco = (dias: number) => `nos ${dias} primeiros dias`;
const LINHAS_GRATIS: ((dias: number) => string)[] = [
  (d) => `${gratis.separadas} por semana, ${noComeco(d)}`,
  (d) => `${gratis.aTres} por semana, ${noComeco(d)}`,
  (d) => `Livres ${noComeco(d)}`,
  (d) => `Últimos ${config.assinatura.historicoGratisDias} dias, ${noComeco(d)}. Depois, ${graficoDepois}`,
  () => 'Não',
  () => 'Sim',
];
const RITMOS: [string, PlanoId][] = [['A cada 15 dias', 'essencial'], ['Toda semana', 'juntos'], ['Duas vezes por semana', 'completo']];

export function Planos() {
  const nav = useNavigation();
  const { e, eu, agora, agir, fazer } = useLoja();
  // Mensal aberto e nenhum plano marcado: a escolha é sempre da pessoa.
  const [ciclo, setCiclo] = useState<Ciclo>('mes');
  const [plano, setPlano] = useState<PlanoId | null>(null);
  const [ajuda, setAjuda] = useState(false);
  const [ritmo, setRitmo] = useState<number | null>(null);
  const [comparar, setComparar] = useState(false);
  useEffect(() => agir((x, em) => umaVez(x, eu, 'plano', 'visto', em)), [agir, eu]);
  const oferta = S.precisaAssinar(e, agora);
  const atual = S.planoDoCasal(e, agora);
  const renovar = atual?.de === eu && atual.resposta === 'mais_um_ano';
  const escolher = oferta || renovar;
  const dias = e.casal.relatorios[0] ? Math.round((agora - e.casal.relatorios[0]) / DIA) : 0;
  const trios = e.casal.conversasATres ?? 0;
  const horas = config.assinatura.intervaloHoras;
  const gratisAte = diasGratis(e);

  return (
    <Tela voltar titulo="Planos e preços">
      {oferta ? (
        <>
          <T tipo="grande">Vocês já começaram uma história aqui.</T>
          <T>{trios ? `${vezes(trios, 'conversa a três', 'conversas a três')} em ${dias} dias. ` : ''}Querem continuar?</T>
        </>
      ) : atual ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">Vocês têm o plano {S.nomePlano(atual.plano)}</T>
          <T>{atual.ciclo === 'mes' ? 'Renova todo mês, até quem assinou cancelar nos ajustes da loja.' : `Vai até ${dataCurta(S.fimDoPlano(atual)!)} e não renova sozinho.`}</T>
        </Bloco>
      ) : (
        <>
          <T tipo="grande">{config.assinatura.diasGratis} dias grátis, sem cartão</T>
          <T>Depois, vocês decidem se querem assinar. Os dias contam do primeiro retrato do casal.{diasGratis(e) > config.assinatura.diasGratis ? ` Vocês têm ${diasGratis(e)}.` : ''}</T>
        </>
      )}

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
              ...GRATIS.itens,
            ]}
          />
        )}
        <T tipo="forte">{GRATIS.depois(gratisAte)}</T>
        <Itens lista={[...GRATIS.itens, grafico(graficoDepois)]} />
      </Bloco>
      {S.planos().map((x, i, todos) => (
        <Bloco key={x.id} fundo={plano === x.id ? cor.ceuClaro : undefined}>
          <T tipo="sub">{x.nome}</T>
          <T tipo="titulo">{S.precoDe(x.id, ciclo)}</T>
          <T tipo="pequeno">Para os dois. Um assina e os dois usam.</T>
          <T tipo="forte">{GRATIS.continua(todos[i - 1]?.nome ?? GRATIS.nome)}</T>
          <Itens lista={continua(x, todos[i - 1])} />
          <View style={{ backgroundColor: cor.solClaro, borderRadius: 14, padding: 14, gap: 8 }}>
            <T tipo="forte">{GRATIS.extras(x.nome)}</T>
            <Itens extra lista={extras(x, todos[i - 1])} />
          </View>
          {escolher ? <Escolha marcado={plano === x.id} texto={`Escolher ${x.nome}`} onPress={() => setPlano(x.id)} /> : null}
        </Bloco>
      ))}
      <T>Nos dias grátis e em todos os planos, há um intervalo de {horas} horas entre conversas do mesmo tipo.</T>
      <T>No gráfico, o plano muda só quantos dias aparecem. Os registros de vocês continuam completos e grátis para ver.</T>

      {escolher ? (
        <>
          <Botao
            texto={plano ? `Assinar ${S.nomePlano(plano)}, ${S.precoDe(plano, ciclo)}` : 'Assinar o plano escolhido'}
            desligado={!plano || !config.previa}
            onPress={() => { agir((x, em) => { S.assinar(x, eu, plano!, ciclo, em); decidiuPlano(x, eu, 'assinou', em); }); setPlano(null); }}
          />
          <Botao jeito="contorno" texto="Agora não" onPress={() => { if (oferta) { fazer('adiarOferta'); agir((x, em) => decidiuPlano(x, eu, 'recusou', em)); } nav.goBack(); }} />
          {config.previa ? <T tipo="pequeno">Na prévia, a assinatura é simulada e nada é cobrado.</T> : null}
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

      <T tipo="pequeno">O mensal pode ser cancelado nos ajustes da loja. No anual, avisamos antes do fim, e vocês decidem. Desistiu em até 7 dias? Devolvemos tudo.</T>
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
    <Bloco fundo={cor.ceuClaro}>
      <T tipo="sub">Seu plano anual vai até {dataCurta(aviso.fim)}</T>
      <T>Quer mais um ano do {S.nomePlano(plano)} por {S.reais(S.planos().find((x) => x.id === plano)!.ano)}? Sem resposta, o plano termina e nada é cobrado.</T>
      <Botao jeito="contorno" texto="Quero mais um ano" onPress={() => { agir((x) => S.responderAnual(x, eu, 'mais_um_ano')); nav.navigate('Planos'); }} />
      <Botao jeito="contorno" texto="Não quero" onPress={() => agir((x) => S.responderAnual(x, eu, 'nao'))} />
      <Botao jeito="texto" texto="Fechar" onPress={() => agir((x) => void (x.pessoas[eu].assinatura!.avisoVisto = aviso.qual))} />
    </Bloco>
  );
}
