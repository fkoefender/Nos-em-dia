import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { grupo } from '../content/grupos';
import { CONTESTAR, type Motivo } from '../content/textos';
import * as A from '../core/acoes';
import { rodadaPronta, suspenso } from '../core/casal';
import { config } from '../core/config';
import type { Cena } from '../core/tipos';
import { Bloco, Botao, Campo, Escolha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import type { Rotas } from '../ui/rotas';
import { cor } from '../ui/tema';

type Passo = 'ouvir' | 'motivo' | 'entender' | 'confirmar' | 'responder' | 'fim' | 'aberta';

/**
 * Conversa de quem não concorda: ouvir, entender, confirmar, rever, responder e fechar.
 * Quando a IA entrar, ela conduz os mesmos passos. Nada aqui muda o nível sozinho: só respostas novas ou revistas.
 */
export function Contestar() {
  const nav = useNavigation();
  const { g } = useRoute<RouteProp<Rotas, 'Contestar'>>().params;
  const { p, eu, agir, e } = useLoja();
  const [passo, setPasso] = useState<Passo>('ouvir');
  const [falas, setFalas] = useState<{ minha: boolean; texto: string }[]>([]);
  const [texto, setTexto] = useState('');
  const [relato, setRelato] = useState('');
  const [motivo, setMotivo] = useState<Motivo>('mantenho');
  const [levou, setLevou] = useState(false);
  const r = rodadaPronta(p.grupos[g]);
  const visao = p.visoes?.[g];
  const pesou = r
    ? grupo(g)
        .perguntas.filter((q) => !q.seguranca)
        .map((q) => ({ q, c: r.revistas[q.id] ?? r.respostas[q.id]?.cena }))
        .filter((x): x is { q: (typeof x)['q']; c: Cena } => x.c != null && x.c < 3)
        .sort((a, b) => a.c - b.c)
        .slice(0, 2)
    : [];
  const M = CONTESTAR.motivos[motivo];
  const pergunta = { ouvir: CONTESTAR.ouvir, motivo: CONTESTAR.motivo, entender: M.pergunta, confirmar: `Entendi assim: “${relato}”. É isso?`, responder: M.resposta, fim: CONTESTAR.fim, aberta: CONTESTAR.aberta(config.conferenciaDias) }[passo];

  const seguir = (minha: string, proximo: Passo) => {
    setFalas([...falas, { minha: false, texto: pergunta }, { minha: true, texto: minha }]);
    setTexto('');
    setPasso(proximo);
  };
  /** Medo ou violência interrompe a contestação e leva à ajuda. Nada chega ao par. */
  const contar = (proximo: Passo) => {
    const t = texto.trim();
    const s = agir((x) => A.conferirTexto(x, eu, t));
    if (s.violencia || s.vida) {
      setTexto('');
      setFalas([]);
      setRelato('');
      setPasso('ouvir');
      return nav.navigate(s.violencia ? 'Checagem' : 'Contatos', {} as never);
    }
    setRelato(t);
    seguir(t, proximo);
  };
  const guardarVisao = () => agir((x, em) => A.guardarVisao(x, eu, g, relato, em));

  return (
    <Tela voltar titulo="Não concordo">
      <T tipo="pequeno">{config.previa ? 'Na prévia, as perguntas já vêm prontas. No app lançado, quem conversa aqui é um agente de IA, não uma pessoa.' : 'Quem conversa aqui é um agente de IA, não uma pessoa.'} Seu par não é avisado.</T>
      {falas.map((f, i) => (
        <Fala key={i} minha={f.minha}>{f.texto}</Fala>
      ))}
      <T tipo="titulo">{pergunta}</T>

      {passo === 'ouvir' || passo === 'entender' ? (
        <>
          <Campo rotulo="Sua resposta" valor={texto} mudar={setTexto} dica="Escreva com as suas palavras" linhas={3} />
          <Botao texto="Enviar" desligado={!texto.trim()} onPress={() => contar(passo === 'ouvir' ? 'motivo' : 'confirmar')} />
        </>
      ) : null}

      {passo === 'motivo'
        ? (Object.keys(CONTESTAR.motivos) as Motivo[]).map((m) => (
            <Escolha key={m} marcado={false} texto={CONTESTAR.motivos[m].nome} onPress={() => { setMotivo(m); seguir(CONTESTAR.motivos[m].nome, 'entender'); }} />
          ))
        : null}

      {passo === 'confirmar' ? (
        <>
          <Botao texto="É isso" onPress={() => { if (motivo === 'erro') agir((x, em) => A.pedirConferencia(x, eu, g, relato, em)); seguir('É isso', 'responder'); }} />
          <Botao jeito="contorno" texto="Ainda não, quero explicar melhor" onPress={() => seguir('Ainda não', 'entender')} />
        </>
      ) : null}

      {passo === 'responder' ? (
        <>
          {motivo === 'pergunta' ? (
            <>
              {pesou.length ? <T tipo="forte">Nas suas respostas, estas foram as que mais pesaram:</T> : null}
              {pesou.map(({ q, c }) => (
                <Bloco key={q.id}>
                  <T tipo="pequeno">{q.tela}</T>
                  <T tipo="forte">{q.cenas[c]}</T>
                  <Botao jeito="contorno" texto="Deixar sem resposta" onPress={() => agir((x, em) => { A.contestar(x, q.id, 'não se aplica'); A.corrigirResposta(x, eu, g, q.id, null, em); })} />
                </Bloco>
              ))}
              <Botao jeito="contorno" texto="Trocar uma resposta" onPress={() => nav.navigate('Respostas', { g })} />
            </>
          ) : null}
          {motivo === 'mudou' ? <Botao jeito="contorno" texto="Responder o tema de novo" onPress={() => nav.navigate('Perguntas', { g })} /> : null}
          {motivo === 'outro' ? <Botao jeito="contorno" texto="Abrir Você e meus dados" onPress={() => nav.navigate('Casa', { aba: 'voce' })} /> : null}
          {motivo !== 'outro' ? (
            <Bloco fundo={cor.solClaro}>
              <T tipo="sub">Sua visão, ao lado do resultado</T>
              <T>“{relato}”</T>
              {visao?.texto === A.limparTexto(e, eu, relato) ? (
                <>
                  <T tipo="forte">Guardada. Só você vê.</T>
                  {e.casal.ativo && !suspenso(e) ? (
                    <Botao jeito="texto" texto={levou ? 'Levada para o casal' : 'Pode levar ao meu par'} desligado={levou} onPress={() => { agir((x, em) => A.podeLevar(x, eu, relato, g, em)); setLevou(true); }} />
                  ) : null}
                </>
              ) : (
                <Botao jeito="contorno" texto="Guardar minha visão" onPress={guardarVisao} />
              )}
            </Bloco>
          ) : null}
          <T>{CONTESTAR.regra}</T>
          <T tipo="sub">Isso resolveu o que você precisava?</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Botao style={{ flex: 1 }} texto="Resolveu" onPress={() => seguir('Resolveu', 'fim')} />
            <Botao style={{ flex: 1 }} jeito="contorno" texto="Ainda não" onPress={() => { agir((x, em) => A.pedirConferencia(x, eu, g, relato, em)); seguir('Ainda não resolveu', 'aberta'); }} />
          </View>
        </>
      ) : null}

      {passo === 'fim' || passo === 'aberta' ? (
        <>
          {passo === 'aberta' && config.previa ? <T tipo="pequeno">Na prévia, o agente ainda não responde.</T> : null}
          <Botao texto="Voltar ao tema" onPress={() => nav.goBack()} />
          {passo === 'aberta' ? <Botao jeito="contorno" texto="Explicar mais agora" onPress={() => { setFalas([...falas, { minha: false, texto: pergunta }]); setPasso('ouvir'); }} /> : null}
        </>
      ) : null}
    </Tela>
  );
}

function Fala({ minha, children }: { minha: boolean; children: string }) {
  return minha ? (
    <View style={{ maxWidth: '88%', alignSelf: 'flex-end', backgroundColor: cor.sol, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 }}>
      <T>{children}</T>
    </View>
  ) : (
    <T tipo="forte" style={{ color: cor.texto2 }}>{children}</T>
  );
}
