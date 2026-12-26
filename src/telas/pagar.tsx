import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { DIVIDIDO, FIM, PAGAR, PARA_QUEM, PLANO_NO_CONVITE, PRESENTE, TROCA } from '../content/pagar';
import * as S from '../core/assinatura';
import { diasGratis, fimDoGratis, nosDiasGratis } from '../core/casal';
import { config } from '../core/config';
import { decidiuPlano } from '../core/contador';
import { semFesta } from '../core/descobertas';
import * as P from '../core/pagar';
import { inicioDoDia } from '../core/momentos';
import { DIA } from '../core/seguranca';
import type { Ciclo, PlanoId } from '../core/tipos';
import { Aviso, useFechados } from '../ui/aviso';
import { Bloco, Botao, Escolha, T } from '../ui/base';
import { useLoja } from '../ui/loja';
import { Passos } from '../ui/passos';
import { dataCurta } from '../ui/tempo';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';

export type Forma = 'tudo' | 'parte' | 'presente';
const por = (v: number, c: Ciclo) => `${S.reais(v)} por ${c === 'mes' ? 'mês' : 'ano'}`;

/** De quem para quem, com o apelido do par ou o caminho até ele. */
export function ParaQuem({ o, soDesenho }: { o: 'presente' | 'parte'; /** Sem os passos, quando a tela já os mostra. */ soDesenho?: boolean }) {
  const { e, eu, par, p, agora } = useLoja();
  const chegada = P.chegadaDoPar(e, eu, agora);
  const juntos = chegada === 'conectados' || chegada === 'confirmar';
  const nome = e.pessoas[par].apelido || PARA_QUEM.falta;
  const roda = (texto: string, cheia: boolean, embaixo: string) => (
    <View style={{ alignItems: 'center', gap: 4, width: 84 }}>
      <View style={{ width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: cheia ? cor.ceu : cor.branco, borderWidth: 2, borderStyle: cheia ? 'solid' : 'dashed', borderColor: cor.tinta }}>
        <T tipo="titulo">{texto}</T>
      </View>
      <T tipo="forte" style={{ textAlign: 'center' }}>{embaixo}</T>
    </View>
  );
  return (
    <View style={{ borderRadius: 18, borderWidth: soDesenho ? 0 : 1, borderColor: cor.linha, padding: soDesenho ? 0 : 16, gap: 12 }}>
      {soDesenho ? null : <T tipo="forte" style={{ textAlign: 'center' }}>{PARA_QUEM.titulo[o]}</T>}
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start' }}>
        {roda((p.apelido || PARA_QUEM.voce)[0].toUpperCase(), true, PARA_QUEM.voce)}
        <View style={{ width: 72, height: 60, justifyContent: 'center' }}>
          <Svg width={72} height={48} viewBox="0 0 72 48" fill={cor.sol} stroke={cor.tinta} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
            <Path d="M2 26h12M58 26h12M65 21l5 5-5 5" fill="none" />
            {o === 'presente' ? <Path d="M22 24h28v16H22zM19 17h34v7H19zM36 17v23M36 17c-2-6-11-6-9-1 1 1 5 1 9 1zM36 17c2-6 11-6 9-1-1 1-5 1-9 1z" /> : <Path d="M33 12a13 13 0 1 0 0 26zM39 12a13 13 0 0 1 0 26z" />}
          </Svg>
        </View>
        {roda(juntos ? nome[0].toUpperCase() : '?', juntos, juntos ? nome : PARA_QUEM.falta)}
      </View>
      {soDesenho ? null : juntos ? <T style={{ textAlign: 'center' }}>{(o === 'presente' ? PARA_QUEM.conectado : PARA_QUEM.conectadoParte)(nome)}</T> : <Passos feitos={0} lista={PARA_QUEM.passos[o]} />}
    </View>
  );
}

