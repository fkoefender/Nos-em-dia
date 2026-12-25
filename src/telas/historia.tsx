import { useState } from 'react';
import { View } from 'react-native';
import { FECHADO } from '../content/gratis';
import { COMBINADOS } from '../content/juntos';
import { CALENDARIO_DOS_TEMAS, LADOS, SONHOS } from '../content/textos';
import { temasNoDia } from '../core/calendario';
import { combinadoNaoEIsso, oQueCombinam } from '../core/combinam';
import { config } from '../core/config';
import { useNavigation } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { TEMAS } from '../content/grupos';
import * as A from '../core/acoes';
import { NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, NOME_NIVEL, nosDiasGratis, suspenso } from '../core/casal';
import { lembrancas } from '../core/descobertas';
import { minhaLinha, nossaLinha, type Marco } from '../core/historia';
import { medirCasal, type TemaMedido } from '../core/medicao';
import { inicioDoDia } from '../core/momentos';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import { antesEHoje, compararCom, daSemana, datasParaComparar, type Mudanca } from '../core/relatorio';
import { diasDeHistorico, limitesJuntos, planoDoCasal, planos } from '../core/assinatura';
import { DIA } from '../core/seguranca';
import type { Desejo, Passo } from '../core/tipos';
import { Bloco, Botao, Campo, DoisLados, Escolha, Linha, T, Tela } from '../ui/base';
import { Apagar } from '../ui/apagar';
import { MudouNaHistoria } from '../ui/analise';
import { BarraQueAbre } from '../ui/barraQueAbre';
import { Calendario, Seta } from '../ui/calendario';
import { Cadeado } from '../ui/fechado';
import { BARRA, Barrinha, colunasDoTempo, GraficoDoTempo } from '../ui/grafico';
import { useLevar } from '../ui/levar';
import { useLoja } from '../ui/loja';
import { UmTempo } from './juntos';
import { ConviteRetrospectiva } from './retrospectiva';
import { Descoberta } from '../ui/prazer';
import { useRascunho } from '../ui/rascunho';
import { dataCurta, diaDaSemana, diaMes, mesDe } from '../ui/tempo';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';

function Lembranca() {
  const { eu, p, agora, agir } = useLoja();
  const [g] = useState(() => {
    const l = lembrancas(p, agora);
    return l[Math.floor(Math.random() * l.length)];
  });
  const [fechou, setFechou] = useState(false);
  if (!g || fechou) return null;
  const dias = Math.floor((agora - g.em) / 86_400_000);
  const tempo = dias < 60 ? `${dias} dias` : `${Math.floor(dias / 30)} meses`;
  return (
    <Descoberta o="lembranca" dados={{ data: dataCurta(g.em), mes: mesDe(g.em), tempo, frase: g.texto }}>
      <T>“{g.texto}” ({dataCurta(g.em)})</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Botao style={{ flex: 1 }} jeito="contorno" texto="Manter" onPress={() => setFechou(true)} />
        <Botao style={{ flex: 1 }} jeito="contorno" texto="Esconder" onPress={() => { agir((x) => void (x.pessoas[eu].guardados.find((y) => y.id === g.id)!.escondido = true)); setFechou(true); }} />
      </View>
      <T tipo="pequeno">Ao esconder, ela não volta mais por conta própria. O texto continua em Meus escritos, que abre pelo Retrato.</T>
    </Descoberta>
  );
}

const SITUACAO: Record<Desejo['situacao'], string> = { aberto: 'Em aberto', caminho: 'A caminho', realizado: 'Realizado', mudou: 'Mudou', passou: 'Não faz mais sentido' };

/** Uma resposta da própria pessoa, antes e hoje. O app não explica a mudança. */
export function AntesHoje({ m }: { m: Mudanca }) {
  return (
    <Bloco>
      <T tipo="forte">{m.pergunta}</T>
      <T><T tipo="forte">Em {dataCurta(m.em)}: </T>{m.antes}</T>
      <T><T tipo="forte">Hoje: </T>{m.hoje}</T>
    </Bloco>
  );
}

