import { DIAS } from '../content/dias';
import { tempoJuntos } from '../core/inicioJuntos';
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Svg, { Circle, Path, Text as TextoSvg } from 'react-native-svg';
import { ITENS, LISTA } from '../content/itens';
import { COMBINADOS, JUNTOS, OLHAR } from '../content/juntos';
import { QUEM } from '../content/quem';
import { SONHOS } from '../content/textos';
import * as A from '../core/acoes';
import { NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, suspenso } from '../core/casal';
import { config } from '../core/config';
import { marcadosEm, precisaDoPar, primeiroOsMeus } from '../core/itens';
import { abertos, abrirJunto, completo, conviteDe, deQuemFala, diasDaPergunta, emAberto, fechou, horaDeFechar, juntoDa, marcarNaSemana, oQueMarcar, prontos, proximaPergunta, textoDo, vezDe, viraConvite, type ComData } from '../core/juntos';
import { contarAcao } from '../core/preencher';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import type { Estado, ItemId, Junto, Quem } from '../core/tipos';
import { Bloco, Botao, Campo, Linha, T, Tela } from '../ui/base';
import { Icone } from '../ui/icones';
import { useLoja } from '../ui/loja';
import { useRascunho } from '../ui/rascunho';
import { MeuHorario, Opcao } from '../ui/lembrar';
import { AvisosDeJuntos } from '../ui/avisosJuntos';
import { dataCurta, periodo } from '../ui/tempo';
import { ConversasEmNumeros, Coracao, TOM_DA_CONVERSA } from '../ui/emNumeros';
import { Abre, Regras } from '../ui/regras';
import { cor, fonte } from '../ui/tema';
import { resumoDosCombinados } from './combinados';
import { resumoDoJogo } from './quem';
import { DATAS } from '../content/datas';
import { resumoDasDatas } from './datas';
import { resumoDosSonhos } from './sonhos';

/** O que dizer na lista, sem cobrar ninguém. */
function useResumo(tipo: ComData) {
  const { e, eu, par, agora } = useLoja();
  const x = emAberto(e, tipo, agora)[0];
  if (!x) return '';
  const nome = e.pessoas[par].apelido;
  if (prontos(e, eu).some((y) => y.tipo === tipo)) return tipo === 'pergunta' ? JUNTOS.pergunta.prontas : 'O desenho de vocês está pronto.';
  if (completo(x)) return tipo === 'pergunta' ? JUNTOS.pergunta.proxima(proximaPergunta(e, agora)) : 'O desta semana já está aberto.';
  if (x.partes[eu]) return tipo === 'pergunta' ? 'Sua resposta está guardada' : 'A sua semana está fechada';
  if (x.partes[par]) return `${nome} já ${tipo === 'pergunta' ? 'respondeu' : 'fechou a semana'}`;
  const n = tipo === 'cartao' ? (e.pessoas[eu].contagens?.[x.vez] ?? 0) : 0;
  if (n) return horaDeFechar(x, agora) ? JUNTOS.cartao.domingo : JUNTOS.cartao.noInicio(textoDo(x), n);
  return JUNTOS[tipo].agora(textoDo(x));
}

function resumoDosDias(e: Estado, eu: Quem, agora: number): string {
  const { inicioJuntos: dia, inicioProposto: x } = e.casal;
  if (x && x.de !== eu) return DIAS.resumoConfirmar;
  const formato = e.pessoas[eu].formatoDosDias;
  return dia ? DIAS.resumo(tempoJuntos(dia, formato ?? 'dias', agora).n, formato) : x ? DIAS.resumoMarcada : '';
}

const DO_CASAL: ItemId[] = ['combinados', 'jogo', 'pergunta', 'cartao', 'dias', 'importantes', 'sonhos', 'olhar'];

