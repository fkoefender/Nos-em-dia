import { useRef, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { grupo, TEMAS } from '../content/grupos';
import { CONTESTAR, CONVERSA, type Motivo } from '../content/textos';
import * as A from '../core/acoes';
import { NAO_DISPONIVEL_EXPLICA, rodadaPronta, suspenso, visaoDoGrupo } from '../core/casal';
import { config } from '../core/config';
import { guardarContestacao, lerContestacao } from '../core/rascunhos';
import type { Cena, CursoContestar } from '../core/tipos';
import { Bloco, Botao, Campo, Escolha, Linha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { useRascunho } from '../ui/rascunho';
import { cor } from '../ui/tema';
import { Denunciar } from './denunciar';
import { Balao, Digitando } from '../ui/chat';
import { ForaDoTema } from './dialogo';
import { AceiteIA } from './limite';

type Passo = 'motivo' | 'tema' | 'qual' | 'detalhe' | 'quando' | 'contar' | 'ia' | 'confirmar' | 'responder' | 'fim' | 'aberta';
type Curso = Omit<CursoContestar, 'em' | 'passo' | 'motivo'> & { passo: Passo; motivo?: Motivo };

const NOVO: Curso = { passo: 'motivo', texto: '', relato: '', falas: [] };
/** O que a pessoa escolhe em cada caso, na ordem. A seta volta um passo por esta lista. */
const CAMINHO: Record<Motivo, Passo[]> = {
  mantenho: ['motivo', 'tema', 'detalhe', 'contar', 'confirmar', 'responder'],
  pergunta: ['motivo', 'tema', 'qual', 'detalhe', 'contar', 'confirmar', 'responder'],
  mudou: ['motivo', 'tema', 'detalhe', 'quando', 'contar', 'confirmar', 'responder'],
  erro: ['motivo', 'tema', 'detalhe', 'contar', 'confirmar', 'responder'],
  outro: ['motivo', 'responder'],
};

/**
 * Em Ajuda, para quem acha que algo não está certo. O app guia por escolhas: o que está havendo, em qual tema e o que a pessoa quer dizer. Escrever é opcional.
 * Com a permissão da pessoa, a IA entende o que ela escreveu; sem ela, vale o que foi escolhido. Nunca há limite. Nada aqui muda o nível sozinho: só respostas novas ou revistas.
 */
export function Contestar() {
  const nav = useNavigation();
  const { p, eu, agir, e, fazer, sinc, agora } = useLoja();
  const [c, setC] = useState<Curso>(() => (lerContestacao(p) as Curso | undefined) ?? NOVO);
  const [levou, setLevou] = useState(false);
  const [espera, setEspera] = useState(false);
  const [longe, setLonge] = useState(false);
  const { passo, motivo, g, q, texto, relato, falas } = c;
  const comIA = sinc.ligado && p.permissoes.ia;
  /** Depois de um sinal de risco, nem o começo da contestação fica guardado: a tela fecha antes de o rascunho saber. */
  const parou = useRef(false);
  const mudar = (x: Partial<Curso>) => {
    parou.current = false;
    setC((y) => ({ ...y, ...x }));
  };
  useRascunho<Curso>(passo === 'motivo' || passo === 'fim' || passo === 'aberta' ? null : c, (x) => agir((y, em) => guardarContestacao(y, eu, parou.current ? null : x, em)));

  const M = motivo && CONTESTAR.motivos[motivo];
  const caminho = CAMINHO[motivo ?? 'mantenho'];
  const depois = (de: Passo) => caminho[caminho.indexOf(de) + 1];
  const minhaResposta = (id: number): Cena | null => {
    const r = g ? rodadaPronta(p.grupos[g]) : undefined;
    const v = r && (r.revistas[id] !== undefined ? r.revistas[id] : r.respostas[id]?.cena);
    return v ?? null;
  };
  const perguntas = g ? grupo(g).perguntas.filter((x) => !x.seguranca && rodadaPronta(p.grupos[g])?.respostas[x.id]) : [];
  const Q = perguntas.find((x) => x.id === q);
  const respondidos = TEMAS.filter((x) => rodadaPronta(p.grupos[x.id]) && !rodadaPronta(p.grupos[x.id])!.pulada);
  const temas = motivo === 'mantenho' ? respondidos.filter((x) => !['comecar', 'indisponivel'].includes(visaoDoGrupo(e, x.id, agora).situacao)) : respondidos;
  const escrever = c.detalhe === -1;

  /** O que a pessoa escolheu e escreveu, em uma frase só, com as palavras dela. */
  const juntar = (t: string) => {
    const opcao = M && c.detalhe !== undefined && c.detalhe >= 0 ? M.opcoes[c.detalhe] : '';
    const tempo = motivo === 'mudou' && c.quando !== undefined ? `${CONTESTAR.tempos[c.quando]}.` : '';
    return [Q ? `Sobre a pergunta “${Q.tela}”:` : '', opcao, tempo, t].filter(Boolean).join(' ');
  };
  const fechar = () => {
    if (passo === 'motivo' || passo === 'fim' || passo === 'aberta' || espera) return nav.goBack();
    const antes = passo === 'ia' ? 'contar' : caminho[caminho.indexOf(passo) - 1] ?? 'motivo';
    mudar({ passo: antes, falas: antes === 'contar' ? [] : falas });
  };
  const sair = () => {
    parou.current = true;
    setC(NOVO);
    agir((x, em) => guardarContestacao(x, eu, null, em));
    nav.navigate('Contatos');
  };
  /** Medo ou violência interrompe a contestação e leva à ajuda. Nada chega ao par. */
  const contar = () => {
    const t = texto.trim();
    if (t) {
      const s = agir((x) => A.conferirTexto(x, eu, t));
      if (s.violencia || s.vida) return sair();
    }
    if (!t || !comIA || !g) return mudar({ relato: juntar(t), passo: 'confirmar' });
    void perguntarIA(passo === 'ia' ? [...falas, { minha: true, texto: t }] : [{ minha: true, texto: juntar(t) }]);
  };
  const perguntarIA = async (novas: Curso['falas']) => {
    setEspera(true);
    const respostas = Object.fromEntries(perguntas.flatMap((x) => { const v = minhaResposta(x.id); return v === null ? [] : [[x.id, v]]; }));
    const x = await sinc.falar({ tipo: 'contestar', g: g!, respostas, falas: novas.map((f) => ({ de: f.minha ? 'pessoa' : 'app', texto: f.texto })) });
    setEspera(false);
    if (x && x.risco !== 'nenhum') {
      if (x.risco === 'violencia') agir((y) => void (y.pessoas[eu].checagemPendente = true));
      return sair();
    }
    if (x?.fora) return setLonge(true);
    // Sem resposta da IA, vale o que a pessoa escolheu e escreveu.
    if (!x || x.proximo) return mudar({ relato: x?.fala || novas.filter((f) => f.minha).map((f) => f.texto).join(' '), passo: 'confirmar', texto: '', falas: [] });
    mudar({ passo: 'ia', texto: '', falas: [...novas, { minha: false, texto: x.fala }] });
  };

  if (longe) {
    return (
      <Tela voltar={() => setLonge(false)} titulo={CONTESTAR.entrada[0]}>
        <T tipo="forte">{CONVERSA.fora}</T>
        <ForaDoTema voltar={() => setLonge(false)} sair={() => nav.goBack()} />
      </Tela>
    );
  }

  const titulo: Record<Passo, string> = {
    motivo: CONTESTAR.motivo,
    tema: CONTESTAR.tema,
    qual: CONTESTAR.qual,
    detalhe: M?.detalhe ?? '',
    quando: CONTESTAR.quando,
    contar: escrever ? CONTESTAR.explicar : CONTESTAR.contar,
    ia: '',
    confirmar: 'Entendi assim. É isso?',
    responder: '',
    fim: CONTESTAR.fim,
    aberta: CONTESTAR.aberta(config.conferenciaDias),
  };
  const visao = g ? p.visoes?.[g] : undefined;
  const conferir = () => agir((x, em) => A.pedirConferencia(x, eu, g ?? 0, relato || M!.nome, em));
  const escolhas = [M?.nome, g ? grupo(g).nome : g === 0 ? CONTESTAR.semUmTema : ''].filter(Boolean);

  return (
    <Tela voltar={fechar} titulo={CONTESTAR.entrada[0]}>
      {passo === 'motivo' ? <T>Escolha o que mais se parece com o que você quer dizer. Seu par não é avisado.</T> : null}
      {passo !== 'motivo' && passo !== 'fim' && passo !== 'aberta' ? <T tipo="pequeno">{escolhas.join('. ')}</T> : null}
      {passo === 'ia' ? falas.map((f, i) => <Balao key={i} minha={f.minha} fundo={f.minha ? undefined : cor.cinza}>{f.texto}</Balao>) : null}
      {espera ? <Digitando /> : titulo[passo] ? <T tipo="titulo">{titulo[passo]}</T> : null}

      {passo === 'motivo'
        ? (Object.keys(CONTESTAR.motivos) as Motivo[]).map((m) => (
            <Escolha key={m} marcado={false} texto={CONTESTAR.motivos[m].nome} onPress={() => setC({ ...NOVO, motivo: m, passo: CAMINHO[m][1] })} />
          ))
        : null}

      {passo === 'tema' ? (
        <>
          {temas.length ? null : <T>{!respondidos.length ? CONTESTAR.semTema : suspenso(e) ? NAO_DISPONIVEL_EXPLICA : CONTESTAR.semResultado}</T>}
          <View>
            {temas.map((x) => (
              <Linha key={x.id} titulo={x.nome} detalhe={motivo === 'mantenho' ? visaoDoGrupo(e, x.id, agora).rotulo : undefined} onPress={() => mudar({ g: x.id, q: undefined, detalhe: undefined, passo: depois('tema') })} />
            ))}
          </View>
          {motivo === 'erro' ? <Escolha marcado={false} texto={CONTESTAR.semUmTema} onPress={() => mudar({ g: 0, detalhe: undefined, passo: 'detalhe' })} /> : null}
        </>
      ) : null}

      {passo === 'qual' ? (
        <View>
          {perguntas.map((x) => {
            const v = minhaResposta(x.id);
            return <Linha key={x.id} titulo={x.tela} detalhe={v === null ? 'Sem resposta' : `Você respondeu: ${x.cenas[v]}`} onPress={() => mudar({ q: x.id, passo: 'detalhe' })} />;
          })}
        </View>
      ) : null}

      {passo === 'detalhe' && M ? (
        <>
          {M.opcoes.map((t, i) => <Escolha key={t} marcado={c.detalhe === i} texto={t} onPress={() => mudar({ detalhe: i, passo: depois('detalhe') })} />)}
          <Escolha marcado={escrever} texto={CONTESTAR.outraCoisa} onPress={() => mudar({ detalhe: -1, passo: depois('detalhe') })} />
        </>
      ) : null}

      {passo === 'quando' ? CONTESTAR.tempos.map((t, i) => <Escolha key={t} marcado={c.quando === i} texto={t} onPress={() => mudar({ quando: i, passo: 'contar' })} />) : null}

      {!espera && (passo === 'contar' || passo === 'ia') ? (
        <>
          {passo === 'ia' ? <Denunciar key={falas.length} fala={falas.at(-1)?.texto ?? ''} /> : null}
          <Campo rotulo="Sua resposta" valor={texto} mudar={(t) => mudar({ texto: t })} dica="Escreva com as suas palavras" linhas={3} />
          <Botao texto={escrever || passo === 'ia' || texto.trim() ? 'Continuar' : 'Continuar sem escrever'} desligado={!texto.trim() && (escrever || passo === 'ia')} onPress={contar} />
          {passo === 'contar' && sinc.ligado && g ? (
            <>
              <AceiteIA marcado={p.permissoes.ia} mudar={(valor) => fazer('permitirIA', { valor })} />
              <T tipo="pequeno">{comIA ? 'Quem lê aqui é um agente de IA, não uma pessoa.' : CONVERSA.prontas}</T>
            </>
          ) : null}
        </>
      ) : null}

      {passo === 'confirmar' ? (
        <>
          <Bloco fundo={cor.solClaro}><T>“{relato}”</T></Bloco>
          <Botao texto="É isso" onPress={() => { if (motivo === 'erro') conferir(); mudar({ passo: 'responder' }); }} />
          <Botao jeito="contorno" texto="Quero explicar melhor" onPress={() => mudar({ passo: 'contar', falas: [] })} />
        </>
      ) : null}

      {passo === 'responder' ? (
        <>
          <T style={{ fontSize: 18, lineHeight: 26 }}>{M?.resposta}</T>
          {motivo === 'pergunta' && Q ? (
            <Bloco>
              <T tipo="pequeno">{Q.tela}</T>
              <T tipo="forte">{minhaResposta(Q.id) === null ? 'Sem resposta. Ela não entra mais na conta.' : Q.cenas[minhaResposta(Q.id)!]}</T>
              {minhaResposta(Q.id) === null ? null : <Botao jeito="contorno" texto="Deixar sem resposta" onPress={() => agir((x, em) => { A.contestar(x, Q.id, 'não se aplica'); A.corrigirResposta(x, eu, g!, Q.id, null, em); })} />}
              <Botao jeito="contorno" texto="Trocar minha resposta" onPress={() => nav.navigate('Respostas', { g: g! })} />
            </Bloco>
          ) : null}
          {motivo === 'mudou' ? <Botao jeito="contorno" texto="Responder o tema de novo" onPress={() => nav.navigate('Perguntas', { g: g!, semPlano: true })} /> : null}
          {motivo === 'outro' ? <Botao jeito="contorno" texto="Abrir Você" onPress={() => nav.navigate('Casa', { aba: 'voce' })} /> : null}
          {g ? (
            <Bloco fundo={cor.solClaro}>
              <T tipo="sub">Sua visão, ao lado do resultado</T>
              <T>“{relato}”</T>
              {visao?.texto === A.limparTexto(e, eu, relato) ? (
                <>
                  <T tipo="forte">Guardada na página do tema. Só você vê.</T>
                  {e.casal.ativo && !suspenso(e) ? (
                    <Botao jeito="texto" texto={levou ? 'Levada para o casal' : 'Pode levar ao meu par'} desligado={levou} onPress={() => { fazer('podeLevar', { texto: relato, g }); setLevou(true); }} />
                  ) : null}
                </>
              ) : (
                <Botao jeito="contorno" texto="Guardar minha visão" onPress={() => agir((x, em) => A.guardarVisao(x, eu, g, relato, em))} />
              )}
            </Bloco>
          ) : null}
          {motivo === 'outro' ? null : <T>{CONTESTAR.regra}</T>}
          <T tipo="sub">Isso resolveu o que você precisava?</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Botao style={{ flex: 1 }} texto="Resolveu" onPress={() => mudar({ passo: 'fim' })} />
            <Botao style={{ flex: 1 }} jeito="contorno" texto="Ainda não" onPress={() => { conferir(); mudar({ passo: 'aberta' }); }} />
          </View>
        </>
      ) : null}

      {passo === 'fim' || passo === 'aberta' ? (
        <>
          {passo === 'aberta' && config.previa ? <T tipo="pequeno">Na prévia, o agente ainda não responde.</T> : null}
          {g ? <Botao texto={`Ver ${grupo(g).nome}`} onPress={() => nav.navigate('Grupo', { g })} /> : null}
          <Botao jeito="contorno" texto="Falar de outra coisa" onPress={() => setC(NOVO)} />
        </>
      ) : null}
    </Tela>
  );
}