/** Tudo o que a pessoa respondeu diferente, um tema por vez. Tela própria, para a seta voltar ao ponto de onde ela veio. */
export function MinhasMudancas() {
  const { p } = useLoja();
  const l = antesEHoje(p);
  const temas = TEMAS.filter((g) => l.some((m) => m.grupo === g.id));
  const [aberto, setAberto] = useState<number | undefined>(temas.length === 1 ? temas[0].id : undefined);
  return (
    <Tela voltar ajuda titulo="Antes e hoje">
      <T>{l.length ? 'As perguntas em que a sua resposta mudou. Só você vê.' : 'Quando você responder um tema de novo, a diferença aparece aqui.'}</T>
      {temas.length > 1 ? <T tipo="pequeno">Toque em um tema para ver o que mudou nele.</T> : null}
      {temas.map((g) => {
        const minhas = l.filter((m) => m.grupo === g.id);
        return (
          <View key={g.id} style={{ gap: 10 }}>
            <Linha titulo={g.nome} detalhe={minhas.length === 1 ? '1 resposta mudou' : `${minhas.length} respostas mudaram`} aberta={aberto === g.id} onPress={() => setAberto(aberto === g.id ? undefined : g.id)} />
            {aberto === g.id ? minhas.map((m) => <AntesHoje key={m.pergunta} m={m} />) : null}
          </View>
        );
      })}
    </Tela>
  );
}

/**
 * O caminho de cada tema e, embaixo, só o que mudou do dia tocado até agora. Só dá para tocar nos dias em que algum tema mudou.
 */
function Caminhos({ medicao }: { medicao: ReturnType<typeof medirCasal> }) {
  const nav = useNavigation();
  const { e, agora } = useLoja();
  const [tocada, setTocada] = useState<number | null>(null);
  const temas = medicao?.temas ?? TEMAS.map((g) => ({ grupo: g.id, nome: g.nome, medicoes: [] }));
  const { fins, mudancas } = colunasDoTempo(temas, agora, diasDeHistorico(e, agora));
  // O Essencial compara só com o último relatório, e isso já está em "O que mudou", no Relatório.
  const livre = !!datasParaComparar(e, agora).length && (nosDiasGratis(e, agora) || planoDoCasal(e, agora)?.plano !== 'essencial');
  const i = mudancas.findIndex((x) => x.k === tocada);
  const toque = livre ? mudancas[i] : undefined;
  // A mudança do dia tocado também entra: compara com a coluna de antes.
  const lista = toque ? compararCom(e, fins[toque.k - 1], agora).filter((x) => x.hoje) : [];
  const mudaram = lista.filter((x) => x.antes && x.antes !== x.hoje);
  const iguais = lista.filter((x) => x.antes === x.hoje).length;
  const depois = lista.filter((x) => !x.antes).length;
  const periodo = toque && `De ${diaMes(toque.em)} até agora`;
  return (
    <>
      <GraficoDoTempo temas={temas} agora={agora} abrir={(g) => nav.navigate('Grupo', { g })} coluna={toque?.k} periodo={periodo} escolher={livre ? setTocada : undefined} />
      {periodo ? (
        <Bloco>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <T tipo="sub" style={{ flex: 1 }}>{periodo}</T>
            {mudancas.length > 1 ? <Seta lado="antes" desligada={i <= 0} onPress={() => setTocada(mudancas[i - 1].k)} /> : null}
            {mudancas.length > 1 ? <Seta lado="depois" desligada={i === mudancas.length - 1} onPress={() => setTocada(mudancas[i + 1].k)} /> : null}
          </View>
          {mudaram.length ? null : <T>Os temas voltaram à posição em que estavam.</T>}
          {mudaram.map((x) => (
            <View key={x.grupo} accessible accessibilityLabel={`${x.nome}: de ${NOME_NIVEL[x.antes!]} para ${NOME_NIVEL[x.hoje!]}`} style={{ gap: 2 }}>
              <T tipo="forte">{x.nome}</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 5 }}>
                <Barrinha passo={x.antes!} />
                <T style={{ fontSize: 15 }}>De {NOME_NIVEL[x.antes!]} para</T>
                <Barrinha passo={x.hoje!} />
                <T tipo="forte" style={{ fontSize: 15 }}>{NOME_NIVEL[x.hoje!]}</T>
              </View>
            </View>
          ))}
          {iguais && mudaram.length ? <T tipo="pequeno">{iguais === 1 ? '1 tema continua na mesma posição.' : `${iguais} temas continuam na mesma posição.`}</T> : null}
          {depois ? <T tipo="pequeno">{depois === 1 ? '1 tema só ganhou retrato depois dessa data.' : `${depois} temas só ganharam retrato depois dessa data.`}</T> : null}
        </Bloco>
      ) : null}
    </>
  );
}