/** Os combinados, o jogo e as três pausas da tela inicial, cada uma com o que ela serve para fazer. O que a pessoa marcou na configuração vem antes. Sem casal, ficam só as que são da própria pessoa. */
export function UmTempo() {
  const nav = useNavigation();
  const { e, eu, p, agora } = useLoja();
  const [pergunta, cartao] = [useResumo('pergunta'), useResumo('cartao')];
  const junto = e.casal.ativo && !suspenso(e);
  // O que a pessoa marcou e só funciona a dois já aparece, com o que falta.
  const esperando = e.casal.ativo ? [] : marcadosEm(p.quero).filter((x) => DO_CASAL.includes(x) && precisaDoPar(x));
  const linhas = {
    combinados: { titulo: COMBINADOS.nome, detalhe: COMBINADOS.serve, agora: resumoDosCombinados(e, eu, agora), onPress: () => nav.navigate('Combinados') },
    jogo: { titulo: QUEM.nome, detalhe: QUEM.serve, agora: resumoDoJogo(e, eu, agora), onPress: () => nav.navigate('Quem') },
    pergunta: { titulo: JUNTOS.pergunta.nome, detalhe: JUNTOS.pergunta.serve, agora: pergunta, onPress: () => nav.navigate('Juntos') },
    cartao: { titulo: JUNTOS.cartao.nome, detalhe: JUNTOS.cartao.serve, agora: cartao, onPress: () => nav.navigate('Cartao') },
    dias: { titulo: DIAS.nome, detalhe: DIAS.serve, agora: resumoDosDias(e, eu, agora), onPress: () => nav.navigate('Dias') },
    importantes: { titulo: DATAS.nome, detalhe: DATAS.serve, agora: resumoDasDatas(e, eu, agora), onPress: () => nav.navigate('Datas') },
    sonhos: { titulo: SONHOS.titulo, detalhe: SONHOS.sobre, agora: resumoDosSonhos(p), onPress: () => nav.navigate('Sonhos') },
    olhar: { titulo: OLHAR.nome, detalhe: OLHAR.serve, onPress: () => nav.navigate('Olhar') },
  };
  return (
    <View>
      <T tipo="titulo" style={{ marginTop: 12, marginBottom: 4 }}>{junto ? JUNTOS.titulo : OLHAR.sozinho.titulo}</T>
      <T>{junto ? JUNTOS.sobre : OLHAR.sozinho.sobre}</T>
      {primeiroOsMeus(junto ? DO_CASAL : ['importantes', 'sonhos', 'olhar'], p.quero).map((x) => <Linha key={x} esquerda={<Icone qual={x} />} {...linhas[x as keyof typeof linhas]} />)}
      {esperando.length ? <T tipo="sub" style={{ marginTop: 16 }}>{LISTA.esperando}</T> : null}
      {esperando.map((x) => <Linha key={x} esquerda={<Icone qual={x} />} titulo={ITENS[x].nome} detalhe={ITENS[x].como} onPress={() => nav.navigate('Convite')} />)}
    </View>
  );
}

export function Fora({ titulo }: { titulo: string }) {
  return (
    <Tela voltar ajuda titulo={titulo}>
      <T tipo="titulo">{NAO_DISPONIVEL}</T>
      <T>{NAO_DISPONIVEL_EXPLICA}</T>
    </Tela>
  );
}

const quandoFoi = (x: Junto) => dataCurta(Math.max(x.partes.A!.em, x.partes.B!.em));

/**
 * Os números primeiro, a pedido do produto. Depois, uma pergunta por vez, enquanto ela espera a pessoa. Respondida, encolhe para uma linha; aberta pelos dois, vai para as guardadas.
 * Nada chega ao par antes de "Enviar", e nada aparece antes de os dois enviarem.
 */
