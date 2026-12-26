import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { grupo, pergunta, RETOMADA } from '../content/grupos';
import { ESCOLHER, FECHADO } from '../content/gratis';
import { PARECE } from '../content/juntos';
import { CINCO, ESPERA, FALTA_CONFIRMAR, MAIS_PRECISO, PEDIDO, PERMISSAO_INTIMIDADE, PORQUE, PRAZO, SIGNIFICADO } from '../content/textos';
import * as A from '../core/acoes';
import { atualizacaoPara, cincoNovas, faltaConfirmar, medidasDe, NAO_DISPONIVEL_EXPLICA, rodadaAberta, recusouTudo, rodadaPronta, rotuloPara, suspenso, visaoDoGrupo } from '../core/casal';
import { config } from '../core/config';
import { acessoAo, faltaDoPar, podeResponder } from '../core/gratis';
import { aoAcaso } from '../core/niveis';
import { disseNao, guardarCurso, lerCurso } from '../core/rascunhos';
import { ladoDe, perguntasDaTrava, quantas } from '../core/retomada';
import type { Cena, CursoCinco, Ritmo } from '../core/tipos';
import { Bloco, Botao, Campo, Circulos, Escolha, T, Tela } from '../ui/base';
import { TemaFechado, useAbre } from '../ui/fechado';
import { GraficoNiveis } from '../ui/grafico';
import { Descoberta, Entra } from '../ui/prazer';
import { abrirRetrato, retratoFechado } from '../core/descobertas';
import { Exemplo } from '../ui/exemplo';
import { useLoja } from '../ui/loja';
import { Passinho } from '../ui/passinho';
import { PorQue } from '../ui/porque';
import { Recompensa } from '../ui/recompensa';
import { useRascunho } from '../ui/rascunho';
import type { Rotas } from '../ui/rotas';
import { dataCurta } from '../ui/tempo';
import { Regras } from '../ui/regras';
import { cor } from '../ui/tema';
import { ListaContatos } from './perguntas';

