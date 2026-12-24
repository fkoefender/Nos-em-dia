import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { DESCOBERTAS } from '../content/descobertas';
import { GRUPOS } from '../content/grupos';
import { ESPERA, FALTA_CONFIRMAR, PRIMEIRA_MEDICAO, SENTIR_FAZER, SENTIR_FAZER_COMO, SENTIR_FAZER_NOME, SIGNIFICADO } from '../content/textos';
import * as A from '../core/acoes';
import { precisaAssinar } from '../core/assinatura';
import { config } from '../core/config';
import { abriuRelatorio, decidiuPlano } from '../core/contador';
import { diasGratis, NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, NOME_NIVEL, rodadaAberta, rodadaPronta, suspenso } from '../core/casal';
import { limiteDeUso, podeRelatorio, saldo } from '../core/conversas';
import { combinados, contar, semFesta } from '../core/descobertas';
import { planoGratis } from '../core/plano';
import { medirCasal, medirPessoa, type Medicao, type TemaMedido } from '../core/medicao';
import { lerCurso } from '../core/rascunhos';
import { antesEHoje, fotoDoCasal, montarRelatorio, oQueMudou, sinaisDaSemana, type OQueMudou } from '../core/relatorio';
import { Bloco, Botao, Circulos, Escolha, Linha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { Toque } from '../ui/toque';
import { Contagem, GraficoMeu, GraficoNiveis, NOME_DIRECAO, TodosAndando } from '../ui/grafico';
import { Descoberta } from '../ui/prazer';
import type { Rotas } from '../ui/rotas';
import { dataCurta } from '../ui/tempo';
import { cor } from '../ui/tema';
import { AntesHoje, Apagar, SolENuvem } from './historia';
import { DIA } from '../core/seguranca';
import { PodeFaltar } from './perguntas';

const maiuscula = (t: string) => t[0].toUpperCase() + t.slice(1);
const Secao = ({ t }: { t: string }) => <T tipo="sub" style={{ marginTop: 10 }}>{t}</T>;

/** Relatório é a foto de agora; o caminho inteiro fica em História. */
export function Relatorio() {
  const { e, agora } = useLoja();
  const temNosso = !!medirCasal(e, agora);
  const [lado, setLado] = useState<'nosso' | 'meu'>(temNosso ? 'nosso' : 'meu');
  return (
    <Tela>
      <T tipo="grande">Relatório</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {(['nosso', 'meu'] as const).map((x) => (
          <View key={x} style={{ flex: 1 }}>
            <Escolha marcado={lado === x} texto={x === 'nosso' ? 'Do casal' : 'Só meu'} onPress={() => setLado(x)} />
          </View>
        ))}
      </View>
      {lado === 'nosso' ? <DoCasal /> : <SoMeu />}
    </Tela>
  );
}

/** Os dois extremos do que a pessoa sente, em um quadro só. Cada um abre as respostas dela naquele tema. */
function MaisEMenosPerto({ mais, menos }: { mais: string; menos: string }) {
  const nav = useNavigation();
  const lado = (rotulo: string, nome: string, tom: string, cheio: boolean) => (
    <Toque tipo="link" accessibilityRole="button" accessibilityLabel={`${rotulo}: ${nome}. Ver minhas respostas`} onPress={() => nav.navigate('Respostas', { g: GRUPOS.find((g) => g.nome === nome)!.id })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 4, borderColor: tom, backgroundColor: cheio ? tom : 'transparent' }} />
      <View style={{ flex: 1, gap: 2 }}>
        <T tipo="forte" style={{ color: tom }}>{rotulo}</T>
        <T tipo="titulo" style={{ color: cor.branco }}>{nome}</T>
        <T tipo="pequeno" style={{ color: cor.branco, textDecorationLine: 'underline' }}>Ver minhas respostas</T>
      </View>
    </Toque>
  );
  return (
    <Bloco fundo={cor.tinta} style={{ paddingVertical: 6, gap: 0 }}>
      {lado('Você se sente mais perto em', mais, cor.sol, true)}
      <View style={{ height: 1, backgroundColor: cor.texto2 }} />
      {lado('E menos perto em', menos, cor.ceu, false)}
    </Bloco>
  );
}