export function Juntos() {
  const { e, eu, agora } = useLoja();
  const nav = useNavigation();
  const [mais, setMais] = useState(false);
  /** A que a pessoa abriu agora continua inteira no lugar, até ela sair da página. */
  const [abriu, setAbriu] = useState<string[]>([]);
  // Com uma resposta para conferir, a seta volta um passo antes de sair.
  const atras = useRef<(() => void) | null>(null);
  if (!e.casal.ativo || suspenso(e)) return <Fora titulo={JUNTOS.pergunta.nome} />;
  const J = JUNTOS.pergunta;
  const dias = diasDaPergunta(e, agora);
  const deAgora = emAberto(e, 'pergunta', agora);
  const outras = prontos(e, eu).filter((x) => x.tipo === 'pergunta' && !deAgora.some((y) => y.id === x.id));
  const jaAbertas = abertos(e, eu, 'pergunta');
  const naMao = [...deAgora, ...outras, ...jaAbertas.filter((x) => abriu.includes(x.id) && x.id !== deAgora[0].id)].filter((x) => abriu.includes(x.id) || !jaAbertas.some((y) => y.id === x.id));
  const guardadas = jaAbertas.filter((x) => !abriu.includes(x.id));
  return (
    <Tela voltar={() => (atras.current ? atras.current() : nav.goBack())} ajuda titulo={J.nome}>
      <ConversasEmNumeros />
      <View>
        <T>{J.como}</T>
        <Abre nome={J.funciona} linhas={[`${J.titulo(dias.length)}.`, J.quando(dias, proximaPergunta(e, agora)), J.depois]} />
      </View>
      {naMao.map((x, i) => <NaMao key={x.id} x={x} primeira={!i} quando={x.id === deAgora[0].id ? J.deAgora : J.deAntes} atras={atras} aoAbrir={() => setAbriu((l) => [...l, x.id])} />)}
      {naMao.some((x) => x.id === deAgora[0].id) ? null : <T tipo="forte">{J.proxima(proximaPergunta(e, agora))}</T>}
      {guardadas.length ? (
        <Bloco style={{ gap: 0 }}>
          <T tipo="sub" style={{ marginBottom: 6 }}>{J.guardadas(guardadas.length)}</T>
          {guardadas.slice(0, mais ? undefined : config.juntos.guardadasNaTela).map((x) => <Guardada key={x.id} x={x} />)}
          {guardadas.length > config.juntos.guardadasNaTela && !mais ? <Botao jeito="texto" texto={J.ver(guardadas.length)} onPress={() => setMais(true)} /> : null}
        </Bloco>
      ) : null}
      <AvisosDeJuntos tipo="pergunta" />
    </Tela>
  );
}
/** As duas respostas, como em uma conversa: a da pessoa à direita. */
function Falas({ x, so }: { x: Junto; /** Só a desta pessoa. */ so?: Quem }) {
  const { e, eu, par } = useLoja();
  return (
    <View style={{ gap: 8 }}>
      {([eu, par] as const).filter((q) => !so || q === so).map((q) => (
        <View key={q} style={{ alignSelf: q === eu ? 'flex-end' : 'flex-start', maxWidth: '90%', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 16, backgroundColor: q === 'A' ? cor.solClaro : cor.ceuClaro }}>
          <T tipo="pequeno">{e.pessoas[q].apelido}</T>
          <T>{x.partes[q]!.texto}</T>
        </View>
      ))}
    </View>
  );
}

function TirarResposta({ x }: { x: Junto }) {
  const { eu, agir, fazer } = useLoja();
  const [apagar, setApagar] = useState(false);
  const J = JUNTOS.pergunta;
  const pronta = completo(x);
  const tirar = () => {
    agir((y) => contarAcao(y, eu, 'perguntas:apagou'));
    fazer('apagarDoCasal', { tipo: 'junto', id: x.id });
  };
  if (!apagar) return <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto={pronta ? J.apagar : J.retirar} onPress={() => setApagar(true)} />;
  return (
    <Bloco fundo={cor.cinza}>
      <T>{pronta ? J.apagarAviso : 'A sua resposta sai daqui, e você pode escrever outra.'}</T>
      <Botao texto={pronta ? 'Apagar agora' : 'Retirar agora'} onPress={tirar} />
      <Botao jeito="texto" texto="Voltar" onPress={() => setApagar(false)} />
    </Bloco>
  );
}

/** Uma conversa que os dois já abriram, em uma linha. O coração tem a cor do assunto no gráfico. */
function Guardada({ x }: { x: Junto }) {
  const { p } = useLoja();
  // Quem deixou um convite pela metade volta direto para ele.
  const [aberta, setAberta] = useState(!!lerRascunho(p, `convite-${x.id}`));
  const texto = textoDo(x);
  return (
    <View>
      <Linha sigiloso esquerda={<Coracao t={22} tom={TOM_DA_CONVERSA[deQuemFala(texto)]} />} titulo={texto} detalhe={quandoFoi(x)} aberta={aberta} onPress={() => setAberta(!aberta)} />
      {aberta ? <View style={{ gap: 10, paddingVertical: 14 }}><Falas x={x} /><Combinar x={x} /><TirarResposta x={x} /></View> : null}
    </View>
  );
}

