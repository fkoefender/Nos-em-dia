import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { GRUPOS, grupo, porNome, temaEmPoucasPalavras } from '../content/grupos';
import * as A from '../core/acoes';
import { atualizacaoPara, NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, rodadaAberta, rodadaPronta, rotuloPara, suspenso, visaoDoGrupo } from '../core/casal';
import { conversaSobreAvisos, perguntaAberta } from '../core/momentos';
import { agendar } from '../nativo/avisos';
import { anuncioAtual } from '../core/anuncio';
import { config } from '../core/config';
import { NOME_PASSO, relatorioDeDomingo } from '../core/plano';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import { temaParaRefazer } from '../core/relatorio';
import { DIA } from '../core/seguranca';
import { combinados, retratoFechado, seloNovo, semFesta } from '../core/descobertas';
import { ABRIR_TEMA, CHAMARIZ, ESPERA, PRAZO, SEMANA_CONVITE } from '../content/textos';
import { Bloco, Botao, Campo, Circulos, Linha, Nuvem, Sol, T, Tela } from '../ui/base';
import { MeuHorario, OpcoesDeLembrar, SEM_LEMBRAR, useGuardarLembrar } from '../ui/lembrar';
import { useLoja } from '../ui/loja';
import { Toque } from '../ui/toque';
import { Celebracao, Descoberta, Encontro, Entra } from '../ui/prazer';
import { useRascunho } from '../ui/rascunho';
import type { Rotas } from '../ui/rotas';
import { dataCurta, diaHora } from '../ui/tempo';
import { cor, LARGURA, tomPrazo } from '../ui/tema';
import { PodeFaltar } from './perguntas';
import { CartaoConfigurar } from './configurar';
import { CartaoPlano } from './plano';
import { CartaoAnual } from './planos';
import { CartaoUso } from './vinculo';
import { UmTempo } from './juntos';
import { Historia } from './historia';
import { Relatorio } from './relatorio';
import { Voce } from './voce';

const ABAS = [
  ['inicio', 'Início'],
  ['relatorio', 'Retrato'],
  ['historia', 'História'],
  ['voce', 'Você'],
] as const;

export function Casa() {
  const nav = useNavigation();
  const aba = useRoute<RouteProp<Rotas, 'Casa'>>().params?.aba ?? 'inicio';
  const margem = useSafeAreaInsets();
  const { e, agora, fazer } = useLoja();
  /** Conta os toques na aba já aberta: cada um leva de volta ao começo dela. */
  const [volta, setVolta] = useState(0);
  // O voltar do Android leva de qualquer aba ao Início, e só dali sai do app.
  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android' || aba === 'inicio') return;
    const x = BackHandler.addEventListener('hardwareBackPress', () => { nav.setParams({ aba: 'inicio', sol: undefined } as never); return true; });
    return () => x.remove();
  }, [aba, nav]));
  const domingo = relatorioDeDomingo(e, agora);
  const tentou = useRef(0);
  // Uma tentativa por domingo: se o servidor discordar, a tela não insiste.
  useEffect(() => {
    if (!domingo || tentou.current === domingo) return;
    tentou.current = domingo;
    fazer('relatorioDeDomingo', { em: domingo });
  }, [domingo, fazer]);
  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      {/* A um toque de qualquer aba, sem precisar responder nada antes. */}
      <View style={{ width: '100%', maxWidth: LARGURA, alignSelf: 'center', alignItems: 'flex-end', paddingHorizontal: 12 }}>
        <Toque sigiloso accessibilityRole="button" onPress={() => nav.navigate('Contatos')} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}>
          <T tipo="forte" style={{ fontSize: 15 }}>Ajuda</T>
        </Toque>
      </View>
      <View style={{ flex: 1 }} key={`${aba}${volta}`}>{aba === 'inicio' ? <Inicio /> : aba === 'relatorio' ? <Relatorio /> : aba === 'historia' ? <Historia /> : <Voce />}</View>
      <View style={{ borderTopWidth: 1, borderTopColor: cor.linha, paddingBottom: margem.bottom }}>
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', width: '100%', maxWidth: LARGURA, alignSelf: 'center' }}>
          {ABAS.map(([id, nome]) => (
            <Toque key={id} tipo="aba" accessibilityRole="tab" accessibilityState={{ selected: aba === id }} onPress={() => { if (aba === id) setVolta(volta + 1); nav.setParams({ aba: id, sol: undefined } as never); }} style={{ flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 5 }}>
              <View style={{ width: 28, height: 4, borderRadius: 2, backgroundColor: aba === id ? cor.coral : 'transparent' }} />
              <T tipo={aba === id ? 'forte' : 'pequeno'} style={{ fontSize: 14, lineHeight: 18 }}>{nome}</T>
            </Toque>
          ))}
        </View>
      </View>
    </View>
  );
}