function SoMeu() {
  const nav = useNavigation();
  const { p, agora } = useLoja();
  const m = medirPessoa(p);
  if (!m) {
    const [aberta, respondeu] = [!!rodadaAberta(p.grupos[1]), !!rodadaPronta(p.grupos[1])];
    return (
      <>
        <T tipo="titulo">{respondeu ? 'Ainda faltam respostas para medir' : 'Sua medição começa com o primeiro tema'}</T>
        <T>{respondeu ? 'Cada tema precisa de pelo menos 3 respostas sobre o que você sente e 3 sobre o que você faz.' : 'São 10 perguntas: 5 sobre o que você sente e 5 sobre o que você faz. Depois delas, cada tema ganha um gráfico aqui.'}</T>
        <Botao texto={respondeu ? 'Responder de novo' : aberta ? 'Continuar o primeiro tema' : 'Responder ao primeiro tema'} onPress={() => nav.navigate('Perguntas', { g: 1 })} />
      </>
    );
  }
  const mudou = antesEHoje(p);
  const semana = sinaisDaSemana(p, agora);
  return (
    <>
      <T>Medição de hoje, com {m.temas.length} de {GRUPOS.length} temas. Só você vê.</T>
      <Bloco fundo={cor.ceuClaro}>
        <T tipo="titulo">O que você sente e o que você faz</T>
        <T>{SENTIR_FAZER_COMO}</T>
        <Contagem total={m.temas.length} linhas={(['perto', 'sente_mais', 'pratica_mais'] as const).map((q) => ({ nome: SENTIR_FAZER_NOME[q][1], n: m.contagem[q] }))} />
      </Bloco>
      {m.extremos ? <MaisEMenosPerto {...m.extremos} /> : null}
      <Bloco fundo={cor.sol}>
        <T tipo="forte">Olhar primeiro: {m.foco.nome}</T>
        <T>{SENTIR_FAZER[m.foco.hoje]}</T>
        <T tipo="titulo">{m.foco.pergunta}</T>
        <Botao texto="Conversar em separado" onPress={() => nav.navigate('Separada', { g: m.foco.grupo })} />
      </Bloco>
      <Secao t="Os 15 temas, um por um" />
      <T tipo="pequeno">A bolinha sai da sua última posição e vai até a atual. O caminho aparece quando você responde de novo ou revê um tema.</T>
      {m.temas.map((t) => (
        <Bloco key={t.grupo}>
          <T tipo="sub">{t.nome}</T>
          <GraficoMeu hoje={t.hoje} antes={t.antes} lugar={t.lugar} vinha={t.vinha} em={t.em} agora={agora} nome={t.nome} />
          <T>{SENTIR_FAZER[t.hoje]}</T>
          <Botao jeito="contorno" texto="Ver minhas respostas" leitura={`Ver minhas respostas de ${t.nome}`} onPress={() => nav.navigate('Respostas', { g: t.grupo })} />
        </Bloco>
      ))}
      {m.faltam.map((t) => <CartaoVazio key={t.grupo} {...t} />)}
      {mudou.length ? <Secao t="O que mudou nas suas respostas" /> : null}
      {mudou.slice(0, 3).map((x) => <AntesHoje key={x.pergunta} m={x} />)}
      {semana ? <><Secao t="Sua semana a dois" /><SolENuvem {...semana} /></> : null}
    </>
  );
}

/** Botão curto, na cor do sol, para o meio do gráfico. */
function BotaoNoGrafico({ texto, tema, onPress }: { texto: string; tema: string; onPress: () => void }) {
  return <Botao texto={texto} leitura={`${texto}: ${tema}`} jeito="contorno" onPress={onPress} style={{ backgroundColor: cor.sol, minHeight: 46, paddingVertical: 8, paddingHorizontal: 18 }} />;
}

/** O próximo passo de quem ainda não tem medição no tema. */
function useResponder(g: number): { texto: string; ir: () => void } {
  const nav = useNavigation();
  const { e, p } = useLoja();
  if (rodadaPronta(p.grupos[g]) && !rodadaPronta(p.grupos[g])!.pulada) return { texto: 'Ver minhas respostas', ir: () => nav.navigate('Respostas', { g }) };
  if (!A.temaLiberado(e, g)) return { texto: 'Conhecer este tema', ir: () => nav.navigate('Grupo', { g }) };
  return { texto: rodadaAberta(p.grupos[g]) ? 'Voltar de onde parei' : 'Responder agora', ir: () => nav.navigate('Perguntas', { g }) };
}