/** A pergunta que ainda está com a pessoa: para responder, à espera da outra resposta, pronta para abrir ou recém-aberta. */
function NaMao({ x, primeira, quando, atras, aoAbrir }: { x: Junto; /** Só a primeira já vem inteira. */ primeira: boolean; quando: string; atras: RefObject<(() => void) | null>; aoAbrir: () => void }) {
  const nav = useNavigation();
  const { e, eu, par, p, agir, fazer } = useLoja();
  const chave = `junto-${x.id}`;
  const salvo = lerRascunho<string>(p, chave) ?? '';
  const [texto, setTexto] = useState(salvo);
  const [confere, setConfere] = useState(false);
  const [inteira, setInteira] = useState(primeira || !!salvo);
  const minha = x.partes[eu];
  const pronta = completo(x);
  const J = JUNTOS.pergunta;
  const nome = e.pessoas[par].apelido || 'Seu par';
  const limpar = useRascunho<string>(!minha && texto.trim() ? texto : null, (v) => agir((y, em) => guardarRascunho(y, eu, chave, v, em)));
  const conferindo = confere && !minha;
  useEffect(() => {
    if (!conferindo) return;
    atras.current = () => setConfere(false);
    return () => void (atras.current = null);
  }, [atras, conferindo]);
  const pergunta = <View style={{ gap: 4 }}><T tipo="pequeno">{quando}</T><T tipo="titulo">{textoDo(x)}</T></View>;
  if (pronta && !fechou(e, eu, x)) {
    return (
      <Bloco style={{ gap: 14 }}>
        {pergunta}
        <Falas x={x} />
        <View style={{ gap: 4 }}><T tipo="forte">{J.conversa}</T><T>{J.conversaComo}</T></View>
        <Combinar x={x} />
        <TirarResposta x={x} />
      </Bloco>
    );
  }
  if (pronta) {
    return (
      <Bloco fundo={cor.solClaro} style={{ gap: 14 }}>
        {pergunta}
        <T>{J.prontas}</T>
        <Botao texto="Abrir as duas" onPress={() => { agir((y) => abrirJunto(y, eu, x.id)); aoAbrir(); }} />
        <TirarResposta x={x} />
      </Bloco>
    );
  }
  const linha = (detalhe: string, dentro?: ReactNode) => (
    <Bloco style={{ paddingVertical: 4, gap: 0 }}>
      <Linha sigiloso solta titulo={textoDo(x)} detalhe={detalhe} aberta={inteira} onPress={() => setInteira(!inteira)} />
      {inteira ? dentro : null}
    </Bloco>
  );
  if (minha) return linha(J.espera(nome), <View style={{ gap: 10, paddingBottom: 14 }}><Falas x={x} so={eu} /><TirarResposta x={x} /></View>);
  if (!inteira) return linha(x.partes[par] ? J.jaRespondeu(nome) : quando);
  const limpo = A.limparTexto(e, eu, texto);
  /** Sinal de violência ou de risco leva à ajuda, em particular. Nada é enviado nem fica no rascunho. */
  const conferir = () => {
    const s = agir((y) => A.conferirTexto(y, eu, texto));
    if (!s.violencia && !s.vida) return setConfere(true);
    setTexto('');
    nav.navigate('Contatos');
  };
  const enviar = () => {
    fazer('guardarJunto', { tipo: 'pergunta', vez: x.vez, texto: limpo });
    limpar();
    setTexto('');
    setConfere(false);
    setInteira(false);
  };
  return (
    <Bloco style={{ gap: 14 }}>
      {pergunta}
      {conferindo ? (
        <>
          <Bloco fundo={eu === 'A' ? cor.solClaro : cor.ceuClaro} style={{ gap: 4 }}>
            <T tipo="pequeno">{J.confere(nome)}</T>
            <T>“{limpo}”</T>
          </Bloco>
          <Botao texto="Enviar" onPress={enviar} />
          <Botao jeito="contorno" texto="Mudar" onPress={() => setConfere(false)} />
        </>
      ) : (
        <>
          {x.partes[par] ? <T>{J.jaRespondeu(nome)}</T> : null}
          <Campo rotulo="Sua resposta" valor={texto} mudar={setTexto} dica="Uma frase já basta" linhas={2} maximo={config.juntos.letras} />
          <T tipo="pequeno">{J.aviso(nome)} {J.rascunho}</T>
          <Botao texto="Continuar" desligado={!texto.trim()} onPress={conferir} />
        </>
      )}
    </Bloco>
  );
}