/** Sol e nuvem só aparecem perto dos horários que a pessoa escolheu, e por um minuto depois da resposta. */
function CartaoMomento() {
  const { p, eu, agora, agir } = useLoja();
  const nav = useNavigation();
  const ultimo = p.momentos.at(-1);
  const recente = ultimo && agora - ultimo.em < 60_000 && ultimo.valor !== 'sem_resposta';
  const aberta = perguntaAberta(p, agora);
  if (!recente && !aberta) return null;
  const marcar = (v: 'sol' | 'nuvem') => {
    const enviadoEm = aberta?.enviadoEm;
    const novo = agir((x, em) => {
      if (enviadoEm === undefined) A.marcarMomento(x, eu, v, 'app', em);
      else A.responderAviso(x, eu, enviadoEm, v, em);
      A.atualizarAgenda(x, eu, em);
      return x;
    });
    agendar(novo, eu).catch(() => {});
  };
  return (
    <Bloco>
      {recente ? (
        <>
          <T tipo="sub">Anotado</T>
          <T>{ultimo.valor === 'sol' ? 'O que aconteceu entre vocês que ajudou?' : 'Aconteceu alguma coisa entre vocês, ou foi só o momento?'}</T>
          <Botao jeito="contorno" texto="Escrever só para mim" onPress={() => nav.navigate('Casa', { aba: 'relatorio', sol: 'escritos' })} />
        </>
      ) : (
        <>
          <T tipo="sub">Como está entre vocês agora?</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {([['sol', 'Sol'], ['nuvem', 'Nuvem']] as const).map(([v, nome]) => (
              <Toque key={v} accessibilityRole="button" accessibilityLabel={nome} onPress={() => marcar(v)} style={({ pressed }) => ({ flex: 1, borderRadius: 16, padding: 14, alignItems: 'center', gap: 4, backgroundColor: v === 'sol' ? cor.solClaro : cor.ceuClaro, opacity: pressed ? 0.7 : 1 })}>
                {v === 'sol' ? <Sol /> : <Nuvem />}
                <T tipo="forte">{nome}</T>
              </Toque>
            ))}
          </View>
          <Botao jeito="texto" texto="Ver minha semana" onPress={() => nav.navigate('Casa', { aba: 'relatorio', sol: 'semana' })} />
        </>
      )}
    </Bloco>
  );
}

/** Ordem alfabética da esquerda para a direita, linha por linha. */
function emDuasColunas<X extends { g: { nome: string } }>(l: X[]): X[][] {
  const ordem = [...l].sort((a, b) => porNome(a.g, b.g));
  return ordem.flatMap((x, i) => (i % 2 ? [] : [[x, ...ordem.slice(i + 1, i + 2)]]));
}

