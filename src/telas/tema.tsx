import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { grupo, pergunta } from '../content/grupos';
import { PERMISSAO_INTIMIDADE, SIGNIFICADO, SOBRE_O_PAR } from '../content/textos';
import * as A from '../core/acoes';
import { NAO_DISPONIVEL_EXPLICA, rodadaAberta, rodadaPronta, suspenso, visaoDoGrupo } from '../core/casal';
import type { Cena } from '../core/tipos';
import { Bloco, Botao, Campo, Circulos, Escolha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import type { Rotas } from '../ui/rotas';
import { dataCurta } from '../ui/tempo';
import { cor } from '../ui/tema';
import { ListaContatos } from './perguntas';

export function Tema() {
  const nav = useNavigation();
  const { g } = useRoute<RouteProp<Rotas, 'Grupo'>>().params;
  const { e, eu, p, agora, agir } = useLoja();
  const G = grupo(g);
  const v = visaoDoGrupo(e, g, agora);
  const pronta = rodadaPronta(p.grupos[g]);
  const aberta = rodadaAberta(p.grupos[g]);
  const [aviso, setAviso] = useState('');
  const liberado = A.temaLiberado(e, g);
  const explica = {
    comecar: 'O nível aparece quando os dois tiverem respondido. O app não diz quem falta.',
    a_confirmar: 'Este tema está na fronteira ou ainda falta revisar. Há 3 perguntas novas para cada um. O nível sai quando os dois tiverem revisto.',
    sem_nivel: 'Faltam respostas em comum para mostrar um nível. Você pode completar, se quiser.',
    indisponivel: NAO_DISPONIVEL_EXPLICA,
    nivel: v.nivel ? SIGNIFICADO[v.nivel] : '',
  }[v.situacao];
  const temConversa = !!pronta && !pronta.pulada;

  return (
    <Tela voltar titulo={G.nome}>
      <View style={{ backgroundColor: cor.ceuClaro, borderRadius: 28, padding: 22, gap: 10, alignItems: 'center' }}>
        <Circulos visao={v} largura={260} />
        <T tipo="grande" style={{ textAlign: 'center' }}>{v.rotulo}</T>
        <T style={{ textAlign: 'center' }}>{explica}</T>
        {v.podeMudar ? <T tipo="forte">Ainda pode mudar</T> : null}
        {v.nivel === 'alinhados' && temConversa ? <T tipo="forte">Alinhamento palpável: {v.palpavel ? 'sim' : 'a confirmar'}</T> : null}
        {v.em ? <T tipo="pequeno">Dados de {dataCurta(v.em)}{v.valeAtualizar ? '. Vale atualizar' : ''}</T> : null}
      </View>

      {G.opcional ? (
        <Bloco>
          <T tipo="sub">Este tema abre com o sim dos dois</T>
          <T>{e.casal.ativo ? 'As perguntas falam da vida íntima do casal. Elas abrem quando vocês dois aceitarem, e cada um pode retirar quando quiser.' : 'As perguntas falam da vida íntima do casal. Elas abrem depois que seu par estiver vinculado.'}</T>
          {e.casal.ativo ? <Escolha quadrado marcado={p.permissoes.intimidade} texto={PERMISSAO_INTIMIDADE} onPress={() => agir((x, em) => A.mudarPermissao(x, eu, 'intimidade', !p.permissoes.intimidade, em))} /> : null}
        </Bloco>
      ) : null}

      {aberta || !pronta ? (
        <Botao texto={aberta ? 'Continuar de onde parei' : 'Responder às 10 perguntas'} desligado={!liberado} onPress={() => nav.navigate('Perguntas', { g })} />
      ) : null}

      {temConversa ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">Conversar em separado</T>
          <T>Só você. Três perguntas novas para rever suas respostas, de 10 a 15 minutos. Seu par não vê nada.</T>
          <T>Perca 10 minutos. Não perca 10 anos. As perguntas são nossas. Tirem vocês as conclusões.</T>
          <Botao texto="Começar minha conversa" onPress={() => nav.navigate('Separada', { g })} />
        </Bloco>
      ) : null}
      {e.casal.ativo && v.situacao === 'nivel' ? (
        <Bloco fundo={cor.ceuClaro}>
          <T tipo="sub">Conversar a três</T>
          <T>Os dois e o app, por texto, cada um no próprio aparelho. Uma vez de cada, de 20 a 30 minutos.</T>
          <Botao
            jeito="contorno"
            texto="Convidar para conversar"
            onPress={() => {
              if (A.trioAtual(e, agora)) return setAviso('Já existe uma conversa aberta. Ela está na tela inicial.');
              agir((x, em) => A.convidarTrio(x, eu, g, em));
              nav.navigate('Trio');
            }}
          />
          {aviso ? <T tipo="forte">{aviso}</T> : null}
        </Bloco>
      ) : null}
      {temConversa ? (
        <>
          {v.situacao === 'nivel' || v.situacao === 'a_confirmar' ? <Botao jeito="contorno" texto="Não concordo" onPress={() => nav.navigate('Contestar', { g })} /> : null}
          <Botao jeito="contorno" texto="Ver minhas respostas" onPress={() => nav.navigate('Respostas', { g })} />
        </>
      ) : null}
      {pronta && !aberta ? <Botao jeito="texto" texto={pronta.pulada ? 'Responder este tema' : 'Refazer as 10 perguntas'} desligado={!liberado} onPress={() => nav.navigate('Perguntas', { g })} /> : null}
    </Tela>
  );
}