/** Da resposta para algo que os dois fazem: é um convite, e só vira combinado com o sim do par. O lembrete vem depois, um para cada. */
function Combinar({ x }: { x: Junto }) {
  const nav = useNavigation();
  const { e, eu, par, p, agora, agir, fazer } = useLoja();
  const C = JUNTOS.pergunta.combinar;
  const comeco = viraConvite(x);
  const chave = `convite-${x.id}`;
  const salvo = lerRascunho<string>(p, chave) ?? '';
  const [texto, setTexto] = useState(salvo);
  const [fase, setFase] = useState<'ver' | 'escrever' | 'conferir'>(salvo ? 'escrever' : 'ver');
  const [de, setDe] = useState(eu);
  const limpar = useRascunho<string>(fase !== 'ver' && texto.trim() ? texto : null, (v) => agir((y, em) => guardarRascunho(y, eu, chave, v, em)));
  const nome = e.pessoas[par].apelido || 'Seu par';
  const feito = conviteDe(e, x, agora);
  if (feito?.situacao === 'aceito') return <Bloco fundo={cor.solClaro}><T tipo="forte">{C.feito}</T><T>{feito.proposta ?? feito.texto}</T><MeuHorario id={feito.id} /></Bloco>;
  if (feito) {
    const minhaVez = feito.situacao === 'outra_proposta' ? feito.de === eu : feito.de !== eu;
    return (
      <Bloco fundo={cor.solClaro}>
        <T tipo="forte">{feito.proposta ?? feito.texto}</T>
        <T>{!minhaVez ? C.enviado(nome) : feito.situacao === 'outra_proposta' ? C.proposta : C.recebido(nome)}</T>
        {minhaVez ? <Botao texto={COMBINADOS.ver} onPress={() => nav.navigate('Combinados')} /> : null}
      </Bloco>
    );
  }
  if (!comeco) return null;
  const usar = (q: typeof eu) => {
    setDe(q);
    setTexto(`${comeco}: ${x.partes[q]!.texto}`.slice(0, 160));
  };
  if (fase === 'ver') return <Botao texto={C.botao} onPress={() => { usar(eu); setFase('escrever'); }} />;
  const limpo = A.limparTexto(e, eu, texto);
  /** O mesmo cuidado de tudo o que vai para o par. */
  const conferir = () => {
    const s = agir((y) => A.conferirTexto(y, eu, texto));
    if (!s.violencia && !s.vida) return setFase('conferir');
    setTexto('');
    setFase('ver');
    nav.navigate('Contatos');
  };
  const enviar = () => {
    fazer('pedir', { id: `${x.id}-${A.novoId()}`, texto: limpo, tipo: 'tarefa' });
    limpar();
    setTexto('');
    setFase('ver');
  };
  return (
    <Bloco fundo={cor.solClaro} style={{ gap: 12 }}>
      {fase === 'escrever' ? (
        <>
          <T tipo="sub">{C.titulo}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Opcao marcado={de === eu} t={C.minha} f={() => usar(eu)} />
            <Opcao marcado={de === par} t={C.dele(nome)} f={() => usar(par)} />
          </View>
          <Campo rotulo={C.titulo} valor={texto} mudar={setTexto} linhas={3} maximo={160} />
          <T tipo="pequeno">{C.explica(nome)}</T>
          <Botao texto="Continuar" desligado={!texto.trim()} onPress={conferir} />
          <Botao jeito="texto" texto="Voltar" onPress={() => { setTexto(''); setFase('ver'); }} />
        </>
      ) : (
        <>
          <T tipo="forte">{JUNTOS.pergunta.confere(nome)}</T>
          <T>“{limpo}”</T>
          <Botao texto="Enviar convite" onPress={enviar} />
          <Botao jeito="contorno" texto="Mudar" onPress={() => setFase('escrever')} />
        </>
      )}
    </Bloco>
  );
}

