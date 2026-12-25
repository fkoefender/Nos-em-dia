import { DIAS } from '../content/dias';
import { diasJuntos } from '../core/inicioJuntos';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Svg, { Circle, Path, Text as TextoSvg } from 'react-native-svg';
import { COMBINADOS, JUNTOS, OLHAR } from '../content/juntos';
import { QUEM } from '../content/quem';
import * as A from '../core/acoes';
import { NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, suspenso } from '../core/casal';
import { config } from '../core/config';
import { abertos, abrirJunto, completo, conviteDe, diasDaPergunta, emAberto, fechou, horaDeFechar, juntoDa, marcarNaSemana, oQueMarcar, prontos, proximaPergunta, textoDo, vezDe, viraConvite, type ComData } from '../core/juntos';
import { contarAcao } from '../core/preencher';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import type { Estado, Junto, Quem } from '../core/tipos';
import { Bloco, Botao, Campo, Linha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { useRascunho } from '../ui/rascunho';
import { MeuHorario, Opcao } from '../ui/lembrar';
import { AvisosDeJuntos } from '../ui/avisosJuntos';
import { dataCurta, periodo } from '../ui/tempo';
import { cor, fonte } from '../ui/tema';
import { resumoDosCombinados } from './combinados';
import { resumoDoJogo } from './quem';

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
  if (n) return horaDeFechar(x, agora) ? JUNTOS.cartao.domingo : JUNTOS.cartao.noInicio(JUNTOS.cartao.quantas(n, oQueMarcar(x)));
  return JUNTOS[tipo].agora(textoDo(x));
}

function resumoDosDias(e: Estado, eu: Quem, agora: number): string {
  const { inicioJuntos: dia, inicioProposto: x } = e.casal;
  if (x && x.de !== eu) return DIAS.resumoConfirmar;
  return dia ? DIAS.resumo(diasJuntos(dia, agora)) : x ? DIAS.resumoMarcada : '';
}