function CartaoVazio({ grupo: g, nome }: { grupo: number; nome: string }) {
  const { agora } = useLoja();
  const { texto, ir } = useResponder(g);
  return (
    <Bloco>
      <T tipo="sub">{nome}</T>
      <GraficoMeu agora={agora} nome={nome} botao={<BotaoNoGrafico texto={texto} tema={nome} onPress={ir} />} />
    </Bloco>
  );
}

/** O retrato pelos níveis: quantos temas em cada um e o que eles mostram juntos. */
function Retrato({ m }: { m: Medicao }) {
  const c = m.contagem;
  return (
    <Bloco fundo={cor.ceuClaro}>
      <T tipo="titulo">Como vocês estão</T>
      <Contagem
        total={m.temas.length}
        linhas={[
          ...(['alinhados', 'alinhando', 'desalinhando', 'desalinhados'] as const).map((n) => ({ nome: NOME_NIVEL[n], n: c[n], detalhe: SIGNIFICADO[n] })),
          ...(c.a_confirmar ? [{ nome: 'Falta confirmar', n: c.a_confirmar, detalhe: FALTA_CONFIRMAR.curto, neutra: true }] : []),
          ...(c.sem ? [{ nome: 'Ainda sem medição', n: c.sem, neutra: true }] : []),
        ]}
      />
    </Bloco>
  );
}

const caminho = (x: OQueMudou['temas'][number]) => (x.de === x.para ? `continua em ${NOME_NIVEL[x.para]}` : `de ${NOME_NIVEL[x.de!]} para ${NOME_NIVEL[x.para]}`);
const FRASE_MUDOU = {
  primeira: (x: OQueMudou['temas'][number]) => `primeiro retrato, em ${NOME_NIVEL[x.para]}.`,
  perto: (x: OQueMudou['temas'][number]) => `${caminho(x)}. Mais perto.`,
  longe: (x: OQueMudou['temas'][number]) => `${caminho(x)}. Mais longe.`,
  igual: (x: OQueMudou['temas'][number]) => `vocês responderam de novo, e continua em ${NOME_NIVEL[x.para]}.`,
  revista: (x: OQueMudou['temas'][number]) => (x.de === x.para ? `com as respostas revistas, continua em ${NOME_NIVEL[x.para]}.` : `com as respostas revistas, está em ${NOME_NIVEL[x.para]}.`),
};
const semNovidade = (m: OQueMudou) => !m.temas.length && !m.combinados.length && !m.frases.length;
/** O que há de novo desde o relatório anterior: temas, combinados e frases, nesta ordem. */
export function MudouNaSemana({ m, abrir }: { m: OQueMudou; abrir?: (g: number) => void }) {
  const longe = m.temas.find((x) => x.direcao === 'longe');
  return (
    <Bloco fundo={cor.solClaro}>
      <T tipo="titulo">{m.desde ? `O que mudou desde ${dataCurta(m.desde)}` : 'O que há neste primeiro relatório'}</T>
      {m.temas.map((x) => <T key={x.grupo}><T tipo="forte">{x.nome}: </T>{FRASE_MUDOU[x.direcao](x)}</T>)}
      {m.combinados.map((t) => <T key={t}><T tipo="forte">Combinado novo: </T>{t}</T>)}
      {m.frases.map((f) => <T key={f.texto}><T tipo="forte">{f.de} trouxe: </T>“{f.texto}”</T>)}
      {semNovidade(m) ? <T>Nenhum tema, combinado ou frase nova. Os níveis continuam como estavam.</T> : null}
      {longe && abrir ? <Botao texto="Alinhar este tema" leitura={`Alinhar este tema: ${longe.nome}`} onPress={() => abrir(longe.grupo)} /> : null}
    </Bloco>
  );
}

