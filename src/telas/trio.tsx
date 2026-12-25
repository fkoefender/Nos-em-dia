import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { grupo } from '../content/grupos';
import { CHAT, CONVERSA, IAMIGO, LEMBRAR, NOME_IA } from '../content/textos';
import * as A from '../core/acoes';
import { config } from '../core/config';
import { podeConversar } from '../core/conversas';
import { lerSinais } from '../core/seguranca';
import { Bloco, Botao, T, Tela } from '../ui/base';
import { Balao, Chat, Compositor, Recado } from '../ui/chat';
import { OpcoesDeLembrar, SEM_LEMBRAR, useGuardarLembrar } from '../ui/lembrar';
import { useLoja } from '../ui/loja';
import type { Rotas } from '../ui/rotas';
import { cor } from '../ui/tema';
import { Denunciar } from './denunciar';
import { Apagar } from './historia';
import { AceiteIA, EsperaConversa } from './limite';
import { ListaContatos } from './perguntas';

const IA_DOS_DOIS = 'A IA só participa se os dois aceitarem. Sem isso, a conversa acontece com as perguntas prontas, sem limite.';

const CURTO = { minHeight: 36, paddingVertical: 4 };

export function TelaTrio() {
  const nav = useNavigation();
  const g = useRoute<RouteProp<Rotas, 'Trio'>>().params?.g;
  const { e, eu, par, p, agora, agir, fazer, sinc } = useLoja();
  const [tentou, setTentou] = useState(false);
  const [texto, setTexto] = useState('');
  const [acabou, setAcabou] = useState(false);
  const [lembrar, setLembrar] = useState(SEM_LEMBRAR);
  const guardarLembrar = useGuardarLembrar();
  const [negou, setNegou] = useState('');
  const t = A.trioAtual(e, agora);
  const nomes = { A: e.pessoas.A.apelido, B: e.pessoas.B.apelido };
  const casa = () => nav.navigate('Casa');

  if (t?.contatos) {
    return (
      <Tela rodape={<Botao texto="Voltar ao início" onPress={() => { fazer('trioEncerrar'); casa(); }} />}>
        <T tipo="titulo">A conversa terminou por aqui.</T>
        <T>Cada um pode seguir no modo separado. Estes contatos aparecem para todas as pessoas.</T>
        <ListaContatos />
      </Tela>
    );
  }
  if (!t && g && !acabou && e.casal.ativo) {
    const vez = podeConversar(e, eu, 'aTres', agora);
    const convidar = (credito = false) => fazer('trioConvidar', { g, credito });
    return (
      <Tela voltar titulo="Conversa a três">
        {tentou && !vez.pode ? <EsperaConversa vez={vez} usar={() => convidar(true)} prontas={() => convidar()} /> : (
          <>
            <T tipo="titulo">Conversar com {nomes[par]} sobre {grupo(g).nome}</T>
            <T>Uma vez de cada, por texto, cada um no próprio aparelho.</T>
            <AceiteIA marcado={p.permissoes.ia} mudar={(valor) => fazer('permitirIA', { valor })} />
            <T tipo="pequeno">{IA_DOS_DOIS}{config.previa ? ` ${CONVERSA.previa}` : ''}</T>
            <Botao texto={`Convidar ${nomes[par]}`} onPress={() => (p.permissoes.ia && !vez.pode ? setTentou(true) : convidar())} />
          </>
        )}
      </Tela>
    );
  }
  if (!t) {
    return (
      <Tela fundo={cor.ceuClaro} rodape={<Botao texto="Voltar ao início" onPress={casa} />}>
        <T tipo="grande">{acabou ? 'Pedido enviado.' : 'Não há conversa aberta.'}</T>
        <T>{acabou ? `${nomes[par]} pode aceitar, propor outra coisa ou recusar. Daqui a 7 dias, vocês contam como foi.` : 'Para começar outra, abra um tema que já tem nível.'}</T>
        {acabou && (lembrar.avisar || lembrar.calendario) ? <T>{LEMBRAR.espera(nomes[par])}{negou ? ` ${negou}` : ''}</T> : null}
      </Tela>
    );
  }
  const tema = grupo(t.grupo).nome;
  if (!t.aceito) {
    const minha = t.convidou === eu;
    return (
      <Tela voltar={casa} titulo="Conversa a três">
        <T tipo="titulo">{minha ? `Convite enviado para ${nomes[par]}` : `${nomes[par]} quer conversar sobre ${tema}`}</T>
        <T>Uma vez de cada, por texto. Quem ouve conta o que entendeu antes de responder. Qualquer um pode parar sem explicar.</T>
        <T>O que cada um falou só com {NOME_IA} não entra aqui.</T>
        <AceiteIA marcado={p.permissoes.ia} mudar={(valor) => fazer('permitirIA', { valor })} />
        <T tipo="pequeno">{IA_DOS_DOIS}</T>
        {minha ? (
          <>
            {config.previa ? <T tipo="pequeno">Na prévia, use Trocar, no alto, para aceitar como {nomes[par]}.</T> : null}
            <Botao jeito="contorno" texto="Cancelar convite" onPress={() => { fazer('trioEncerrar'); casa(); }} />
          </>
        ) : (
          <>
            <Botao texto="Aceitar e começar" onPress={() => fazer('trioAceitar')} />
            <Botao jeito="contorno" texto="Agora não" onPress={() => { fazer('trioEncerrar'); casa(); }} />
          </>
        )}
      </Tela>
    );
  }
  const passo = A.passoDoTrio(e, t);
  const pausado = t.pausaAte !== undefined && agora < t.pausaAte;
  const minhaVez = passo.vez === eu || passo.tipo === 'combinado';
  const frases = e.casal.frases.filter((f) => f.grupo === t.grupo);
  const enviar = () => {
    // O relato de violência ou de risco fica no aparelho: ao servidor vai só o aviso de que o app encerrou.
    const s = lerSinais(texto);
    if (s.violencia || s.vida) {
      agir((x) => A.conferirTexto(x, eu, texto));
      fazer('trioParar');
      return setTexto('');
    }
    const id = A.novoId();
    const r = fazer('trioFalar', { id, texto });
    if (r === 'ok' && passo.tipo === 'combinado') {
      void guardarLembrar(id, lembrar).then(setNegou);
      setAcabou(true);
    }
    if (r !== 'fora_da_vez') setTexto('');
  };
  const comIA = !!t.conversa && sinc.ligado;
  const combinando = passo.tipo === 'combinado';
  return (
    <Chat
      titulo={`${tema}, a três`}
      sub={CHAT.aTres(nomes.A, nomes.B, comIA)}
      voltar={casa}
      rodape={
        <>
          {!pausado && minhaVez && combinando ? <OpcoesDeLembrar v={lembrar} mudar={setLembrar} espera={nomes[par]} /> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
            {!pausado && minhaVez && combinando ? <Botao jeito="texto" style={CURTO} texto="Terminar sem combinar" onPress={() => { fazer('trioEncerrar', { completa: true }); casa(); }} /> : null}
            <Botao jeito="texto" style={CURTO} texto="Encerrar a conversa" onPress={() => { fazer('trioEncerrar'); casa(); }} />
          </View>
          {!pausado && minhaVez ? <Compositor rotulo="Sua fala" valor={texto} mudar={setTexto} dica={combinando ? 'Um pedido, com as suas palavras' : CHAT.escreva} maximo={600} enviar={enviar} leitura={combinando ? 'Enviar pedido' : 'Enviar'} /> : null}
        </>
      }
    >
      <Recado>{comIA ? CONVERSA.sobre : 'Perguntas prontas do app. Nenhuma IA participa.'}</Recado>
      {frases.length && t.passo === 0 ? (
        <Bloco fundo={cor.branco}>
          <T tipo="forte">Frases que vocês trouxeram</T>
          {frases.map((f) => (
            <View key={f.id}>
              <T>“{f.texto}” ({nomes[f.de]})</T>
              {f.de === eu ? <Apagar tipo="frase" id={f.id} nome={f.texto} /> : null}
            </View>
          ))}
        </Bloco>
      ) : null}
      {t.falas.map((f, i) => <Balao key={i} minha={f.quem === eu} em={f.em} nome={f.quem === eu ? undefined : f.quem === 'app' ? (comIA ? IAMIGO.nome : 'Nós em Dia') : nomes[f.quem]} fundo={f.quem === 'app' ? cor.ceuClaro : undefined}>{f.texto}</Balao>)}
      {pausado ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">Uma pausa de 20 minutos</T>
          <T>A conversa esquentou. Ela continua daqui a {Math.max(1, Math.ceil((t.pausaAte! - agora) / 60_000))} minutos, de onde parou. O que ajuda cada um a se acalmar?</T>
        </Bloco>
      ) : (
        <>
          <Balao key={`p${t.passo}`} minha={false} nome={comIA ? IAMIGO.nome : 'Nós em Dia'} fundo={cor.ceuClaro}>{passo.pergunta}</Balao>
          {t.pergunta?.passo === t.passo ? <Denunciar key={t.passo} fala={passo.pergunta} /> : null}
          {minhaVez ? null : <Recado>{`É a vez de ${nomes[passo.vez]}.${config.previa ? ' Na prévia, use Trocar, no alto, para responder no lugar dessa pessoa.' : ''}`}</Recado>}
        </>
      )}
    </Chat>
  );
}
