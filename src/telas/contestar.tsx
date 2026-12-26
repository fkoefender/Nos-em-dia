import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { grupo, TEMAS } from '../content/grupos';
import { CONTESTAR, SEM_SERVIDOR, VERSAO_ACEITE, type Motivo } from '../content/textos';
import * as A from '../core/acoes';
import { NAO_DISPONIVEL_EXPLICA, rodadaPronta, suspenso, visaoDoGrupo, type Refeita } from '../core/casal';
import { config } from '../core/config';
import { guardarContestacao, lerContestacao } from '../core/rascunhos';
import { porqueDoNivel } from '../core/porque';
import { DIA } from '../core/seguranca';
import type { Cena, ContaRefeita, CursoContestar } from '../core/tipos';
import { VERSAO_APP } from '../core/toques';
import { Bloco, Botao, Campo, Escolha, Linha, T, Tela } from '../ui/base';
import { nomeDoTema, PedidosEnviados } from '../ui/conferencias';
import { useLoja } from '../ui/loja';
import { PorQue } from '../ui/porque';
import { useRascunho } from '../ui/rascunho';
import { SEM_REDE } from '../ui/sinc';
import { cor } from '../ui/tema';
import { dataCurta } from '../ui/tempo';

type Passo = 'motivo' | 'tema' | 'qual' | 'detalhe' | 'quando' | 'contar' | 'confirmar' | 'responder' | 'enviar' | 'enviado' | 'fim';
type Curso = Omit<CursoContestar, 'em' | 'passo' | 'motivo'> & { passo: Passo; motivo?: Motivo };

const NOVO: Curso = { passo: 'motivo', texto: '', relato: '' };
/** Nestes casos, a primeira resposta é a conta refeita na hora. */
const REFAZ: (Motivo | undefined)[] = ['erro', 'mantenho'];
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
 * Primeiro o app refaz a conta e mostra o motivo. Se a pessoa ainda discordar, ela pode pedir para outra pessoa ler, com um aceite a cada envio.
 * Nada aqui muda o nível sozinho: só respostas novas ou revistas, ou um erro da conta.
 */