export function Tema() {
  const nav = useNavigation();
  const { g } = useRoute<RouteProp<Rotas, 'Grupo'>>().params;
  const { e, eu, p, agora, agir } = useLoja();
  const G = grupo(g);
  const v = visaoDoGrupo(e, g, agora);
  const pronta = rodadaPronta(p.grupos[g]);
  const aberta = rodadaAberta(p.grupos[g]);
  const [vendo, setVendo] = useState(false);
  const { plano: nomeDoPlano } = useAbre();
  const acesso = acessoAo(e, eu, g, agora);
  const liberado = podeResponder(e, eu, g, agora);
  const alinhado = v.nivel === 'alinhados';
  /** Falta a parte desta pessoa para o nível sair. A do par nunca é dita. */
  const cinco = cincoNovas(e, eu, g, v);
  const semNivel = v.situacao === 'sem_nivel' || v.confirmar?.porque === 'poucas';
  const prazo = atualizacaoPara(e, eu, g, v, agora);
  const atualizar = cinco !== 'fazer' && !!prazo?.tom && !!pronta && !pronta.pulada && !aberta && liberado;
  const explica = {
    comecar: pronta && !pronta.pulada && e.casal.ativo ? FALTA_CONFIRMAR.respondi : ESPERA,
    a_confirmar: cinco === 'feita' ? FALTA_CONFIRMAR.feita : FALTA_CONFIRMAR.minha,
    sem_nivel: !cinco ? pronta && recusouTudo(pronta) ? FALTA_CONFIRMAR.recusou : 'Faltam respostas em comum para mostrar um nível.' : cinco === 'feita' ? FALTA_CONFIRMAR.semNivelFeita : FALTA_CONFIRMAR.semNivel,
    indisponivel: NAO_DISPONIVEL_EXPLICA,
    nivel: v.confirmar ? FALTA_CONFIRMAR[cinco === 'feita' ? 'mantemFeita' : cinco ? 'mantem' : 'mantemSo'](dataCurta(v.em!)) : !v.nivel ? '' : G.opcional ? PORQUE.protegido : SIGNIFICADO[v.passo!],
  }[v.situacao];
  const respondeu = !!pronta && !pronta.pulada;
  const curso = lerCurso(p, g);
  const perguntas = curso?.fila ? quantas(curso.fila) : 3;
  // O resultado abre direto. A marca só tira o "Retrato novo" deste tema no Início.
  const novo = retratoFechado(p, g, v);
  useEffect(() => {
    if (novo) agir((x) => abrirRetrato(x.pessoas[eu], g, v.em));
  }, [novo, g, v.em]);

  /** As 5 perguntas são para tirar a dúvida: só em "Falta confirmar" e "Sem nível". Quem ainda deve a sua parte já tem o botão no alto. Quem parou no meio sempre pode seguir. */
  const botaoCinco = curso ? 'Continuar de onde parei' : semNivel ? MAIS_PRECISO.botao : FALTA_CONFIRMAR.botao;
  const maisPreciso = respondeu && cinco !== 'fazer' && (cinco === 'feita' || !!curso);
  /** Já respondeu às perguntas e saiu antes do que é opcional: não é "parou no meio". */
  const soFinal = !!curso && curso.passo >= perguntas && Object.keys(curso.cenas).length > 0;
  const cartaoPreciso = maisPreciso ? (
    <Bloco>
      <T tipo="sub">{soFinal ? MAIS_PRECISO.final.titulo : curso ? 'Você parou no meio' : MAIS_PRECISO.titulo}</T>
      <T>{soFinal ? MAIS_PRECISO.final.texto : curso ? 'O que você já respondeu está guardado.' : MAIS_PRECISO.texto}</T>
      <Botao
        texto={soFinal ? MAIS_PRECISO.final.botao : curso ? (curso.passo < perguntas ? `Continuar da pergunta ${curso.passo + 1} de ${perguntas}` : 'Continuar de onde parei') : MAIS_PRECISO.botao}
        leitura={curso ? undefined : `${MAIS_PRECISO.botao}: ${G.nome}`}
        onPress={() => nav.navigate('Cinco', { g })}
      />
    </Bloco>
  ) : null;
  // Um tema que ainda não é do casal mostra só do que trata e como abre.
  if (acesso === 'plano' || acesso === 'escolher' || acesso === 'par') {
    return (
      <Tela voltar titulo={G.nome}>
        <T tipo="grande">{G.nome}</T>
        <T>{G.sobre}</T>
        {acesso === 'plano' ? <TemaFechado g={g} /> : acesso === 'par' ? <><T>{ESCOLHER.doParComo(faltaDoPar(e, eu, agora))}</T><Botao jeito="contorno" texto={FECHADO.botao} onPress={() => nav.navigate('Planos')} /></> : <><T tipo="pequeno">{ESCOLHER.como(nomeDoPlano)}</T><Botao texto={ESCOLHER.este} onPress={() => nav.navigate('Escolher', { g })} /></>}
      </Tela>
    );
  }
  return (
    <Tela voltar titulo={G.nome}>
      <View style={{ backgroundColor: cor.ceuClaro, borderRadius: 28, padding: 22, gap: 10, alignItems: 'center' }}>
        <T style={{ textAlign: 'center' }}>{G.sobre}</T>
        <Entra key={`${v.situacao}${v.em}`} de="dentro" ms={900}><Circulos visao={v} largura={260} /></Entra>
        <View>
          <T tipo="grande" style={{ textAlign: 'center' }}>{rotuloPara(e, eu, g, v)}</T>
          <T tipo="sub" style={{ textAlign: 'center' }}>{G.nome}</T>
          {v.confirmar ? <T tipo="forte" style={{ textAlign: 'center' }}>{faltaConfirmar(e, eu, g, v)}</T> : null}
        </View>
        {atualizar ? (
          <View style={{ alignSelf: 'stretch', gap: 6 }}>
            <Botao texto="Atualizar!" leitura={`Atualizar ${G.nome}`} onPress={() => nav.navigate('Perguntas', { g })} />
            <T tipo="pequeno" style={{ textAlign: 'center' }}>São 10 perguntas, para ver como está hoje.</T>
          </View>
        ) : null}
        {cinco === 'fazer' ? (
          <Botao style={{ alignSelf: 'stretch' }} texto={botaoCinco} leitura={`${botaoCinco}: ${G.nome}`} onPress={() => nav.navigate('Cinco', { g })} />
        ) : null}
        <T style={{ textAlign: 'center' }}>{explica}</T>
        {v.nivel ? <View style={{ alignSelf: 'stretch', backgroundColor: cor.branco, borderRadius: 16, padding: 12 }}><GraficoNiveis medicoes={medidasDe(e, g)} agora={agora} nome={G.nome} atual={v.passo} /><Regras o="caminho" de={G.nome} /></View> : null}
        <PorQue key={`porque${v.em}`} g={g} v={v} />
        {v.podeMudar ? <T tipo="forte">Ainda pode mudar</T> : null}
        {v.nivel === 'alinhados' && respondeu && v.palpavel ? <T tipo="forte">Revisto pelos dois</T> : null}
        {v.em ? <T tipo="pequeno" style={{ textAlign: 'center' }}>{prazo?.medido ? `${prazo.texto}.${prazo.tom ? ` ${PRAZO.vale}` : ''}` : `${prazo ? `${prazo.texto}. ` : ''}Último retrato em ${dataCurta(v.em)}`}</T> : null}
        {respondeu ? (
          <View style={{ alignSelf: 'stretch', gap: 10 }}>
            <Botao jeito="contorno" texto={vendo ? 'Esconder minhas respostas' : 'Ver minhas respostas'} embaixo={G.nome} leitura={`${vendo ? 'Esconder' : 'Ver'} minhas respostas de ${G.nome}`} style={{ paddingHorizontal: 12 }} onPress={() => setVendo(!vendo)} />
            {vendo ? <Bloco fundo={cor.branco}><MinhasRespostas g={g} /></Bloco> : null}
          </View>
        ) : null}
      </View>

      {v.confirmar ? null : alinhado ? <Recompensa key={v.em} g={g} em={v.em!} /> : v.situacao === 'nivel' && !G.opcional ? <Passinho g={g} em={v.em!} /> : null}
      {v.situacao === 'nivel' && !v.confirmar ? <Parece g={g} em={v.em!} /> : null}
      {p.visoes?.[g] ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">Sua visão</T>
          <T>“{p.visoes[g].texto}” ({dataCurta(p.visoes[g].em)})</T>
          <T tipo="pequeno">Só você vê. O resultado acima não muda por causa dela.</T>
          <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto="Apagar minha visão" onPress={() => agir((x) => void delete x.pessoas[eu].visoes?.[g])} />
        </Bloco>
      ) : null}

      {G.opcional ? (
        <Bloco>
          <T tipo="sub">Este tema abre com o sim dos dois</T>
          <T>{e.casal.ativo ? A.temaLiberado(e, g) ? 'Vocês dois aceitaram, e as perguntas estão abertas. Cada um pode retirar quando quiser.' : 'As perguntas abrem quando vocês dois aceitarem, e cada um pode retirar quando quiser.' : 'As perguntas abrem depois que seu par estiver vinculado.'}</T>
          {e.casal.ativo ? <Escolha quadrado marcado={p.permissoes.intimidade} texto={PERMISSAO_INTIMIDADE} onPress={() => agir((x, em) => A.mudarPermissao(x, eu, 'intimidade', !p.permissoes.intimidade, em))} /> : null}
        </Bloco>
      ) : null}

      {acesso === 'ver' ? <TemaFechado g={g} jaTem /> : aberta || !pronta ? (
        <Botao texto={aberta ? 'Continuar de onde parei' : 'Responder às 10 perguntas'} desligado={!liberado} onPress={() => nav.navigate('Perguntas', { g })} />
      ) : null}

      {cartaoPreciso}
      {pronta?.pulada && !aberta ? <Botao jeito="texto" texto="Responder este tema" desligado={!liberado} onPress={() => nav.navigate('Perguntas', { g })} /> : null}
    </Tela>
  );
}

