import { useEffect, useRef, useState, type RefObject } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Svg, { Circle, Path, Text as TextoSvg } from 'react-native-svg';
import { JUNTOS, OLHAR } from '../content/juntos';
import * as A from '../core/acoes';
import { NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, suspenso } from '../core/casal';
import { config } from '../core/config';
import { abertos, abrirJunto, completo, emAberto, fechou, juntoDa, prontos, proximaPergunta, textoDo, vezDe, type TipoJunto } from '../core/juntos';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import type { Junto } from '../core/tipos';
import { Bloco, Botao, Campo, Linha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { useRascunho } from '../ui/rascunho';
import { dataCurta } from '../ui/tempo';
import { cor, fonte } from '../ui/tema';

/** O que dizer na lista, sem cobrar ninguém. */
function useResumo(tipo: TipoJunto) {
  const { e, eu, par, agora } = useLoja();
  const x = emAberto(e, tipo, agora)[0];
  if (!x) return '';
  const nome = e.pessoas[par].apelido;
  if (prontos(e, eu).some((y) => y.tipo === tipo)) return tipo === 'pergunta' ? JUNTOS.pergunta.prontas : 'O desenho de vocês está pronto.';
  if (completo(x)) return tipo === 'pergunta' ? JUNTOS.pergunta.proxima(proximaPergunta(agora)) : 'O desta semana já está aberto.';
  if (x.partes[eu]) return tipo === 'pergunta' ? 'Sua resposta está guardada' : 'Sua parte está fechada';
  if (x.partes[par]) return `${nome} já ${tipo === 'pergunta' ? 'respondeu' : 'terminou'}`;
  return JUNTOS[tipo].agora(textoDo(x));
}

/** Um desenho por item, para reconhecer sem ler. */
function Icone({ qual }: { qual: 'pergunta' | 'cartao' | 'olhar' }) {
  return (
    <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: qual === 'cartao' ? cor.solClaro : cor.ceuClaro, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={36} height={36} viewBox="0 0 36 36">
        {qual === 'pergunta' ? (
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

/** As três pausas da tela inicial, cada uma com o que ela serve para fazer. Sem casal, fica só a que é da própria pessoa. */
export function UmTempo() {
  const nav = useNavigation();
  const { e } = useLoja();
  const [pergunta, cartao] = [useResumo('pergunta'), useResumo('cartao')];
  const junto = e.casal.ativo && !suspenso(e);
  return (
    <View>
      <T tipo="titulo" style={{ marginTop: 12, marginBottom: 4 }}>{junto ? JUNTOS.titulo : OLHAR.sozinho.titulo}</T>
      <T>{junto ? JUNTOS.sobre : OLHAR.sozinho.sobre}</T>
      {junto ? <Linha esquerda={<Icone qual="pergunta" />} titulo={JUNTOS.pergunta.nome} detalhe={JUNTOS.pergunta.serve} agora={pergunta} onPress={() => nav.navigate('Juntos')} /> : null}
      {junto ? <Linha esquerda={<Icone qual="cartao" />} titulo={JUNTOS.cartao.nome} detalhe={JUNTOS.cartao.serve} agora={cartao} onPress={() => nav.navigate('Cartao')} /> : null}
      <Linha esquerda={<Icone qual="olhar" />} titulo={OLHAR.nome} detalhe={OLHAR.serve} onPress={() => nav.navigate('Olhar')} />
    </View>
  );
}

function Fora({ titulo }: { titulo: string }) {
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
  const agoraMesmo = emAberto(e, 'pergunta', agora);
  const outros = prontos(e, eu).filter((x) => x.tipo === 'pergunta' && !agoraMesmo.some((y) => y.id === x.id));
  const antigas = abertos(e, eu, 'pergunta').filter((x) => x.id !== agoraMesmo[0]?.id);
  return (
    <Tela voltar={() => (atras.current ? atras.current() : nav.goBack())} ajuda titulo={JUNTOS.pergunta.nome}>
      {[...agoraMesmo, ...outros].map((x, i) => (
        <View key={x.id} style={{ gap: 14 }}>
          {i ? <T tipo="sub" style={{ marginTop: 16 }}>De alguns dias atrás</T> : null}
          <UmaPergunta x={x} atras={atras} />
        </View>
      ))}
      <T tipo="pequeno">{JUNTOS.pergunta.semana} {JUNTOS.pergunta.proxima(proximaPergunta(agora))}</T>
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
          {([eu, par] as const).map((q) => (
            <Bloco key={q} fundo={q === 'A' ? cor.solClaro : cor.ceuClaro} style={{ gap: 4 }}>
              <T tipo="forte">{e.pessoas[q].apelido}</T>
              <T>{aberta ? x.partes[q]!.texto : x.partes[q] ? 'Respondeu' : 'Ainda não'}</T>
            </Bloco>
          ))}
          {pronta && !aberta ? <Botao texto="Abrir as duas" onPress={() => agir((y) => abrirJunto(y, eu, x.id))} /> : null}
          {aberta && !curta ? <T tipo="sub">{J.conversa}</T> : null}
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
              <T>{J.comeca}</T>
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

/** Uma pessoa no centro e um risco para cada momento em que ela reparou. Os riscos variam de tamanho só para parecer feito à mão. */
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
  return (
    <>
      <Svg width="100%" height={230} viewBox="0 0 320 230" accessibilityLabel={JUNTOS.cartao.cada(a, n, b, m)}>
        <Riscos nome={a} n={n} tom={cor.coral} letra={cor.tinta} x={98} y={84} />
        <Riscos nome={b} n={m} tom={AZUL} letra={cor.branco} x={222} y={146} />
      </Svg>
      <T>{JUNTOS.cartao.cada(a, n, b, m)}</T>
      <T tipo="sub">{JUNTOS.cartao.pergunta}</T>
    </>
  );
}

/** Cada um conta no próprio celular o que reparou na semana. O desenho dos dois só aparece quando os dois fecham. */
export function Cartao() {
  const { e, eu, p, agora } = useLoja();
  if (!e.casal.ativo || suspenso(e)) return <Fora titulo={JUNTOS.cartao.nome} />;
  const semana = vezDe('cartao', agora);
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
      {antigos.length ? <T tipo="sub" style={{ marginTop: 16 }}>Os que vocês já abriram</T> : null}
      {antigos.slice(0, 8).map((x) => <UmCartao key={x.id} x={x} />)}
    </Tela>
  );
}

/** A segunda-feira da semana contada desde 1970, no calendário do aparelho. */
const segundaDa = (vez: number) => { const d = new Date(1970, 0, 1); d.setDate(d.getDate() + vez * 7 - 3); return d.getTime(); };

function UmCartao({ x }: { x: Junto }) {
  const { e, eu, p, agir, fazer } = useLoja();
  const J = JUNTOS.cartao;
  const minha = x.partes[eu];
  const pronto = completo(x);
  const aberto = pronto && !fechou(e, eu, x);
  const n = p.contagens?.[x.vez] ?? 0;
  const contar = (d: 1 | -1) => agir((y) => { const c = (y.pessoas[eu].contagens ??= {}); c[x.vez] = Math.max(0, Math.min(config.juntos.contagemMaxima, (c[x.vez] ?? 0) + d)); });
  const [tom, letra] = eu === 'A' ? [cor.coral, cor.tinta] : [AZUL, cor.branco];
  return (
    <Bloco fundo={cor.solClaro} style={{ gap: 12 }}>
      <T tipo="pequeno">Semana de {dataCurta(segundaDa(x.vez))}</T>
      <T tipo="titulo">{textoDo(x)}</T>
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
            </>
          ) : (
            <>
              <T>{J.sozinho(n)}</T>
              <Botao texto={J.reparei} desligado={n >= config.juntos.contagemMaxima} onPress={() => contar(1)} />
              {n ? <Botao jeito="texto" texto={J.tirar} onPress={() => contar(-1)} /> : null}
              <Botao jeito="contorno" texto={J.terminei} desligado={!n} onPress={() => fazer('guardarJunto', { tipo: 'cartao', vez: x.vez, n })} />
              <T tipo="pequeno">{J.comeca}</T>
            </>
          )}
        </>
      )}
    </Bloco>
  );
}