export function Contestar() {
  const nav = useNavigation();
  const { p, eu, agir, e, fazer, perguntar, sinc, agora } = useLoja();
  const [c, setC] = useState<Curso>(() => (lerContestacao(p) as Curso | undefined) ?? NOVO);
  const [levou, setLevou] = useState(false);
  /** A caixa começa desmarcada a cada envio e não entra no rascunho. */
  const [aceito, setAceito] = useState(false);
  const [recado, setRecado] = useState('');
  const [indo, setIndo] = useState(false);
  const [enviado, setEnviado] = useState('');
  const { passo, motivo, g, q, texto, relato } = c;
  /** Depois de um sinal de risco, nem o começo da contestação fica guardado: a tela fecha antes de o rascunho saber. */
  const parou = useRef(false);
  const mudar = (x: Partial<Curso>) => {
    parou.current = false;
    setC((y) => ({ ...y, ...x }));
  };
  useRascunho<Curso>(passo === 'motivo' || passo === 'fim' || passo === 'enviado' ? null : c, (x) => agir((y, em) => guardarContestacao(y, eu, parou.current ? null : x, em)));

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
    if (passo === 'motivo' || passo === 'fim' || passo === 'enviado') return nav.goBack();
    if (passo === 'enviar') return mudar({ passo: 'responder' });
    mudar({ passo: caminho[caminho.indexOf(passo) - 1] ?? 'motivo' });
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
    mudar({ relato: juntar(t), passo: 'confirmar' });
  };

  /** Com o servidor, só ele tem as respostas dos dois. */
  const refazer = async () => {
    mudar({ conta: undefined });
    const x = e.casal.ativo ? await perguntar('refazerConta', { g: g ?? 0 }) : ({ r: 'sem_resultado' } satisfies Refeita);
    mudar({ conta: x === SEM_REDE ? 'sem_rede' : ((x as Refeita | undefined)?.r ?? 'sem_como'), errados: (x as Refeita | undefined)?.temas });
  };
  useEffect(() => {
    if (passo === 'responder' && REFAZ.includes(motivo) && !c.conta) void refazer();
  }, [passo]);

  const escreverPedido = () => {
    setAceito(false);
    setRecado('');
    mudar({ passo: 'enviar', enviar: A.limparParaEnviar(e, eu, relato || M!.nome) });
  };
  /** O que segue é exatamente o que está na tela: se a limpeza mudar algo, a pessoa lê de novo antes. */
  const enviar = async () => {
    if (indo) return;
    const t = (c.enviar ?? '').trim();
    const s = agir((x) => A.conferirTexto(x, eu, t));
    if (s.violencia || s.vida) return sair();
    const limpo = A.limparParaEnviar(e, eu, t);
    if (limpo !== t) {
      setRecado(CONTESTAR.enviar.limpou);
      return mudar({ enviar: limpo });
    }
    setIndo(true);
    const id = A.novaOp();
    const conta = c.conta === 'igual' || c.conta === 'mudou' ? c.conta : undefined;
    const r = sinc.ligado || !config.previa ? await sinc.conferencia.enviar({ id, tema: g ?? 0, texto: t, versao: VERSAO_APP, conta, aceite: VERSAO_ACEITE }) : { em: agora, ate: agora + config.conferencia.dias * DIA };
    setIndo(false);
    if (r === 'ajuda') return sair();
    if (!r) return setRecado(CONTESTAR.enviar.falhou);
    agir((x, em) => A.guardarConferencia(x, eu, { id, grupo: g ?? 0, texto: t, em: r.em, ate: r.ate }, em));
    setEnviado(id);
    setC({ ...NOVO, passo: 'enviado' });
  };

  const titulo: Record<Passo, string> = {
    motivo: CONTESTAR.motivo,
    tema: CONTESTAR.tema,
    qual: CONTESTAR.qual,
    detalhe: M?.detalhe ?? '',
    quando: CONTESTAR.quando,
    contar: escrever ? CONTESTAR.explicar : CONTESTAR.contar,
    confirmar: 'Entendi assim. É isso?',
    responder: '',
    enviar: CONTESTAR.enviar.titulo,
    enviado: CONTESTAR.pedido.enviado(dataCurta(p.conferencias?.find((x) => x.id === enviado)?.ate ?? agora)),
    fim: CONTESTAR.fim,
  };
  const visao = g ? p.visoes?.[g] : undefined;
  const escolhas = [M?.nome, g ? grupo(g).nome : g === 0 ? CONTESTAR.semUmTema : ''].filter(Boolean);

  return (
    <Tela voltar={fechar} titulo={CONTESTAR.entrada[0]}>
      {passo === 'motivo' ? <PedidosEnviados /> : null}
      {passo === 'motivo' ? <T>Escolha o que mais se parece com o que você quer dizer. Seu par não é avisado.</T> : null}
      {!['motivo', 'enviar', 'enviado', 'fim'].includes(passo) ? <T tipo="pequeno">{escolhas.join('. ')}</T> : null}
      {titulo[passo] ? <T tipo="titulo">{titulo[passo]}</T> : null}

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

      {passo === 'contar' ? (
        <>
          <Campo rotulo="Sua resposta" valor={texto} mudar={(t) => mudar({ texto: t })} dica="Escreva com as suas palavras" linhas={3} />
          <Botao texto={escrever || texto.trim() ? 'Continuar' : 'Continuar sem escrever'} desligado={!texto.trim() && escrever} onPress={contar} />
        </>
      ) : null}

      {passo === 'confirmar' ? (
        <>
          <Bloco fundo={cor.solClaro}><T>“{relato}”</T></Bloco>
          <Botao texto="É isso" onPress={() => mudar({ passo: 'responder', conta: undefined })} />
          <Botao jeito="contorno" texto="Quero explicar melhor" onPress={() => mudar({ passo: 'contar' })} />
        </>
      ) : null}

      {passo === 'responder' ? (
        <>
          {REFAZ.includes(motivo) ? <ContaFeita g={g} conta={c.conta} errados={c.errados} deNovo={() => void refazer()} /> : null}
          <T style={{ fontSize: 18, lineHeight: 26 }}>{M?.resposta}</T>
          {motivo === 'erro' && g && c.detalhe === 1 ? <Botao jeito="contorno" texto={CONTESTAR.conta.respostas} onPress={() => nav.navigate('Respostas', { g })} /> : null}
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
          {g && motivo !== 'erro' ? (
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
          {motivo === 'outro' || REFAZ.includes(motivo) ? null : <T>{CONTESTAR.regra}</T>}
          <T tipo="sub">Isso resolveu o que você precisava?</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Botao style={{ flex: 1 }} texto="Resolveu" onPress={() => mudar({ passo: 'fim' })} />
            <Botao style={{ flex: 1 }} jeito="contorno" texto="Ainda não" onPress={escreverPedido} />
          </View>
        </>
      ) : null}

      {passo === 'enviar' ? (
        <>
          <T>{CONTESTAR.enviar.como(config.conferencia.dias)}</T>
          <Bloco fundo={cor.solClaro}><T>{CONTESTAR.enviar.cuidado}</T></Bloco>
          <T tipo="sub">{CONTESTAR.enviar.texto}</T>
          <Campo rotulo={CONTESTAR.enviar.texto} valor={c.enviar ?? ''} mudar={(t) => { setRecado(''); mudar({ enviar: t }); }} linhas={5} maximo={config.conferencia.letras} />
          <T tipo="pequeno">{CONTESTAR.enviar.junto(nomeDoTema(g ?? 0), c.conta === 'igual' || c.conta === 'mudou')}</T>
          <Escolha sigiloso quadrado marcado={aceito} texto={CONTESTAR.enviar.aceite} onPress={() => setAceito(!aceito)} />
          {recado ? <T tipo="forte">{recado}</T> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Botao sigiloso style={{ flex: 1 }} texto={CONTESTAR.enviar.sim} desligado={!aceito || indo || !c.enviar?.trim()} onPress={() => void enviar()} />
            <Botao sigiloso style={{ flex: 1 }} jeito="contorno" texto={CONTESTAR.enviar.nao} onPress={() => mudar({ passo: 'responder' })} />
          </View>
          {config.previa ? <T tipo="pequeno">{CONTESTAR.enviar.previa}</T> : null}
        </>
      ) : null}

      {passo === 'enviado' ? (
        <>
          <PedidosEnviados so={enviado} />
          <Botao jeito="contorno" texto="Falar de outra coisa" onPress={() => setC(NOVO)} />
        </>
      ) : null}

      {passo === 'fim' ? (
        <>
          {g ? <Botao texto={`Ver ${grupo(g).nome}`} onPress={() => nav.navigate('Grupo', { g })} /> : null}
          <Botao jeito="contorno" texto="Falar de outra coisa" onPress={() => setC(NOVO)} />
        </>
      ) : null}
    </Tela>
  );
}

/** O que a conta refeita deu e por que o nível é esse, com as réguas da página do tema. */
function ContaFeita({ g, conta, errados, deNovo }: { g?: number; conta?: ContaRefeita; errados?: number[]; deNovo: () => void }) {
  const { e, eu, agora } = useLoja();
  const K = CONTESTAR.conta;
  if (!conta) return <T tipo="pequeno">{K.fazendo}</T>;
  if (conta === 'sem_rede') return <><T>{SEM_SERVIDOR}</T><Botao jeito="contorno" texto={K.deNovo} onPress={deNovo} /></>;
  const nivel = (x: number) => visaoDoGrupo(e, x, agora).rotulo;
  const linhas = conta === 'mudou' ? (errados ?? []).map((x) => K.mudou(grupo(x).nome, nivel(x))) : [conta === 'igual' ? (g ? K.igual(nivel(g)) : K.todosIguais) : conta === 'fora' ? NAO_DISPONIVEL_EXPLICA : K[conta]];
  return (
    <Bloco fundo={cor.ceuClaro}>
      {linhas.map((t) => <T key={t} tipo="forte">{t}</T>)}
      {conta !== 'igual' && conta !== 'mudou' ? null : g && porqueDoNivel(e, eu, g, visaoDoGrupo(e, g, agora)) ? <PorQue g={g} v={visaoDoGrupo(e, g, agora)} /> : <T>{CONTESTAR.regra}</T>}
    </Bloco>
  );
}