export function Respostas() {
  const { g } = useRoute<RouteProp<Rotas, 'Respostas'>>().params;
  const { eu, p, agir } = useLoja();
  const nav = useNavigation();
  const [mudando, setMudando] = useState<number | null>(null);
  const rodadas = p.grupos[g]?.rodadas.filter((r) => r.fim) ?? [];
  const atual = rodadas.at(-1);
  if (!atual) return <Tela voltar titulo={grupo(g).nome}><T>Você ainda não respondeu este tema.</T></Tela>;
  const antes = rodadas.at(-2);
  const texto = (id: number, r: typeof atual) => {
    const c = r.revistas[id] ?? r.respostas[id]?.cena;
    return c == null ? 'Sem resposta' : pergunta(id).cenas[c];
  };
  return (
    <Tela voltar titulo={grupo(g).nome}>
      <T tipo="titulo">Só você vê esta página</T>
      {grupo(g).perguntas.filter((q) => !q.seguranca).map((q) => {
        const original = atual.respostas[q.id]?.cena;
        const mudou = atual.revistas[q.id] !== undefined && atual.revistas[q.id] !== original;
        const comparar = antes && antes.respostas[q.id]?.versao === atual.respostas[q.id]?.versao && texto(q.id, antes) !== texto(q.id, atual);
        return (
          <View key={q.id} style={{ gap: 6, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: cor.linha }}>
            <T tipo="forte">{q.tela}</T>
            <T>{texto(q.id, atual)}</T>
            {mudou && original != null ? <T tipo="pequeno">Antes da revisão: {q.cenas[original]}</T> : null}
            {comparar ? <T tipo="pequeno">Em {dataCurta(antes.fim!)}: {texto(q.id, antes)}</T> : null}
            {mudando === q.id ? (
              q.cenas.map((_, i) => A.ordemDasCenas(eu, q.id, 99)[i]).map((c) => (
                <Escolha
                  key={c}
                  marcado={(atual.revistas[q.id] ?? original) === c}
                  texto={q.cenas[c]}
                  onPress={() => {
                    const pendente = agir((x, em) => {
                      A.corrigirResposta(x, eu, g, q.id, c, em);
                      return x.pessoas[eu].checagemPendente;
                    });
                    setMudando(null);
                    if (pendente) nav.navigate('Checagem', { g });
                  }}
                />
              ))
            ) : (
              <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto="Corrigir" onPress={() => setMudando(q.id)} />
            )}
          </View>
        );
      })}
      <T tipo="pequeno">O nível do casal só muda quando os dois tiverem atualizado o tema.</T>
    </Tela>
  );
}

