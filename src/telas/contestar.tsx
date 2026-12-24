import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { grupo } from '../content/grupos';
import { CONTESTAR, CONVERSA, type Motivo } from '../content/textos';
import * as A from '../core/acoes';
import { rodadaPronta, suspenso } from '../core/casal';
import { config } from '../core/config';
import { guardarCurso, lerCurso } from '../core/rascunhos';
import type { Cena, CursoContestar } from '../core/tipos';
import { Bloco, Botao, Campo, Escolha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { useRascunho } from '../ui/rascunho';
import type { Rotas } from '../ui/rotas';
import { cor } from '../ui/tema';
import { Denunciar } from './denunciar';
import { Fala, ForaDoTema } from './dialogo';
import { AceiteIA } from './limite';

type Passo = 'ouvir' | 'ia' | 'motivo' | 'entender' | 'confirmar' | 'responder' | 'fim' | 'aberta';

/**
 * Conversa de quem não concorda: ouvir, entender, confirmar, rever, responder e fechar.
 * Com a permissão da pessoa, a IA conduz ouvir e entender; sem ela, valem as perguntas prontas. Nunca há limite. Nada aqui muda o nível sozinho: só respostas novas ou revistas.
 */
export function Contestar() {
  const nav = useNavigation();
  const { g } = useRoute<RouteProp<Rotas, 'Contestar'>>().params;
  const { p, eu, agir, e, fazer, sinc } = useLoja();
  const [volta] = useState(() => lerCurso(p, g, 'contestar'));
  const [passo, setPasso] = useState<Passo>((volta?.passo as Passo) ?? 'ouvir');
  const [falas, setFalas] = useState<{ minha: boolean; texto: string }[]>(volta?.falas ?? []);
  const [texto, setTexto] = useState(volta?.texto ?? '');
  const [relato, setRelato] = useState(volta?.relato ?? '');
  const [motivo, setMotivo] = useState<Motivo>((volta?.motivo as Motivo) ?? 'mantenho');
  const [levou, setLevou] = useState(false);
  const [daIA, setDaIA] = useState(volta?.daIA ?? '');
  const [espera, setEspera] = useState(false);
  const [longe, setLonge] = useState(false);
  const comIA = sinc.ligado && p.permissoes.ia;
  const r = rodadaPronta(p.grupos[g]);
  const visao = p.visoes?.[g];
  const acabou = passo === 'fim' || passo === 'aberta';
  useRascunho<CursoContestar>(
    acabou || !r?.fim || (!falas.length && !texto) ? null : { rodada: r.fim, passo, falas, texto, relato, motivo, daIA },
    (x) => agir((y, em) => guardarCurso(y, eu, g, 'contestar', x, em)),
  );
  const pesou = r
    ? grupo(g)
        .perguntas.filter((q) => !q.seguranca)
        .map((q) => ({ q, c: r.revistas[q.id] ?? r.respostas[q.id]?.cena }))
        .filter((x): x is { q: (typeof x)['q']; c: Cena } => x.c != null && x.c < 3)
        .sort((a, b) => a.c - b.c)
        .slice(0, 2)
    : [];
  const M = CONTESTAR.motivos[motivo];
  const pergunta = { ia: daIA, ouvir: CONTESTAR.ouvir, motivo: CONTESTAR.motivo, entender: M.pergunta, confirmar: `Entendi assim: “${relato}”. É isso?`, responder: M.resposta, fim: CONTESTAR.fim, aberta: CONTESTAR.aberta(config.conferenciaDias) }[passo];

  const seguir = (minha: string, proximo: Passo) => {
    setFalas([...falas, { minha: false, texto: pergunta }, { minha: true, texto: minha }]);
    setTexto('');
    setPasso(proximo);
  };
  const sair = () => {
    setTexto('');
    setFalas([]);
    setRelato('');
    setPasso('ouvir');
    nav.navigate('Contatos');
  };
  /** Medo ou violência interrompe a contestação e leva à ajuda. Nada chega ao par. */
  const contar = (proximo: Passo) => {
    const t = texto.trim();
    const s = agir((x) => A.conferirTexto(x, eu, t));
    if (s.violencia || s.vida) {
      return sair();
    }
    if (!comIA || passo === 'entender') {
      setRelato(t);
      return seguir(t, proximo);
    }
    void perguntarIA(t, proximo);
  };
  const perguntarIA = async (t: string, proximo: Passo) => {
    const novas = [...falas, { minha: false, texto: pergunta }, { minha: true, texto: t }];
    setFalas(novas);
    setTexto('');
    setEspera(true);
    const respostas = Object.fromEntries(Object.entries(r?.respostas ?? {}).filter(([id]) => grupo(g).perguntas.some((q) => q.id === +id && !q.seguranca)).map(([id, x]) => [id, r?.revistas[+id] ?? x.cena]).filter(([, c]) => c != null));
    const x = await sinc.falar({ tipo: 'contestar', g, respostas, falas: novas.map((f) => ({ de: f.minha ? 'pessoa' : 'app', texto: f.texto })) });
    setEspera(false);
    if (x && x.risco !== 'nenhum') {
      if (x.risco === 'violencia') agir((y) => void (y.pessoas[eu].checagemPendente = true));
      return sair();
    }
    if (x?.fora) {
      setFalas(falas);
      return setLonge(true);
    }
    // Sem resposta da IA, a conversa continua com as perguntas prontas, do ponto em que está.
    setRelato(x?.proximo && x.fala ? x.fala : t);
    if (!x) return setPasso(proximo);
    if (x.proximo) {
      setMotivo(x.motivo ?? 'mantenho');
      return setPasso('confirmar');
    }
    setDaIA(x.fala);
    setPasso('ia');
  };
  const guardarVisao = () => agir((x, em) => A.guardarVisao(x, eu, g, relato, em));

  if (longe) {
    return (
      <Tela voltar titulo="Não concordo">
        <ForaDoTema voltar={() => setLonge(false)} sair={() => nav.goBack()} />
      </Tela>
    );
  }

  return (
    <Tela voltar titulo="Não concordo">
      <T tipo="pequeno">{config.previa ? 'Na prévia, as perguntas já vêm prontas. No app lançado, quem conversa aqui é um agente de IA, não uma pessoa.' : comIA ? 'Quem conversa aqui é um agente de IA, não uma pessoa.' : 'As perguntas daqui já vêm prontas.'} Seu par não é avisado.</T>
      {sinc.ligado && passo === 'ouvir' && !falas.length ? <><AceiteIA marcado={p.permissoes.ia} mudar={(valor) => fazer('permitirIA', { valor })} /><T tipo="pequeno">{CONVERSA.prontas}</T></> : null}
      {falas.map((f, i) => (
        <Fala key={i} minha={f.minha}>{f.texto}</Fala>
      ))}
      {espera ? <T tipo="pequeno">A IA está lendo…</T> : <T tipo="titulo">{pergunta}</T>}
      {!espera && passo === 'ia' ? <Denunciar key={daIA} fala={daIA} /> : null}

      {!espera && (passo === 'ouvir' || passo === 'entender' || passo === 'ia') ? (
        <>
          <Campo rotulo="Sua resposta" valor={texto} mudar={setTexto} dica="Escreva com as suas palavras" linhas={3} />
          <Botao texto="Enviar" desligado={!texto.trim()} onPress={() => contar(passo === 'entender' ? 'confirmar' : 'motivo')} />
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
                    <Botao jeito="texto" texto={levou ? 'Levada para o casal' : 'Pode levar ao meu par'} desligado={levou} onPress={() => { fazer('podeLevar', { texto: relato, g }); setLevou(true); }} />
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