/** Uma pessoa no centro e um risco para cada marca dela. Os riscos variam de tamanho só para parecer feito à mão. */
function Riscos({ nome, n, tom, letra, x, y, r = 32 }: { nome: string; n: number; tom: string; letra: string; x: number; y: number; r?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 2 * Math.PI - Math.PI / 2;
        const [de, ate] = [r + 7, r + 7 + [20, 12, 27, 15, 23][i % 5]];
        return <Path key={i} d={`M${x + Math.cos(a) * de} ${y + Math.sin(a) * de}L${x + Math.cos(a) * ate} ${y + Math.sin(a) * ate}`} stroke={tom} strokeWidth={n > 24 ? 3.5 : 6} strokeLinecap="round" />;
      })}
      <Circle cx={x} cy={y} r={r} fill={tom} />
      <TextoSvg x={x} y={y + 5} fill={letra} fontSize={nome.length > 6 ? 11 : 15} fontFamily={fonte.forte} textAnchor="middle">{nome.length > 9 ? `${nome.slice(0, 8)}…` : nome}</TextoSvg>
    </>
  );
}
const AZUL = '#1F78BF';

function DesenhoDosDois({ x }: { x: Junto }) {
  const { e } = useLoja();
  const [a, b] = [e.pessoas.A.apelido, e.pessoas.B.apelido];
  const [n, m] = [x.partes.A!.n!, x.partes.B!.n!];
  const frase = JUNTOS.cartao.cada(a, JUNTOS.cartao.quantas(n, oQueMarcar(x)), b, JUNTOS.cartao.quantas(m, oQueMarcar(x)));
  return (
    <>
      <Svg width="100%" height={230} viewBox="0 0 320 230" accessibilityLabel={frase}>
        <Riscos nome={a} n={n} tom={cor.coral} letra={cor.tinta} x={98} y={84} />
        <Riscos nome={b} n={m} tom={AZUL} letra={cor.branco} x={222} y={146} />
      </Svg>
      <T>{frase}</T>
      <Regras o="desenho" de={JUNTOS.cartao.nome} />
      <T tipo="sub">{JUNTOS.cartao.pergunta}</T>
    </>
  );
}

/** Cada um marca no próprio celular o que aconteceu de bom na semana. O desenho dos dois só aparece quando os dois fecham. */
export function Cartao() {
  const { e, eu, p, agora } = useLoja();
  if (!e.casal.ativo || suspenso(e)) return <Fora titulo={JUNTOS.cartao.nome} />;
  const semana = vezDe(e, 'cartao', agora);
  const passada = juntoDa(e, 'cartao', semana - 1);
  const lista = emAberto(e, 'cartao', agora);
  // A semana passada continua ali enquanto alguém tiver começado.
  if (!completo(passada) && p.contagens?.[semana - 1] && !lista.some((x) => x.id === passada.id)) lista.push(passada);
  lista.push(...prontos(e, eu).filter((x) => x.tipo === 'cartao' && !lista.some((y) => y.id === x.id)));
  const antigos = abertos(e, eu, 'cartao').filter((x) => x.id !== lista[0]?.id);
  return (
    <Tela voltar ajuda titulo={JUNTOS.cartao.nome}>
      <T>{JUNTOS.cartao.explica}</T>
      <T tipo="pequeno">{JUNTOS.cartao.exemplo} {JUNTOS.cartao.porque}</T>
      {lista.map((x) => <UmCartao key={x.id} x={x} />)}
      <AvisosDeJuntos tipo="cartao" />
      {antigos.length ? <T tipo="sub" style={{ marginTop: 16 }}>Os que vocês já abriram</T> : null}
      {antigos.slice(0, 8).map((x) => <UmCartao key={x.id} x={x} />)}
    </Tela>
  );
}