function Pilula({ texto, marcada, onPress }: { texto: string; marcada: boolean; onPress: () => void }) {
  return (
    <Toque accessibilityRole="radio" aria-checked={marcada} onPress={onPress} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, borderColor: marcada ? cor.tinta : cor.linha, backgroundColor: marcada ? cor.solClaro : cor.branco }}>
      <T tipo="forte" style={{ fontSize: 15 }}>{texto}</T>
    </Toque>
  );
}

/** Um botão só, que abre o espaço para escrever ali mesmo. */
function Sonhos() {
  const { eu, p, agir } = useLoja();
  const [texto, setTexto] = useState(() => lerRascunho<string>(p, 'sonho') ?? '');
  const [escrevendo, setEscrevendo] = useState(false);
  useRascunho<string>(texto.trim() ? texto : null, (v) => agir((x, em) => guardarRascunho(x, eu, 'sonho', v, em)));
  const lista = [...p.desejos].sort((a, b) => b.em - a.em);
  return (
    <>
      <T tipo="sub" style={{ marginTop: 10 }}>{SONHOS.titulo}</T>
      <T>{SONHOS.sobre}</T>
      {!escrevendo ? <Botao texto={texto.trim() ? SONHOS.continuar : SONHOS.criar} onPress={() => setEscrevendo(true)} /> : (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">{SONHOS.pergunta}</T>
          <Campo rotulo={SONHOS.pergunta} valor={texto} mudar={setTexto} dica={SONHOS.dica} linhas={2} maximo={200} foco />
          {texto.trim() ? null : (
            <>
              <T tipo="pequeno">{SONHOS.comecos}</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {SONHOS.ideias.map((x) => (
                  <Toque key={x} accessibilityRole="button" accessibilityLabel={`Começar com ${x}`} onPress={() => setTexto(`${x} `)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, backgroundColor: cor.branco }}>
                    <T tipo="forte" style={{ fontSize: 15 }}>{x}…</T>
                  </Toque>
                ))}
              </View>
            </>
          )}
          <Botao texto="Guardar" desligado={!texto.trim()} onPress={() => {
            agir((x, em) => void x.pessoas[eu].desejos.push({ id: String(em), texto: A.limparTexto(x, eu, texto), em, situacao: 'aberto', doCasal: false }));
            setTexto('');
            setEscrevendo(false);
          }} />
          <Botao jeito="texto" texto="Agora não" onPress={() => setEscrevendo(false)} />
        </Bloco>
      )}
      {lista.length ? <View>{lista.map((d) => <Sonho key={d.id} d={d} />)}</View> : null}
    </>
  );
}

const TOM_DO_SONHO: Record<Desejo['situacao'], string> = { aberto: cor.ceuClaro, caminho: cor.ceu, realizado: cor.sol, mudou: cor.cinza, passou: cor.cinza };

