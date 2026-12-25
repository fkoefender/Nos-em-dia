import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { grupo } from '../content/grupos';
import { CONVERSA, LEMBRAR } from '../content/textos';
import * as A from '../core/acoes';
import { config } from '../core/config';
import { podeConversar } from '../core/conversas';
import { lerSinais } from '../core/seguranca';
import { Bloco, Botao, Campo, T, Tela } from '../ui/base';
import { OpcoesDeLembrar, SEM_LEMBRAR, useGuardarLembrar } from '../ui/lembrar';
import { useLoja } from '../ui/loja';
import type { Rotas } from '../ui/rotas';
import { cor } from '../ui/tema';
import { Denunciar } from './denunciar';
import { Apagar } from './historia';
import { AceiteIA, EsperaConversa } from './limite';
import { ListaContatos } from './perguntas';

const IA_DOS_DOIS = 'A IA só participa se os dois aceitarem. Sem isso, a conversa acontece com as perguntas prontas, sem limite.';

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
            <T>Uma vez de cada, por texto, cada um no próprio aparelho. De 20 a 30 minutos.</T>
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
        <T>As conversas separadas de vocês não entram aqui.</T>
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
  return (
    <Tela voltar={casa} titulo={`${tema}, a três`}>
      <T tipo="pequeno">{t.conversa && sinc.ligado ? CONVERSA.sobre : 'Perguntas prontas do app. Nenhuma IA participa.'}</T>
      {frases.length && t.passo === 0 ? (
        <Bloco>
          <T tipo="forte">Frases que vocês trouxeram</T>
          {frases.map((f) => (
            <View key={f.id}>
              <T>“{f.texto}” ({nomes[f.de]})</T>
              {f.de === eu ? <Apagar tipo="frase" id={f.id} nome={f.texto} /> : null}
            </View>
          ))}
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
          {t.pergunta?.passo === t.passo ? <Denunciar key={t.passo} fala={passo.pergunta} /> : null}
          {minhaVez ? (
            <>
              <Campo rotulo="Sua fala" valor={texto} mudar={setTexto} dica={passo.tipo === 'combinado' ? 'Um pedido, com as suas palavras' : 'Escreva com calma'} linhas={3} />
              {passo.tipo === 'combinado' ? <OpcoesDeLembrar v={lembrar} mudar={setLembrar} espera={nomes[par]} /> : null}
              <Botao texto={passo.tipo === 'combinado' ? 'Enviar pedido' : 'Enviar'} desligado={!texto.trim()} onPress={enviar} />
              {passo.tipo === 'combinado' ? <Botao jeito="texto" texto="Terminar sem combinar" onPress={() => { fazer('trioEncerrar', { completa: true }); casa(); }} /> : null}
            </>
          ) : (
            <Bloco><T>É a vez de {nomes[passo.vez]}.{config.previa ? ' Na prévia, use Trocar, no alto, para responder no lugar dessa pessoa.' : ''}</T></Bloco>
          )}
        </>
      )}
      <Botao jeito="texto" texto="Encerrar a conversa" onPress={() => { fazer('trioEncerrar'); casa(); }} />
    </Tela>
  );
}
