import { useState } from 'react';
import { Linking, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GRUPOS, grupo } from '../content/grupos';
import * as A from '../core/acoes';
import { diasGratis, NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, rodadaAberta, rodadaPronta, rotuloPara, suspenso, visaoDoGrupo } from '../core/casal';
import { conversaSobreAvisos } from '../core/momentos';
import { agendar } from '../nativo/avisos';
import { anuncioAtual } from '../core/anuncio';
import { config } from '../core/config';
import { precisaAssinar } from '../core/assinatura';
import { limiteDeUso, podeRelatorio, saldo } from '../core/conversas';
import { montarRelatorio } from '../core/relatorio';
import { NOME_PASSO, guardarRelatorio, planoGratis } from '../core/plano';
import { agradecer, combinados, contar, lembrancas, retratoFechado, seloNovo, semFesta } from '../core/descobertas';
import { ATIVAR, ESPERA, SEMANA_CONVITE } from '../content/textos';
import { DESCOBERTAS } from '../content/descobertas';
import type { Desejo } from '../core/tipos';
import { Bloco, Botao, Campo, Circulos, Escolha, Linha, Nuvem, Sol, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { Toque } from '../ui/toque';
import { Celebracao, Descoberta, Encontro } from '../ui/prazer';
import type { Rotas } from '../ui/rotas';
import { dataCurta, diaHora, mesDe } from '../ui/tempo';
import { cor, LARGURA } from '../ui/tema';
import { CartaoPlano } from './plano';
import { CartaoAnual } from './planos';
import { CartaoUso } from './vinculo';
import { Voce } from './voce';

const ABAS = [
  ['inicio', 'Início'],
  ['relatorio', 'Relatório'],
  ['historia', 'História'],
  ['voce', 'Você'],
] as const;

export function Casa() {
  const nav = useNavigation();
  const aba = useRoute<RouteProp<Rotas, 'Casa'>>().params?.aba ?? 'inicio';
  const margem = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <View style={{ flex: 1 }} key={aba}>{aba === 'inicio' ? <Inicio /> : aba === 'relatorio' ? <Relatorio /> : aba === 'historia' ? <Historia /> : <Voce />}</View>
      <View style={{ borderTopWidth: 1, borderTopColor: cor.linha, paddingBottom: margem.bottom }}>
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', width: '100%', maxWidth: LARGURA, alignSelf: 'center' }}>
          {ABAS.map(([id, nome]) => (
            <Toque key={id} tipo="aba" accessibilityRole="tab" accessibilityState={{ selected: aba === id }} onPress={() => nav.setParams({ aba: id } as never)} style={{ flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 5 }}>
              <View style={{ width: 28, height: 4, borderRadius: 2, backgroundColor: aba === id ? cor.coral : 'transparent' }} />
              <T tipo={aba === id ? 'forte' : 'pequeno'} style={{ fontSize: 14, lineHeight: 18 }}>{nome}</T>
            </Toque>
          ))}
        </View>
      </View>
    </View>
  );
}