/** O convite de cada tema. "Alinhar" é a conversa dos dois, e só aparece quando o nível já é conhecido: em dúvida, o resultado pode ser qualquer um. */
const chamada = (t: TemaMedido) => (t.situacao === 'a_confirmar' ? 'Tirar a dúvida' : t.nivel === 'afastando' || t.nivel === 'desalinhados' ? 'Alinhar este tema' : 'Conversar sobre este tema');

function CartaoTema({ t }: { t: TemaMedido }) {
  const nav = useNavigation();
  const { p, agora } = useLoja();
  const responder = useResponder(t.grupo);
  const confirmar = t.situacao === 'a_confirmar';
  const minha = rodadaPronta(p.grupos[t.grupo]);
  const parou = confirmar && !minha?.revisadoEm && !!lerCurso(p, t.grupo, 'curso');
  const acao = confirmar
    ? minha?.revisadoEm ? null : { texto: parou ? 'Voltar de onde parei' : 'Tirar a dúvida', ir: () => nav.navigate('Separada', { g: t.grupo }) }
    : t.situacao === 'comecar' ? responder : null;
  const vazio = !t.medicoes.length;
  return (
    <Bloco>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <T tipo="sub" style={{ flex: 1 }}>{t.nome}</T>
        <Circulos visao={{ situacao: t.situacao, passo: t.passo }} largura={58} />
      </View>
      <T tipo="forte">{t.rotulo}</T>
      <GraficoNiveis medicoes={t.medicoes} agora={agora} nome={t.nome} atual={t.passo} vazio={t.rotulo} botao={acao ? <BotaoNoGrafico texto={acao.texto} tema={t.nome} onPress={acao.ir} /> : undefined} />
      {parou ? <T tipo="forte">{FALTA_CONFIRMAR.comecou}</T> : null}
      {confirmar ? <T>{FALTA_CONFIRMAR.texto}{minha?.revisadoEm ? ' Você já reviu as suas.' : ''}</T> : null}
      {t.situacao === 'comecar' && minha && !minha.pulada ? <T>Você já respondeu. {ESPERA}</T> : null}
      {acao && !vazio ? <Botao texto={acao.texto} leitura={`${acao.texto}: ${t.nome}`} onPress={acao.ir} /> : null}
      {t.direcao ? <T tipo="pequeno">{t.direcao === 'primeira' ? PRIMEIRA_MEDICAO(NOME_NIVEL[t.passo === 'alinhando' ? 'alinhados' : 'desalinhados'], t.nivel === 'afastando') : NOME_DIRECAO[t.direcao]}{t.valeAtualizar ? ` Medido há ${Math.floor((agora - t.medicoes.at(-1)!.em) / DIA)} dias.` : ''}</T> : null}
      {t.valeAtualizar && !acao && minha && !rodadaAberta(p.grupos[t.grupo]) && agora - minha.fim! > config.diasValeAtualizar * DIA ? <Botao texto="Atualizar este tema" leitura={`Atualizar este tema: ${t.nome}`} onPress={() => nav.navigate('Perguntas', { g: t.grupo })} /> : null}
      {acao ? null : <Botao jeito="contorno" texto={chamada(t)} leitura={`${chamada(t)}: ${t.nome}`} onPress={() => nav.navigate('Grupo', { g: t.grupo })} />}
    </Bloco>
  );
}