/** As três formas de pagar o plano escolhido. Nenhuma vem marcada. */
/** Mais um ano: a conta do preço, dos 12 meses no mensal até o que a pessoa paga renovando antes de vencer. */
export function DescontoDoAno({ plano, fim }: { plano: PlanoId; fim: number }) {
  const C = PAGAR.renovar.conta;
  const { mensal, ano, paga, economia, porMes } = S.contaDeRenovar(plano);
  const linhas = [[C.mensal, mensal], [C.ano(S.menosNoAno()), ano], [C.antes(dataCurta(fim)), paga]] as const;
  return (
    <View style={{ backgroundColor: cor.branco, borderWidth: 1, borderColor: cor.linha, borderRadius: 14, padding: 14, gap: 8 }}>
      {linhas.map(([nome, v], i) => {
        const ultima = i === linhas.length - 1;
        return (
          <View key={nome} accessible accessibilityLabel={C.ouvir(nome, S.reais(v), !ultima)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, ...(ultima ? { borderTopWidth: 1, borderColor: cor.linha, paddingTop: 8 } : {}) }}>
            <T tipo={ultima ? 'forte' : undefined} style={{ flex: 1 }}>{nome}</T>
            <T tipo={ultima ? 'titulo' : undefined} style={ultima ? undefined : { textDecorationLine: 'line-through' }}>{S.reais(v).replace(' ', '\u00a0')}</T>
          </View>
        );
      })}
      <T tipo="forte">{C.economia(S.reais(economia))}</T>
      <T tipo="pequeno">{C.porMes(S.reais(porMes))}</T>
    </View>
  );
}