/** A segunda-feira da semana contada desde 1970, no calendário do aparelho. */
const segundaDa = (vez: number) => { const d = new Date(1970, 0, 1); d.setDate(d.getDate() + vez * 7 - 3); return d.getTime(); };

/** Os três passos, com o de agora em destaque. */
function Passos({ agora }: { agora: number }) {
  const J = JUNTOS.cartao;
  return (
    <View style={{ gap: 8 }}>
      {J.passos.map((texto, i) => (
        <View key={i} accessible accessibilityLabel={`${i === agora ? `${J.hoje}. ` : ''}${texto}`} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 10, borderRadius: 14, backgroundColor: i === agora ? cor.branco : 'transparent' }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: i === agora ? cor.sol : cor.branco, alignItems: 'center', justifyContent: 'center' }}><T tipo="forte" style={{ fontSize: 15, lineHeight: 20 }}>{i + 1}</T></View>
          <T tipo={i === agora ? 'forte' : undefined} style={{ flex: 1 }}>{i === agora ? `${J.hoje}: ${texto[0].toLowerCase()}${texto.slice(1)}` : texto}</T>
        </View>
      ))}
    </View>
  );
}

function UmCartao({ x }: { x: Junto }) {
  const { e, eu, p, agora, agir, fazer } = useLoja();
  const J = JUNTOS.cartao;
  const minha = x.partes[eu];
  const pronto = completo(x);
  const aberto = pronto && !fechou(e, eu, x);
  const n = p.contagens?.[x.vez] ?? 0;
  const item = oQueMarcar(x);
  const fechar = horaDeFechar(x, agora);
  const contar = (d: 1 | -1) => agir((y, em) => marcarNaSemana(y, eu, x.vez, d, em));
  const [tom, letra] = eu === 'A' ? [cor.coral, cor.tinta] : [AZUL, cor.branco];
  return (
    <Bloco fundo={cor.solClaro} style={{ gap: 12 }}>
      <T tipo="pequeno">Semana de {periodo(segundaDa(x.vez), segundaDa(x.vez + 1) - 1)}</T>
      <T tipo="titulo">{textoDo(x)}</T>
      {pronto ? null : <T>{J.vale(item.vale)}</T>}
      {aberto ? <DesenhoDosDois x={x} /> : pronto ? (
        <>
          <T>Vocês dois fecharam a semana.</T>
          <Botao texto="Abrir o desenho" onPress={() => agir((y) => abrirJunto(y, eu, x.id))} />
        </>
      ) : (
        <>
          <Svg width="100%" height={150} viewBox="0 0 320 150" accessibilityLabel={`Seu desenho, com ${minha?.n ?? n} riscos`}>
            <Riscos nome={p.apelido} n={minha?.n ?? n} tom={tom} letra={letra} x={160} y={75} />
          </Svg>
          <Regras o="desenho" de={JUNTOS.cartao.nome} />
          {minha ? (
            <>
              <T>{J.espera}</T>
              <Botao jeito="texto" texto={J.voltar} onPress={() => fazer('apagarDoCasal', { tipo: 'junto', id: x.id })} />
              <Passos agora={2} />
            </>
          ) : (
            <>
              <T>{n ? J.marcou(J.quantas(n, item)) : J.vazio}</T>
              <Botao jeito={fechar && n ? 'contorno' : 'cheio'} texto={J.marcar(item.uma, !!n)} desligado={n >= config.juntos.contagemMaxima} onPress={() => contar(1)} />
              {n ? <Botao jeito="texto" texto={J.tirar} onPress={() => contar(-1)} /> : null}
              <Passos agora={fechar && n ? 1 : 0} />
              <Botao jeito={fechar && n ? 'cheio' : 'contorno'} texto={n ? J.fechar : J.fecharVazia} onPress={() => fazer('guardarJunto', { tipo: 'cartao', vez: x.vez, n })} />
              <T tipo="pequeno">{J.aviso}</T>
            </>
          )}
        </>
      )}
    </Bloco>
  );
}
