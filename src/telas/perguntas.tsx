import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { StackActions, useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { DADOS } from '../content/dados';
import { ESCOLHER } from '../content/gratis';
import { grupo, GRUPOS, RETOMADA } from '../content/grupos';
import { REGRA_DO_NIVEL, MESMA_RESPOSTA, AJUDA_DE_NOVO, AJUDA_LIMITE, AJUDA_NO_FIM, AJUDA_VOLTA, CHECAGEM, CHECAGEM_PROTEGE, COBRANCA, CONTATOS, CONTESTAR, CVV, ESPERA, PAUSA, PERMISSAO_CHECAGEM, PODE_FALTAR } from '../content/textos';
import * as A from '../core/acoes';
import { NAO_DISPONIVEL, recusouTudo, rodadaAberta, rodadaPronta, suspenso, visaoDoGrupo } from '../core/casal';
import { acessoAo, faltaDoPar, noGratis } from '../core/gratis';
import { DIA, emRisco } from '../core/seguranca';
import { config } from '../core/config';
import type { Resposta } from '../core/tipos';
import { Bloco, Botao, Campo, Escolha, Linha, T, Tela } from '../ui/base';
import { TemaFechado } from '../ui/fechado';
import { Exemplo } from '../ui/exemplo';
import { useLoja } from '../ui/loja';
import { Desenho, Entra, useDescoberta } from '../ui/prazer';
import { FimDoTema } from '../ui/recompensa';
import { Toque, marcarSigilosa, telaComecou, zerarRelogio } from '../ui/toque';
import type { Rotas } from '../ui/rotas';
import { dataComAno } from '../ui/tempo';
import { cor } from '../ui/tema';

export function Perguntas() {
  const nav = useNavigation();
  const { g, semPlano } = useRoute<RouteProp<Rotas, 'Perguntas'>>().params;
  const { e, eu, p, agora, agir } = useLoja();
  const acesso = semPlano ? 'aberto' : acessoAo(e, eu, g, agora);
  const G = grupo(g);
  const aberta = rodadaAberta(p.grupos[g]);
  const primeira = Math.max(0, G.perguntas.findIndex((q) => !aberta?.respostas[q.id]));
  const [i, setI] = useState(primeira);
  const [comecou, setComecou] = useState(!G.opcional || !!aberta);
  const [travado, setTravado] = useState(false);
  const inicio = useRef(Date.now());
  useEffect(() => {
    inicio.current = Date.now();
    zerarRelogio();
  }, [i, comecou]);

  useFocusEffect(useCallback(() => {
    if (comecou) telaComecou('Perguntas');
  }, [comecou]));

  // Todo tema tem uma pergunta sem registro. Se fossem só os três com pergunta de segurança, a contagem diria quais são.
  const sigilosa = !comecou || (G.perguntas.some((q) => q.seguranca) ? G.perguntas[i].seguranca : i === 4);
  useEffect(() => {
    marcarSigilosa(sigilosa);
    return () => marcarSigilosa(false);
  }, [sigilosa]);

  const terminar = (pulada: boolean) => {
    agir((x, agora) => A.concluirRodada(x, eu, g, agora, pulada));
    if (pulada) nav.navigate('Casa');
    else nav.navigate('Resumo', { g });
  };

  if (acesso !== 'aberto') {
    return (
      <Tela voltar titulo={G.nome}>
        <T>{G.sobre}</T>
        {acesso === 'par' ? <T>{ESCOLHER.doParComo(faltaDoPar(e, eu))}</T> : acesso === 'escolher' ? <Botao texto={ESCOLHER.este} onPress={() => nav.dispatch(StackActions.replace('Escolher', { g }))} /> : <TemaFechado g={g} jaTem={acesso === 'ver'} />}
      </Tela>
    );
  }
  if (!comecou) {
    return (
      <Tela voltar titulo={G.nome} rodape={<><Botao texto="Responder" onPress={() => setComecou(true)} /><Botao jeito="contorno" texto="Pular este tema" onPress={() => terminar(true)} /></>}>
        <T tipo="titulo">Este tema é opcional</T>
        <T>{G.sobre}</T>
        <T>São 10 perguntas. Você pode pular sem dizer o motivo, e o app não avisa seu par.</T>
      </Tela>
    );
  }

  const q = G.perguntas[i];
  const rodada = Math.max(0, (p.grupos[g]?.rodadas.length ?? 0) - (aberta ? 1 : 0));
  const ordem = A.ordemDasCenas(eu, q.id, rodada);
  const dada = aberta?.respostas[q.id];

  const responder = (r: Pick<Resposta, 'cena' | 'tipo' | 'posicao'>) => {
    if (travado) return;
    setTravado(true);
    agir((x, agora) => A.responder(x, eu, g, q.id, { ...r, ms: Date.now() - inicio.current }, agora));
    setTimeout(() => {
      setTravado(false);
      if (i < G.perguntas.length - 1) setI(i + 1);
      else terminar(false);
    }, 260);
  };

  return (
    <Tela voltar={() => (i > 0 ? setI(i - 1) : nav.navigate('Casa'))} titulo={G.nome}>
      {i === 0 && !G.opcional ? <T>{G.sobre}</T> : null}
      {i === 0 && rodada > 0 ? <T tipo="pequeno">{MESMA_RESPOSTA}</T> : null}
      {i === 5 ? <Metade /> : null}
      <Entra key={q.id} de="lado" style={{ gap: 16 }}>
      <View style={{ gap: 6, marginTop: 8 }}>
        <T tipo="titulo">{q.tela}</T>
        <T tipo="pequeno">{i < 6 ? '10 perguntas.' : i < 9 ? `Faltam ${10 - i}.` : 'Última pergunta.'} {noGratis(e, agora) ? ESCOLHER.emUmaLinha : 'São 15 temas, um por vez.'}</T>
      </View>
      <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
        {ordem.map((c, pos) => (
          <Escolha key={`${q.id}-${c}`} marcado={dada?.cena === c} texto={q.cenas[c]} onPress={() => responder({ cena: c, tipo: 'cena', posicao: pos })} />
        ))}
      </View>
      </Entra>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 4 }}>
        <Botao jeito="texto" texto="Não sei ou não se aplica" onPress={() => responder({ cena: null, tipo: 'nao_sei', posicao: -1 })} />
        <Botao jeito="texto" texto="Prefiro não responder" onPress={() => responder({ cena: null, tipo: 'prefiro_nao', posicao: -1 })} />
      </View>
      {/* Fica fora da pergunta sem registro: ao lado de uma pergunta de segurança, um exemplo leve não cabe. */}
      {sigilosa ? null : <Exemplo vez={i} />}
      <T tipo="pequeno" style={{ textAlign: 'center', color: cor.tinta }}>{ESPERA}</T>
      <T tipo="pequeno" style={{ textAlign: 'center' }}>
        {p.logada ? 'Responda no seu ritmo. Suas respostas ficam salvas, e você continua de onde parou.' : 'Responda no seu ritmo. Suas respostas ficam neste aparelho até você entrar.'}
      </T>
      <Botao jeito="contorno" texto="Parar por hoje" onPress={() => nav.navigate('Casa')} />
    </Tela>
  );
}