/** Uma linha por sonho. O que dá para mudar só aparece no toque. */
function Sonho({ d }: { d: Desejo }) {
  const { e, eu, par, agir } = useLoja();
  const [aberto, setAberto] = useState(false);
  const mudar = (f: (y: Desejo, em: number) => void) => agir((x, em) => f(x.pessoas[eu].desejos.find((y) => y.id === d.id)!, em));
  const estrela = (
    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: TOM_DO_SONHO[d.situacao], alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={24} height={24} viewBox="0 0 24 24">
        <Path d="M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.7-5 2.7 1.1-5.5L4 9.7 9.6 9z" fill={d.situacao === 'realizado' ? cor.tinta : 'none'} stroke={cor.tinta} strokeWidth={2} strokeLinejoin="round" />
      </Svg>
    </View>
  );
  return (
    <View>
      <Linha esquerda={estrela} titulo={d.texto} detalhe={`${SITUACAO[d.situacao]}, ${d.doCasal && e.casal.ativo ? SONHOS.osDois : SONHOS.soVoce}`} aberta={aberto} onPress={() => setAberto(!aberto)} />
      {aberto ? (
        <View style={{ gap: 12, paddingVertical: 14 }}>
          <T tipo="forte">{SONHOS.hoje}</T>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(Object.keys(SITUACAO) as Desejo['situacao'][]).map((s) => (
              <Pilula key={s} texto={SITUACAO[s]} marcada={d.situacao === s} onPress={() => mudar((y, em) => void Object.assign(y, { situacao: s, mudouEm: em }))} />
            ))}
          </View>
          {e.casal.ativo ? <Escolha quadrado marcado={d.doCasal} texto={SONHOS.dividir(e.pessoas[par].apelido || 'seu par')} onPress={() => mudar((y) => void (y.doCasal = !y.doCasal))} /> : null}
          <T tipo="pequeno">Escrito em {dataCurta(d.em)}</T>
          <Apagar tipo="sonho" id={d.id} nome={d.texto} />
        </View>
      ) : null}
    </View>
  );
}

/** Sempre a última parte da página, nos dois lados. */
function LinhaDoTempo({ marcos, nota }: { marcos: Marco[]; nota?: string }) {
  const [tudo, setTudo] = useState(false);
  if (!marcos.length) return null;
  return (
    <>
      <T tipo="sub" style={{ marginTop: 10 }}>Linha do tempo</T>
      {nota ? <T tipo="pequeno">{nota}</T> : null}
      <View>
        {marcos.slice(0, tudo ? undefined : 6).map((m, i, l) => (
          <View key={`${m.em}-${m.texto}`} style={{ flexDirection: 'row', gap: 14 }}>
            <View style={{ alignItems: 'center', width: 14 }}>
              <View style={{ width: 14, height: 14, borderRadius: 7, marginTop: 5, backgroundColor: i % 2 ? cor.ceu : cor.sol }} />
              {i < l.length - 1 ? <View style={{ flex: 1, width: 2, backgroundColor: cor.linha }} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: 16 }}>
              <T>{m.texto}</T>
              <T tipo="pequeno">{dataCurta(m.em)}</T>
              {m.apagar ? <Apagar {...m.apagar} /> : null}
            </View>
          </View>
        ))}
      </View>
      {marcos.length > 6 && !tudo ? <Botao jeito="texto" texto="Ver desde o começo" onPress={() => setTudo(true)} /> : null}
    </>
  );
}

