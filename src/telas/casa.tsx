import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { ESPERANDO, RECUSA } from '../content/chegada';
import { ESCOLHER, FECHADO } from '../content/gratis';
import { GRUPOS, grupo, porNome } from '../content/grupos';
import * as A from '../core/acoes';
import { lerCurso } from '../core/rascunhos';
import { atualizacaoPara, cincoNovas, NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, nosDiasGratis, rodadaPronta, rotuloPara, suspenso, visaoDoGrupo } from '../core/casal';
import { conversaSobreAvisos, perguntaAberta } from '../core/momentos';
import { agendar } from '../nativo/avisos';
import { anuncioAtual } from '../core/anuncio';
import { config } from '../core/config';
import { acessoAo, faltaDoPar, iguaisNaEscolha, jaEscolheram, noGratis, planosQueAbrem, podeTrocar } from '../core/gratis';
import { planoGratis, relatorioDeDomingo } from '../core/plano';
import { temaParaRefazer } from '../core/relatorio';
import { retratoFechado, semFesta } from '../core/descobertas';
import { CHAMARIZ, DESFAZER, ESPERA, FALTA_CONFIRMAR, PRAZO, SEMANA_CONVITE, SOL_E_NUVEM, TRIO_AVISO } from '../content/textos';
import { Aviso, useFechados } from '../ui/aviso';
import { Bloco, Botao, Circulos, Nuvem, Sol, T, Tela } from '../ui/base';
import { Cadeado, Rasura, useAbre } from '../ui/fechado';
import { useDeslizar } from '../ui/deslizar';
import { useLoja } from '../ui/loja';
import { Toque } from '../ui/toque';
import { Celebracao, Descoberta, Encontro, Entra } from '../ui/prazer';
import { MeuSolENuvem } from '../ui/quadroDoSol';
import { FaixaDosDias } from './dias';
import type { Rotas } from '../ui/rotas';
import { dataCurta, diaMes, periodo, quandoFoi } from '../ui/tempo';
import { Regras } from '../ui/regras';
import { cor, LARGURA, tomPrazo } from '../ui/tema';
import { useProximo } from './escolher';
import { PodeFaltar } from './perguntas';
import { CartaoConfigurar, faltaConfigurar } from './configurar';
import { CartaoPlano } from './plano';
import { CartaoAnual } from './planos';
import { AvisosDoPlano } from './pagar';
import { CartaoUso } from './vinculo';
import { AvisoDeCombinado, CartaoPedido, pedidosParaMim } from './combinados';
import { AvisoDasBodas, temAvisoDasBodas } from './bodas';
import { UmTempo } from './juntos';
import { Historia } from './historia';
import { Relatorio } from './relatorio';
import { Voce } from './voce';
import { AvisoDaCopia } from './copia';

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
    const x = BackHandler.addEventListener('hardwareBackPress', () => { nav.setParams({ aba: 'inicio' }); return true; });
    return () => x.remove();
  }, [aba, nav]));
  // Deslizar para o lado troca de aba, na ordem em que elas aparecem embaixo.
  const [lado, setLado] = useState<'lado' | 'outroLado'>();
  const deslizar = useDeslizar((n) => {
    const nova = ABAS[ABAS.findIndex(([id]) => id === aba) + n];
    if (!nova) return;
    setLado(n > 0 ? 'lado' : 'outroLado');
    nav.setParams({ aba: nova[0] });
  });
  const tela = aba === 'inicio' ? <Inicio /> : aba === 'relatorio' ? <Relatorio /> : aba === 'historia' ? <Historia /> : <Voce />;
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
      <View {...deslizar} style={{ flex: 1, overflow: 'hidden' }}>
        {lado ? <Entra key={`${aba}${volta}`} de={lado} style={{ flex: 1 }}>{tela}</Entra> : <View key={`${aba}${volta}`} style={{ flex: 1 }}>{tela}</View>}
      </View>
      <View style={{ borderTopWidth: 1, borderTopColor: cor.linha, paddingBottom: margem.bottom }}>
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', width: '100%', maxWidth: LARGURA, alignSelf: 'center' }}>
          {ABAS.map(([id, nome]) => (
            <Toque key={id} tipo="aba" accessibilityRole="tab" accessibilityState={{ selected: aba === id }} onPress={() => { if (aba === id) setVolta(volta + 1); setLado(undefined); nav.setParams({ aba: id }); }} style={{ flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 5 }}>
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
  const { fechou, fechar } = useFechados();
  const aberta = perguntaAberta(p, agora);
  const de = aberta?.enviadoEm ?? aberta?.perto;
  if (recente ? fechou(`a${ultimo.em}`) : !de || fechou(`s${de}`)) return null;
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
  if (recente) {
    return (
      <Aviso fundo={cor.branco} titulo="Anotado" fechar={() => fechar(`a${ultimo.em}`)}>
        <T>{ultimo.valor === 'sol' ? 'O que aconteceu entre vocês que ajudou?' : 'Aconteceu alguma coisa entre vocês, ou foi só o momento?'}</T>
        <Botao jeito="contorno" texto="Escrever só para mim" onPress={() => nav.navigate('SolNuvem', { parte: 'escritos' })} />
      </Aviso>
    );
  }
  return (
    <Aviso fundo={cor.cinza} titulo="Como está entre vocês agora?" quando={SOL_E_NUVEM.perguntaDe(quandoFoi(de!, agora))} fechar={() => fechar(`s${de}`)}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {([['sol', 'Sol'], ['nuvem', 'Nuvem']] as const).map(([v, nome]) => (
          <Toque key={v} accessibilityRole="button" accessibilityLabel={nome} onPress={() => marcar(v)} style={({ pressed }) => ({ flex: 1, borderRadius: 16, padding: 14, alignItems: 'center', gap: 4, backgroundColor: v === 'sol' ? cor.solClaro : cor.ceuClaro, opacity: pressed ? 0.7 : 1 })}>
            {v === 'sol' ? <Sol /> : <Nuvem />}
            <T tipo="forte">{nome}</T>
          </Toque>
        ))}
      </View>
      <Botao jeito="texto" texto="Ver minha semana" onPress={() => nav.navigate('SolNuvem', { parte: 'semana' })} />
    </Aviso>
  );
}

/** Ordem alfabética da esquerda para a direita, linha por linha. */
function emDuasColunas<X extends { g: { nome: string } }>(l: X[]): X[][] {
  const ordem = [...l].sort((a, b) => porNome(a.g, b.g));
  return ordem.flatMap((x, i) => (i % 2 ? [] : [[x, ...ordem.slice(i + 1, i + 2)]]));
}

/** O que cada cor de fundo quer dizer, em uma linha. */
function LegendaPrazo({ recentes: n, total }: { /** Quantos dos temas com nível os dois atualizaram há poucos dias. É a mesma conta do Retrato. */ recentes: number; total: number }) {
  const c = config.temaAtualizado;
  const frase = total >= config.analise.minimoTemas ? PRAZO.recentes(n, total, c.amarelo) : '';
  return (
    <View>
      <View accessible accessibilityLabel={`A cor mostra há quantos dias o tema não é atualizado. Amarelo: mais de ${c.amarelo}. Laranja: mais de ${c.laranja}. Vermelho: mais de ${c.vermelho}. ${PRAZO.vale} ${frase}`} style={{ gap: 6, marginBottom: 4 }}>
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
        {frase ? (
          <View style={{ gap: 6 }}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: cor.linha, overflow: 'hidden' }}>
              <View style={{ height: 6, borderRadius: 3, width: `${(n / total) * 100}%`, backgroundColor: cor.tinta }} />
            </View>
            <T tipo="pequeno">{frase}</T>
          </View>
        ) : null}
      </View>
      {frase ? <Regras o="recentes" de="temas atualizados" /> : null}
    </View>
  );
}