/** O que cada cor de fundo quer dizer, em uma linha. */
function LegendaPrazo() {
  const c = config.temaAtualizado;
  return (
    <View accessible accessibilityLabel={`A cor mostra há quantos dias o tema não é atualizado. Amarelo, mais de ${c.amarelo}. Laranja, mais de ${c.laranja}. Vermelho, mais de ${c.vermelho}. ${PRAZO.vale}`} style={{ gap: 6, marginBottom: 4 }}>
      <T tipo="pequeno">{PRAZO.legenda}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 }}>
        {(['amarelo', 'laranja', 'vermelho'] as const).map((t) => (
          <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 16, height: 16, borderRadius: 5, borderWidth: 1, borderColor: tomPrazo[t][1], backgroundColor: tomPrazo[t][0] }} />
            <T tipo="pequeno" style={{ color: cor.tinta }}>mais de {c[t]}</T>
          </View>
        ))}
      </View>
      <T tipo="pequeno">{PRAZO.vale}</T>
    </View>
  );
}

function Inicio() {
  const nav = useNavigation();
  const { e, eu, par, p, agora, agir, fazer } = useLoja();
  const [ver, setVer] = useState<number | null>(null);
  const ativo = e.casal.ativo;
  const visoes = GRUPOS.map((g) => ({ g, v: visaoDoGrupo(e, g.id, agora) }));
  const comNivel = visoes.filter((x) => x.v.situacao === 'nivel').sort((a, b) => b.v.em! - a.v.em!);
  const parou = GRUPOS.find((g) => rodadaAberta(p.grupos[g.id]));
  const proximo = parou ?? GRUPOS.find((g) => !rodadaPronta(p.grupos[g.id]) && A.temaLiberado(e, g.id));
  const fora = ativo && suspenso(e);
  const destaque = visoes.find((x) => x.g.id === ver) ?? comNivel[0] ?? visoes[0];
  const trio = A.trioAtual(e, agora);
  const pedidos = fora ? [] : A.pedidosAbertos(e, agora).filter((x) => (x.situacao === 'enviado' ? x.de === par : x.de === eu));
  const conv = e.casal.convite;
  const vencido = !!conv && agora - conv.em > config.convite.dias * 86_400_000;
  const conectados = e.casal.conectou.A && e.casal.conectou.B;
  const recebi = config.previa && !!conv && conv.de === par && !conv.usado && !vencido;
  const estadoConvite = conectados
    ? e.casal.confirmou[eu] ? ['Vocês estão conectados', 'Ver a conexão'] : ['Vocês estão conectados', 'Permitir os níveis do casal']
    : e.casal.conectou[eu] ? ['Vocês estão quase conectados', 'Ver a conexão']
    : e.casal.conectou[par] ? [`${e.pessoas[par].apelido || 'Alguém'} entrou pelo seu convite`, 'Confirmar que é meu par']
    : recebi ? ['Você recebeu um convite', 'Ver o convite']
    : conv?.de === eu ? [vencido ? 'O convite venceu' : 'Convite enviado', 'Ver o convite']
    : ['O retrato do casal precisa dos dois', 'Convidar meu par'];

  const calma = semFesta(e, eu, agora);
  // Depois que um relatório é guardado, os níveis já apareceram para os dois: o retrato deixa de ser surpresa.
  const fechado = (x: (typeof visoes)[number]) => !calma && retratoFechado(p, x.g.id, x.v) && !e.casal.relatorios.some((r) => r > (x.v.em ?? 0));
  const minha = rodadaPronta(p.grupos[destaque.g.id]);
  const dentro = fechado(destaque) ? 'novo'
    : destaque.v.situacao === 'nivel' ? (destaque.v.nivel === 'alinhados' ? 'alinhados' : 'nivel')
    : destaque.v.situacao === 'a_confirmar' ? 'duvida'
    : minha && !minha.pulada ? 'respondeu'
    : A.temaLiberado(e, destaque.g.id) ? 'responder' : 'fechado';
  const refazer = parou ? null : temaParaRefazer(e, eu, agora);
  const apelidos = { apelidoA: e.pessoas.A.apelido, apelidoB: e.pessoas.B.apelido };
  const selo = fora || calma || !ativo ? undefined : seloNovo(e, eu);
  const obrigado = fora || !ativo ? undefined : combinados(e).find((x) => x.de === par && x.obrigado && !x.obrigado.visto);
  const [chegou, setChegou] = useState(() => ativo && !fora && !calma && !p.vistos?.chegada);

  if (chegou) return <Celebracao o="chegada" dados={apelidos} arte={<Encontro a={apelidos.apelidoA} b={apelidos.apelidoB} />} seguir={() => setChegou(false)} />;
  return (
    <Tela>
      <View style={{ backgroundColor: cor.ceuClaro, borderRadius: 28, padding: 22, gap: 12, alignItems: 'center' }}>
        {ativo ? (
          <>
            <Circulos visao={fechado(destaque) ? { situacao: 'comecar' } : destaque.v} largura={260} />
            <T tipo="grande" style={{ textAlign: 'center' }}>{fora ? NAO_DISPONIVEL : fechado(destaque) ? 'Retrato novo' : rotuloPara(e, eu, destaque.g.id, destaque.v)}</T>
            {fora || !comNivel.length ? <T style={{ textAlign: 'center' }}>{fora ? NAO_DISPONIVEL_EXPLICA : ESPERA}</T> : (
              <>
                <T tipo="forte" style={{ textAlign: 'center' }}>{destaque.g.nome}{destaque.v.em ? `, em ${dataCurta(destaque.v.em)}` : ''}</T>
                <T style={{ textAlign: 'center' }}>{temaEmPoucasPalavras(destaque.g)} {ABRIR_TEMA[dentro]}</T>
                <Botao texto={`Abrir ${destaque.g.nome}`} onPress={() => nav.navigate('Grupo', { g: destaque.g.id })} />
              </>
            )}
          </>
        ) : (
          <>
            <Circulos visao={{ situacao: 'comecar' }} largura={220} />
            <T tipo="titulo" style={{ textAlign: 'center' }}>{estadoConvite[0]}</T>
            <T style={{ textAlign: 'center' }}>Enquanto isso, as perguntas, seu resumo e sua história já funcionam só para você.</T>
            <Botao texto={estadoConvite[1]} onPress={() => nav.navigate(recebi ? 'Conectar' : 'Convite')} />
          </>
        )}
      </View>

      <PodeFaltar />
      <CartaoConfigurar />
      <CartaoMomento />
      {p.semanaExtra && !p.semanaExtra.vista ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">{SEMANA_CONVITE.ganharam(p.semanaExtra.dias)}</T>
          <Botao jeito="contorno" texto="Fechar" onPress={() => agir((x) => void (x.pessoas[eu].semanaExtra!.vista = true))} />
        </Bloco>
      ) : null}
      {A.conferirUso(e, eu, agora) ? <CartaoUso /> : null}
      <CartaoAnual />

      {trio && !trio.aceito && trio.convidou === par ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">{e.pessoas[par].apelido} convidou você para conversar a três</T>
          <T>Tema: {grupo(trio.grupo).nome}. O convite vale 24 horas, e você pode dizer não.</T>
          <Botao texto="Ver o convite" onPress={() => nav.navigate('Trio')} />
        </Bloco>
      ) : trio?.aceito ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">Conversa a três em andamento</T>
          <Botao texto="Continuar" onPress={() => nav.navigate('Trio')} />
        </Bloco>
      ) : null}

      {selo ? (
        <Descoberta key={selo.id} o="combinado" dados={{ ...apelidos, combinado: selo.proposta ?? selo.texto }}>
          {(frase) => (
            <>
              {frase.includes(selo.proposta ?? selo.texto) ? null : <T>{selo.proposta ?? selo.texto}</T>}
              <View style={{ alignSelf: 'flex-start', borderWidth: 2, borderColor: cor.coral, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6, transform: [{ rotate: '-3deg' }] }}>
                <T tipo="forte">{apelidos.apelidoA} + {apelidos.apelidoB}</T>
              </View>
              <MeuHorario id={selo.id} />
              <Botao jeito="contorno" texto="Fechar" onPress={() => agir((x) => void (x.pessoas[eu].selos ??= []).push(selo.id))} />
            </>
          )}
        </Descoberta>
      ) : null}
      {obrigado ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="pequeno">{e.pessoas[par].apelido}, sobre “{obrigado.proposta ?? obrigado.texto}”</T>
          <T tipo="sub">{obrigado.obrigado!.texto}</T>
          <Botao jeito="contorno" texto="Fechar" onPress={() => fazer('viObrigado', { id: obrigado.id })} />
        </Bloco>
      ) : null}
      {!ativo && (conv?.de === eu || e.casal.conectou[eu]) ? (
        <Descoberta o="espera">
          <Botao jeito="contorno" texto="Responder só para mim" onPress={() => nav.navigate('Casa', { aba: 'relatorio', sol: 'escritos' })} />
        </Descoberta>
      ) : null}

      <CartaoPlano />
      {p.proximo && (p.proximo.quando ? agora < p.proximo.quando + DIA : agora - (p.proximo.em ?? 0) < 7 * DIA) && (p.proximo.passo !== 'tema' || proximo) ? (
        <Bloco>
          <T tipo="pequeno">Próximo passo que você escolheu</T>
          <T tipo="sub">{NOME_PASSO[p.proximo.passo]}</T>
          {p.proximo.quando ? <T tipo="pequeno">Separado para {diaHora(p.proximo.quando)}</T> : null}
          <Botao jeito="contorno" texto="Mudar" onPress={() => nav.navigate('Proximo')} />
        </Bloco>
      ) : null}

      {proximo ? (
        <Bloco>
          <T tipo="sub">{parou ? 'Continue de onde parou' : rodadaPronta(p.grupos[1]) ? 'Próximo tema sugerido' : 'Comece por aqui'}</T>
          <T>{proximo.nome}, 10 perguntas</T>
          <Botao jeito="contorno" texto={parou ? 'Continuar' : 'Responder'} onPress={() => nav.navigate('Perguntas', { g: proximo.id })} />
        </Bloco>
      ) : null}

      <SobreAvisos />
      {A.muitasNuvens(p) ? (
        <Bloco fundo={cor.ceuClaro}>
          <T tipo="sub">A nuvem apareceu algumas vezes</T>
          <T>Quer escrever, só para você, o que gostaria que fosse diferente entre vocês?</T>
          <Botao jeito="contorno" texto="Escrever" onPress={() => nav.navigate('Casa', { aba: 'relatorio', sol: 'escritos' })} />
          <Botao jeito="texto" sigiloso texto="Ver contatos" onPress={() => nav.navigate('Contatos')} />
        </Bloco>
      ) : null}

      {pedidos.map((x) => (
        <CartaoPedido key={x.id} id={x.id} />
      ))}

      <UmTempo />
      <Anuncio />
      {refazer && (refazer.dias > config.temaAtualizado.vermelho || !proximo) ? <Chamariz x={refazer} /> : null}
      <View style={{ gap: 8 }}>
        <T tipo="titulo" style={{ marginTop: 12, marginBottom: 4 }}>Os 15 temas</T>
        {visoes.some((x) => !fechado(x) && atualizacaoPara(e, eu, x.g.id, x.v, agora)?.tom) ? <LegendaPrazo /> : null}
        {emDuasColunas(visoes).map((par) => (
          <View key={par[0].g.id} style={{ flexDirection: 'row', gap: 8 }}>
            {par.map(({ g, v }) => {
              const novo = fechado({ g, v });
              const prazo = novo ? undefined : atualizacaoPara(e, eu, g.id, v, agora);
              const tom = prazo?.tom && tomPrazo[prazo.tom];
              const detalhe = [novo ? 'Retrato novo' : ativo ? rotuloPara(e, eu, g.id, v) : rodadaPronta(p.grupos[g.id]) ? 'Você já respondeu' : 'Para começar', !novo && v.podeMudar && 'ainda pode mudar', g.opcional && 'opcional'].filter(Boolean).join(', ');
              return (
                <Toque
                  key={g.id}
                  tipo="link"
                  accessibilityRole="button"
                  onPress={() => {
                    setVer(g.id);
                    nav.navigate('Grupo', { g: g.id });
                  }}
                  style={({ pressed }) => ({ flex: 1, borderWidth: 1, borderColor: tom ? tom[1] : cor.linha, borderRadius: 16, padding: 10, gap: 6, justifyContent: 'space-between', backgroundColor: pressed ? cor.ceuClaro : tom ? tom[0] : cor.branco })}
                >
                  <T tipo="forte" style={{ fontSize: 15, lineHeight: 19 }}>{g.nome}</T>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Circulos visao={novo ? { situacao: 'comecar' } : v} largura={42} />
                    <T tipo="pequeno" style={{ flex: 1, fontSize: 13, lineHeight: 16 }}>{detalhe}</T>
                  </View>
                  {prazo ? <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 16, color: cor.tinta }}>{prazo.texto.replace(/há (\d+) dias/, 'há\u00a0$1\u00a0dias')}</T> : null}
                </Toque>
              );
            })}
            {par.length < 2 ? <View style={{ flex: 1, padding: 11 }} /> : null}
          </View>
        ))}
      </View>
    </Tela>
  );
}