/** Uma pergunta por resultado. A resposta é só da pessoa, fica no aparelho e não muda nada no nível. */
function Parece({ g, em }: { g: number; em: number }) {
  const nav = useNavigation();
  const { eu, p, agir } = useLoja();
  const [mudar, setMudar] = useState(false);
  const x = p.parece?.[g];
  const valor = x?.em === em && !mudar ? x.valor : undefined;
  if (valor) {
    return (
      <Bloco>
        <T tipo="forte">{PARECE.depois[valor]}</T>
        <T tipo="pequeno">{PARECE.privado}</T>
        {valor === 'nada' ? (
          <>
            <T>{PARECE.nada}</T>
            <Botao jeito="contorno" texto={PARECE.contar} onPress={() => nav.navigate('Contestar')} />
          </>
        ) : null}
        <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto="Mudar" leitura="Mudar minha resposta sobre o retrato" onPress={() => setMudar(true)} />
      </Bloco>
    );
  }
  return (
    <View style={{ gap: 10 }}>
      <T tipo="titulo">{PARECE.pergunta}</T>
      <T tipo="pequeno">{PARECE.privado}</T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {PARECE.opcoes.map(([v, nome]) => (
          <Botao key={v} jeito="contorno" texto={nome} style={{ flex: 1, paddingHorizontal: 4 }} onPress={() => { agir((y) => void ((y.pessoas[eu].parece ??= {})[g] = { em, valor: v })); setMudar(false); }} />
        ))}
      </View>
    </View>
  );
}