const POSICOES: Passo[] = ['desalinhados', 'desalinhando', 'alinhando', 'alinhados'];
/** O mês dos temas: em cada dia, uma pilha com a cor das quatro posições e a parte em Alinhados. Mostra só os dias do plano. */
function CalendarioDosTemas({ temas }: { temas: TemaMedido[] }) {
  const { e, agora } = useLoja();
  const C = CALENDARIO_DOS_TEMAS;
  const primeira = Math.min(...temas.flatMap((t) => t.medicoes.map((m) => m.em)));
  if (!Number.isFinite(primeira)) return null;
  const desde = inicioDoDia(Math.max(primeira, agora - diasDeHistorico(e, agora) * DIA));
  return (
    <>
      <T tipo="sub" style={{ marginTop: 10 }}>{C.titulo}</T>
      <T tipo="pequeno">{C.sobre}</T>
      <Calendario
        agora={agora}
        desde={desde}
        dia={(em) => {
          const d = em < desde ? null : temasNoDia(temas, em);
          return d && {
            leitura: `${C.resumo(d.niveis.alinhados, d.total)}${d.novos.length ? `. ${d.novos.map((x) => x.nome).join(', ')}` : ''}`,
            arte: (
              <View style={{ alignSelf: 'stretch', marginHorizontal: 6, height: 20, borderRadius: 4, overflow: 'hidden' }}>
                {POSICOES.toReversed().map((x) => (d.niveis[x] ? <View key={x} style={{ flex: d.niveis[x], backgroundColor: BARRA[x].tom }} /> : null))}
              </View>
            ),
            texto: `${Math.round((d.niveis.alinhados / d.total) * 100)}%`,
            marcado: d.novos.length > 0,
          };
        }}
        aberto={(em) => {
          const d = temasNoDia(temas, em)!;
          return (
            <Bloco fundo={cor.cinza}>
              <T tipo="forte">{diaDaSemana(em)}: {C.resumo(d.niveis.alinhados, d.total)}</T>
              {d.novos.length ? d.novos.map((x) => (
                <View key={x.grupo} style={{ gap: 2 }}>
                  <T>{x.nome}</T>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 5 }}>
                    <Barrinha passo={x.hoje} />
                    <T tipo="pequeno">{!x.antes ? `${NOME_NIVEL[x.hoje]}, ${C.primeiro}` : x.antes === x.hoje ? `Continua em ${NOME_NIVEL[x.hoje]}` : `De ${NOME_NIVEL[x.antes]} para ${NOME_NIVEL[x.hoje]}`}</T>
                  </View>
                </View>
              )) : <T>{C.nada}</T>}
            </Bloco>
          );
        }}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 4 }}>
        {POSICOES.toReversed().map((x) => (
          <View key={x} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: BARRA[x].tom }} />
            <T tipo="pequeno">{NOME_NIVEL[x]}</T>
          </View>
        ))}
      </View>
      <T tipo="pequeno">{C.contorno}</T>
    </>
  );
}

/** No jeito de "O que mais aparece": os combinados dos dois, juntados por assunto. Não liga nenhum deles aos níveis de cima. */
function OQueCombinam() {
  const nav = useNavigation();
  const { e, eu, p, agora, agir } = useLoja();
  const { total, itens, outros } = oQueCombinam(e, p);
  if (!itens.length) return null;
  if (!limitesJuntos(e, agora).combinam) {
    const N = COMBINADOS.grafico;
    return (
      <Bloco fundo={cor.cinza}>
        <T tipo="sub">{N.titulo}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Cadeado />
          <T tipo="forte" style={{ flex: 1 }}>{N.aPartir(planos().find((x) => x.combinam)!.nome)}</T>
        </View>
        <T>{N.fechado}</T>
        <Botao jeito="contorno" texto={FECHADO.botao} onPress={() => nav.navigate('Planos')} />
      </Bloco>
    );
  }
  return (
    <Bloco style={{ gap: 12 }}>
      <T tipo="sub">{COMBINADOS.grafico.titulo}</T>
      <T tipo="forte">{COMBINADOS.grafico.em(total)}</T>
      {itens.map((x) => (
        <BarraQueAbre key={x.id} nome={x.nome} n={x.n} total={total} tom={cor.sol} vezes={x.vezes.map((v) => ({ id: v.id, em: v.em, textos: [v.texto] }))} errado={(id) => agir((y) => combinadoNaoEIsso(y.pessoas[eu], id, x.id))} />
      ))}
      {outros ? <T tipo="pequeno">{COMBINADOS.grafico.outros(outros)}</T> : null}
      <T tipo="pequeno">{COMBINADOS.grafico.como}</T>
    </Bloco>
  );
}