function DoCasal() {
  const nav = useNavigation();
  const { e, eu, par, agora, agir, fazer } = useLoja();
  const r = montarRelatorio(e, agora);
  const m = medirCasal(e, agora);
  // Só conta quando o relatório aparece mesmo, e não a tela de espera nem a dos planos.
  const naTela = r && m && !precisaAssinar(e, agora) ? Math.max(0, ...e.casal.relatorios) : 0;
  useEffect(() => {
    if (naTela) agir((x, em) => abriuRelatorio(x, eu, em));
  }, [naTela, agir, eu]);
  const minhaVez = (id: string) => e.casal.pedidos.find((x) => x.id === id)!;
  if (!r || !m) {
    const fora = e.casal.ativo && suspenso(e);
    const proximo = GRUPOS.find((g) => !g.opcional && !rodadaPronta(e.pessoas[eu].grupos[g.id]));
    return (
      <>
        <Circulos visao={{ situacao: 'comecar' }} largura={220} />
        <T tipo="titulo">{fora ? NAO_DISPONIVEL : 'O relatório do casal chega com o primeiro nível'}</T>
        <T>{fora ? NAO_DISPONIVEL_EXPLICA : 'Ele mede cada um dos 15 temas, de Desalinhados a Alinhados, e mostra quais estão alinhando e quais estão desalinhando. O primeiro é grátis.'}</T>
        <PodeFaltar />
        {fora ? null : A.faltaNaConexao(e, eu) ? (
          <Botao texto="Ver o que falta" onPress={() => nav.navigate('Convite')} />
        ) : !e.casal.ativo && !e.casal.conectou[eu] ? (
          <Botao texto="Convidar meu par" onPress={() => nav.navigate('Convite')} />
        ) : proximo?.id === 1 ? (
          <Botao texto="Responder ao primeiro tema" onPress={() => nav.navigate('Perguntas', { g: 1 })} />
        ) : (
          <T>{ESPERA}</T>
        )}
      </>
    );
  }
  if (precisaAssinar(e, agora)) {
    return (
      <>
        <Retrato m={m} />
        <T tipo="titulo">O que mudou desde o primeiro relatório</T>
        {r.niveis.map((n) => (
          <View key={n.grupo}>
            <T tipo="forte">{n.nome}</T>
            <T>{maiuscula(n.frase)}</T>
          </View>
        ))}
        {e.casal.ofertaAdiada ? (
          <Botao jeito="contorno" texto="Gerar outro relatório" onPress={() => nav.navigate('Planos')} />
        ) : (
          <Bloco fundo={cor.solClaro}>
            <T tipo="sub">Querem continuar com os relatórios e as conversas?</T>
            <T>Os primeiros {diasGratis(e)} dias foram grátis. Nada é cobrado sem você escolher assinar.</T>
            <Botao texto="Ver os planos" onPress={() => nav.navigate('Planos')} />
            <Botao jeito="contorno" texto="Agora não" onPress={() => { fazer('adiarOferta'); agir((x, em) => decidiuPlano(x, eu, 'recusou', em)); }} />
          </Bloco>
        )}
        <T tipo="pequeno">O que já foi salvo continua visível, com ou sem assinatura.</T>
      </>
    );
  }
  const mudou = oQueMudou(e, agora)!;
  const foco = m.temas.find((t) => t.grupo === m.foco?.grupo);
  // Os medidos vêm antes, para a tela não começar vazia. Os outros continuam com o próprio gráfico.
  const medidos = [...m.temas.filter((t) => t.situacao !== 'comecar'), ...m.temas.filter((t) => t.situacao === 'comecar')];
  return (
    <>
      <T>{dataCurta(agora - 6 * 86_400_000)} a {dataCurta(agora)}, com os últimos dados que vocês salvaram.</T>
      <MudouNaSemana m={mudou} abrir={(g) => nav.navigate('Grupo', { g })} />
      {semNovidade(mudou) ? (
        <Descoberta
          o="relatorio"
          dados={{
            combinados: contar(r.tarefas.length, 'combinado', 'combinados'),
            temaNovo: r.niveis.find((n) => n.nivel && n.em && agora - n.em < 7 * 86_400_000)?.nome,
            frase: r.importantes.at(-1)?.texto,
          }}
        />
      ) : null}
      <Retrato m={m} />
      <Secao t="De onde cada tema veio e onde está" />
      <TodosAndando temas={m.temas} agora={agora} />
      {m.cruzamento ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">O que os níveis mostram juntos</T>
          <T>{m.cruzamento.texto}</T>
          <T tipo="forte">{m.cruzamento.pergunta}</T>
        </Bloco>
      ) : null}
      {m.foco ? (
        <Bloco fundo={cor.sol}>
          <T tipo="forte">Olhar primeiro: {m.foco.nome}</T>
          <T>{m.foco.porque}{m.foco.desde ? ` É assim desde ${dataCurta(m.foco.desde)}.` : ''}</T>
          <T tipo="titulo">{m.foco.pergunta}</T>
          <Botao texto={chamada(foco!)} leitura={`Olhar primeiro. ${chamada(foco!)}: ${foco!.nome}`} onPress={() => nav.navigate(foco!.situacao === 'a_confirmar' ? 'Separada' : 'Grupo', { g: foco!.grupo })} />
        </Bloco>
      ) : null}
      <Secao t="Os 15 temas, um por um" />
      <T tipo="pequeno">A bolinha vai da última posição até a atual. Para a direita, os dois estão mais perto.</T>
      {medidos.map((t) => <CartaoTema key={t.grupo} t={t} />)}
      <Secao t="Combinados" />
      {r.tarefas.length || combinados(e).length ? null : <T>Nenhum pedido aceito ainda. Os combinados nascem de um pedido de vocês.</T>}
      {!r.tarefas.length && combinados(e).length ? <T>Nenhum combinado valendo agora. Vocês já criaram {combinados(e).length} desde o começo.</T> : null}
      {r.tarefas.map((t) => {
        const x = minhaVez(t.id);
        const minha = x.de === par;
        return (
          <Bloco key={t.id}>
            <T tipo="forte">{t.texto}</T>
            <T tipo="pequeno">{minha ? `Pedido de ${t.de}, com você` : `Seu pedido, com ${e.pessoas[par].apelido}`}. Criado em {dataCurta(t.em)}, vale até {dataCurta(t.ate)}.</T>
            {agora - t.em >= config.combinadoComoFoiDias * DIA ? <T>Como está sendo este combinado para cada um de vocês?</T> : null}
            {minha ? (
              <>
                <Escolha quadrado marcado={!!x.feitaEm} texto="Feito" onPress={() => fazer('marcarTarefa', { id: t.id })} />
                <T tipo="pequeno">Só você vê esta marca.</T>
              </>
            ) : x.obrigado ? (
              <T>Você enviou: “{x.obrigado.texto}”</T>
            ) : (
              <Agradecer id={t.id} />
            )}
            <Botao jeito="texto" texto="Marcar um momento para mim" onPress={() => nav.navigate('Lembretes', { texto: t.texto })} />
            <Apagar tipo="combinado" id={t.id} nome={t.texto} />
          </Bloco>
        );
      })}
      <PedirDeNovo />
      <Secao t="Importante para nós" />
      {r.importantes.length ? null : <T>Só entra aqui o que cada um liberou com Pode levar.</T>}
      {r.importantes.map((f) => (
        <View key={f.id}>
          <T>“{f.texto}”</T>
          <T tipo="pequeno">{f.de}, sobre {f.tema}, {dataCurta(f.em)}</T>
        </View>
      ))}
      <GuardarRelatorio />
      <T tipo="pequeno">
        {planoGratis(e, eu, agora) ? 'O próximo relatório da semana chega 7 dias depois do primeiro.' : `O relatório da semana se guarda sozinho aos domingos, às ${config.plano.domingoHora}h, e aparece quando um de vocês abre o app.`}
      </T>
      {e.casal.relatorios.length ? (
        <>
          <Secao t="Relatórios guardados" />
          <View>
            {e.casal.relatorios.slice(-3).reverse().map((em) => <Linha key={em} titulo={dataCurta(em)} detalhe="Como vocês estavam nesse dia" onPress={() => nav.navigate('Guardado', { em })} />)}
          </View>
        </>
      ) : null}
    </>
  );
}