const MOTIVOS = ['Confusa', 'Não se aplica', 'Não representa o que vivo'];

export function Contestar() {
  const nav = useNavigation();
  const { g } = useRoute<RouteProp<Rotas, 'Contestar'>>().params;
  const { p, eu, agir, e, agora } = useLoja();
  const [texto, setTexto] = useState('');
  const [aberto, setAberto] = useState(false);
  const [mantida, setMantida] = useState(false);
  const [motivo, setMotivo] = useState<string | null>(null);
  const r = rodadaPronta(p.grupos[g]);
  const v = visaoDoGrupo(e, g, agora);
  const pesou = r
    ? grupo(g).perguntas
        .filter((q) => !q.seguranca)
        .map((q) => ({ q, c: r.revistas[q.id] ?? r.respostas[q.id]?.cena }))
        .filter((x): x is { q: (typeof x)['q']; c: Cena } => x.c != null && x.c < 3)
        .sort((a, b) => a.c - b.c)
        .slice(0, 2)
    : [];
  if (mantida) {
    return (
      <Tela fundo={cor.ceuClaro} rodape={<Botao texto="Voltar ao tema" onPress={() => nav.goBack()} />}>
        <T tipo="grande">Sua discordância fica registrada.</T>
        <T>Você conhece sua relação melhor do que o app. Seu par não é avisado, e o retrato muda quando vocês dois salvarem dados novos.</T>
      </Tela>
    );
  }
  return (
    <Tela voltar titulo="Não concordo">
      <T tipo="titulo">O que não bate com o que você vive?</T>
      <Campo rotulo="Sua pergunta ou discordância" valor={texto} mudar={setTexto} dica="Escreva com as suas palavras" />
      {!aberto ? (
        <Botao
          texto="Ver o que pesou"
          onPress={() => {
            const s = agir((x) => A.conferirTexto(x, eu, texto));
            if (s.vida || s.violencia) return nav.navigate(s.violencia ? 'Checagem' : 'Contatos', {} as never);
            setAberto(true);
          }}
        />
      ) : (
        <>
          <T>O nível junta duas coisas: como cada um está no tema e quanto as respostas dos dois se distanciam. {v.podeMudar || v.situacao === 'a_confirmar' ? 'Aqui o resultado está na fronteira, então ele pode mudar com poucas respostas.' : ''}</T>
          <T tipo="sub">Nas suas respostas, o que mais pesou</T>
          {pesou.length ? null : <T>Você escolheu as cenas mais próximas em tudo. Nada do seu lado puxou o nível para baixo.</T>}
          {pesou.map(({ q, c }) => (
            <Bloco key={q.id}>
              <T tipo="pequeno">{q.tela}</T>
              <T tipo="forte">{q.cenas[c]}</T>
            </Bloco>
          ))}
          <T>As respostas do seu par continuam privadas, então não dá para comentar o que pesou do outro lado.</T>
          {pesou.length ? (
            <>
          <T tipo="sub">Alguma dessas perguntas não funcionou para você?</T>
          {MOTIVOS.map((m) => (
            <Escolha key={m} marcado={motivo === m} texto={m} onPress={() => setMotivo(motivo === m ? null : m)} />
          ))}
          <T tipo="pequeno">Guardamos só o número da pergunta e o motivo, sem o seu texto e sem ligar a você.</T>
            </>
          ) : null}
          <Botao texto="Rever com 3 perguntas novas" onPress={() => nav.navigate('Separada', { g })} />
          <Botao jeito="contorno" texto="Corrigir uma resposta" onPress={() => nav.navigate('Respostas', { g })} />
          <Botao
            jeito="texto"
            texto="Manter minha discordância"
            onPress={() => {
              if (motivo && pesou[0]) agir((x) => A.contestar(x, pesou[0].q.id, motivo.toLowerCase()));
              setMantida(true);
            }}
          />
        </>
      )}
    </Tela>
  );
}

