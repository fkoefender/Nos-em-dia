import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { DIVIDIDO, PAGAR, PRESENTE, TROCA } from '../content/pagar';
import * as S from '../core/assinatura';
import { config } from '../core/config';
import { decidiuPlano } from '../core/contador';
import * as P from '../core/pagar';
import { DIA } from '../core/seguranca';
import type { Ciclo, PlanoId } from '../core/tipos';
import { Aviso, useFechados } from '../ui/aviso';
import { Bloco, Botao, Escolha, T } from '../ui/base';
import { useLoja } from '../ui/loja';
import { dataCurta } from '../ui/tempo';
import { cor } from '../ui/tema';

type Forma = 'tudo' | 'parte' | 'presente';
const por = (v: number, c: Ciclo) => `${S.reais(v)} por ${c === 'mes' ? 'mês' : 'ano'}`;

/** As três formas de pagar o plano escolhido. Nenhuma vem marcada. */
export function FormasDePagar({ plano, ciclo, soPresente, feito }: { plano: PlanoId; ciclo: Ciclo; /** O casal já tem um plano com data para acabar. */ soPresente?: boolean; feito: () => void }) {
  const { e, eu, agora, agir } = useLoja();
  const [forma, setForma] = useState<Forma | null>(soPresente ? 'presente' : null);
  const total = S.precoDe(plano, ciclo);
  const parte = por(P.parteDe(plano, ciclo), ciclo);
  const valor = S.reais(S.planos().find((x) => x.id === plano)![ciclo]);
  const atual = S.planoDoCasal(e, agora);
  const F = PAGAR[forma ?? 'tudo'];
  const linhas = !forma ? [] : forma === 'tudo' ? [PAGAR.tudo[ciclo](total)]
    : forma === 'parte' ? (e.casal.ativo ? [PAGAR.parte.como(parte), PAGAR.parte[ciclo]] : [PAGAR.parte.sozinho])
    : [PAGAR.presente.como(valor, PAGAR.presente.tempo[ciclo]), PAGAR.presente.par, atual?.fim ? PAGAR.presente.depois(dataCurta(atual.fim)) : PAGAR.presente.comeca];
  const pagar = () => {
    agir((x, em) => {
      if (forma === 'tudo') S.assinar(x, eu, plano, ciclo, em);
      else if (forma === 'parte') P.pagarParte(x, eu, plano, ciclo, em);
      else P.darPresente(x, eu, plano, ciclo, em, atual?.fim ?? undefined);
      decidiuPlano(x, eu, 'assinou', em);
    });
    feito();
  };
  return (
    <Bloco>
      <T tipo="sub">{soPresente ? PAGAR.presente.nome : PAGAR.pergunta}</T>
      <T>{PAGAR.sobre(S.nomePlano(plano), total)}</T>
      {soPresente ? null : (
        <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
          {(['tudo', 'parte', 'presente'] as const).map((f) => <Escolha key={f} marcado={forma === f} texto={PAGAR[f].nome} onPress={() => setForma(f)} />)}
        </View>
      )}
      {linhas.map((t) => <T key={t}>{t}</T>)}
      {forma ? (
        <>
          <Botao texto={F.botao(forma === 'tudo' ? total : forma === 'parte' ? parte : valor)} desligado={!config.previa || (forma === 'parte' && !e.casal.ativo)} onPress={pagar} />
          {config.previa ? <T tipo="pequeno">{PAGAR.previa}</T> : null}
        </>
      ) : null}
    </Bloco>
  );
}