export function FormasDePagar({ plano, ciclo, soPresente, inicial, renovar, feito }: { plano: PlanoId; ciclo: Ciclo; /** O casal já tem um plano com data para acabar. */ soPresente?: boolean; /** A forma escolhida no convite. */ inicial?: Forma; /** Mais um ano do mesmo plano: quem assinou paga, e o texto diz de quando até quando ele vai. */ renovar?: string; feito: () => void }) {
  const nav = useNavigation();
  const { e, eu, agora, agir } = useLoja();
  const [forma, setForma] = useState<Forma | null>(renovar ? 'tudo' : soPresente ? 'presente' : inicial ?? null);
  const total = renovar ? S.reais(S.precoDeRenovar(plano)) : S.precoDe(plano, ciclo);
  const parte = por(P.parteDe(plano, ciclo), ciclo);
  const valor = S.reais(S.planos().find((x) => x.id === plano)![ciclo]);
  const atual = S.planoDoCasal(e, agora);
  const F = PAGAR[forma ?? 'tudo'];
  const linhas = !forma ? [] : forma === 'tudo' ? [PAGAR.tudo[ciclo](total)]
    : forma === 'parte' ? (P.chegadaDoPar(e, eu, agora) === 'conectados' ? [PAGAR.parte.como(parte), PAGAR.parte[ciclo], PAGAR.parte.regras] : [PAGAR.parte.antesDoPar(parte, config.assinatura.formas.presenteDias), PAGAR.parte[ciclo], PAGAR.parte.regras])
    : [PAGAR.presente.como(valor, PAGAR.presente.tempo[ciclo]), PAGAR.presente.par, atual?.fim ? PAGAR.presente.depois(dataCurta(atual.fim)) : PAGAR.presente.comeca];
  // Nos dias grátis, quem paga lê antes quando o plano começa.
  const noGratis = nosDiasGratis(e, agora) && (forma === 'tudo' || forma === 'parte');
  const comeca = fimDoGratis(e);
  const G = PAGAR.noGratis;
  const paga = forma === 'parte' ? S.reais(P.parteDe(plano, ciclo)) : valor;
  const comAno = (em: number) => `${dataCurta(em)} de ${new Date(em).getFullYear()}`;
  const datas = !noGratis ? [] : !e.casal.ativo ? [G.semPar(paga), G.desistirAntes] : comeca === null ? [G.semData(paga), ...(ciclo === 'ano' ? ['Vale por um ano e não renova sozinho.'] : []), G.desistirAntes]
    : [G.comeca(S.nomePlano(plano), paga, comAno(comeca)), ciclo === 'mes' ? G.renova(comAno(P.fimDe('mes', comeca))) : G.vai(comAno(P.fimDe('ano', comeca))), G.desistir(comAno(comeca + config.assinatura.diasGratis * DIA))];
  const pagar = () => {
    agir((x, em) => {
      if (forma === 'tudo') S.assinar(x, eu, plano, ciclo, em);
      else if (forma === 'parte') P.pagarParte(x, eu, plano, ciclo, em);
      else P.darPresente(x, eu, plano, ciclo, em, atual?.fim ?? undefined);
      decidiuPlano(x, eu, 'assinou', em);
    });
    feito();
    // Na primeira vez, o passo seguinte é mandar o convite, e não ficar na lista de planos.
    if (forma !== 'tudo' && P.chegadaDoPar(e, eu, agora) !== 'conectados') nav.navigate('Convite', undefined, { pop: true });
  };
  return (
    <Bloco>
      <T tipo="sub">{renovar ? PAGAR.renovar.titulo(S.nomePlano(plano)) : soPresente ? PAGAR.presente.nome : PAGAR.pergunta}</T>
      <T>{renovar ?? PAGAR.sobre(S.nomePlano(plano), total)}</T>
      {renovar && atual?.fim ? <DescontoDoAno plano={plano} fim={atual.fim} /> : null}
      {soPresente || renovar ? null : (
        <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
          {(['tudo', 'parte', 'presente'] as const).map((f) => <Escolha key={f} marcado={forma === f} texto={PAGAR[f].nome} onPress={() => setForma(f)} />)}
        </View>
      )}
      {forma === 'presente' || forma === 'parte' ? <ParaQuem o={forma} /> : null}
      {linhas.map((t) => <T key={t}>{t}</T>)}
      {datas.length ? <View style={{ backgroundColor: cor.solClaro, borderRadius: 14, padding: 14, gap: 6 }}>{datas.map((t, i) => <T key={t} tipo={i ? undefined : 'forte'}>{t}</T>)}</View> : null}
      {forma ? (
        <>
          <Botao texto={renovar ? PAGAR.renovar.botao(total) : F.botao(forma === 'tudo' ? total : forma === 'parte' ? parte : valor)} desligado={!config.previa} onPress={pagar} />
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
  // Do mensal para o anual, o nome diz também o ciclo: o plano pode ser o mesmo.
  const nome = (id: PlanoId, c: Ciclo) => `${S.nomePlano(id)}${ciclo === a.ciclo || (ciclo === 'mes' && t.como === 'depois') ? '' : c === 'mes' ? ' mensal' : ' anual'}`;
  const [de, para] = [nome(a.plano, a.ciclo), nome(plano, ciclo)];
  const trocar = () => {
    if (agir((x, em) => S.trocarPlano(x, eu, plano, ciclo, em))) feito(t.como === 'depois' ? '' : TROCA.feita(para));
  };
  // Descer é sempre para o mensal: o anual é uma compra nova, feita quando o atual termina.
  const linhas = t.como === 'espera' ? [TROCA.espera(dataCurta(t.em))]
    : t.como === 'depois' ? [TROCA.depois(de, para, S.precoDe(plano, 'mes'), dataCurta(t.em))]
    : [TROCA[t.como](de, para, S.reais(t.paga)), ciclo === 'mes' ? TROCA.renova(para, S.precoDe(plano, ciclo), dataCurta(t.fim)) : TROCA.vale(para, `${dataCurta(t.fim)} de ${new Date(t.fim).getFullYear()}`)];
  return (
    <Bloco>
      {linhas.map((x) => <T key={x}>{x}</T>)}
      {t.como === 'proporcional' || t.como === 'inteiro' ? <T>{TROCA.desistir[t.como]}</T> : null}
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
      <T>{DIVIDIDO.confirmar(dataCurta(P.fimSePararParte(d, agora)))}</T>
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
  const { e, eu, par, p, agora, agir, fazer } = useLoja();
  const { dividido: d, presente: x, somou } = e.casal;
  const sd = P.situacaoDividido(e, agora);
  const sx = P.situacaoPresente(e, agora);
  const nome = e.pessoas[par].apelido || 'seu par';
  const chegada = P.chegadaDoPar(e, eu, agora);
  const { fechou, fechar } = useFechados();
  const [recusando, setRecusando] = useState(false);
  const visto = (k: string) => !emPlanos && fechou(k);
  const comX = (k: string) => (emPlanos ? undefined : () => fechar(k));
  const kd = (o: string) => `d${d!.em}${o}`;
  const kx = (o: string) => `p${x!.em}${o}`;
  const fim = P.fimDoPresente(e);
  const comeco = P.abreDoPresente(e);
  // Pago nos dias grátis: antes do começo, o plano pago e a data; no dia, que ele começou.
  const minha = p.assinatura?.espera ? p.assinatura : undefined;
  const dele = e.pessoas[par].assinatura?.espera ? e.pessoas[par].assinatura : undefined;
  const pago = minha ?? dele ?? (d?.espera ? { plano: d.plano, em: d.abriu! } : undefined);
  const antes = !!pago && nosDiasGratis(e, agora);
  const fimGratis = fimDoGratis(e);
  const chavePago = `g${pago?.em}${antes ? 'a' : 'c'}`;
  const acabando = emPlanos ? null : S.anualAcabando(e, eu, agora);
  const acabou = emPlanos ? null : S.planoAcabou(e, agora);
  // Depois de um sinal de sofrimento, nada aqui fala de plano. A data é a do último dia grátis, a mesma de "Vai até".
  const gratisAte = emPlanos || semFesta(e, eu, agora) ? null : S.gratisAcabou(e, agora);
  const comAno = (em: number) => `${dataCurta(em)} de ${new Date(em).getFullYear()}`;
  return (
    <>
      {acabando && sx !== 'valendo' && !visto(`fa${acabando.fim}${acabando.qual}`) ? (
        <Aviso fundo={cor.ceuClaro} titulo={FIM.vai(S.nomePlano(S.planoDoCasal(e, agora)!.plano), comAno(acabando.fim))} fechar={comX(`fa${acabando.fim}${acabando.qual}`)}><T>{FIM.como}</T></Aviso>
      ) : null}
      {acabou && !visto(`fim${acabou.fim}`) ? (
        <Aviso fundo={cor.ceuClaro} titulo={FIM.acabou(S.nomePlano(acabou.plano), comAno(acabou.fim))} fechar={comX(`fim${acabou.fim}`)}>
          <T>{FIM.fica}</T>
          <Botao jeito="contorno" texto="Ver os planos" onPress={() => nav.navigate('Planos')} />
        </Aviso>
      ) : null}
      {gratisAte !== null && !visto(`fg${gratisAte}`) ? (
        <Aviso fundo={cor.ceuClaro} titulo={FIM.gratis(diasGratis(e), dataCurta(gratisAte - DIA))} fechar={comX(`fg${gratisAte}`)}>
          <T>{FIM.gratisFica}</T>
          <Botao jeito="contorno" texto="Ver os planos" onPress={() => nav.navigate('Planos')} />
        </Aviso>
      ) : null}
      {somou && agora - somou.em < config.assinatura.avisoDoFimDias * DIA && S.planoDoCasal(e, agora) && !visto(`mais${somou.em}`) ? (
        <Aviso fundo={cor.ceuClaro} titulo={FIM.somamos(somou.dias)} fechar={comX(`mais${somou.em}`)}><T>{FIM.somamosComo}</T></Aviso>
      ) : null}
      {pago && (antes || (!emPlanos && agora >= pago.em && inicioDoDia(agora) === inicioDoDia(pago.em))) && !visto(chavePago) ? (
        <Aviso fundo={cor.ceuClaro} titulo={antes ? PAGAR.noGratis.pago(S.nomePlano(pago.plano), fimGratis === null ? null : dataCurta(fimGratis)) : PAGAR.noGratis.comecou(S.nomePlano(pago.plano))} fechar={comX(chavePago)}>
          {antes ? <T>{PAGAR.noGratis.ateLa}</T> : null}
        </Aviso>
      ) : null}
      {d && sd === 'espera' && (d.pagou[eu] || chegada === 'conectados') && !visto(kd('e')) ? (
        <Aviso fundo={d.pagou[eu] ? cor.ceuClaro : cor.sol} titulo={d.pagou[eu] ? DIVIDIDO.esperaPar(nome, por(P.parteDe(d.plano, d.ciclo), d.ciclo)) : DIVIDIDO.espera(por(P.parteDe(d.plano, d.ciclo), d.ciclo))} fechar={comX(kd('e'))}>
          <T tipo="forte">{d.pagou[eu] ? DIVIDIDO.minhaPaga : DIVIDIDO.outraPaga(nome)}</T>
          <T>{S.nomePlano(d.plano)}, {S.precoDe(d.plano, d.ciclo)} para os dois. {DIVIDIDO.ate(dataCurta(P.prazoDasPartes(d)))}</T>
          {d.pagou[eu] ? (
            <>
              {e.casal.ativo || e.casal.conectou[par] ? null : <><T>{DIVIDIDO.noConvite}</T><Botao texto={PRESENTE.convidar} onPress={() => nav.navigate('Convite')} /></>}
              {emPlanos ? <Botao jeito="contorno" texto={DIVIDIDO.desistir} onPress={() => agir((y) => P.desistirDaParte(y, eu))} /> : null}
            </>
          ) : emPlanos ? (
            <>
              <T>{PAGAR.desistir}</T>
              <Botao jeito="contorno" texto={DIVIDIDO.pagar(por(P.parteDe(d.plano, d.ciclo), d.ciclo))} desligado={!config.previa} onPress={() => agir((y, em) => void P.pagarParte(y, eu, d.plano, d.ciclo, em))} />
              <T tipo="pequeno">{PAGAR.parte[d.ciclo]} {PAGAR.parte.regras}</T>
            </>
          ) : <Botao jeito="contorno" texto="Ver em Planos" onPress={() => nav.navigate('Planos')} />}
        </Aviso>
      ) : null}
      {d && sd === 'valendo' && !d.espera && !emPlanos && agora - d.abriu! < 7 * DIA && !visto(kd('a')) ? (
        <Aviso fundo={cor.ceuClaro} titulo={DIVIDIDO.abriu(S.nomePlano(d.plano))} fechar={comX(kd('a'))}><T>{DIVIDIDO.abriuComo}</T></Aviso>
      ) : null}
      {d && sd === 'voltou' && d.pagou[eu] && !visto(kd('v')) ? (
        <Aviso fundo={cor.ceuClaro} titulo={DIVIDIDO.voltou} fechar={comX(kd('v'))}><T>{DIVIDIDO.devolvido}</T></Aviso>
      ) : null}
      {d && sd === 'valendo' && d.ate !== undefined && !emPlanos && !visto(kd('f')) ? (
        <Aviso fundo={cor.ceuClaro} titulo={DIVIDIDO.acaba(dataCurta(d.ate))} fechar={comX(kd('f'))}><T>{DIVIDIDO.semCobranca}</T></Aviso>
      ) : null}

      {x && sx === 'enviado' ? (x.de === eu ? (visto(kx('e')) ? null : (
        <Aviso fundo={cor.ceuClaro} titulo={{ conectados: PRESENTE.comConectado(nome), conexao: PRESENTE.semParConexao(nome), confirmar: PRESENTE.semParConfirmar(e.pessoas[par].apelido || 'Uma pessoa'), convidado: PRESENTE.semParConvidou, convidar: PRESENTE.semPar }[chegada]} fechar={comX(kx('e'))}>
          <T>{chegada === 'conectados' ? PRESENTE.esperaConectado(nome[0].toUpperCase() + nome.slice(1), dataCurta(P.prazoDoPresente(x.em))) : PRESENTE.esperaSemPar(dataCurta(P.prazoDoPresente(x.em)))}</T>
          {chegada === 'conectados' ? null : <Botao texto={{ conexao: PRESENTE.conexao, confirmar: PRESENTE.confirmar, convidado: PRESENTE.verConvite, convidar: PRESENTE.convidar }[chegada]} onPress={() => nav.navigate('Convite')} />}
          {emPlanos ? <Botao jeito="texto" texto={PRESENTE.cancelar} onPress={() => agir((y, em) => P.cancelarPresente(y, eu, em))} /> : null}
        </Aviso>
      )) : chegada === 'conectados' ? (
        <Bloco fundo={cor.ceuClaro}>
          <T tipo="sub">{PRESENTE.chegou(nome[0].toUpperCase() + nome.slice(1))}</T>
          <T>{PRESENTE.oQue(S.nomePlano(x.plano), PAGAR.presente.tempo[x.ciclo])}</T>
          <T>{PRESENTE.livre(dataCurta(P.prazoDoPresente(x.em)))}</T>
          {recusando ? (
            <>
              <T tipo="forte">{PRESENTE.certeza}</T>
              <T>{PRESENTE.jaPagou(nome[0].toUpperCase() + nome.slice(1))}</T>
              <Botao texto={PRESENTE.voltar} onPress={() => setRecusando(false)} />
              <Botao jeito="contorno" texto={PRESENTE.simRecusar} onPress={() => { fazer('responderPresente', { valor: false }); setRecusando(false); }} />
            </>
          ) : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Botao jeito="contorno" style={{ flexGrow: 1 }} texto={PRESENTE.aceitar} onPress={() => fazer('responderPresente', { valor: true })} />
            <Botao jeito="contorno" style={{ flexGrow: 1 }} texto={PRESENTE.recusar} onPress={() => setRecusando(true)} />
          </View>}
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

/** Para quem convida: dar de presente ou dividir, em dois botões grandes. */
export function PlanoNoConvite() {
  const nav = useNavigation();
  const { e, agora } = useLoja();
  if (S.temPlanoPago(e, agora)) return null;
  const C = PLANO_NO_CONVITE;
  const opcoes = [
    { t: C.presente, ir: () => nav.navigate('Planos', { presente: true }), arte: <Path d="M8 20h32v20H8zM5 12h38v8H5zM24 12v28M24 12c-3-8-14-8-12-2 1 2 6 2 12 2zM24 12c3-8 14-8 12-2-1 2-6 2-12 2z" /> },
    { t: C.dividir, ir: () => nav.navigate('Planos', { forma: 'parte' }), arte: <Path d="M22 8a16 16 0 1 0 0 32zM27 8a16 16 0 0 1 0 32z" /> },
  ];
  return (
    <View style={{ backgroundColor: cor.sol, borderRadius: 24, padding: 18, gap: 12 }}>
      <T tipo="titulo">{C.titulo}</T>
      <T>{C.texto}</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {opcoes.map(({ t: [nome, como], ir, arte }) => (
          <Toque key={nome} accessibilityRole="button" accessibilityLabel={`${nome}. ${como}`} onPress={ir} style={({ pressed }) => ({ flex: 1, backgroundColor: cor.branco, borderRadius: 18, padding: 14, gap: 6, alignItems: 'center', opacity: pressed ? 0.8 : 1 })}>
            <Svg width={48} height={48} viewBox="0 0 48 48" fill={cor.ceuClaro} stroke={cor.tinta} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round">{arte}</Svg>
            <T tipo="forte" style={{ textAlign: 'center' }}>{nome}</T>
            <T tipo="pequeno" style={{ textAlign: 'center' }}>{como}</T>
          </Toque>
        ))}
      </View>
    </View>
  );
}