/** Uma faixa baixa, em cima dos 15 temas, que chama para eles pelo que pode ter mudado. Com tudo em dia, vira uma linha só. */
function Chamariz({ x }: { x: NonNullable<ReturnType<typeof temaParaRefazer>> }) {
  const nav = useNavigation();
  const { e, agora } = useLoja();
  if (!x.vale) return <T tipo="pequeno" style={{ marginTop: 12 }}>{CHAMARIZ.emDia(x.nome, dataCurta(x.em))}</T>;
  const branco = { color: cor.branco };
  const v = visaoDoGrupo(e, x.grupo, agora);
  return (
    <Entra de="lado" ms={500}>
      <Toque tipo="link" accessibilityRole="button" accessibilityHint="Abre as 10 perguntas do tema" onPress={() => nav.navigate('Perguntas', { g: x.grupo })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: cor.tinta, borderRadius: 20, paddingVertical: 12, paddingHorizontal: 16, marginTop: 12, opacity: pressed ? 0.8 : 1 })}>
        {v.situacao === 'nivel' ? <Circulos visao={v} largura={52} /> : null}
        <View style={{ flex: 1 }}>
          <T tipo="forte" style={branco}>{CHAMARIZ.titulo(x.nome)}</T>
          <T tipo="pequeno" style={branco}>{CHAMARIZ.texto(e.casal.ativo && !suspenso(e))}</T>
        </View>
        <Svg width={18} height={18} viewBox="0 0 18 18">
          <Path d="M7 4l5 5-5 5" stroke={cor.branco} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Toque>
    </Entra>
  );
}