export function Historia() {
  const { e, eu, par, p, agir, agora } = useLoja();
  const nav = useNavigation();
  const [lado, setLado] = useState<'minha' | 'nossa'>(e.casal.ativo && !suspenso(e) ? 'nossa' : 'minha');
  const fora = !e.casal.ativo || suspenso(e);
  const linha = lado === 'minha' ? minhaLinha(e, eu) : nossaLinha(e, eu, agora);
  const medicao = medirCasal(e, agora);
  const mudancas = antesEHoje(p);
  // Com a história do casal aberta, as frases ficam lá, com o botão de apagar.
  const frases = fora ? e.casal.frases.filter((f) => f.de === eu) : [];
  const { rolagem, topo, alvo, ir } = useLevar();
  return (
    <Tela rolagem={rolagem}>
      <View ref={topo} collapsable={false}><DoisLados titulo="História" frase={LADOS.historia[lado]} lados={[['minha', 'Só meu'], ['nossa', 'Do casal']]} lado={lado} mudar={setLado} /></View>
      {lado === 'minha' ? (
        <>
          <Lembranca />
          <Sonhos />
          {frases.length ? <T tipo="sub" style={{ marginTop: 10 }}>Frases que você levou para o casal</T> : null}
          {frases.map((f) => (
            <Bloco key={f.id}>
              <T>“{f.texto}”</T>
              <Apagar tipo="frase" id={f.id} nome={f.texto} />
            </Bloco>
          ))}
          <T tipo="sub" style={{ marginTop: 10 }}>Suas respostas, antes e hoje</T>
          {mudancas.length ? null : <T>Quando você responder um tema de novo, a diferença aparece aqui.</T>}
          {daSemana(mudancas, 3, agora).map((m) => <AntesHoje key={m.pergunta} m={m} />)}
          {mudancas.length > 3 ? <Botao jeito="texto" texto={`Ver as ${mudancas.length}`} onPress={() => nav.navigate('MinhasMudancas')} /> : null}
          <LinhaDoTempo key="minha" marcos={linha} />
        </>
      ) : fora ? (
        <>
          <T tipo="titulo">{e.casal.ativo ? NAO_DISPONIVEL : 'A história de vocês começa quando os dois permitirem os níveis'}</T>
          <T>{e.casal.ativo ? NAO_DISPONIVEL_EXPLICA : 'Aqui vão aparecer os retratos de cada tema, os combinados, as frases e os sonhos que vocês escolherem dividir. Até lá, a sua parte está em “Só meu”.'}</T>
          {e.casal.ativo || !e.casal.conectou[eu] && !e.casal.conectou[par] ? null : <Botao jeito="contorno" texto="Ver o que falta" onPress={() => nav.navigate('Convite')} />}
        </>
      ) : (
        <>
          {/* A posição de agora fica no Relatório. Aqui fica o caminho desde o começo, para as duas abas não repetirem o mesmo painel. */}
          <T tipo="sub">O caminho de cada tema</T>
          {medicao ? <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0, marginTop: -10 }} texto={CALENDARIO_DOS_TEMAS.ver} onPress={ir} /> : null}
          {medicao ? null : <T>O primeiro retrato aparece quando os dois responderem ao mesmo tema.</T>}
          <Caminhos medicao={medicao} />
          {medicao ? <View ref={alvo} collapsable={false} style={{ gap: 16 }}><CalendarioDosTemas temas={medicao.temas} /></View> : null}
          <OQueCombinam />
          <ConviteRetrospectiva />
          {medicao ? <MudouNaHistoria m={medicao} /> : null}
          <UmTempo />
          <LinhaDoTempo key="nossa" marcos={linha} nota="Combinados, frases e sonhos que vocês dividirem também entram aqui." />
        </>
      )}
    </Tela>
  );
}
