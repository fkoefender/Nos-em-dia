import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { grupo } from '../content/grupos';
import * as A from '../core/acoes';
import { config } from '../core/config';
import { roteiro } from '../core/trio';
import { Bloco, Botao, Campo, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { cor } from '../ui/tema';
import { ListaContatos } from './perguntas';

export function TelaTrio() {
  const nav = useNavigation();
  const { e, eu, par, agora, agir } = useLoja();
  const [texto, setTexto] = useState('');
  const [acabou, setAcabou] = useState(false);
  const t = A.trioAtual(e, agora);
  const nomes = { A: e.pessoas.A.apelido, B: e.pessoas.B.apelido };
  const casa = () => nav.navigate('Casa');

  if (t?.contatos) {
    return (
      <Tela rodape={<Botao texto="Voltar ao início" onPress={() => { agir((x) => void (x.casal.trio = undefined)); casa(); }} />}>
        <T tipo="titulo">A conversa terminou por aqui.</T>
        <T>Cada um pode seguir no modo separado. Estes contatos aparecem para todas as pessoas.</T>
        <ListaContatos />
      </Tela>
    );
  }
  if (!t) {
    return (
      <Tela fundo={cor.ceuClaro} rodape={<Botao texto="Voltar ao início" onPress={casa} />}>
        <T tipo="grande">{acabou ? 'Pedido enviado.' : 'Não há conversa aberta.'}</T>
        <T>{acabou ? `${nomes[par]} pode aceitar, propor outra coisa ou recusar. Daqui a 7 dias, vocês contam como foi.` : 'Para começar outra, abra um tema que já tem nível.'}</T>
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
        <T>As conversas separadas de vocês não entram aqui.</T>
        {minha ? (
          <>
            {config.previa ? <T tipo="pequeno">Na prévia, use Trocar, no alto, para aceitar como {nomes[par]}.</T> : null}
            <Botao jeito="contorno" texto="Cancelar convite" onPress={() => { agir((x) => void (x.casal.trio = undefined)); casa(); }} />
          </>
        ) : (
          <>
            <Botao texto="Aceitar e começar" onPress={() => agir((x, em) => { x.casal.trio!.aceito = true; x.casal.trio!.em = em; x.casal.conversasATres = (x.casal.conversasATres ?? 0) + 1; })} />
            <Botao jeito="contorno" texto="Agora não" onPress={() => { agir((x) => void (x.casal.trio = undefined)); casa(); }} />
          </>
        )}
      </Tela>
    );
  }
  const passo = roteiro(t, nomes, tema)[t.passo];
  const pausado = t.pausaAte !== undefined && agora < t.pausaAte;
  const minhaVez = passo.vez === eu || passo.tipo === 'combinado';
  const frases = e.casal.frases.filter((f) => f.grupo === t.grupo);
  const enviar = () => {
    const r = agir((x, em) => A.falarNoTrio(x, eu, texto, em));
    if (r === 'ok' && passo.tipo === 'combinado') setAcabou(true);
    if (r !== 'fora_da_vez') setTexto('');
  };
  return (
    <Tela voltar={casa} titulo={`${tema}, a três`}>
      <T tipo="pequeno">Perguntas prontas do app. Nesta versão, nenhuma IA participa.</T>
      {frases.length && t.passo === 0 ? (
        <Bloco>
          <T tipo="forte">Frases que vocês trouxeram</T>
          {frases.map((f) => <T key={f.id}>“{f.texto}” ({nomes[f.de]})</T>)}
        </Bloco>
      ) : null}
      {t.falas.map((f, i) => {
        const minha = f.quem === eu;
        return f.quem === 'app' ? (
          <T key={i} tipo="forte" style={{ color: cor.texto2 }}>{f.texto}</T>
        ) : (
          <View key={i} style={{ maxWidth: '88%', alignSelf: minha ? 'flex-end' : 'flex-start', backgroundColor: f.quem === 'A' ? cor.sol : cor.ceu, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 }}>
            <T tipo="pequeno" style={{ color: cor.tinta }}>{nomes[f.quem]}</T>
            <T>{f.texto}</T>
          </View>
        );
      })}
      {pausado ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">Uma pausa de 20 minutos</T>
          <T>A conversa esquentou. Ela continua daqui a {Math.max(1, Math.ceil((t.pausaAte! - agora) / 60_000))} minutos, de onde parou. O que ajuda cada um a se acalmar?</T>
        </Bloco>
      ) : (
        <>
          <T tipo="titulo">{passo.pergunta}</T>
          {minhaVez ? (
            <>
              <Campo rotulo="Sua fala" valor={texto} mudar={setTexto} dica={passo.tipo === 'combinado' ? 'Um pedido, com as suas palavras' : 'Escreva com calma'} linhas={3} />
              <Botao texto={passo.tipo === 'combinado' ? 'Enviar pedido' : 'Enviar'} desligado={!texto.trim()} onPress={enviar} />
              {passo.tipo === 'combinado' ? <Botao jeito="texto" texto="Terminar sem combinar" onPress={() => { agir((x, em) => void (x.casal.trio!.fim = em)); casa(); }} /> : null}
            </>
          ) : (
            <Bloco><T>É a vez de {nomes[passo.vez]}.{config.previa ? ' Na prévia, use Trocar, no alto, para responder no lugar dessa pessoa.' : ''}</T></Bloco>
          )}
        </>
      )}
      <Botao jeito="texto" texto="Encerrar a conversa" onPress={() => { agir((x) => void (x.casal.trio = undefined)); casa(); }} />
    </Tela>
  );
}