/** Depois de notificações sem resposta, o app pergunta. Ele nunca reduz sozinho. */
function SobreAvisos() {
  const { p, eu, agir, fazer } = useLoja();
  const caso = conversaSobreAvisos(p);
  if (!caso) return null;
  const menos = config.avisos.minimoPorDia;
  const responder = (campo: Partial<typeof p.avisos>) => {
    const novo = agir((x, em) => {
      Object.assign(x.pessoas[eu].avisos, { conferido: em, ...campo });
      A.atualizarAgenda(x, eu, em);
      return x;
    });
    agendar(novo, eu).catch(() => {});
  };
  return (
    <Bloco fundo={cor.ceuClaro}>
      <T tipo="sub">{caso === 'menos' ? 'Quer receber menos notificações?' : 'As notificações estão em pausa. Quer continuar?'}</T>
      <T>{caso === 'menos' ? `Hoje são até ${p.avisos.porDia} por dia.` : 'Paramos de enviar porque as últimas ficaram sem resposta, e tudo bem.'}</T>
      <Botao jeito="contorno" texto={caso === 'menos' ? `Receber ${menos} por dia` : `Continuar com ${p.avisos.porDia} por dia`} onPress={() => responder(caso === 'menos' ? { porDia: menos } : {})} />
      <Botao jeito="contorno" texto={caso === 'menos' ? `Manter ${p.avisos.porDia}` : 'Desligar as notificações'} onPress={() => responder(caso === 'menos' ? {} : { ligados: false })} />
    </Bloco>
  );
}