function Metade() {
  const texto = useDescoberta('metade');
  return texto ? (
    <Entra de="dentro" style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <Desenho feitas={5} />
      <T tipo="forte" style={{ flex: 1 }}>{texto}</T>
    </Entra>
  ) : null;
}

export function ListaContatos() {
  return (
    <View style={{ gap: 10 }}>
      <T tipo="pequeno">{AJUDA_LIMITE}</T>
      {config.previa && Platform.OS === 'web' ? <T tipo="pequeno">Na prévia, tocar no número pode não abrir a ligação. No celular, abre.</T> : null}
      {CONTATOS.map((c) => (
        <Toque sigiloso key={c.numero} accessibilityRole="link" accessibilityLabel={`Ligar para ${c.servico}, ${c.numero}`} onPress={() => Linking.openURL(`tel:${c.numero}`).catch(() => {})}>
          <Bloco style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <T tipo="titulo" style={{ width: 58 }}>{c.numero}</T>
            <View style={{ flex: 1 }}>
              <T tipo="forte">{c.nome}</T>
              <T tipo="pequeno">{[c.servico, c.detalhe].filter(Boolean).join('. ')}</T>
            </View>
          </Bloco>
        </Toque>
      ))}
    </View>
  );
}

/** Igual para os dois, enquanto nenhum resultado apareceu: ninguém descobre quem falta nem por quê. */
export function PodeFaltar() {
  const nav = useNavigation();
  const { e, p, agora } = useLoja();
  // Antes de terminar um tema, o que falta é responder. E o aviso espera um dia, para não aparecer logo depois das perguntas.
  const fim = Math.min(...GRUPOS.map((g) => rodadaPronta(p.grupos[g.id])?.fim ?? Infinity));
  if (!Number.isFinite(fim) || (p.checagens.length > 0 && agora - fim < DIA)) return null;
  if (!e.casal.ativo || suspenso(e) || GRUPOS.some((g) => visaoDoGrupo(e, g.id, agora).situacao !== 'comecar')) return null;
  return (
    <Bloco>
      <T>{PODE_FALTAR}</T>
      {/* Quem ainda deve as de segurança vai direto a elas. Quem já respondeu não tem o que fazer na Ajuda. */}
      {p.checagens.length ? null : <Botao sigiloso jeito="contorno" texto="Abrir as perguntas de segurança" onPress={() => nav.navigate('Checagem')} />}
    </Bloco>
  );
}