export function Respostas() {
  const { g } = useRoute<RouteProp<Rotas, 'Respostas'>>().params;
  return <Tela voltar titulo={grupo(g).nome}><MinhasRespostas g={g} /></Tela>;
}

/** As respostas da própria pessoa em um tema. Aparece também dentro da página do tema, por isso nenhum toque daqui entra no registro das telas do casal. */
function MinhasRespostas({ g }: { g: number }) {
  const { eu, p, agir } = useLoja();
  const [mudando, setMudando] = useState<number | null>(null);
  const rodadas = p.grupos[g]?.rodadas.filter((r) => r.fim) ?? [];
  const atual = rodadas.at(-1);
  if (!atual) return <T>Você ainda não respondeu este tema.</T>;
  const antes = rodadas.at(-2);
  const texto = (id: number, r: typeof atual) => {
    const c = r.revistas[id] ?? r.respostas[id]?.cena;
    return c == null ? 'Sem resposta' : pergunta(id).cenas[c];
  };
  return (
    <>
      <T tipo="titulo">Suas respostas em {grupo(g).nome}</T>
      <T tipo="pequeno">Só você vê.</T>
      {grupo(g).perguntas.filter((q) => !q.seguranca).map((q) => {
        const original = atual.respostas[q.id]?.cena;
        const nova = atual.marcadas?.includes(q.id) ? RETOMADA[q.id] : undefined;
        const mudou = !nova && atual.revistas[q.id] !== undefined && atual.revistas[q.id] !== original;
        const comparar = antes && !nova && !antes.marcadas?.includes(q.id) && antes.respostas[q.id]?.versao === atual.respostas[q.id]?.versao && texto(q.id, antes) !== texto(q.id, atual);
        return (
          <View key={q.id} style={{ gap: 6, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: cor.linha }}>
            <T tipo="forte">{q.tela}</T>
            <T>{nova ? (original != null ? q.cenas[original] : 'Sem resposta') : texto(q.id, atual)}</T>
            {nova ? (
              <Bloco fundo={cor.solClaro}>
                <T tipo="pequeno">{aoAcaso(atual) ? 'No lugar desta, vale a da pergunta nova:' : 'Somada a esta, da pergunta nova:'}</T>
                <T tipo="forte">{nova.tela}</T>
                <T>{nova.cenas[atual.revistas[q.id]]}</T>
              </Bloco>
            ) : null}
            {mudou && original != null ? <T tipo="pequeno">Antes da revisão: {q.cenas[original]}</T> : null}
            {comparar ? <T tipo="pequeno">Em {dataCurta(antes.fim!)}: {texto(q.id, antes)}</T> : null}
            {mudando === q.id ? (
              q.cenas.map((_, i) => A.ordemDasCenas(eu, q.id, 99)[i]).map((c) => (
                <Escolha
                  key={c}
                  sigiloso
                  marcado={(nova ? original : atual.revistas[q.id] ?? original) === c}
                  texto={q.cenas[c]}
                  onPress={() => {
                    agir((x, em) => A.corrigirResposta(x, eu, g, q.id, c, em));
                    setMudando(null);
                  }}
                />
              ))
            ) : (
              <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} sigiloso texto={(atual.revistas[q.id] ?? original) == null ? 'Responder' : 'Corrigir'} onPress={() => setMudando(q.id)} />
            )}
          </View>
        );
      })}
      <T tipo="pequeno">O nível do casal só muda quando os dois tiverem atualizado o tema.</T>
    </>
  );
}

