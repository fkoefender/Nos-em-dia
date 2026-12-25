import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { StackActions, useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { grupo, GRUPOS, RETOMADA } from '../content/grupos';
import { REGRA_DO_NIVEL, AJUDA_DE_NOVO, AJUDA_LIMITE, AJUDA_VOLTA, CHECAGEM, CONTATOS, CONTESTAR, CVV, ESPERA, PERMISSAO_CHECAGEM, PODE_FALTAR } from '../content/textos';
import * as A from '../core/acoes';
import { NAO_DISPONIVEL, rodadaAberta, rodadaPronta, suspenso, visaoDoGrupo } from '../core/casal';
import { emRisco } from '../core/seguranca';
import { config } from '../core/config';
import type { Resposta } from '../core/tipos';
import { Bloco, Botao, Escolha, Linha, T, Tela } from '../ui/base';
import { Exemplo } from '../ui/exemplo';
import { useLoja } from '../ui/loja';
import { Celebracao, Descoberta, Desenho, Entra, useDescoberta } from '../ui/prazer';
import { dadosDoResumo, semFesta } from '../core/descobertas';
import { Toque, marcarSigilosa, telaComecou, zerarRelogio } from '../ui/toque';
import type { Rotas } from '../ui/rotas';
import { cor } from '../ui/tema';

export function Perguntas() {
  const nav = useNavigation();
  const { g } = useRoute<RouteProp<Rotas, 'Perguntas'>>().params;
  const { e, eu, p, agora: hoje, agir } = useLoja();
  const [festa, setFesta] = useState<(() => void) | null>(null);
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
    const primeiroTema = g === 1 && !rodadaPronta(p.grupos[1]) && !semFesta(e, eu, hoje);
    agir((x, agora) => A.concluirRodada(x, eu, g, agora, pulada));
    const seguir = () => (pulada ? nav.navigate('Casa') : nav.navigate('Resumo', { g }));
    if (primeiroTema) setFesta(() => seguir);
    else seguir();
  };

  if (festa) return <Celebracao o="fimGrupo1" arte={<Entra de="dentro" ms={1200}><Desenho feitas={10} t={220} /></Entra>} seguir={festa} />;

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
      <T tipo="pequeno" style={{ minHeight: 20 }}>
        {i === 0 ? '10 perguntas, cerca de 10 minutos. São 15 temas, um por vez.' : i === 5 ? '' : i === 7 ? 'Faltam 3.' : i === 8 ? 'Faltam 2.' : i === 9 ? 'Última pergunta.' : ''}
      </T>
      {i === 0 ? <T tipo="forte">{ESPERA}</T> : null}
      {i === 5 ? <Metade /> : null}
      <Entra key={q.id} de="lado" style={{ gap: 16 }}>
      <T tipo="titulo" style={{ marginTop: 8, marginBottom: 4 }}>{q.tela}</T>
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
  const { e, agora } = useLoja();
  if (!e.casal.ativo || suspenso(e) || GRUPOS.some((g) => visaoDoGrupo(e, g.id, agora).situacao !== 'comecar')) return null;
  return (
    <Bloco>
      <T>{PODE_FALTAR}</T>
      <Botao sigiloso jeito="contorno" texto="Abrir a Ajuda" onPress={() => nav.navigate('Contatos')} />
    </Bloco>
  );
}

export function Contatos() {
  const nav = useNavigation();
  const { e, eu, fazer } = useLoja();
  const pausado = e.casal.pausas.includes(eu);
  const [regra, setRegra] = useState(false);
  return (
    <Tela voltar titulo="Ajuda">
      <View>
        <Linha sigiloso titulo={CONTESTAR.entrada[0]} detalhe={CONTESTAR.entrada[1]} onPress={() => nav.navigate('Contestar')} />
        <Linha sigiloso titulo={REGRA_DO_NIVEL.titulo} detalhe={REGRA_DO_NIVEL.detalhe} aberta={regra} onPress={() => setRegra(!regra)} />
      </View>
      {regra ? (
        <Bloco>
          {REGRA_DO_NIVEL.linhas(config.cortes).map(([nome, texto]) => <T key={nome}><T tipo="forte">{nome}: </T>{texto}</T>)}
          <T tipo="pequeno">{REGRA_DO_NIVEL.limite}</T>
        </Bloco>
      ) : null}
      <T>Estes contatos atendem qualquer pessoa. Eles aparecem para todos no app.</T>
      <ListaContatos />
      <Bloco fundo={cor.ceuClaro}>
        <T tipo="sub">Cinco perguntas só suas</T>
        <T>São sobre a sua segurança. Responda quando quiser, com a tela só com você. Seu par não vê as respostas.</T>
        <T>{AJUDA_VOLTA}</T>
        <Botao texto="Abrir as cinco perguntas" onPress={() => nav.navigate('Checagem')} />
      </Bloco>
      {e.casal.ativo ? (
        <>
          <Botao jeito="contorno" texto={pausado ? 'Voltar a mostrar o resultado do casal' : 'Parar de mostrar o resultado do casal'} onPress={() => fazer('pausar', { valor: !pausado })} />
          <T tipo="pequeno">{pausado ? 'Você parou de mostrar, e pode desfazer aqui. ' : 'Não precisa dizer o motivo. '}Os dois veem só “{NAO_DISPONIVEL}”, sem saber quem parou.</T>
        </>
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
            <Botao texto={jaAceitou ? 'Ver as perguntas' : 'Aceito, ver as perguntas'} onPress={() => setAceita(true)} />
            <Botao jeito="contorno" texto="Agora não" onPress={seguir} />
          </>
        )
      }
    >
      <T tipo="titulo">Cinco perguntas só suas</T>
      <T>Elas aparecem para todo mundo no começo. Depois, ficam em Ajuda. Seu par não vê as respostas.</T>
      {!aceita && !jaAceitou ? <Bloco fundo={cor.ceuClaro}><T>{PERMISSAO_CHECAGEM}</T></Bloco> : null}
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
  const [dados] = useState(() => dadosDoResumo(p, g));
  const G = grupo(g);
  const seguir = () => {
    // Uma resposta deste tema pede cuidado: os contatos vêm antes de qualquer convite do app.
    if (p.checagemPendente) nav.reset({ index: 1, routes: [{ name: 'Casa' }, { name: 'Contatos' }] });
    else if (!p.logada) nav.navigate('Login', { inicio: true });
    else if (A.faltaNaConexao(e, eu)) nav.navigate('Convite');
    else nav.navigate('Proximo');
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
      <T tipo="pequeno">Resumo de {G.nome}. Só você vê.</T>
      <T tipo="grande">{partes.length ? 'O que você escolheu' : 'Suas respostas estão guardadas.'}</T>
      {r && !r.pulada ? <Descoberta o="resumo" dados={dados} fundo={cor.branco} /> : null}
      {partes.map((x) => (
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
      <T>Isso parece com o que você vive? {ESPERA}</T>
      {G.perguntas.some((q) => q.seguranca) ? <Botao jeito="texto" sigiloso texto="Ajuda e contatos" onPress={() => nav.navigate('Contatos')} /> : null}
    </Tela>
  );
}