/** Faltam temas para escolher, no grátis ou no plano que abre só parte deles. */
function EscolherNoInicio({ n }: { n: number }) {
  const nav = useNavigation();
  const { e, agora } = useLoja();
  const { plano } = useAbre();
  const iguais = iguaisNaEscolha(e, agora);
  return (
    <Bloco fundo={cor.solClaro}>
      <T tipo="sub">{ESCOLHER.titulo(n, !!plano || jaEscolheram(e, agora))}</T>
      <T>{iguais.length ? ESCOLHER.igual(iguais.map((g) => grupo(g).nome).join(' e '), plano) : ESCOLHER.como(plano)}</T>
      <Botao texto={ESCOLHER.chamada(n)} onPress={() => nav.navigate('Escolher')} />
    </Bloco>
  );
}

function Inicio() {
  const nav = useNavigation();
  const { e, eu, par, p, agora, agir } = useLoja();
  const ativo = e.casal.ativo;
  const visoes = GRUPOS.map((g) => ({ g, v: visaoDoGrupo(e, g.id, agora) }));
  const comNivel = visoes.some((x) => x.v.situacao === 'nivel');
  const passo = useProximo();
  const parou = !!passo?.parou;
  const proximo = passo?.g ? grupo(passo.g) : undefined;
  const gratis = noGratis(e, agora);
  const { abre, plano: nomeDoPlano } = useAbre();
  const fora = ativo && suspenso(e);
  const trio = A.trioAtual(e, agora);
  const { fechou, fechar } = useFechados();
  const chaveTrio = `t${trio?.em}${trio?.aceito}`;
  const nuvens = A.muitasNuvens(p);
  // Até terminar o primeiro tema, no máximo dois cartões por vez, do que é preciso fazer para o que pode esperar.
  const primeiro = !GRUPOS.some((g) => rodadaPronta(p.grupos[g.id]));
  const ganhou = !!p.semanaExtra && e.casal.conectou[eu] && !p.semanaExtra.vista && !p.gratisAntes && gratis && nosDiasGratis(e, agora);
  const fila = [A.conferirUso(e, eu, agora) && 'uso', passo?.escolher && 'escolher', proximo && 'proximo', temAvisoDasBodas(e, eu, agora) && 'bodas', ganhou && 'semana', faltaConfigurar(p) && 'configurar'].filter(Boolean);
  const cabe = (x: string) => !primeiro || fila.slice(0, 2).includes(x);
  const fimGratis = planoGratis(e, eu, agora)?.ate;
  // Os pedidos de combinado são respondidos em Combinados. Aqui fica só o aviso, e o lembrete que um marca para o outro.
  const pedidos = fora ? [] : pedidosParaMim(e, eu, agora).filter((x) => x.tipo === 'lembrete');
  const conv = e.casal.convite;
  const vencido = !!conv && agora - conv.em > config.convite.dias * 86_400_000;
  const conectados = e.casal.conectou.A && e.casal.conectou.B;
  const recebi = config.previa && !!conv && conv.de === par && !conv.usado && !vencido && !fechou(`convite${conv.codigo}`);
  const estadoConvite = conectados
    ? e.casal.confirmou[eu] ? ['Vocês estão conectados', 'Ver a conexão'] : ['Vocês estão conectados', 'Permitir os níveis do casal']
    : e.casal.conectou[eu] ? ['Vocês estão quase conectados', 'Ver a conexão']
    : e.casal.conectou[par] ? [`${e.pessoas[par].apelido || 'Alguém'} entrou pelo seu convite`, 'Confirmar que é meu par']
    : recebi ? ['Você recebeu um convite', 'Ver o convite']
    : conv?.de === eu ? [vencido ? 'O convite venceu' : ESPERANDO.titulo, vencido ? 'Ver o convite' : 'Ver como está']
    : ['O retrato do casal precisa dos dois', 'Convidar meu par'];

  const calma = semFesta(e, eu, agora);
  // Depois que um relatório é guardado, os níveis já apareceram para os dois: o retrato deixa de ser surpresa.
  const fechado = (x: (typeof visoes)[number]) => !calma && retratoFechado(p, x.g.id, x.v) && !e.casal.relatorios.some((r) => r > (x.v.em ?? 0));
  // O tema a confirmar vem antes de qualquer outro. O mais antigo primeiro.
  const duvidas = visoes.filter((x) => x.v.situacao === 'a_confirmar' || x.v.situacao === 'sem_nivel' || x.v.confirmar);
  const confirmar = parou ? undefined : duvidas.filter((x) => cincoNovas(e, eu, x.g.id, x.v) === 'fazer').sort((a, b) => (a.v.confirmar?.em ?? a.v.em ?? 0) - (b.v.confirmar?.em ?? b.v.em ?? 0))[0]?.g;
  const paraRefazer = parou || confirmar ? null : temaParaRefazer(e, eu, agora);
  // Com um tema em dúvida, nada diz que está tudo em dia.
  const refazer = paraRefazer && !paraRefazer.vale && !paraRefazer.feita && duvidas.length ? null : paraRefazer;
  const apelidos = { apelidoA: e.pessoas.A.apelido, apelidoB: e.pessoas.B.apelido };
  const [chegou, setChegou] = useState(() => ativo && !fora && !calma && !p.vistos?.chegada);

  if (chegou) return <Celebracao o="chegada" dados={apelidos} arte={<Encontro a={apelidos.apelidoA} b={apelidos.apelidoB} />} seguir={() => setChegou(false)} />;
  return (
    <Tela>
      {/* Com algum nível para mostrar, a tela começa pelos temas. Antes disso, ou com o resultado fora do ar, o quadro diz o que falta. */}
      {ativo && !fora && comNivel ? null : (
        <View style={{ backgroundColor: cor.ceuClaro, borderRadius: 28, padding: 22, gap: 12, alignItems: 'center' }}>
          {ativo ? (
            <>
              <Circulos visao={visoes[0].v} largura={260} />
              <T tipo="grande" style={{ textAlign: 'center' }}>{fora ? NAO_DISPONIVEL : rotuloPara(e, eu, visoes[0].g.id, visoes[0].v)}</T>
              <T style={{ textAlign: 'center' }}>{fora ? NAO_DISPONIVEL_EXPLICA : ESPERA}</T>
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
      )}

      {cabe('bodas') ? <AvisoDasBodas /> : null}
      {passo?.escolher ? <EscolherNoInicio n={passo.escolher} /> : null}
      <PodeFaltar />
      {cabe('configurar') ? <CartaoConfigurar /> : null}
      <CartaoMomento />
      {ganhou && cabe('semana') ? (
        <Aviso titulo={SEMANA_CONVITE.ganharam(p.semanaExtra!.dias)} fechar={() => agir((x) => void (x.pessoas[eu].semanaExtra!.vista = true))}>
          <T>{fimGratis ? SEMANA_CONVITE.ate(dataCurta(fimGratis)) : SEMANA_CONVITE.semData}</T>
        </Aviso>
      ) : null}
      {A.conferirUso(e, eu, agora) ? <CartaoUso /> : null}
      {e.casal.desfeito && !fechou(`desfeito${e.casal.cancelou ? 'c' : ''}`) ? (
        <Aviso fundo={cor.ceuClaro} titulo={DESFAZER.acabou} fechar={() => fechar(`desfeito${e.casal.cancelou ? 'c' : ''}`)}>{e.casal.cancelou ? <T>{DESFAZER.cancelada}</T> : null}</Aviso>
      ) : null}
      {e.casal.recusado?.quem === eu && !fechou(`recusa${e.casal.recusado.em}`) ? (
        <Aviso fundo={cor.ceuClaro} titulo={RECUSA.saida} fechar={() => fechar(`recusa${e.casal.recusado!.em}`)}><T>{RECUSA.saidaComo} {RECUSA.saidaEngano}</T></Aviso>
      ) : null}
      <CartaoAnual />
      <AvisoDaCopia />
      <AvisosDoPlano />

      {!trio || fechou(chaveTrio) ? null : !trio.aceito && trio.convidou === par ? (
        <Aviso titulo={TRIO_AVISO.convite(e.pessoas[par].apelido, grupo(trio.grupo).nome)} quando={TRIO_AVISO.chegou(quandoFoi(trio.em, agora))} fechar={() => fechar(chaveTrio)}>
          <T>{TRIO_AVISO.como(quandoFoi(trio.em + config.trio.conviteHoras * 3_600_000, agora))}</T>
          <Botao texto="Ver o convite" onPress={() => nav.navigate('Trio')} />
        </Aviso>
      ) : trio.aceito ? (
        <Aviso titulo={TRIO_AVISO.andamento(grupo(trio.grupo).nome)} quando={TRIO_AVISO.comecou(quandoFoi(trio.em, agora))} fechar={() => fechar(chaveTrio)}>
          <Botao texto="Continuar a conversa" onPress={() => nav.navigate('Trio')} />
        </Aviso>
      ) : null}

      <AvisoDeCombinado />
      {pedidos.map((x) => (
        <CartaoPedido key={x.id} id={x.id} />
      ))}
      {!ativo && (conv?.de === eu || e.casal.conectou[eu]) ? (
        <Descoberta o="espera">
          <Botao jeito="contorno" texto="Responder só para mim" onPress={() => nav.navigate('SolNuvem', { parte: 'escritos' })} />
        </Descoberta>
      ) : null}

      <CartaoPlano />
      {confirmar ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">{FALTA_CONFIRMAR.noInicio(confirmar.nome)}</T>
          <T>{FALTA_CONFIRMAR.noInicioComo}</T>
          <Botao texto={lerCurso(p, confirmar.id) ? 'Continuar de onde parei' : FALTA_CONFIRMAR.botao} leitura={`${FALTA_CONFIRMAR.botao}: ${confirmar.nome}`} onPress={() => nav.navigate('Separada', { g: confirmar.id, direto: !lerCurso(p, confirmar.id) })} />
        </Bloco>
      ) : proximo ? (
        <Bloco>
          <T tipo="sub">{parou ? 'Continue de onde parou' : GRUPOS.some((g) => rodadaPronta(p.grupos[g.id])) ? 'Próximo tema sugerido' : 'Comece por aqui'}</T>
          <T>{proximo.nome}, 10 perguntas</T>
          <Botao jeito="contorno" texto={parou ? 'Continuar' : 'Responder'} onPress={passo!.ir} />
        </Bloco>
      ) : null}

      <SobreAvisos />
      {nuvens && !fechou(`n${nuvens.de}`) ? (
        <Aviso fundo={cor.ceuClaro} titulo={SOL_E_NUVEM.nuvens(nuvens.n)} quando={diaMes(nuvens.de) === diaMes(nuvens.ate) ? diaMes(nuvens.de) : periodo(nuvens.de, nuvens.ate)} fechar={() => fechar(`n${nuvens.de}`)}>
          <T>{SOL_E_NUVEM.escrever}</T>
          <Botao jeito="contorno" texto="Escrever" onPress={() => nav.navigate('SolNuvem', { parte: 'escritos' })} />
          <Botao jeito="texto" sigiloso texto="Ver contatos" onPress={() => nav.navigate('Contatos')} />
        </Aviso>
      ) : null}

      <FaixaDosDias convida={!primeiro} />
      <MeuSolENuvem />
      {refazer && (refazer.dias > config.temaAtualizado.vermelho || !proximo) ? <Chamariz x={refazer} /> : null}
      <View style={{ gap: 8 }}>
        <T tipo="titulo" style={{ marginTop: 12, marginBottom: 4 }}>Os 15 temas</T>
        {abre ? <T tipo="pequeno">{nomeDoPlano ? ESCOLHER.noPlano(passo?.escolher ?? 0, abre.total, nomeDoPlano, config.assinatura.planos.filter((x) => x.temas > abre.total).map((x) => x.nome), faltaDoPar(e, eu, agora)) : ESCOLHER.noInicio(passo?.escolher ?? 0, abre.total)}</T> : null}
        {podeTrocar(e, eu, agora) ? <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto={ESCOLHER.mudar} onPress={() => nav.navigate('Escolher')} /> : null}
        {visoes.some((x) => !fechado(x) && atualizacaoPara(e, eu, x.g.id, x.v, agora)?.tom) ? <LegendaPrazo recentes={visoes.filter((x) => x.v.situacao === 'nivel' && !x.v.valeAtualizar).length} total={visoes.filter((x) => x.v.situacao === 'nivel').length} /> : null}
        {emDuasColunas(visoes).map((par) => (
          <View key={par[0].g.id} style={{ flexDirection: 'row', gap: 8 }}>
            {par.map(({ g, v }) => {
              const acesso = acessoAo(e, eu, g.id, agora);
              if (acesso === 'plano') {
                const onde = FECHADO.abre(planosQueAbrem(e, g.id, agora).map((x) => x.nome));
                return (
                  <Toque key={g.id} tipo="link" accessibilityRole="button" accessibilityLabel={`${g.nome}. Fechado. ${onde}`} onPress={() => nav.navigate('Grupo', { g: g.id })} style={({ pressed }) => ({ flex: 1, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, padding: 10, gap: 6, justifyContent: 'space-between', backgroundColor: pressed ? cor.ceuClaro : cor.cinza })}>
                    <Rasura />
                    <T tipo="forte" style={{ fontSize: 15, lineHeight: 19, color: cor.texto2 }}>{g.nome}</T>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Cadeado />
                      <T tipo="pequeno" style={{ flex: 1, fontSize: 13, lineHeight: 16 }}>{onde}</T>
                    </View>
                  </Toque>
                );
              }
              const novo = fechado({ g, v });
              const prazo = novo ? undefined : atualizacaoPara(e, eu, g.id, v, agora);
              const tom = prazo?.tom && tomPrazo[prazo.tom];
              const detalhe = [acesso === 'ver' ? FECHADO.soVer : acesso === 'escolher' ? ESCOLHER.livre : acesso === 'par' ? ESCOLHER.doPar(faltaDoPar(e, eu, agora)) : novo ? 'Retrato novo' : ativo && !fora ? rotuloPara(e, eu, g.id, v) : rodadaPronta(p.grupos[g.id]) ? 'Você já respondeu' : 'Para começar', !novo && v.confirmar && 'falta confirmar', !novo && v.podeMudar && 'ainda pode mudar', g.opcional && 'opcional'].filter(Boolean).join(', ');
              return (
                <Toque
                  key={g.id}
                  tipo="link"
                  accessibilityRole="button"
                  onPress={() => nav.navigate('Grupo', { g: g.id })}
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

      <UmTempo />
      <Anuncio />
    </Tela>
  );
}

/** Uma faixa baixa, em cima dos 15 temas, que chama para eles pelo que pode ter mudado. Com tudo em dia, vira uma linha só. */
function Chamariz({ x }: { x: NonNullable<ReturnType<typeof temaParaRefazer>> }) {
  const nav = useNavigation();
  const { e, agora } = useLoja();
  if (x.feita) return <T tipo="pequeno" style={{ marginTop: 12 }}>{CHAMARIZ.feita(x.nome)}</T>;
  if (!x.vale) return <T tipo="pequeno" style={{ marginTop: 12 }}>{CHAMARIZ.emDia(x.nome, dataCurta(x.em))}</T>;
  const branco = { color: cor.branco };
  const v = visaoDoGrupo(e, x.grupo, agora);
  return (
    <Entra de="lado" ms={500}>
      <Toque tipo="link" accessibilityRole="button" accessibilityHint="Abre as 10 perguntas do tema" onPress={() => nav.navigate('Perguntas', { g: x.grupo })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: cor.tinta, borderRadius: 20, paddingVertical: 12, paddingHorizontal: 16, marginTop: 12, opacity: pressed ? 0.8 : 1 })}>
        {v.situacao === 'nivel' ? <Circulos visao={v} largura={52} /> : null}
        <View style={{ flex: 1 }}>
          <T tipo="forte" style={branco}>{CHAMARIZ.titulo(x.nome)}</T>
          <T tipo="pequeno" style={branco}>{CHAMARIZ.texto(x.dias, e.casal.ativo && !suspenso(e))}</T>
        </View>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: cor.sol, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={18} height={18} viewBox="0 0 18 18">
            <Path d="M7 4l5 5-5 5" stroke={cor.tinta} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </View>
      </Toque>
    </Entra>
  );
}

/** Depois de notificações sem resposta, o app pergunta. Ele nunca reduz sozinho. */
function SobreAvisos() {
  const { p, eu, agora, agir } = useLoja();
  const caso = conversaSobreAvisos(p, agora);
  const { fechou, fechar } = useFechados();
  // O X não muda nada: a pausa continua, e a quantidade por dia também.
  const pausa = `pa${p.avisos.conferido ?? 0}`;
  if (!caso || (caso === 'continuar' && fechou(pausa))) return null;
  const menos = config.avisos.minimoPorDia;
  const responder = (campo: Partial<typeof p.avisos>) => {
    const novo = agir((x, em) => {
      Object.assign(x.pessoas[eu].avisos, { conferido: em, ...(caso === 'menos' ? { perguntouMenos: em } : {}), ...campo });
      A.atualizarAgenda(x, eu, em);
      return x;
    });
    agendar(novo, eu).catch(() => {});
  };
  return (
    <Aviso fundo={cor.ceuClaro} titulo={caso === 'menos' ? 'Quer receber menos notificações?' : 'As notificações estão em pausa. Quer continuar?'} fechar={() => (caso === 'menos' ? responder({}) : fechar(pausa))}>
      <T>{caso === 'menos' ? `Hoje são até ${p.avisos.porDia} por dia.` : 'Paramos de enviar porque as últimas ficaram sem resposta, e tudo bem.'}</T>
      <Botao jeito="contorno" texto={caso === 'menos' ? `Receber ${menos} por dia` : `Continuar com ${p.avisos.porDia} por dia`} onPress={() => responder(caso === 'menos' ? { porDia: menos } : {})} />
      <Botao jeito="contorno" texto={caso === 'menos' ? `Manter ${p.avisos.porDia}` : 'Desligar as notificações'} onPress={() => responder(caso === 'menos' ? {} : { ligados: false })} />
    </Aviso>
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