/**
 * Algo que vai para o par: primeiro o sim ou não, depois o texto, e por fim o que ele vai ler.
 * Nada é enviado antes do último toque.
 */
function ParaOPar({ pergunta: titulo, explica, sim, escreva, rotulo, dica, maximo, onde, nomePar, texto, mudar, seguro, enviar, pular, extra, passos, sobre }: {
  pergunta: string;
  explica?: string;
  sim: string;
  escreva: string;
  rotulo: string;
  dica: string;
  maximo: number;
  onde?: string;
  nomePar: string;
  texto: string;
  mudar: (t: string) => void;
  seguro: (t: string) => boolean;
  enviar: () => void;
  pular: () => void;
  extra?: ReactNode;
  /** Como funciona, do envio ao que acontece depois. Fica no lugar de `explica`. */
  passos?: string[];
  /** O que o par pode fazer com o texto, na tela de escrever. */
  sobre?: string;
}) {
  const [fase, setFase] = useState<'escolher' | 'escrever' | 'conferir'>(texto ? 'escrever' : 'escolher');
  if (fase === 'escolher') {
    return (
      <>
        <T tipo="titulo">{titulo}</T>
        {explica ? <T>{explica}</T> : null}
        {passos ? (
          <Bloco fundo={cor.ceuClaro}>
            <T tipo="sub">{PEDIDO.como}</T>
            {passos.map((x, i) => (
              <View key={x} style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: cor.sol, alignItems: 'center', justifyContent: 'center' }}><T tipo="forte" style={{ fontSize: 15, lineHeight: 20 }}>{i + 1}</T></View>
                <T style={{ flex: 1 }}>{x}</T>
              </View>
            ))}
          </Bloco>
        ) : null}
        <Botao texto={sim} onPress={() => setFase('escrever')} />
        <Botao jeito="contorno" texto="Não, guardar só para mim" onPress={pular} />
      </>
    );
  }
  if (fase === 'escrever') {
    return (
      <>
        <T tipo="titulo">{escreva}</T>
        {sobre ? <T>{sobre}</T> : null}
        <T>Antes de enviar, você confere como vai aparecer.</T>
        <Campo rotulo={rotulo} valor={texto} mudar={mudar} dica={dica} linhas={3} maximo={maximo} />
        <Botao texto="Continuar" desligado={!texto.trim()} onPress={() => (disseNao(texto) ? pular() : seguro(texto) && setFase('conferir'))} />
        {extra}
        <Botao jeito="texto" texto="Desistir e não enviar nada" onPress={pular} />
      </>
    );
  }
  return (
    <>
      <T tipo="titulo">{nomePar} vai ler isto:</T>
      <Bloco fundo={cor.solClaro}><T tipo="forte">“{texto.trim()}”</T></Bloco>
      {onde ? <T>{onde}</T> : null}
      <Botao texto={`Enviar para ${nomePar}`} onPress={enviar} />
      <Botao jeito="contorno" texto="Mudar o texto" onPress={() => setFase('escrever')} />
      <Botao jeito="texto" texto="Não enviar" onPress={pular} />
    </>
  );
}