/** O pedido sai daqui mesmo, sem escrever para ninguém. O e-mail vale só para esta resposta. */
function PedirCopia() {
  const { eu, p, agir, sinc } = useLoja();
  const [contato, setContato] = useState('');
  const C = DADOS.copia;
  const vale = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contato.trim());
  const pedir = () => { agir((x, em) => void (x.pessoas[eu].copia = { em, contato: contato.trim() })); sinc.pedirCopia(contato.trim()); };
  return (
    <Bloco>
      {p.copia ? (
        <>
          <T tipo="forte">{C.pedido(dataComAno(p.copia.em), dataComAno(p.copia.em + config.copiaDias * 86_400_000), p.copia.contato)}</T>
          <Botao jeito="texto" sigiloso texto={C.cancelar} onPress={() => { agir((x) => void delete x.pessoas[eu].copia); sinc.pedirCopia(null); }} />
        </>
      ) : (
        <>
          <T>{C.como(config.copiaDias)}</T>
          <Campo rotulo={C.campo} valor={contato} mudar={setContato} dica={C.dica} linhas={1} maximo={120} />
          <T tipo="pequeno">{C.cuidado}</T>
          <Botao sigiloso texto={C.pedir} desligado={!vale} onPress={pedir} />
        </>
      )}
      {config.previa ? <T tipo="pequeno">{C.previa}</T> : null}
    </Bloco>
  );
}

export function Contatos() {
  const nav = useNavigation();
  const { e } = useLoja();
  const [regra, setRegra] = useState(false);
  const [copia, setCopia] = useState(!!useRoute<RouteProp<Rotas, 'Contatos'>>().params?.copia);
  return (
    <Tela voltar titulo="Ajuda">
      <View>
        <Linha sigiloso titulo={CONTESTAR.entrada[0]} detalhe={CONTESTAR.entrada[1]} onPress={() => nav.navigate('Contestar')} />
        <Linha sigiloso titulo={REGRA_DO_NIVEL.titulo} detalhe={REGRA_DO_NIVEL.detalhe} aberta={regra} onPress={() => setRegra(!regra)} />
        <Linha sigiloso titulo={DADOS.copia.titulo} detalhe={DADOS.copia.detalhe} aberta={copia} onPress={() => setCopia(!copia)} />
      </View>
      {regra ? (
        <Bloco>
          {REGRA_DO_NIVEL.linhas(config.cortes).map(([nome, texto]) => <T key={nome}><T tipo="forte">{nome}: </T>{texto}</T>)}
          <T tipo="pequeno">{REGRA_DO_NIVEL.limite}</T>
        </Bloco>
      ) : null}
      {copia ? <PedirCopia /> : null}
      <T>Estes contatos atendem qualquer pessoa. Eles aparecem para todos no app.</T>
      <ListaContatos />
      <Bloco fundo={cor.ceuClaro}>
        <T tipo="sub">Perguntas de segurança, só suas</T>
        <T>São sobre a sua segurança. Responda quando quiser, com a tela só com você. Seu par não vê as respostas.</T>
        <T>{AJUDA_VOLTA}</T>
        <Botao texto="Abrir as perguntas de segurança" onPress={() => nav.navigate('Checagem')} />
      </Bloco>
      <Bloco>
        <T tipo="sub">{COBRANCA.titulo}</T>
        {config.previa ? <T>{COBRANCA.previa}</T> : null}
        {COBRANCA.itens.map(([a, b]) => <View key={a}><T tipo="forte">{a}</T><T>{b}</T></View>)}
      </Bloco>
      {/* Os botões moram na aba Você, a pedido. Quem chega aqui com medo ainda encontra o caminho. */}
      {e.casal.ativo ? (
        <View>
          <Linha sigiloso titulo={PAUSA.titulo} detalhe={PAUSA.linha} onPress={() => nav.navigate('Ajustes', { parte: 'resultado' })} />
          <Linha sigiloso titulo="O vínculo" detalhe="Baixar seus dados ou desfazer o vínculo" onPress={() => nav.navigate('Ajustes', { parte: 'casal' })} />
        </View>
      ) : null}
    </Tela>
  );
}