/** O que a troca faz, quanto custa e quando vale, tudo antes do botão. */
export function Trocar({ plano, ciclo, feito }: { plano: PlanoId; ciclo: Ciclo; feito: (recado: string) => void }) {
  const { e, eu, agora, agir } = useLoja();
  const t = S.trocaPara(e, eu, plano, ciclo, agora);
  const a = S.vigente(e.pessoas[eu].assinatura, agora);
  if (!t || !a) return null;
  const [de, para] = [S.nomePlano(a.plano), S.nomePlano(plano)];
  const trocar = () => {
    if (agir((x, em) => S.trocarPlano(x, eu, plano, ciclo, em))) feito(t.como === 'depois' ? '' : TROCA.feita(para));
  };
  // Descer é sempre para o mensal: o anual é uma compra nova, feita quando o atual termina.
  const linhas = t.como === 'espera' ? [TROCA.espera(dataCurta(t.em))]
    : t.como === 'depois' ? [TROCA.depois(de, para, S.precoDe(plano, 'mes'), dataCurta(t.em))]
    : [TROCA[t.como](de, para, S.reais(t.paga)), ciclo === 'mes' ? TROCA.renova(para, S.precoDe(plano, ciclo), dataCurta(t.fim)) : TROCA.vale(para, `${dataCurta(t.fim)} de ${new Date(t.fim).getFullYear()}`)];
  const podeDesistir = agora - a.em < config.assinatura.diasGratis * DIA && (t.como === 'depois' || t.como === 'espera');
  return (
    <Bloco>
      {linhas.map((x) => <T key={x}>{x}</T>)}
      {podeDesistir ? <T>{TROCA.desistir}</T> : null}
      {t.como === 'espera' ? null : <Botao texto={t.como === 'depois' ? TROCA.descer(dataCurta(t.em)) : TROCA.subir(S.reais(t.paga))} desligado={!config.previa} onPress={trocar} />}
      {config.previa ? <T tipo="pequeno">{PAGAR.previa}</T> : null}
    </Bloco>
  );
}

/** Parar a própria parte, com o que acontece dito antes. */
export function PararParte() {
  const { e, agora, agir } = useLoja();
  const [certeza, setCerteza] = useState(false);
  const d = e.casal.dividido;
  if (!d || P.situacaoDividido(e, agora) !== 'valendo' || d.ciclo === 'ano' || d.ate !== undefined) return null;
  if (!certeza) return <Botao jeito="contorno" texto={DIVIDIDO.parar} onPress={() => setCerteza(true)} />;
  return (
    <>
      <T>{DIVIDIDO.confirmar(dataCurta(P.fimSeParar(d.abriu!, agora)))}</T>
      <Botao jeito="contorno" texto={DIVIDIDO.sim} onPress={() => agir((x, em) => P.pararDividido(x, em))} />
      <Botao jeito="texto" texto={DIVIDIDO.nao} onPress={() => setCerteza(false)} />
    </>
  );
}

/**
 * O que está acontecendo com o plano dividido e com o presente. No Início, cada aviso tem o X para fechar;
 * em Planos, ele fica enquanto vale.
 */