/** As 5 perguntas de marcar, quando o nível ainda pede confirmação. Depois delas, a pessoa conclui, pede algo ao par ou mostra uma frase, se quiser. */
export function Cinco() {
  const nav = useNavigation();
  const { g } = useRoute<RouteProp<Rotas, 'Cinco'>>().params;
  const { e, eu, par, p, agora, agir, fazer } = useLoja();
  const G = grupo(g);
  const r = rodadaPronta(p.grupos[g]);
  const semNivel = visaoDoGrupo(e, g, agora).situacao === 'sem_nivel';
  const [volta] = useState(() => lerCurso(p, g));
  const [passo, setPasso] = useState(volta?.passo ?? 0);
  const [textos, setTextos] = useState<Record<number, string>>(volta?.textos ?? {});
  const texto = textos[passo] ?? '';
  const setTexto = (t: string) => setTextos((l) => ({ ...l, [passo]: t }));
  const [cenas, setCenas] = useState<Record<number, Cena>>(volta?.cenas ?? {});
  /** Só até a última das 5: depois fica a contagem de sinais, como nas 10 perguntas. */
  const [ritmo, setRitmo] = useState<Record<number, Ritmo>>(volta?.ritmo ?? {});
  const abriu = useRef(0);
  const [ajuda, setAjuda] = useState(false);
  const [escreveu, setEscreveu] = useState(volta?.escreveu ?? false);
  const [ideia, setIdeia] = useState(false);
  const [retomou, setRetomou] = useState(!!volta);
  const parou = useRef(false);
  const [fila, setFila] = useState<number[]>(() => volta?.fila ?? (r ? perguntasDaTrava(g, r, semNivel) : []));
  /** Quantos passos são de perguntas. Depois deles vêm a conclusão, o pedido e a frase. */
  const total = quantas(fila);
  const podeCasal = e.casal.ativo && !suspenso(e);
  const [enviados, setEnviados] = useState<{ tipo: 'pedido' | 'frase'; id: string; texto: string }[]>([]);
  const nomePar = e.pessoas[par].apelido || 'seu par';
  const ultimo = total + (podeCasal ? 2 : 0);
  const mexeu = passo > 0 || Object.keys(cenas).length > 0;
  useRascunho<CursoCinco>(
    passo <= ultimo && mexeu && r ? { rodada: r.fim!, passo, fila, ritmo: passo < total ? ritmo : undefined, cenas, textos, escreveu } : null,
    // Depois de um sinal de risco, nada do que foi escrito volta à tela.
    (x) => agir((y, em) => guardarCurso(y, eu, g, parou.current ? null : x, em)),
  );
  const naTela = fila[passo];
  useEffect(() => void (abriu.current = Date.now()), [naTela]);
  /** A seta volta um passo. No primeiro, sai, e o que foi marcado fica guardado. */
  const voltar = () => {
    setRetomou(false);
    return passo > 0 ? setPasso(passo - 1) : nav.goBack();
  };
  const recomecar = () => {
    setFila(r ? perguntasDaTrava(g, r, semNivel) : []);
    setRitmo({});
    setCenas({});
    setTextos({});
    setPasso(0);
    setRetomou(false);
  };
  const seguro = (t: string) => {
    const s = agir((x) => A.conferirTexto(x, eu, t));
    if (!s.vida && !s.violencia) return true;
    parou.current = true;
    setTextos({});
    agir((x, em) => guardarCurso(x, eu, g, null, em));
    if (s.vida) setAjuda(true);
    else {
      agir((x) => void (x.pessoas[eu].checagemPendente = true));
      nav.reset({ index: 1, routes: [{ name: 'Casa' }, { name: 'Contatos' }] });
    }
    return false;
  };
  const avancar = () => {
    setRetomou(false);
    setPasso(passo + 1);
  };

  if (ajuda) {
    return (
      <Tela rodape={<Botao texto="Voltar ao início" onPress={() => nav.navigate('Casa')} />}>
        <T tipo="titulo">Vamos parar as perguntas por aqui.</T>
        <T>O que você escreveu parece pesado, e você não precisa carregar isso só. O CVV conversa com você agora, pelo 188, em ligação gratuita.</T>
        <ListaContatos />
      </Tela>
    );
  }

  if (passo < total) {
    const id = fila[passo];
    const q = RETOMADA[id];
    const seguir = (novas: Record<number, Cena>, resta: number[], tempos = ritmo) => {
      setCenas(novas);
      setRitmo(tempos);
      setFila(resta);
      setRetomou(false);
      // Pular traz a próxima da fila para o mesmo lugar. Só acaba quando não há outra.
      const proximo = resta === fila ? passo + 1 : passo;
      if (proximo >= quantas(resta)) {
        // Na prévia, quem experimenta toca depressa de propósito, e isso não conta.
        const noRitmo = config.previa ? [] : Object.keys(novas).flatMap((k) => tempos[+k] ?? []);
        agir((x, em) => A.concluirRevisao(x, eu, g, novas, em, noRitmo));
        setRitmo({});
        return setPasso(quantas(resta));
      }
      setPasso(proximo);
    };
    return (
      <Tela voltar={voltar} titulo={G.nome}>
        {retomou ? (
          <Bloco fundo={cor.solClaro}>
            <T>Você voltou de onde parou. O que já marcou está guardado.</T>
            <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto="Começar de novo" onPress={recomecar} />
          </Bloco>
        ) : passo === 0 ? (
          <Bloco fundo={cor.ceuClaro}>
            <T>{CINCO.porque}</T>
            <T>{CINCO.impar}</T>
          </Bloco>
        ) : null}
        <T tipo="pequeno">Pergunta {passo + 1} de {total}</T>
        <Entra key={id} de="lado" style={{ gap: 16 }}>
          <T tipo="titulo">{q.tela}</T>
          <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
            {A.ordemDasCenas(eu, id, 50).map((c, posicao) => (
              <Escolha key={c} marcado={cenas[id] === c} texto={q.cenas[c]} onPress={() => seguir({ ...cenas, [id]: c }, fila, { ...ritmo, [id]: { posicao, ms: Date.now() - abriu.current } })} />
            ))}
          </View>
        </Entra>
        <Botao jeito="texto" texto="Trocar esta pergunta" onPress={() => {
          const { [id]: _fora, ...resto } = cenas;
          seguir(resto, fila.filter((x) => x !== id));
        }} />
        <Exemplo vez={passo} />
      </Tela>
    );
  }

  if (passo === total) {
    const guardarConclusao = (t: string) => {
      agir((x, em) => void x.pessoas[eu].guardados.push({ id: String(em), texto: A.limparTexto(x, eu, t), em, de: g }));
      setEscreveu(true);
    };
    const [n, perto] = [Object.keys(cenas).length, Object.values(cenas).filter((c) => c >= 2).length];
    const marcou = !n ? '' : ladoDe(cenas) === 'perto' ? CINCO.perto(perto, n) : CINCO.longe(n - perto, n);
    return (
      <Tela voltar={voltar} titulo={G.nome}>
        {marcou ? <Bloco fundo={cor.ceuClaro}><T tipo="sub">{marcou}</T><T tipo="pequeno">Só você vê.</T></Bloco> : null}
        <T tipo="titulo">Depois de olhar de novo, o que você conclui?</T>
        <T>Suas respostas foram atualizadas. O nível do casal muda quando os dois tiverem revisto.</T>
        <Campo rotulo="Sua conclusão" valor={texto} mudar={setTexto} dica="Só você vê" linhas={4} />
        <Botao texto="Guardar e continuar" desligado={!texto.trim()} onPress={() => {
          if (!seguro(texto)) return;
          guardarConclusao(texto);
          avancar();
        }} />
        <Botao jeito="texto" texto="Continuar sem escrever" onPress={avancar} />
      </Tela>
    );
  }
  if (passo === total + 1 && podeCasal) {
    return (
      <Tela titulo={G.nome}>
        <ParaOPar
          key="pedido"
          pergunta={`Você quer pedir algo a ${nomePar}?`}
          passos={PEDIDO.passos(nomePar)}
          sobre={PEDIDO.escrever(nomePar)}
          sim="Sim, escrever um pedido"
          escreva={`O que você quer pedir a ${nomePar}?`}
          rotulo="Seu pedido"
          dica={PEDIDO.dica}
          maximo={160}
          nomePar={nomePar}
          texto={texto}
          mudar={setTexto}
          seguro={seguro}
          enviar={() => { const id = A.novoId(); fazer('pedir', { id, texto, tipo: 'tarefa' }); setEnviados([...enviados, { tipo: 'pedido', id, texto }]); avancar(); }}
          pular={avancar}
          extra={ideia ? <Bloco fundo={cor.ceuClaro}><T tipo="forte">Uma opção entre outras</T><T>{G.ideia}</T><T>Faz sentido para vocês, ou você faria de outro jeito?</T></Bloco> : <Botao jeito="texto" texto="Quero ver uma ideia" onPress={() => setIdeia(true)} />}
        />
      </Tela>
    );
  }
  if (passo === total + 2 && podeCasal) {
    return (
      <Tela titulo={G.nome}>
        {enviados.length ? <Bloco fundo={cor.ceuClaro}><T tipo="sub">{PEDIDO.enviado(nomePar)}</T><T>“{enviados.at(-1)!.texto.trim()}”</T></Bloco> : null}
        <ParaOPar
          key="frase"
          pergunta={`Quer mostrar a ${nomePar} uma frase sobre este tema?`}
          explica="Se você não quiser, tudo o que escreveu continua só com você."
          sim="Sim, escrever uma frase"
          escreva={`Que frase ${nomePar} vai ler?`}
          rotulo="Frase para enviar"
          dica="Uma frase sua"
          maximo={200}
          onde="A frase aparece no Retrato e na História."
          nomePar={nomePar}
          texto={texto}
          mudar={setTexto}
          seguro={seguro}
          enviar={() => { const id = A.novoId(); fazer('podeLevar', { id, texto, g }); setEnviados([...enviados, { tipo: 'frase', id, texto }]); avancar(); }}
          pular={avancar}
        />
      </Tela>
    );
  }
  return (
    <Tela fundo={cor.ceuClaro} rodape={<Botao texto="Voltar ao tema" onPress={() => nav.navigate('Grupo', { g })} />}>
      {escreveu ? <Descoberta o="guardada" fundo={cor.branco} /> : null}
      <T tipo="grande">{enviados.length ? `Pronto. Só isto foi para ${nomePar}:` : escreveu ? 'Guardado só para você.' : 'Pronto. Suas respostas foram atualizadas.'}</T>
      {enviados.map((x) => (
        <Bloco key={x.id} fundo={cor.branco}>
          <T tipo="forte">{x.tipo === 'frase' ? 'Sua frase' : 'Seu pedido'}</T>
          <T>“{x.texto.trim()}”</T>
          {x.tipo === 'pedido' ? <T tipo="pequeno">{PEDIDO.depois(nomePar)}</T> : null}
          <Botao jeito="contorno" texto="Desfazer o envio" leitura={`Desfazer o envio: ${x.texto.trim()}`} onPress={() => {
            if (x.tipo === 'frase') fazer('apagarDoCasal', { tipo: 'frase', id: x.id });
            else fazer('cancelarPedido', { id: x.id });
            setEnviados(enviados.filter((y) => y.id !== x.id));
          }} />
        </Bloco>
      ))}
      {escreveu ? <T>O que você escreveu para si fica em Meus escritos.</T> : null}
    </Tela>
  );
}