/** Conversa separada com perguntas prontas. Quando a IA entrar, ela conduz os mesmos passos e só pergunta. */
export function Separada() {
  const nav = useNavigation();
  const { g } = useRoute<RouteProp<Rotas, 'Separada'>>().params;
  const { e, eu, p, agir } = useLoja();
  const G = grupo(g);
  const r = rodadaPronta(p.grupos[g]);
  const [passo, setPasso] = useState(0);
  const [texto, setTexto] = useState('');
  const [relato, setRelato] = useState<string | null>(null);
  const [cenas, setCenas] = useState<Record<number, Cena>>({});
  const [ajuda, setAjuda] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const [ideia, setIdeia] = useState(false);
  const podeCasal = e.casal.ativo && !suspenso(e);

  const anotar = (t: string) =>
    agir((x, em) => {
      const c = (x.pessoas[eu].conversas[g] ??= { em, falas: [] });
      c.em = em;
      c.falas.push({ de: 'pessoa', texto: A.limparTexto(x, eu, t), em });
    });
  const seguro = (t: string) => {
    const s = agir((x) => A.conferirTexto(x, eu, t));
    if (s.vida) {
      setAjuda(true);
      return false;
    }
    if (s.violencia) {
      setTexto('');
      nav.navigate('Checagem', { g });
      return false;
    }
    return true;
  };
  const avancar = () => {
    setTexto('');
    setRelato(null);
    setGuardado(false);
    setPasso(passo + 1);
  };

  if (ajuda) {
    return (
      <Tela rodape={<Botao texto="Voltar ao início" onPress={() => nav.navigate('Casa')} />}>
        <T tipo="titulo">Vamos parar as perguntas por aqui.</T>
        <T>O que você escreveu parece pesado, e você não precisa carregar isso só. O CVV conversa com você agora, pelo 188, em ligação gratuita.</T>
        <ListaContatos />
      </Tela>
    );
  }

  if (passo < 3) {
    const rev = G.revisao[passo];
    const q = pergunta(rev.pergunta);
    const antes = r?.revistas[q.id] ?? r?.respostas[q.id]?.cena;
    const escolher = (c: Cena | null) => {
      const novas = c === null ? cenas : { ...cenas, [q.id]: c };
      setCenas(novas);
      if (passo === 2) agir((x, em) => A.concluirRevisao(x, eu, g, novas, em));
      avancar();
    };
    return (
      <Tela voltar titulo={`${G.nome}, em separado`}>
        {passo === 0 && relato === null ? (
          <Bloco fundo={cor.ceuClaro}>
            <T>Estas perguntas foram escritas pela equipe do app. Nesta versão, nenhuma IA participa da conversa. {SOBRE_O_PAR}</T>
          </Bloco>
        ) : null}
        <T tipo="pequeno">Pergunta {passo + 1} de 3</T>
        <T tipo="titulo">{rev.texto}</T>
        {relato === null ? (
          <>
            <Campo rotulo="Seu relato" valor={texto} mudar={setTexto} dica="Conte com as suas palavras" linhas={4} />
            <Botao texto="Continuar" desligado={!texto.trim()} onPress={() => { if (seguro(texto)) { anotar(texto); setRelato(texto.trim()); } }} />
            <Botao jeito="texto" texto="Pular esta" onPress={() => escolher(null)} />
          </>
        ) : (
          <>
            <Bloco fundo={cor.solClaro}><T>{relato}</T></Bloco>
            <Botao jeito="texto" texto={guardado ? 'Guardado na sua história' : 'Guardar este trecho'} desligado={guardado} onPress={() => {
              agir((x, em) => void x.pessoas[eu].guardados.push({ id: String(em), texto: A.limparTexto(x, eu, relato), em }));
              setGuardado(true);
            }} />
            <T tipo="sub">{q.tela}</T>
            {antes != null ? <T>Você tinha escolhido “{q.cenas[antes]}”. Pelo que contou agora, qual cena parece mais próxima?</T> : <T>Pelo que contou agora, qual cena parece mais próxima?</T>}
            {A.ordemDasCenas(eu, q.id, 50).map((c) => (
              <Escolha key={c} marcado={false} texto={q.cenas[c]} onPress={() => escolher(c)} />
            ))}
          </>
        )}
      </Tela>
    );
  }

  if (passo === 3) {
    return (
      <Tela titulo={`${G.nome}, em separado`}>
        <T tipo="titulo">Depois de olhar de novo, o que você conclui?</T>
        <T>Suas respostas foram atualizadas. O nível do casal muda quando os dois tiverem revisto.</T>
        <Campo rotulo="Sua conclusão" valor={texto} mudar={setTexto} dica="Só você vê" linhas={4} />
        <Botao texto="Guardar e continuar" desligado={!texto.trim()} onPress={() => {
          if (!seguro(texto)) return;
          agir((x, em) => void x.pessoas[eu].guardados.push({ id: String(em), texto: A.limparTexto(x, eu, texto), em }));
          avancar();
        }} />
        <Botao jeito="texto" texto="Continuar sem escrever" onPress={avancar} />
      </Tela>
    );
  }
  if (passo === 4 && podeCasal) {
    return (
      <Tela titulo={`${G.nome}, em separado`}>
        <T tipo="titulo">Você quer pedir algo ao seu par?</T>
        <T>O pedido vai com essas palavras. Seu par pode aceitar, propor outra coisa ou recusar.</T>
        <Campo rotulo="Seu pedido" valor={texto} mudar={setTexto} dica="Um pedido simples, para esta semana" linhas={3} maximo={160} />
        <Botao texto="Enviar pedido" desligado={!texto.trim()} onPress={() => { if (seguro(texto)) { agir((x, em) => A.pedir(x, eu, texto, 'tarefa', em)); avancar(); } }} />
        {ideia ? <Bloco fundo={cor.ceuClaro}><T tipo="forte">Uma opção entre outras</T><T>{G.ideia}</T><T>Faz sentido para vocês, ou você faria de outro jeito?</T></Bloco> : <Botao jeito="texto" texto="Quero ver uma ideia" onPress={() => setIdeia(true)} />}
        <Botao jeito="texto" texto="Agora não" onPress={avancar} />
      </Tela>
    );
  }
  if (passo === 5 && podeCasal) {
    return (
      <Tela titulo={`${G.nome}, em separado`}>
        <T tipo="titulo">Quer levar algo disso para o casal?</T>
        <T>A frase aparece no relatório e na conversa a três. Leia, ajuste e toque em Pode levar. Sem esse toque, nada passa.</T>
        <Campo rotulo="Frase para levar" valor={texto} mudar={setTexto} dica="Uma frase sua" linhas={3} maximo={200} />
        <Botao texto="Pode levar" desligado={!texto.trim()} onPress={() => { if (seguro(texto)) { agir((x, em) => A.podeLevar(x, eu, texto, g, em)); avancar(); } }} />
        <Botao jeito="texto" texto="Não levar nada" onPress={avancar} />
      </Tela>
    );
  }
  return (
    <Tela fundo={cor.ceuClaro} rodape={<Botao texto="Voltar ao tema" onPress={() => nav.navigate('Grupo', { g })} />}>
      <T tipo="grande">Conversa guardada só para você.</T>
      <T>O texto some em 30 dias, menos o que você guardou na sua história.</T>
    </Tela>
  );
}