export function AvisosDoPlano({ emPlanos }: { emPlanos?: boolean }) {
  const nav = useNavigation();
  const { e, eu, p, agora, agir, fazer } = useLoja();
  const { dividido: d, presente: x } = e.casal;
  const sd = P.situacaoDividido(e, agora);
  const sx = P.situacaoPresente(e, agora);
  const { fechou, fechar } = useFechados();
  const visto = (k: string) => !emPlanos && fechou(k);
  const comX = (k: string) => (emPlanos ? undefined : () => fechar(k));
  const kd = (o: string) => `d${d!.em}${o}`;
  const kx = (o: string) => `p${x!.em}${o}`;
  const fim = P.fimDoPresente(e);
  const comeco = P.abreDoPresente(e);
  return (
    <>
      {d && sd === 'espera' && !visto(kd('e')) ? (
        <Aviso fundo={cor.ceuClaro} titulo={DIVIDIDO.espera} fechar={comX(kd('e'))}>
          <T>{S.nomePlano(d.plano)}, {S.precoDe(d.plano, d.ciclo)} para os dois. {DIVIDIDO.ate(dataCurta(P.prazoDasPartes(d.em)))}</T>
          {d.pagou[eu] ? (
            <>
              <T tipo="forte">{DIVIDIDO.minhaPaga}</T>
              {emPlanos ? <Botao jeito="contorno" texto={DIVIDIDO.desistir} onPress={() => agir((y) => P.desistirDaParte(y, eu))} /> : null}
            </>
          ) : emPlanos ? (
            <>
              <Botao jeito="contorno" texto={DIVIDIDO.pagar(por(P.parteDe(d.plano, d.ciclo), d.ciclo))} desligado={!config.previa} onPress={() => agir((y, em) => void P.pagarParte(y, eu, d.plano, d.ciclo, em))} />
              <T tipo="pequeno">{PAGAR.parte[d.ciclo]}</T>
            </>
          ) : <Botao jeito="contorno" texto="Ver em Planos" onPress={() => nav.navigate('Planos')} />}
        </Aviso>
      ) : null}
      {d && sd === 'voltou' && d.pagou[eu] && !visto(kd('v')) ? (
        <Aviso fundo={cor.ceuClaro} titulo={DIVIDIDO.voltou} fechar={comX(kd('v'))}><T>{DIVIDIDO.devolvido}</T></Aviso>
      ) : null}
      {d && sd === 'valendo' && d.ate !== undefined && !emPlanos && !visto(kd('f')) ? (
        <Aviso fundo={cor.ceuClaro} titulo={DIVIDIDO.acaba(dataCurta(d.ate))} fechar={comX(kd('f'))}><T>{DIVIDIDO.semCobranca}</T></Aviso>
      ) : null}

      {x && sx === 'enviado' ? (x.de === eu ? (visto(kx('e')) ? null : (
        <Aviso fundo={cor.ceuClaro} titulo={PRESENTE.enviado} fechar={comX(kx('e'))}>
          <T>{PRESENTE.espera(dataCurta(P.prazoDoPresente(x.em)))}</T>
          {e.casal.ativo ? null : <Botao jeito="contorno" texto={PRESENTE.convidar} onPress={() => nav.navigate('Convite')} />}
        </Aviso>
      )) : e.casal.ativo ? (
        <Bloco fundo={cor.ceuClaro}>
          <T tipo="sub">{PRESENTE.chegou}</T>
          <T>{PRESENTE.oQue(S.nomePlano(x.plano), PAGAR.presente.tempo[x.ciclo])}</T>
          <T>{PRESENTE.livre(dataCurta(P.prazoDoPresente(x.em)))}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Botao jeito="contorno" style={{ flexGrow: 1 }} texto={PRESENTE.aceitar} onPress={() => fazer('responderPresente', { valor: true })} />
            <Botao jeito="contorno" style={{ flexGrow: 1 }} texto={PRESENTE.recusar} onPress={() => fazer('responderPresente', { valor: false })} />
          </View>
        </Bloco>
      ) : null) : null}
      {x && sx === 'nao_ativado' && x.de === eu && !visto(kx('n')) ? (
        <Aviso fundo={cor.ceuClaro} titulo={PRESENTE.naoAtivado} fechar={comX(kx('n'))} />
      ) : null}
      {x && sx === 'vai_comecar' && !visto(kx('c')) ? (
        <Aviso fundo={cor.ceuClaro} titulo={PRESENTE.vai(S.nomePlano(x.plano), PAGAR.presente.tempo[x.ciclo])} fechar={comX(kx('c'))}>
          <T>{PRESENTE.comeca(dataCurta(comeco!))}</T>
        </Aviso>
      ) : null}
      {x && sx === 'valendo' && !emPlanos && agora - P.abreDoPresente(e)! < 7 * DIA && !visto(kx('a')) ? (
        <Aviso fundo={cor.ceuClaro} titulo={PRESENTE.abriu(S.nomePlano(x.plano))} fechar={comX(kx('a'))}>
          <T>{PRESENTE.valendo(fim === null ? null : dataCurta(fim))}</T>
        </Aviso>
      ) : null}
      {x && sx === 'valendo' && !emPlanos && fim !== null && fim - agora <= Math.min(...config.assinatura.avisosAnual) * DIA && !visto(kx('f')) ? (
        <Aviso fundo={cor.ceuClaro} titulo={PRESENTE.acaba(dataCurta(fim))} fechar={comX(kx('f'))}><T>{PRESENTE.semCobranca}</T></Aviso>
      ) : null}
    </>
  );
}