/** Um desenho por item, para reconhecer sem ler. */
function Icone({ qual }: { qual: 'combinados' | 'jogo' | 'pergunta' | 'cartao' | 'olhar' | 'dias' }) {
  return (
    <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: qual === 'cartao' || qual === 'combinados' ? cor.solClaro : cor.ceuClaro, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={36} height={36} viewBox="0 0 36 36">
        {qual === 'combinados' ? (
          <>
            <Path d="M7 8h22a3 3 0 0 1 3 3v17a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3z" fill={cor.branco} stroke={cor.tinta} strokeWidth={2.4} />
            <Path d="M4 14h28M12 4.5v6M24 4.5v6" stroke={cor.tinta} strokeWidth={2.4} strokeLinecap="round" />
            <Path d="M12.5 22l4 4 7.5-7.5" fill="none" stroke={cor.coral} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : qual === 'dias' ? (
          <>
            <Circle cx={13.5} cy={19} r={8.5} fill="none" stroke={cor.tinta} strokeWidth={2.6} />
            <Circle cx={22.5} cy={19} r={8.5} fill="none" stroke={cor.coral} strokeWidth={2.6} />
          </>
        ) : qual === 'jogo' ? (
          <>
            <Path d="M6.5 10.5l11-4a2.5 2.5 0 0 1 3.2 1.5l5.5 15a2.5 2.5 0 0 1-1.5 3.200l-11 4a2.5 2.5 0 0 1-3.2-1.500l-5.5-15a2.5 2.5 0 0 1 1.5-3.200z" fill={cor.ceu} />
            <Path d="M17.5 7h11A2.5 2.5 0 0 1 31 9.500v17a2.5 2.5 0 0 1-2.5 2.500h-11a2.5 2.5 0 0 1-2.5-2.500v-17A2.5 2.5 0 0 1 17.5 7z" fill={cor.branco} stroke={cor.tinta} strokeWidth={2.4} />
            <Path d="M20 14.600a3.2 3.2 0 1 1 4.6 3c-1 .5-1.5 1.1-1.5 2.2" fill="none" stroke={cor.coral} strokeWidth={2.6} strokeLinecap="round" />
            <Circle cx={23.1} cy={23.8} r={1.6} fill={cor.coral} />
          </>
        ) : qual === 'pergunta' ? (
          <>
            <Path d="M6 5h15a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-8l-5 4v-4H6a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z" fill={cor.sol} />
            <Path d="M16 13h14a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-2v4l-5-4h-7a4 4 0 0 1-4-4v-6a4 4 0 0 1 4-4z" fill={cor.ceu} />
          </>
        ) : qual === 'cartao' ? (
          <>
            {Array.from({ length: 10 }, (_, i) => {
              const a = (i / 10) * 2 * Math.PI - Math.PI / 2;
              const ate = i % 2 ? 14 : 17;
              return <Path key={i} d={`M${18 + Math.cos(a) * 10.5} ${18 + Math.sin(a) * 10.5}L${18 + Math.cos(a) * ate} ${18 + Math.sin(a) * ate}`} stroke={cor.coral} strokeWidth={2.6} strokeLinecap="round" />;
            })}
            <Circle cx={18} cy={18} r={7} fill={cor.coral} />
          </>
        ) : (
          <>
            <Path d="M3 18s5.5-9 15-9 15 9 15 9-5.5 9-15 9-15-9-15-9z" fill={cor.branco} stroke={cor.tinta} strokeWidth={2.4} strokeLinejoin="round" />
            <Circle cx={18} cy={18} r={5} fill={cor.tinta} />
          </>
        )}
      </Svg>
    </View>
  );
}

/** Os combinados, o jogo e as três pausas da tela inicial, cada uma com o que ela serve para fazer. Sem casal, fica só a que é da própria pessoa. */
export function UmTempo() {
  const nav = useNavigation();
  const { e, eu, agora } = useLoja();
  const [pergunta, cartao] = [useResumo('pergunta'), useResumo('cartao')];
  const junto = e.casal.ativo && !suspenso(e);
  return (
    <View>
      <T tipo="titulo" style={{ marginTop: 12, marginBottom: 4 }}>{junto ? JUNTOS.titulo : OLHAR.sozinho.titulo}</T>
      <T>{junto ? JUNTOS.sobre : OLHAR.sozinho.sobre}</T>
      {junto ? <Linha esquerda={<Icone qual="combinados" />} titulo={COMBINADOS.nome} detalhe={COMBINADOS.serve} agora={resumoDosCombinados(e, eu, agora)} onPress={() => nav.navigate('Combinados')} /> : null}
      {junto ? <Linha esquerda={<Icone qual="jogo" />} titulo={QUEM.nome} detalhe={QUEM.serve} agora={resumoDoJogo(e, eu, agora)} onPress={() => nav.navigate('Quem')} /> : null}
      {junto ? <Linha esquerda={<Icone qual="pergunta" />} titulo={JUNTOS.pergunta.nome} detalhe={JUNTOS.pergunta.serve} agora={pergunta} onPress={() => nav.navigate('Juntos')} /> : null}
      {junto ? <Linha esquerda={<Icone qual="cartao" />} titulo={JUNTOS.cartao.nome} detalhe={JUNTOS.cartao.serve} agora={cartao} onPress={() => nav.navigate('Cartao')} /> : null}
      {junto ? <Linha esquerda={<Icone qual="dias" />} titulo={DIAS.nome} detalhe={DIAS.serve} agora={resumoDosDias(e, eu, agora)} onPress={() => nav.navigate('Dias')} /> : null}
      <Linha esquerda={<Icone qual="olhar" />} titulo={OLHAR.nome} detalhe={OLHAR.serve} onPress={() => nav.navigate('Olhar')} />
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

/** Uma pergunta para os dois. Nada chega ao par antes de "Enviar", e nada aparece antes de os dois enviarem. */
export function Juntos() {
  const { e, eu, agora } = useLoja();
  const nav = useNavigation();
  const [mais, setMais] = useState(false);
  // Com uma resposta sendo escrita, a seta volta um passo antes de sair.
  const atras = useRef<(() => void) | null>(null);
  if (!e.casal.ativo || suspenso(e)) return <Fora titulo={JUNTOS.pergunta.nome} />;
  const dias = diasDaPergunta(e, agora);
  const agoraMesmo = emAberto(e, 'pergunta', agora);
  const outros = prontos(e, eu).filter((x) => x.tipo === 'pergunta' && !agoraMesmo.some((y) => y.id === x.id));
  const antigas = abertos(e, eu, 'pergunta').filter((x) => x.id !== agoraMesmo[0]?.id);
  return (
    <Tela voltar={() => (atras.current ? atras.current() : nav.goBack())} ajuda titulo={JUNTOS.pergunta.nome}>
      <Bloco fundo={cor.ceuClaro}>
        <T tipo="sub">{JUNTOS.pergunta.titulo(dias.length)}</T>
        <T>{JUNTOS.pergunta.como}</T>
        <T tipo="pequeno">{JUNTOS.pergunta.quando(dias, proximaPergunta(e, agora))}</T>
      </Bloco>
      {[...agoraMesmo, ...outros].map((x, i) => (
        <View key={x.id} style={{ gap: 14 }}>
          {i ? <T tipo="sub" style={{ marginTop: 16 }}>De alguns dias atrás</T> : null}
          <UmaPergunta x={x} atras={atras} />
        </View>
      ))}
      <AvisosDeJuntos tipo="pergunta" />
      {antigas.length ? <T tipo="sub" style={{ marginTop: 16 }}>As que vocês já abriram</T> : null}
      {antigas.slice(0, mais ? undefined : 3).map((x) => <Bloco key={x.id}><UmaPergunta x={x} curta /></Bloco>)}
      {antigas.length > 3 && !mais ? <Botao jeito="texto" texto={`Ver as ${antigas.length}`} onPress={() => setMais(true)} /> : null}
    </Tela>
  );
}

function UmaPergunta({ x, curta, atras }: { x: Junto; curta?: boolean; atras?: RefObject<(() => void) | null> }) {
  const nav = useNavigation();
  const { e, eu, par, p, agir, fazer } = useLoja();
  const chave = `junto-${x.id}`;
  const salvo = lerRascunho<string>(p, chave) ?? '';
  const [texto, setTexto] = useState(salvo);
  const [fase, setFase] = useState<'ver' | 'escrever' | 'conferir'>(salvo ? 'escrever' : 'ver');
  const [apagar, setApagar] = useState(false);
  const minha = x.partes[eu];
  const pronta = completo(x);
  const aberta = pronta && !fechou(e, eu, x);
  const J = JUNTOS.pergunta;
  useRascunho<string>(!minha && texto.trim() ? texto : null, (v) => agir((y, em) => guardarRascunho(y, eu, chave, v, em)));
  const escrevendo = fase !== 'ver' && !minha;
  useEffect(() => {
    if (!atras || !escrevendo) return;
    atras.current = () => setFase(fase === 'conferir' ? 'escrever' : 'ver');
    return () => void (atras.current = null);
  }, [atras, escrevendo, fase]);
  const limpo = A.limparTexto(e, eu, texto);
  /** Sinal de violência ou de risco leva à ajuda, em particular. Nada é enviado nem fica no rascunho. */
  const conferir = () => {
    const s = agir((y) => A.conferirTexto(y, eu, texto));
    if (!s.violencia && !s.vida) return setFase('conferir');
    setTexto('');
    setFase('ver');
    nav.navigate('Contatos');
  };
  const enviar = () => {
    fazer('guardarJunto', { tipo: 'pergunta', vez: x.vez, texto: limpo });
    setTexto('');
    setFase('ver');
  };
  const tirar = () => {
    agir((y) => contarAcao(y, eu, 'perguntas:apagou'));
    fazer('apagarDoCasal', { tipo: 'junto', id: x.id });
    setApagar(false);
  };
  return (
    <>
      {aberta || minha ? null : <T tipo="pequeno">{J.aviso}</T>}
      {curta && x.partes.A ? <T tipo="pequeno">{quandoFoi(x)}</T> : null}
      <T tipo={curta ? 'forte' : 'titulo'}>{textoDo(x)}</T>
      {!escrevendo ? (
        <>
          {curta ? null : <T tipo="sub">{J.respostas}</T>}
          {([eu, par] as const).map((q) => (
            <Bloco key={q} fundo={q === 'A' ? cor.solClaro : cor.ceuClaro} style={{ gap: 4 }}>
              <T tipo="forte">{e.pessoas[q].apelido}</T>
              <T>{aberta ? x.partes[q]!.texto : x.partes[q] ? 'Respondeu' : 'Ainda não'}</T>
            </Bloco>
          ))}
          {pronta && !aberta ? <Botao texto="Abrir as duas" onPress={() => agir((y) => abrirJunto(y, eu, x.id))} /> : null}
          {aberta && !curta ? <View style={{ gap: 4 }}><T tipo="sub">{J.conversa}</T><T>{J.conversaComo}</T></View> : null}
          {aberta ? <Combinar x={x} /> : null}
          {minha && !pronta ? <T>{J.espera}</T> : null}
          {minha ? (
            apagar ? (
              <Bloco fundo={cor.solClaro}>
                <T>{pronta ? J.apagarAviso : 'A sua resposta sai daqui, e você pode escrever outra.'}</T>
                <Botao texto={pronta ? 'Apagar agora' : 'Retirar agora'} onPress={tirar} />
                <Botao jeito="texto" texto="Voltar" onPress={() => setApagar(false)} />
              </Bloco>
            ) : <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto={pronta ? J.apagar : J.retirar} onPress={() => setApagar(true)} />
          ) : (
            <>
              <Botao texto={texto.trim() ? 'Continuar minha resposta' : 'Responder'} onPress={() => setFase('escrever')} />
            </>
          )}
        </>
      ) : fase === 'escrever' ? (
        <>
          <Campo rotulo="Sua resposta" valor={texto} mudar={setTexto} dica="Uma frase já basta" linhas={4} maximo={config.juntos.letras} />
          <Botao texto="Continuar" desligado={!texto.trim()} onPress={conferir} />
        </>
      ) : (
        <>
          <Bloco fundo={cor.solClaro}>
            <T tipo="forte">{J.confere(e.pessoas[par].apelido || 'Seu par')}</T>
            <T>“{limpo}”</T>
          </Bloco>
          <Botao texto="Enviar" onPress={enviar} />
          <Botao jeito="contorno" texto="Mudar" onPress={() => setFase('escrever')} />
        </>
      )}
    </>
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
  useRascunho<string>(fase !== 'ver' && texto.trim() ? texto : null, (v) => agir((y, em) => guardarRascunho(y, eu, chave, v, em)));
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
      <T>{JUNTOS.cartao.serve}</T>
      {lista.map((x) => <UmCartao key={x.id} x={x} />)}
      <T tipo="pequeno">{JUNTOS.cartao.aviso}</T>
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
              <Botao jeito={fechar && n ? 'cheio' : 'contorno'} texto={J.fechar} desligado={!n} onPress={() => fazer('guardarJunto', { tipo: 'cartao', vez: x.vez, n })} />
            </>
          )}
        </>
      )}
    </Bloco>
  );
}