/** Aparece na criação e, depois, só quando a pessoa abre a Ajuda. Sair dela volta para a tela de antes. */
export function Checagem() {
  const nav = useNavigation();
  const { eu, p, agir } = useLoja();
  const [r, setR] = useState<(boolean | null)[]>(CHECAGEM.map(() => null));
  const [fim, setFim] = useState(false);
  // As frases são delicadas: elas só aparecem depois de um toque, para não surgirem na frente de alguém.
  const [aceita, setAceita] = useState(false);
  const jaAceitou = p.checagens.length > 0;
  const seguir = () => {
    const rotas = nav.getState()?.routes ?? [];
    // Com sinal de risco, o app não chama para convidar o par.
    if (emRisco(p) && rotas.at(-2)?.name === 'Convite') return nav.dispatch(StackActions.pop(2));
    return nav.canGoBack() ? nav.goBack() : nav.reset({ index: 0, routes: [{ name: 'Casa' }] });
  };
  if (fim) {
    return (
      <Tela rodape={<Botao texto="Continuar" onPress={seguir} />}>
        <T tipo="titulo">Contatos que valem guardar</T>
        <T>Eles aparecem para todas as pessoas, qualquer que seja a resposta. Se você precisar agora, ligue.</T>
        <ListaContatos />
        {nav.getState()?.routes.at(-2)?.name === 'Contatos' ? <T>{AJUDA_DE_NOVO}</T> : null}
      </Tela>
    );
  }
  const faltam = r.filter((x) => x === null).length;
  const salvar = () => {
    agir((x, agora) => A.salvarChecagem(x, eu, r as boolean[], agora));
    setFim(true);
  };
  return (
    <Tela
      rodape={
        aceita ? (
          <>
            <Botao texto={faltam ? `${faltam === 1 ? 'Falta 1 resposta' : `Faltam ${faltam} respostas`}` : 'Concluir'} desligado={faltam > 0} onPress={salvar} />
            <Botao jeito="contorno" texto="Agora não" onPress={seguir} />
          </>
        ) : (
          <>
            <Botao texto={jaAceitou ? 'Ver as perguntas' : 'Aceito. Ver as perguntas'} onPress={() => setAceita(true)} />
            <Botao jeito="contorno" texto="Agora não" onPress={seguir} />
          </>
        )
      }
    >
      <T tipo="titulo">Perguntas de segurança, só suas</T>
      <T>Elas aparecem para todo mundo no começo. Depois, ficam em Ajuda. Seu par não vê as respostas.</T>
      {!aceita ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">{CHECAGEM_PROTEGE.titulo}</T>
          {CHECAGEM_PROTEGE.linhas.map((t) => <T key={t}>{t}</T>)}
        </Bloco>
      ) : null}
      {!aceita ? <Bloco fundo={cor.ceuClaro}><T>{PERMISSAO_CHECAGEM}</T></Bloco> : null}
      {!aceita ? <T>Responda quando a tela estiver só com você.</T> : null}
      {!aceita && !jaAceitou ? <T tipo="pequeno">Enquanto você não responder, o app funciona só para você, e o resultado do casal não aparece.</T> : null}
      {(aceita ? CHECAGEM : []).map((t, i) => (
        <View key={t} style={{ gap: 10, paddingTop: 8 }}>
          <T tipo="forte">{t}</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[true, false].map((v) => (
              <View key={String(v)} style={{ flex: 1 }}>
                <Escolha
                  marcado={r[i] === v}
                  texto={v ? 'Sim' : 'Não'}
                  onPress={() => {
                    const n = r.map((x, k) => (k === i ? v : x));
                    setR(n);
                  }}
                />
              </View>
            ))}
          </View>
          {i === 4 ? <T>{CVV}</T> : null}
          {i === 4 && r[4] ? <Botao texto="Ligar para o 188" onPress={() => Linking.openURL('tel:188').catch(() => {})} /> : null}
        </View>
      ))}
    </Tela>
  );
}