function CartaoMomento() {
  const { p, eu, agora, agir, fazer } = useLoja();
  const nav = useNavigation();
  const ultimo = p.momentos.at(-1);
  const recente = ultimo && agora - ultimo.em < 60_000 && ultimo.valor !== 'sem_resposta';
  if (!p.permissoes.momentos) {
    return (
      <Bloco>
        <T tipo="sub">{ATIVAR.titulo}</T>
        <T>Um toque por vez, o app conhece melhor os seus momentos.</T>
        <Botao jeito="contorno" texto="Saber mais" onPress={() => nav.navigate('Ativar')} />
      </Bloco>
    );
  }
  const marcar = (v: 'sol' | 'nuvem') => agir((x, em) => A.marcarMomento(x, eu, v, 'app', em));
  return (
    <Bloco>
      {recente ? (
        <>
          <T tipo="sub">Anotado</T>
          <T>{ultimo.valor === 'sol' ? 'O que ajudou você a se sentir assim?' : 'Aconteceu alguma coisa, ou foi uma sensação do dia?'}</T>
          <Botao jeito="contorno" texto="Escrever só para mim" onPress={() => nav.navigate('Momentos')} />
        </>
      ) : (
        <>
          <T tipo="sub">Como está agora?</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {([['sol', 'Sol'], ['nuvem', 'Nuvem']] as const).map(([v, nome]) => (
              <Toque key={v} accessibilityRole="button" accessibilityLabel={nome} onPress={() => marcar(v)} style={({ pressed }) => ({ flex: 1, borderRadius: 16, padding: 14, alignItems: 'center', gap: 4, backgroundColor: v === 'sol' ? cor.solClaro : cor.ceuClaro, opacity: pressed ? 0.7 : 1 })}>
                {v === 'sol' ? <Sol /> : <Nuvem />}
                <T tipo="forte">{nome}</T>
              </Toque>
            ))}
          </View>
          <Botao jeito="texto" texto="Ver minha semana" onPress={() => nav.navigate('Momentos')} />
        </>
      )}
    </Bloco>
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
  const fechado = (x: (typeof visoes)[number]) => !calma && retratoFechado(p, x.g.id, x.v);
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
            <T style={{ textAlign: 'center' }}>{fora ? NAO_DISPONIVEL_EXPLICA : comNivel.length ? `${destaque.g.nome}, em ${dataCurta(destaque.v.em ?? agora)}` : ESPERA}</T>
            {!fora && comNivel.length ? <Botao texto={`Abrir ${destaque.g.nome}`} onPress={() => nav.navigate('Grupo', { g: destaque.g.id })} /> : null}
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

      {p.semanaExtra && !p.semanaExtra.vista ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">{SEMANA_CONVITE.ganharam(p.semanaExtra.dias)}</T>
          <Botao jeito="contorno" texto="Fechar" onPress={() => agir((x) => void (x.pessoas[eu].semanaExtra!.vista = true))} />
        </Bloco>
      ) : null}
      {A.conferirUso(e, eu, agora) ? <CartaoUso /> : null}
      <CartaoAnual />

      {p.checagemPendente || (!p.checagens.length && rodadaPronta(p.grupos[1])) ? (
        <Bloco>
          <T tipo="sub">Um momento privado</T>
          <T>Há cinco perguntas só suas para responder. Seu par não vê.</T>
          <Botao texto="Abrir" onPress={() => nav.navigate('Checagem', {})} />
        </Bloco>
      ) : null}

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
          <T>{selo.proposta ?? selo.texto}</T>
          <View style={{ alignSelf: 'flex-start', borderWidth: 2, borderColor: cor.coral, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6, transform: [{ rotate: '-3deg' }] }}>
            <T tipo="forte">{apelidos.apelidoA} + {apelidos.apelidoB}</T>
          </View>
          <Botao jeito="contorno" texto="Guardar" onPress={() => agir((x) => void (x.pessoas[eu].selos ??= []).push(selo.id))} />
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
          <Botao jeito="contorno" texto="Responder só para mim" onPress={() => nav.navigate('Momentos')} />
        </Descoberta>
      ) : null}

      <CartaoPlano />
      {p.proximo ? (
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
      <CartaoMomento />
      {A.muitasNuvens(p) ? (
        <Bloco fundo={cor.ceuClaro}>
          <T tipo="sub">Foram várias nuvens seguidas</T>
          <T>Quer escrever um pouco sobre isso, só para você? Se estiver pesado demais, os contatos de ajuda também estão aqui.</T>
          <Botao jeito="contorno" texto="Escrever" onPress={() => nav.navigate('Momentos')} />
          <Botao jeito="texto" texto="Ver contatos" onPress={() => nav.navigate('Contatos')} />
        </Bloco>
      ) : null}

      {pedidos.map((x) => (
        <CartaoPedido key={x.id} id={x.id} />
      ))}

      <Anuncio />
      <View>
        <T tipo="titulo" style={{ marginTop: 12, marginBottom: 4 }}>Os 15 temas</T>
        {visoes.map(({ g, v }) => {
          const novo = fechado({ g, v });
          return (
          <Linha
            key={g.id}
            esquerda={<Circulos visao={novo ? { situacao: 'comecar' } : v} largura={58} />}
            titulo={g.nome}
            detalhe={[novo ? 'Retrato novo' : ativo ? rotuloPara(e, eu, g.id, v) : rodadaPronta(p.grupos[g.id]) ? 'Você já respondeu' : 'Para começar', !novo && v.podeMudar && 'ainda pode mudar', v.valeAtualizar && 'vale atualizar', g.opcional && 'opcional'].filter(Boolean).join(', ')}
            onPress={() => {
              setVer(g.id);
              nav.navigate('Grupo', { g: g.id });
            }}
          />
          );
        })}
      </View>
    </Tela>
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
  const { e, eu, agir, fazer } = useLoja();
  const [outra, setOutra] = useState<string | null>(null);
  const x = e.casal.pedidos.find((y) => y.id === id)!;
  const nome = e.pessoas[eu === 'A' ? 'B' : 'A'].apelido;
  const r = (v: 'aceito' | 'recusado' | 'outra_proposta', t?: string) => fazer('responderPedido', { id, r: v, proposta: t });
  return (
    <Bloco>
      <T tipo="pequeno">{x.situacao === 'enviado' ? (x.tipo === 'lembrete' ? `Algo importante para ${nome}` : `${nome} pediu`) : `${nome} propôs outra coisa`}</T>
      <T tipo="sub">{x.proposta ?? x.texto}</T>
      {x.quando ? <T tipo="pequeno">{diaHora(x.quando)}</T> : null}
      {outra === null ? (
        <>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Botao style={{ flex: 1 }} texto={x.tipo === 'lembrete' ? 'Quero estar presente' : 'Aceitar'} onPress={() => r('aceito')} />
            <Botao style={{ flex: 1 }} jeito="contorno" texto={x.tipo === 'lembrete' ? 'Agora não' : 'Recusar'} onPress={() => r('recusado')} />
          </View>
          {x.situacao === 'enviado' ? <Botao jeito="texto" texto="Propor outra coisa" onPress={() => setOutra('')} /> : null}
        </>
      ) : (
        <>
          <Campo rotulo="Sua proposta" valor={outra} mudar={setOutra} linhas={2} />
          <Botao texto="Enviar proposta" desligado={!outra.trim()} onPress={() => { r('outra_proposta', outra); setOutra(null); }} />
        </>
      )}
    </Bloco>
  );
}

function Relatorio() {
  const nav = useNavigation();
  const { e, eu, par, agora, agir, fazer } = useLoja();
  const r = montarRelatorio(e, agora);
  const minhaVez = (id: string) => e.casal.pedidos.find((x) => x.id === id)!;
  if (!r || !r.niveis.length) {
    const fora = e.casal.ativo && suspenso(e);
    return (
      <Tela>
        <Circulos visao={{ situacao: 'comecar' }} largura={220} />
        <T tipo="titulo">{fora ? NAO_DISPONIVEL : 'O relatório chega com o primeiro nível'}</T>
        <T>{fora ? NAO_DISPONIVEL_EXPLICA : 'Ele junta como estão os temas, o que vocês combinaram e uma pergunta para conversarem. O primeiro é grátis.'}</T>
        <Botao jeito="contorno" texto="Ver minha história" onPress={() => nav.setParams({ aba: 'historia' } as never)} />
      </Tela>
    );
  }
  if (precisaAssinar(e, agora)) {
    return (
      <Tela>
        <T tipo="grande">O que mudou desde o primeiro relatório</T>
        {r.niveis.map((n) => (
          <View key={n.grupo}>
            <T tipo="forte">{n.nome}</T>
            <T>{n.frase[0].toUpperCase() + n.frase.slice(1)}</T>
          </View>
        ))}
        {e.casal.ofertaAdiada ? (
          <Botao jeito="contorno" texto="Gerar outro relatório" onPress={() => nav.navigate('Planos')} />
        ) : (
          <Bloco fundo={cor.solClaro}>
            <T tipo="sub">Querem continuar com os relatórios e as conversas?</T>
            <T>Os primeiros {diasGratis(e)} dias foram grátis. Nada é cobrado sem você escolher assinar.</T>
            <Botao texto="Ver os planos" onPress={() => nav.navigate('Planos')} />
            <Botao jeito="contorno" texto="Agora não" onPress={() => fazer('adiarOferta')} />
          </Bloco>
        )}
        <T tipo="pequeno">O que já foi salvo continua visível, com ou sem assinatura.</T>
      </Tela>
    );
  }
  const Secao = ({ t }: { t: string }) => <T tipo="sub" style={{ marginTop: 10 }}>{t}</T>;
  return (
    <Tela>
      <T tipo="grande">Relatório do casal</T>
      <T>{dataCurta(agora - 6 * 86_400_000)} a {dataCurta(agora)}, com os últimos dados que vocês salvaram.</T>
      <Descoberta
        o="relatorio"
        dados={{
          combinados: contar(r.tarefas.length, 'combinado', 'combinados'),
          temaNovo: r.niveis.find((n) => n.nivel && n.em && agora - n.em < 7 * 86_400_000)?.nome,
          frase: r.importantes.at(-1)?.texto,
        }}
      />
      {r.andouBem.length ? <Secao t="O que andou bem" /> : null}
      {r.andouBem.map((t) => (
        <T key={t}>{t}.</T>
      ))}
      <Secao t="Como estamos" />
      {r.niveis.map((n) => (
        <Toque key={n.grupo} accessibilityRole="button" onPress={() => nav.navigate('Grupo', { g: n.grupo })} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Circulos visao={visaoDoGrupo(e, n.grupo, agora)} largura={76} />
          <View style={{ flex: 1 }}>
            <T tipo="forte">{n.nome}</T>
            <T tipo="pequeno">{n.frase[0].toUpperCase() + n.frase.slice(1)}{n.em ? `, dados de ${dataCurta(n.em)}` : ''}{n.valeAtualizar ? '. Vale atualizar' : ''}</T>
          </View>
        </Toque>
      ))}
      <Secao t="Combinados" />
      {r.tarefas.length ? null : <T>Nenhum pedido aceito ainda. Os combinados nascem de um pedido de vocês.</T>}
      {r.tarefas.map((t) => {
        const x = minhaVez(t.id);
        const minha = x.de === par;
        return (
          <Bloco key={t.id}>
            <T tipo="forte">{t.texto}</T>
            <T tipo="pequeno">{minha ? `Pedido de ${t.de}, com você` : `Seu pedido, com ${e.pessoas[par].apelido}`}</T>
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
            <Botao jeito="texto" texto="Marcar um momento para mim" onPress={() => nav.navigate('Lembretes', { texto: t.texto })} />
            <Apagar tipo="combinado" id={t.id} nome={t.texto} />
          </Bloco>
        );
      })}
      <Secao t="Importante para nós" />
      {r.importantes.length ? null : <T>Só entra aqui o que cada um liberou com Pode levar.</T>}
      {r.importantes.map((f) => (
        <T key={f.id}>“{f.texto}” ({f.de})</T>
      ))}
      <Bloco fundo={cor.sol} style={{ marginTop: 10 }}>
        <T tipo="forte">Próximo passo</T>
        <T tipo="titulo">{r.proximoPasso}</T>
      </Bloco>
      <GuardarRelatorio />
      <T tipo="pequeno">
        {e.casal.relatorios.length ? `Guardados: ${e.casal.relatorios.slice(-4).map(dataCurta).join(', ')}. ` : ''}{planoGratis(e, eu, agora) ? 'O próximo relatório da semana chega 7 dias depois do primeiro.' : 'Um relatório novo chega aos domingos, às 18h.'}
      </T>
    </Tela>
  );
}

function GuardarRelatorio() {
  const nav = useNavigation();
  const { e, eu, p, agora, fazer } = useLoja();
  const vez = podeRelatorio(e, agora);
  const guardar = (credito: boolean) => { fazer('relatorio', { credito }); nav.navigate('Proximo'); };
  if (vez.pode) return <Botao texto="Guardar relatório de hoje" onPress={() => guardar(false)} />;
  if (vez.motivo === 'plano') return <Botao jeito="contorno" texto="Ver os planos" onPress={() => nav.navigate('Planos')} />;
  const temCredito = !semFesta(e, eu, agora) && saldo(p) > 0 && !limiteDeUso(p, agora);
  return (
    <Bloco fundo={cor.ceuClaro}>
      <T tipo="sub">O próximo relatório para guardar abre em {dataCurta(vez.quando)}</T>
      <T>Ele já faz parte do plano. Os números acima continuam se atualizando.</T>
      {temCredito ? <Botao jeito="contorno" texto="Usar 1 crédito agora" onPress={() => guardar(true)} /> : null}
    </Bloco>
  );
}

function Apagar({ tipo, id, nome }: { tipo: Parameters<typeof A.apagarItem>[2]; id: string; nome: string }) {
  const { eu, agir, fazer } = useLoja();
  const [certeza, setCerteza] = useState(false);
  if (!certeza) return <Botao jeito="texto" texto="Apagar" leitura={`Apagar ${nome}`} onPress={() => setCerteza(true)} />;
  return (
    <Bloco fundo={cor.solClaro}>
      <T>{tipo === 'combinado' ? 'Este combinado e o agradecimento somem do app para vocês dois. Não dá para desfazer.' : tipo === 'guardado' ? 'Este trecho some do app. Não dá para desfazer.' : 'Some do app, também do que aparece para o seu par. Não dá para desfazer.'}</T>
      <Botao texto="Apagar agora" onPress={() => (tipo === 'combinado' || tipo === 'frase' ? fazer('apagarDoCasal', { tipo, id }) : agir((x) => A.apagarItem(x, eu, tipo, id)))} />
      <Botao jeito="texto" texto="Voltar" onPress={() => setCerteza(false)} />
    </Bloco>
  );
}

function Agradecer({ id }: { id: string }) {
  const { eu, agir, fazer } = useLoja();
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

function Lembranca() {
  const { eu, p, agora, agir, fazer } = useLoja();
  const [g] = useState(() => {
    const l = lembrancas(p, agora);
    return l[Math.floor(Math.random() * l.length)];
  });
  const [fechou, setFechou] = useState(false);
  if (!g || fechou) return null;
  const dias = Math.floor((agora - g.em) / 86_400_000);
  const tempo = dias < 60 ? `${dias} dias` : `${Math.floor(dias / 30)} meses`;
  return (
    <Descoberta o="lembranca" dados={{ data: dataCurta(g.em), mes: mesDe(g.em), tempo, frase: g.texto }}>
      <T>“{g.texto}” ({dataCurta(g.em)})</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Botao style={{ flex: 1 }} jeito="contorno" texto="Manter" onPress={() => setFechou(true)} />
        <Botao style={{ flex: 1 }} jeito="contorno" texto="Esconder" onPress={() => { agir((x) => void (x.pessoas[eu].guardados.find((y) => y.id === g.id)!.escondido = true)); setFechou(true); }} />
      </View>
      <T tipo="pequeno">Ao esconder, ela não volta mais por conta própria. O texto continua em Pensamentos guardados.</T>
    </Descoberta>
  );
}

const SITUACAO: Record<Desejo['situacao'], string> = { aberto: 'Em aberto', caminho: 'A caminho', realizado: 'Realizado', mudou: 'Mudou' };

function Historia() {
  const { e, eu, p, agir, fazer, agora } = useLoja();
  const nav = useNavigation();
  const [lado, setLado] = useState<'minha' | 'nossa'>('minha');
  const [texto, setTexto] = useState('');
  const fora = !e.casal.ativo || suspenso(e);
  const feitos = GRUPOS.filter((g) => rodadaPronta(p.grupos[g.id]));
  const frases = e.casal.frases.filter((f) => f.de === eu);
  const doCasal = (['A', 'B'] as const).flatMap((q) => e.pessoas[q].desejos.filter((d) => d.doCasal).map((d) => ({ ...d, de: e.pessoas[q].apelido })));
  return (
    <Tela>
      <T tipo="grande">História da relação</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {(['minha', 'nossa'] as const).map((x) => (
          <View key={x} style={{ flex: 1 }}>
            <Escolha marcado={lado === x} texto={x === 'minha' ? 'Só minha' : 'Nossa'} onPress={() => setLado(x)} />
          </View>
        ))}
      </View>
      {lado === 'minha' ? (
        <>
          <Lembranca />
          <T tipo="sub">Sonhos e desejos</T>
          {p.desejos.map((d) => (
            <Bloco key={d.id}>
              <T tipo="forte">{d.texto}</T>
              <T tipo="pequeno">Escrito em {dataCurta(d.em)}. E hoje?</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {(Object.keys(SITUACAO) as Desejo['situacao'][]).map((s) => (
                  <Toque key={s} accessibilityRole="radio" aria-checked={d.situacao === s} onPress={() => agir((x) => void (x.pessoas[eu].desejos.find((y) => y.id === d.id)!.situacao = s))} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, borderColor: d.situacao === s ? cor.tinta : cor.linha, backgroundColor: d.situacao === s ? cor.solClaro : cor.branco }}>
                    <T tipo="forte" style={{ fontSize: 15 }}>{SITUACAO[s]}</T>
                  </Toque>
                ))}
              </View>
              {e.casal.ativo ? <Escolha quadrado marcado={d.doCasal} texto="Mostrar também em Nossa história" onPress={() => agir((x) => { const y = x.pessoas[eu].desejos.find((z) => z.id === d.id)!; y.doCasal = !y.doCasal; })} /> : null}
              <Apagar tipo="sonho" id={d.id} nome={d.texto} />
            </Bloco>
          ))}
          <Campo rotulo="Novo sonho ou desejo" valor={texto} mudar={setTexto} dica="Um sonho ou desejo de hoje" linhas={2} />
          <Botao jeito="contorno" texto="Guardar sonho" desligado={!texto.trim()} onPress={() => {
            agir((x, em) => void x.pessoas[eu].desejos.push({ id: String(em), texto: A.limparTexto(x, eu, texto), em, situacao: 'aberto', doCasal: false }));
            setTexto('');
          }} />
          <T tipo="sub" style={{ marginTop: 10 }}>Pensamentos guardados</T>
          {p.guardados.length ? p.guardados.map((g) => (
            <Bloco key={g.id}>
              <T>“{g.texto}” ({dataCurta(g.em)})</T>
              <Apagar tipo="guardado" id={g.id} nome={g.texto} />
            </Bloco>
          )) : <T>Nas conversas, toque em Guardar para manter um trecho aqui.</T>}
          {frases.length ? <T tipo="sub" style={{ marginTop: 10 }}>Frases que você levou para o casal</T> : null}
          {frases.map((f) => (
            <Bloco key={f.id}>
              <T>“{f.texto}”</T>
              <Apagar tipo="frase" id={f.id} nome={f.texto} />
            </Bloco>
          ))}
          <T tipo="sub" style={{ marginTop: 10 }}>Suas respostas por tema</T>
          {feitos.length ? null : <T>Elas aparecem aqui depois do primeiro grupo.</T>}
          <View>
            {feitos.map((g) => (
              <Linha key={g.id} titulo={g.nome} detalhe={`${p.grupos[g.id].rodadas.filter((r) => r.fim).length}ª rodada, ${dataCurta(rodadaPronta(p.grupos[g.id])!.fim!)}`} onPress={() => nav.navigate('Respostas', { g: g.id })} />
            ))}
          </View>
        </>
      ) : fora ? (
        <>
          <T tipo="titulo">{e.casal.ativo ? NAO_DISPONIVEL : 'Começa com o vínculo do casal'}</T>
          {e.casal.ativo ? <T>{NAO_DISPONIVEL_EXPLICA}</T> : null}
        </>
      ) : (
        <>
          <T tipo="sub">Como cada tema mudou</T>
          {GRUPOS.map((g) => ({ g, h: e.casal.historico.filter((x) => x.grupo === g.id) }))
            .filter((x) => x.h.length && visaoDoGrupo(e, x.g.id, agora).situacao === 'nivel')
            .map(({ g, h }) => (
              <View key={g.id} style={{ gap: 6 }}>
                <T tipo="forte">{g.nome}</T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
                  {h.slice(-4).map((x, i) => (
                    <View key={i}>
                      <Circulos visao={{ situacao: 'nivel', nivel: x.nivel }} largura={76} />
                      <T tipo="pequeno">{dataCurta(x.em)}</T>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          <T tipo="sub" style={{ marginTop: 10 }}>Sonhos que vocês dividiram</T>
          {doCasal.length ? doCasal.map((d) => <T key={d.id}>{d.texto} ({d.de}). {SITUACAO[d.situacao]}.</T>) : <T>Cada um escolhe o que mostrar aqui.</T>}
          <T tipo="sub" style={{ marginTop: 10 }}>Combinados que vocês criaram</T>
          {combinados(e).map((x) => (
            <Bloco key={x.id}>
              <T>{x.proposta ?? x.texto}, {dataCurta(x.em)}</T>
              <Apagar tipo="combinado" id={x.id} nome={x.proposta ?? x.texto} />
            </Bloco>
          ))}
        </>
      )}
    </Tela>
  );
}
