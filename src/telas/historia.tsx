import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { GRUPOS } from '../content/grupos';
import * as A from '../core/acoes';
import { NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, NOME_NIVEL, rodadaPronta, suspenso } from '../core/casal';
import { combinados, lembrancas } from '../core/descobertas';
import { minhaLinha, nossaLinha, type Marco } from '../core/historia';
import { medirCasal } from '../core/medicao';
import { antesEHoje, COMECO, compararCom, datasParaComparar, semanasDeMomentos, type Mudanca } from '../core/relatorio';
import { diasDeHistorico, planoDoCasal } from '../core/assinatura';
import type { Desejo } from '../core/tipos';
import { Bloco, Botao, Campo, Escolha, Linha, Nuvem, Sol, T, Tela } from '../ui/base';
import { Barrinha, colunasDoTempo, GraficoDoTempo } from '../ui/grafico';
import { useLoja } from '../ui/loja';
import { Descoberta } from '../ui/prazer';
import { dataCurta, diaMes, mesDe } from '../ui/tempo';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';

export function Apagar({ tipo, id, nome }: { tipo: Parameters<typeof A.apagarItem>[2]; id: string; nome: string }) {
  const { eu, agir, fazer } = useLoja();
  const [certeza, setCerteza] = useState(false);
  if (!certeza) return <Botao jeito="texto" texto="Apagar" leitura={`Apagar ${nome}`} onPress={() => setCerteza(true)} />;
  return (
    <Bloco fundo={cor.solClaro}>
      <T>{tipo === 'combinado' ? 'Este combinado e o agradecimento somem do app para vocês dois. Não dá para desfazer.' : tipo === 'guardado' ? 'Este trecho some do app. Não dá para desfazer.' : 'Some do app, também do que aparece para o seu par. Não dá para desfazer.'}</T>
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

export function SolENuvem({ sol, nuvem }: { sol: number; nuvem: number }) {
  return (
    <View accessible accessibilityLabel={`${sol} sol, ${nuvem} nuvem`} style={{ flexDirection: 'row', gap: 20, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Sol t={26} /><T tipo="forte">{sol}</T></View>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Nuvem t={26} /><T tipo="forte">{nuvem}</T></View>
    </View>
  );
}

/**
 * O caminho de cada tema e, embaixo, só o que mudou da data tocada até agora.
 * O Essencial compara com o último relatório; os outros planos, com qualquer data do gráfico.
 */
function Caminhos({ medicao }: { medicao: ReturnType<typeof medirCasal> }) {
  const nav = useNavigation();
  const { e, agora } = useLoja();
  const [tocada, setTocada] = useState<number | null>(null);
  const temas = medicao?.temas ?? GRUPOS.map((g) => ({ grupo: g.id, nome: g.nome, medicoes: [] }));
  const { inicio, doComeco, fins } = colunasDoTempo(temas, agora, diasDeHistorico(e, agora));
  const datas = datasParaComparar(e, agora);
  const essencial = planoDoCasal(e, agora)?.plano === 'essencial';
  const livre = !!datas.length && !essencial && fins.length > 1;
  const coluna = livre ? Math.min(tocada ?? 0, fins.length - 2) : undefined;
  // Na primeira coluna, cada tema é comparado com o começo dele, mesmo que tenha sido medido um pouco depois.
  const em = !livre ? datas[0] : coluna ? fins[coluna] : doComeco ? COMECO : inicio;
  const lista = em === undefined ? [] : compararCom(e, em, agora).filter((x) => x.hoje);
  const mudaram = lista.filter((x) => x.antes && x.antes !== x.hoje);
  const iguais = lista.filter((x) => x.antes === x.hoje).length;
  const depois = lista.filter((x) => !x.antes).length;
  const ir = (k: number) => setTocada(Math.max(0, Math.min(fins.length - 2, k)));
  const dia = !livre ? `Do relatório de ${diaMes(em ?? agora)}` : coluna ? `De ${diaMes(fins[coluna])}` : doComeco ? 'Do começo' : `De ${diaMes(inicio)}`;
  return (
    <>
      <GraficoDoTempo temas={temas} agora={agora} abrir={(g) => nav.navigate('Grupo', { g })} coluna={tocada === null ? undefined : coluna} periodo={tocada === null ? undefined : `${dia} até agora`} escolher={livre ? ir : undefined} />
      {lista.length && (mudaram.length || tocada !== null) ? (
        <Bloco>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <T tipo="sub" style={{ flex: 1 }}>{dia} até agora</T>
            {coluna !== undefined ? <Seta lado="antes" desligada={coluna === 0} onPress={() => ir(coluna - 1)} /> : null}
            {coluna !== undefined ? <Seta lado="depois" desligada={coluna === fins.length - 2} onPress={() => ir(coluna + 1)} /> : null}
          </View>
          {mudaram.length ? null : <T>Nenhum tema mudou de posição.</T>}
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
          {depois ? <T tipo="pequeno">{depois === 1 ? '1 tema foi medido só depois dessa data.' : `${depois} temas foram medidos só depois dessa data.`}</T> : null}
        </Bloco>
      ) : null}
    </>
  );
}

function Seta({ lado, desligada, onPress }: { lado: 'antes' | 'depois'; desligada: boolean; onPress: () => void }) {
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

function LinhaDoTempo({ marcos }: { marcos: Marco[] }) {
  const [tudo, setTudo] = useState(false);
  if (!marcos.length) return null;
  return (
    <>
      <T tipo="sub" style={{ marginTop: 10 }}>Linha do tempo</T>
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
            </View>
          </View>
        ))}
      </View>
      {marcos.length > 6 && !tudo ? <Botao jeito="texto" texto="Ver desde o começo" onPress={() => setTudo(true)} /> : null}
    </>
  );
}

export function Historia() {
  const { e, eu, par, p, agir, fazer, agora } = useLoja();
  const nav = useNavigation();
  const [lado, setLado] = useState<'minha' | 'nossa'>(e.casal.ativo && !suspenso(e) ? 'nossa' : 'minha');
  const [texto, setTexto] = useState('');
  const fora = !e.casal.ativo || suspenso(e);
  const linha = lado === 'minha' ? minhaLinha(e, eu) : nossaLinha(e, agora);
  const [todas, setTodas] = useState(false);
  const medicao = medirCasal(e, agora);
  const mudancas = antesEHoje(p);
  const semanas = semanasDeMomentos(p);
  const feitos = GRUPOS.filter((g) => rodadaPronta(p.grupos[g.id]));
  const frases = e.casal.frases.filter((f) => f.de === eu);
  const doCasal = (['A', 'B'] as const).flatMap((q) => e.pessoas[q].desejos.filter((d) => d.doCasal).map((d) => ({ ...d, de: e.pessoas[q].apelido })));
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
      {lado === 'minha' ? (
        <>
          <Lembranca />
          <LinhaDoTempo key="minha" marcos={linha} />
          <T tipo="sub" style={{ marginTop: 10 }}>Suas respostas, antes e hoje</T>
          {mudancas.length ? null : <T>Quando você responder um tema de novo, a diferença aparece aqui.</T>}
          {mudancas.slice(0, todas ? undefined : 3).map((m) => <AntesHoje key={m.pergunta} m={m} />)}
          {mudancas.length > 3 && !todas ? <Botao jeito="texto" texto={`Ver as ${mudancas.length}`} onPress={() => setTodas(true)} /> : null}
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
            <View key={x.de} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <T>Semana de {dataCurta(x.de)}</T>
              <SolENuvem sol={x.sol} nuvem={x.nuvem} />
            </View>
          ))}
          {frases.length ? <T tipo="sub" style={{ marginTop: 10 }}>Frases que você levou para o casal</T> : null}
          {frases.map((f) => (
            <Bloco key={f.id}>
              <T>“{f.texto}”</T>
              <Apagar tipo="frase" id={f.id} nome={f.texto} />
            </Bloco>
          ))}
          <T tipo="sub" style={{ marginTop: 10 }}>Suas respostas por tema</T>
          {feitos.length ? null : <T>Elas aparecem aqui depois do primeiro grupo.</T>}
          <View>
            {feitos.map((g) => (
              <Linha key={g.id} titulo={g.nome} detalhe={`${p.grupos[g.id].rodadas.filter((r) => r.fim).length}ª rodada, ${dataCurta(rodadaPronta(p.grupos[g.id])!.fim!)}`} onPress={() => nav.navigate('Respostas', { g: g.id })} />
            ))}
          </View>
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
          <LinhaDoTempo key="nossa" marcos={linha} />
          <T tipo="sub" style={{ marginTop: 10 }}>Relatórios guardados</T>
          {e.casal.relatorios.length ? null : <T>Ao guardar um relatório, ele fica aqui para vocês abrirem quando quiserem.</T>}
          <View>
            {[...e.casal.relatorios].reverse().map((em) => <Linha key={em} titulo={dataCurta(em)} detalhe="Como vocês estavam nesse dia" onPress={() => nav.navigate('Guardado', { em })} />)}
          </View>
          <T tipo="sub" style={{ marginTop: 10 }}>Frases que vocês trouxeram</T>
          {e.casal.frases.length ? e.casal.frases.map((f) => (
            <View key={f.id}>
              <T>“{f.texto}” ({e.pessoas[f.de].apelido}, {dataCurta(f.em)})</T>
              {f.de === eu ? <Apagar tipo="frase" id={f.id} nome={f.texto} /> : null}
            </View>
          )) : <T>Só entra aqui o que cada um escolheu enviar.</T>}
          <T tipo="sub" style={{ marginTop: 10 }}>Sonhos que vocês dividiram</T>
          {doCasal.length ? doCasal.map((d) => <T key={d.id}>{d.texto} ({d.de}). {SITUACAO[d.situacao]}.</T>) : <T>Cada um escolhe o que mostrar aqui.</T>}
          <T tipo="sub" style={{ marginTop: 10 }}>Combinados que vocês criaram</T>
          {combinados(e).length ? null : <T>Nas conversas, cada um pode fazer um pedido. Os aceitos ficam aqui.</T>}
          {combinados(e).map((x) => (
            <Bloco key={x.id}>
              <T>{x.proposta ?? x.texto}, {dataCurta(x.em)}</T>
              <Apagar tipo="combinado" id={x.id} nome={x.proposta ?? x.texto} />
            </Bloco>
          ))}
        </>
      )}
    </Tela>
  );
}