/** O último combinado que terminou volta como convite. Quem recebe continua podendo dizer não. */
function PedirDeNovo() {
  const { e, par, agora, fazer } = useLoja();
  const [abrir, setAbrir] = useState(false);
  const validade = config.combinadoDias * DIA;
  const x = combinados(e).filter((y) => agora - y.em > validade && agora - y.em < 2 * validade).at(-1);
  if (!x) return null;
  const texto = x.proposta ?? x.texto;
  if (e.casal.pedidos.some((y) => y.em > x.em && (y.proposta ?? y.texto) === texto)) return null;
  const nome = e.pessoas[par].apelido;
  return (
    <Bloco>
      <T tipo="pequeno">Terminou em {dataCurta(x.em + validade)}</T>
      <T tipo="forte">{texto}</T>
      <T>Vocês podem combinar de novo, mudar ou deixar para trás.</T>
      {abrir ? (
        <>
          <T>{nome} vai ler: “{texto}”. E pode aceitar, propor outra coisa ou dizer não.</T>
          <Botao texto={`Enviar para ${nome}`} onPress={() => fazer('pedir', { texto, tipo: 'tarefa' })} />
          <Botao jeito="texto" texto="Voltar" onPress={() => setAbrir(false)} />
        </>
      ) : <Botao jeito="contorno" texto="Combinar de novo" onPress={() => setAbrir(true)} />}
    </Bloco>
  );
}