function Anuncio() {
  const { e } = useLoja();
  const a = anuncioAtual(!!e.casal.assinante);
  if (!a) return null;
  return (
    <Bloco>
      <T tipo="pequeno">Publicidade de {a.empresa}</T>
      <T>{a.texto}</T>
      <Botao jeito="contorno" texto="Abrir o site" onPress={() => Linking.openURL(a.link).catch(() => {})} />
    </Bloco>
  );
}

function CartaoPedido({ id }: { id: string }) {
  const { e, eu, p, agir, fazer } = useLoja();
  const [outra, setOutra] = useState<string | null>(() => lerRascunho<string>(p, `proposta-${id}`) ?? null);
  useRascunho<string>(outra?.trim() ? outra : null, (v) => agir((y, em) => guardarRascunho(y, eu, `proposta-${id}`, v, em)));
  const [lembrar, setLembrar] = useState(SEM_LEMBRAR);
  const guardarLembrar = useGuardarLembrar();
  const x = e.casal.pedidos.find((y) => y.id === id)!;
  const nome = e.pessoas[eu === 'A' ? 'B' : 'A'].apelido;
  const r = (v: 'aceito' | 'recusado' | 'outra_proposta', t?: string) => {
    fazer('responderPedido', { id, r: v, proposta: t });
    if (v !== 'recusado' && x.tipo === 'tarefa' && (lembrar.avisar || lembrar.calendario)) void guardarLembrar(id, lembrar, v === 'aceito');
  };
  return (
    <Bloco>
      <T tipo="pequeno">{x.situacao === 'enviado' ? (x.tipo === 'lembrete' ? `Algo importante para ${nome}` : `${nome} pediu`) : `${nome} propôs outra coisa`}</T>
      <T tipo="sub">{x.proposta ?? x.texto}</T>
      {x.quando ? <T tipo="pequeno">{diaHora(x.quando)}</T> : null}
      {outra === null ? (
        <>
          {x.tipo === 'tarefa' ? <OpcoesDeLembrar v={lembrar} mudar={setLembrar} /> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Botao style={{ flex: 1 }} texto={x.tipo === 'lembrete' ? 'Quero estar presente' : 'Aceitar'} onPress={() => r('aceito')} />
            <Botao style={{ flex: 1 }} jeito="contorno" texto={x.tipo === 'lembrete' ? 'Agora não' : 'Recusar'} onPress={() => r('recusado')} />
          </View>
          {x.situacao === 'enviado' ? <Botao jeito="texto" texto="Propor outra coisa" onPress={() => setOutra('')} /> : null}
        </>
      ) : (
        <>
          <Campo rotulo="Sua proposta" valor={outra} mudar={setOutra} linhas={2} />
          {x.tipo === 'tarefa' ? <OpcoesDeLembrar v={lembrar} mudar={setLembrar} espera={nome} /> : null}
          <Botao texto="Enviar proposta" desligado={!outra.trim()} onPress={() => { r('outra_proposta', outra); setOutra(null); }} />
        </>
      )}
    </Bloco>
  );
}