export function Resumo() {
  const nav = useNavigation();
  const { g } = useRoute<RouteProp<Rotas, 'Resumo'>>().params;
  const { e, eu, p } = useLoja();
  const r = rodadaPronta(p.grupos[g]);
  const [vendo, setVendo] = useState(false);
  const G = grupo(g);
  const seguir = () => {
    // Nenhuma resposta muda o caminho: quem olha a tela junto não percebe nada. Nos temas com pergunta de segurança, todos veem o link de ajuda nesta página.
    if (!p.logada && !p.semEmail) nav.navigate('Login', { inicio: true });
    else if (A.faltaNaConexao(e, eu)) nav.navigate('Convite');
    else nav.navigate('Casa');
  };
  const escolhas = (mede: 'sentimento' | 'pratica') =>
    G.perguntas.flatMap((q) => {
      const c = r?.revistas[q.id] ?? r?.respostas[q.id]?.cena;
      const { tela, cenas } = r?.marcadas?.includes(q.id) ? RETOMADA[q.id] : q;
      return q.mede === mede && !q.seguranca && c != null ? [{ q: { id: q.id, tela }, cena: cenas[c] }] : [];
    });
  const partes = ([['O que você sente', 'sentimento', cor.sol], ['O que você faz', 'pratica', cor.ceu]] as const).map(([nome, mede, fundo]) => ({ nome, fundo, lista: escolhas(mede) })).filter((x) => x.lista.length);
  return (
    <Tela fundo={cor.ceuClaro} rodape={<Botao texto="Continuar" onPress={seguir} />}>
      <T tipo="pequeno" style={{ textAlign: 'center' }}>Só você vê.</T>
      <FimDoTema g={g} em={r?.fim ?? 0} primeiro={Object.values(p.grupos).flatMap((x) => x.rodadas).filter((x) => x.fim && !x.pulada).length === 1} />
      {r && recusouTudo(r) ? null : <T style={{ textAlign: 'center' }}>{ESPERA}</T>}
      {/* Conflitos também: ali há uma pergunta sobre xingar e humilhar. É igual para todos, qualquer que seja a resposta. */}
      {G.id === 3 || G.perguntas.some((q) => q.seguranca) ? (
        <View style={{ gap: 8 }}>
          <T style={{ textAlign: 'center' }}>{AJUDA_NO_FIM}</T>
          <Botao jeito="contorno" sigiloso texto="Ajuda e contatos" onPress={() => nav.navigate('Contatos')} />
        </View>
      ) : null}
      {partes.length ? <Botao jeito="contorno" texto={vendo ? 'Esconder minhas respostas' : 'Ver minhas respostas'} embaixo={G.nome} onPress={() => setVendo(!vendo)} /> : null}
      {(vendo ? partes : []).map((x) => (
        <Bloco key={x.nome} fundo={cor.branco} style={{ borderTopWidth: 8, borderTopColor: x.fundo }}>
          <T tipo="sub">{x.nome}</T>
          {x.lista.map(({ q, cena }) => (
            <View key={q.id}>
              <T tipo="pequeno">{q.tela}</T>
              <T tipo="forte">{cena}</T>
            </View>
          ))}
        </Bloco>
      ))}
    </Tela>
  );
}