/** Um relatório de outro dia, com o que valia naquele momento. */
export function Guardado() {
  const { em } = useRoute<RouteProp<Rotas, 'Guardado'>>().params;
  const { e } = useLoja();
  const f = fotoDoCasal(e, em);
  if (!f) return <Tela voltar titulo="Relatório guardado"><T tipo="titulo">{NAO_DISPONIVEL}</T><T>{NAO_DISPONIVEL_EXPLICA}</T></Tela>;
  return (
    <Tela voltar titulo="Relatório guardado">
      <T tipo="grande">{dataCurta(f.em)}</T>
      <T>Como vocês estavam nesse dia. O que alguém apagou depois não aparece.</T>
      <MudouNaSemana m={oQueMudou(e, em)!} />
      <Secao t="Como estavam os temas" />
      {f.niveis.length ? null : <T>Nenhum tema tinha nível ainda.</T>}
      {f.niveis.map((n) => (
        <View key={n.grupo} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Circulos visao={{ situacao: 'nivel', passo: n.passo }} largura={76} />
          <View style={{ flex: 1 }}>
            <T tipo="forte">{n.nome}</T>
            <T tipo="pequeno">{NOME_NIVEL[n.passo]}</T>
          </View>
        </View>
      ))}
      <Secao t="Combinados daquela época" />
      {f.combinados.length ? f.combinados.map((t) => <T key={t}>{t}</T>) : <T>Nenhum.</T>}
      <Secao t="Importante para nós" />
      {f.frases.length ? f.frases.map((x) => <T key={x.texto}>“{x.texto}” ({x.de})</T>) : <T>Nenhuma frase tinha sido trazida.</T>}
    </Tela>
  );
}

function GuardarRelatorio() {
  const nav = useNavigation();
  const { e, eu, p, agora, fazer } = useLoja();
  const vez = podeRelatorio(e, agora);
  const hoje = e.casal.relatorios.find((r) => agora - r < DIA / 2);
  const guardar = (credito: boolean) => { fazer('relatorio', { credito }); nav.navigate('Proximo'); };
  if (hoje) return <Bloco fundo={cor.ceuClaro}><T tipo="sub">O relatório de hoje já está guardado</T><T>Os números acima continuam se atualizando.</T></Bloco>;
  if (vez.pode) return <Botao texto="Guardar relatório de hoje" onPress={() => guardar(false)} />;
  if (vez.motivo === 'plano') return <Botao jeito="contorno" texto="Ver os planos" onPress={() => nav.navigate('Planos')} />;
  const temCredito = !semFesta(e, eu, agora) && saldo(p) > 0 && !limiteDeUso(p, agora);
  return (
    <Bloco fundo={cor.ceuClaro}>
      <T tipo="sub">O próximo relatório para guardar abre em {dataCurta(vez.quando)}</T>
      <T>Ele já faz parte do plano. Os números acima continuam se atualizando.</T>
      {temCredito ? <Botao jeito="contorno" texto="Usar 1 crédito agora" onPress={() => guardar(true)} /> : null}
    </Bloco>
  );
}

function Agradecer({ id }: { id: string }) {
  const { fazer } = useLoja();
  const [abrir, setAbrir] = useState(false);
  const [palavra, setPalavra] = useState('Obrigado');
  if (!abrir) return <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto="Agradecer" onPress={() => setAbrir(true)} />;
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {['Obrigado', 'Obrigada'].map((x) => (
          <View key={x} style={{ flex: 1 }}>
            <Escolha marcado={palavra === x} texto={x} onPress={() => setPalavra(x)} />
          </View>
        ))}
      </View>
      <T tipo="pequeno">Toque em uma frase para enviar.</T>
      {DESCOBERTAS.agradecer.map((t) => {
        const texto = t.replace('{obrigado}', palavra);
        return <Botao key={t} jeito="contorno" texto={texto} onPress={() => fazer('agradecer', { id, texto })} />;
      })}
    </>
  );
}
