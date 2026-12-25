import { useState } from 'react';
import { View } from 'react-native';
import { LADOS } from '../content/textos';
import { config } from '../core/config';
import { useNavigation } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { TEMAS } from '../content/grupos';
import * as A from '../core/acoes';
import { NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, NOME_NIVEL, suspenso } from '../core/casal';
import { lembrancas } from '../core/descobertas';
import { minhaLinha, nossaLinha, type Marco } from '../core/historia';
import { medirCasal } from '../core/medicao';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import { antesEHoje, compararCom, datasParaComparar, semanasDeMomentos, type Mudanca } from '../core/relatorio';
import { diasDeHistorico, planoDoCasal } from '../core/assinatura';
import type { Desejo } from '../core/tipos';
import { Bloco, Botao, Campo, Escolha, Linha, Nuvem, Sol, T, Tela } from '../ui/base';
import { Barrinha, colunasDoTempo, GraficoDoTempo } from '../ui/grafico';
import { useLoja } from '../ui/loja';
import { ConviteRetrospectiva } from './retrospectiva';
import { Descoberta } from '../ui/prazer';
import { useRascunho } from '../ui/rascunho';
import { dataCurta, diaMes, mesDe } from '../ui/tempo';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';

export function Apagar({ tipo, id, nome }: { tipo: Parameters<typeof A.apagarItem>[2]; id: string; nome: string }) {
  const { eu, agir, fazer } = useLoja();
  const [certeza, setCerteza] = useState(false);
  if (!certeza) return <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto="Apagar" leitura={`Apagar ${nome}`} onPress={() => setCerteza(true)} />;
  return (
    <Bloco fundo={cor.solClaro}>
      <T>{tipo === 'combinado' ? 'Este combinado e o agradecimento somem do app para vocês dois. Não dá para desfazer.' : tipo === 'guardado' || tipo === 'olhar' ? 'Este trecho some do app. Não dá para desfazer.' : 'Some do app, também do que aparece para o seu par. Não dá para desfazer.'}</T>
      <Botao texto="Apagar agora" onPress={() => (tipo === 'combinado' || tipo === 'frase' ? fazer('apagarDoCasal', { tipo, id }) : agir((x) => A.apagarItem(x, eu, tipo, id)))} />
      <Botao jeito="texto" texto="Voltar" onPress={() => setCerteza(false)} />
    </Bloco>
  );
}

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
      <T tipo="pequeno">Ao esconder, ela não volta mais por conta própria. O texto continua em Pensamentos guardados.</T>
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

/** A parte de cada um nas marcas da semana. O número de marcas vai junto, porque 100% de 2 não é o mesmo que 100% de 20. */
function SemanaDeMarcas({ de, sol, nuvem }: { de: number; sol: number; nuvem: number }) {
  const n = sol + nuvem;
  const parteSol = Math.round((sol / n) * 100);
  const partes = [{ nome: 'sol', arte: <Sol t={26} />, v: parteSol }, { nome: 'nuvem', arte: <Nuvem t={26} />, v: 100 - parteSol }];
  return (
    <View accessible accessibilityLabel={`Semana de ${dataCurta(de)}: ${partes.map((x) => `${x.v}% ${x.nome}`).join(', ')}, em ${n} ${n === 1 ? 'marca' : 'marcas'}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1 }}>
        <T>Semana de {diaMes(de)}</T>
        <T tipo="pequeno">{n} {n === 1 ? 'marca' : 'marcas'}</T>
      </View>
      {partes.map((x) => (
        <View key={x.nome} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {x.arte}
          <T tipo="forte" style={{ width: 48 }}>{x.v}%</T>
        </View>
      ))}
    </View>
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
  const livre = !!datasParaComparar(e, agora).length && planoDoCasal(e, agora)?.plano !== 'essencial';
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

export function Seta({ lado, desligada, onPress }: { lado: 'antes' | 'depois'; desligada: boolean; onPress: () => void }) {
  return (
    <Toque accessibilityRole="button" accessibilityLabel={lado === 'antes' ? 'Data anterior' : 'Próxima data'} disabled={desligada} onPress={onPress} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: cor.linha, backgroundColor: cor.branco, alignItems: 'center', justifyContent: 'center', opacity: desligada ? 0.35 : 1 }}>
      <Svg width={18} height={18} viewBox="0 0 18 18">
        <Path d={lado === 'antes' ? 'M11 4L6 9l5 5' : 'M7 4l5 5-5 5'} stroke={cor.tinta} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Toque>
  );
}

function Pilula({ texto, marcada, onPress }: { texto: string; marcada: boolean; onPress: () => void }) {
  return (
    <Toque accessibilityRole="radio" aria-checked={marcada} onPress={onPress} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, borderColor: marcada ? cor.tinta : cor.linha, backgroundColor: marcada ? cor.solClaro : cor.branco }}>
      <T tipo="forte" style={{ fontSize: 15 }}>{texto}</T>
    </Toque>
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

export function Historia() {
  const { e, eu, par, p, agir, agora } = useLoja();
  const nav = useNavigation();
  const [lado, setLado] = useState<'minha' | 'nossa'>(e.casal.ativo && !suspenso(e) ? 'nossa' : 'minha');
  const [texto, setTexto] = useState(() => lerRascunho<string>(p, 'sonho') ?? '');
  useRascunho<string>(texto.trim() ? texto : null, (v) => agir((x, em) => guardarRascunho(x, eu, 'sonho', v, em)));
  const fora = !e.casal.ativo || suspenso(e);
  const linha = lado === 'minha' ? minhaLinha(e, eu) : nossaLinha(e, eu, agora);
  const medicao = medirCasal(e, agora);
  const mudancas = antesEHoje(p);
  const semanas = semanasDeMomentos(p);
  // Com a história do casal aberta, as frases ficam lá, com o botão de apagar.
  const frases = fora ? e.casal.frases.filter((f) => f.de === eu) : [];
  return (
    <Tela>
      <T tipo="grande">História da relação</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {(['minha', 'nossa'] as const).map((x) => (
          <View key={x} style={{ flex: 1 }}>
            <Escolha marcado={lado === x} texto={x === 'minha' ? 'Só minha' : 'Nossa'} onPress={() => setLado(x)} />
          </View>
        ))}
      </View>
      <T><T tipo="forte">{LADOS.historia[lado][0]}</T>{LADOS.historia[lado][1]}</T>
      {lado === 'minha' ? (
        <>
          <Lembranca />
          <T tipo="sub" style={{ marginTop: 10 }}>Suas respostas, antes e hoje</T>
          {mudancas.length ? null : <T>Quando você responder um tema de novo, a diferença aparece aqui.</T>}
          {mudancas.slice(0, 3).map((m) => <AntesHoje key={m.pergunta} m={m} />)}
          {mudancas.length > 3 ? <Botao jeito="texto" texto={`Ver as ${mudancas.length}`} onPress={() => nav.navigate('MinhasMudancas')} /> : null}
          <T tipo="sub" style={{ marginTop: 10 }}>Sonhos e desejos</T>
          {p.desejos.map((d) => (
            <Bloco key={d.id}>
              <T tipo="forte">{d.texto}</T>
              <T tipo="pequeno">Escrito em {dataCurta(d.em)}. E hoje?</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {(Object.keys(SITUACAO) as Desejo['situacao'][]).map((s) => (
                  <Pilula key={s} texto={SITUACAO[s]} marcada={d.situacao === s} onPress={() => agir((x, em) => void Object.assign(x.pessoas[eu].desejos.find((y) => y.id === d.id)!, { situacao: s, mudouEm: em }))} />
                ))}
              </View>
              {e.casal.ativo ? <Escolha quadrado marcado={d.doCasal} texto="Mostrar também em Nossa história" onPress={() => agir((x) => { const y = x.pessoas[eu].desejos.find((z) => z.id === d.id)!; y.doCasal = !y.doCasal; })} /> : null}
              <Apagar tipo="sonho" id={d.id} nome={d.texto} />
            </Bloco>
          ))}
          <Campo rotulo="Novo sonho ou desejo" valor={texto} mudar={setTexto} dica="Um sonho ou desejo de hoje" linhas={2} />
          <Botao jeito="contorno" texto="Guardar sonho" desligado={!texto.trim()} onPress={() => {
            agir((x, em) => void x.pessoas[eu].desejos.push({ id: String(em), texto: A.limparTexto(x, eu, texto), em, situacao: 'aberto', doCasal: false }));
            setTexto('');
          }} />
          <T tipo="sub" style={{ marginTop: 10 }}>Pensamentos guardados</T>
          {p.guardados.length ? p.guardados.map((g) => (
            <Bloco key={g.id}>
              <T>“{g.texto}” ({dataCurta(g.em)})</T>
              <Apagar tipo="guardado" id={g.id} nome={g.texto} />
            </Bloco>
          )) : <T>Nas conversas, toque em Guardar para manter um trecho aqui.</T>}
          {semanas.length ? <T tipo="sub" style={{ marginTop: 10 }}>Sol e nuvem por semana</T> : null}
          {semanas.slice(0, 8).map((x) => (
            <SemanaDeMarcas key={x.de} de={x.de} sol={x.sol} nuvem={x.nuvem} />
          ))}
          {semanas.length ? <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto="Ver por horário e dia da semana" onPress={() => nav.navigate('Momentos')} /> : null}
          {frases.length ? <T tipo="sub" style={{ marginTop: 10 }}>Frases que você levou para o casal</T> : null}
          {frases.map((f) => (
            <Bloco key={f.id}>
              <T>“{f.texto}”</T>
              <Apagar tipo="frase" id={f.id} nome={f.texto} />
            </Bloco>
          ))}
          <LinhaDoTempo key="minha" marcos={linha} />
        </>
      ) : fora ? (
        <>
          <T tipo="titulo">{e.casal.ativo ? NAO_DISPONIVEL : 'A história de vocês começa quando os dois permitirem os níveis'}</T>
          <T>{e.casal.ativo ? NAO_DISPONIVEL_EXPLICA : 'Aqui vão aparecer os retratos de cada tema, os combinados, as frases e os sonhos que vocês escolherem dividir. Até lá, a sua parte está em Só minha.'}</T>
          {e.casal.ativo || !e.casal.conectou[eu] && !e.casal.conectou[par] ? null : <Botao jeito="contorno" texto="Ver o que falta" onPress={() => nav.navigate('Convite')} />}
        </>
      ) : (
        <>
          {/* A posição de agora fica no Relatório. Aqui fica o caminho desde o começo, para as duas abas não repetirem o mesmo painel. */}
          <T tipo="sub">O caminho de cada tema</T>
          {medicao ? null : <T>O primeiro retrato aparece quando os dois responderem ao mesmo tema.</T>}
          <Caminhos medicao={medicao} />
          <ConviteRetrospectiva />
          <LinhaDoTempo key="nossa" marcos={linha} nota="Combinados, frases e sonhos que vocês dividirem também entram aqui." />
        </>
      )}
    </Tela>
  );
}
