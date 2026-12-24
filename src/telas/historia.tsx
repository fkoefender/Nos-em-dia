import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { GRUPOS } from '../content/grupos';
import * as A from '../core/acoes';
import { NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, NOME_NIVEL, rodadaPronta, suspenso } from '../core/casal';
import { combinados, lembrancas } from '../core/descobertas';
import { minhaLinha, nossaLinha, type Marco } from '../core/historia';
import { medirCasal } from '../core/medicao';
import { antesEHoje, COMECO, compararCom, datasParaComparar, semanasDeMomentos, type Comparado as TemaComparado, type Mudanca } from '../core/relatorio';
import { diasDeHistorico, planoDoCasal } from '../core/assinatura';
import { DIA } from '../core/seguranca';
import type { Desejo, Passo } from '../core/tipos';
import { Bloco, Botao, Campo, Circulos, Escolha, Linha, Nuvem, Sol, T, Tela } from '../ui/base';
import { GraficoDoTempo } from '../ui/grafico';
import { useLoja } from '../ui/loja';
import { Descoberta } from '../ui/prazer';
import { dataCurta, diaMes, semanaOuMais, mesDe } from '../ui/tempo';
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

/** A posição de um tema em dois momentos, lado a lado, com a data de cada um. */
function Comparado({ x, agora, em }: { x: TemaComparado; agora: number; em: number }) {
  const lados = [
    { quando: em === COMECO ? (x.antesEm ? `No começo, ${diaMes(x.antesEm)}` : 'No começo') : diaMes(em), n: x.antes, sem: 'Ainda sem medição' },
    { quando: x.hojeEm ? semanaOuMais(x.hojeEm, agora) : 'Agora', n: x.hoje, sem: x.rotulo },
  ];
  return (
    <View style={{ gap: 6 }}>
      <T tipo="forte">{x.nome}</T>
      <View style={{ flexDirection: 'row', gap: 20 }}>
        {lados.map(({ quando, n, sem }, k) => (
          <View key={k} style={{ flex: 1 }}>
            <Circulos visao={n ? { situacao: 'nivel', passo: n } : { situacao: 'comecar' }} largura={76} />
            <T tipo="forte" style={{ fontSize: 15 }}>{n ? NOME_NIVEL[n] : sem}</T>
            <T tipo="pequeno">{quando}</T>
          </View>
        ))}
      </View>
    </View>
  );
}

function Comparar() {
  const { e, agora } = useLoja();
  const datas = datasParaComparar(e, agora);
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const [todas, setTodas] = useState(false);
  const [aberta, setAberta] = useState(false);
  if (!datas.length) return null;
  if (!aberta) return <Botao jeito="contorno" texto="Comparar com uma data" onPress={() => setAberta(true)} />;
  // A pergunta mais útil é "de onde viemos?": o começo de cada tema ou, quando ele ficou fora dos dias do plano, o dia mais antigo. O Essencial compara só com o último relatório.
  const desdeOComeco = Math.min(...e.casal.historico.map((h) => h.em)) >= agora - diasDeHistorico(e, agora) * DIA;
  const opcoes = planoDoCasal(e, agora)?.plano === 'essencial' ? datas : desdeOComeco ? [COMECO, ...datas] : [datas.at(-1)!, ...datas.slice(0, -1)];
  const em = escolhida ?? opcoes[0];
  const temas = compararCom(e, em, agora);
  // Primeiro os que mudaram, depois os que continuam iguais, os medidos depois e os que faltam.
  const ordem = (x: TemaComparado) => (!x.hoje ? 3 : !x.antes ? 2 : x.antes === x.hoje ? 1 : 0);
  const lista = [...temas].sort((a, b) => ordem(a) - ordem(b));
  return (
    <>
      <T tipo="sub" style={{ marginTop: 10 }}>Antes e agora</T>
      {opcoes.length > 1 ? (
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {opcoes.slice(0, todas ? undefined : 5).map((d) => <Pilula key={d} texto={d === COMECO ? 'O começo de cada tema' : dataCurta(d)} marcada={d === em} onPress={() => setEscolhida(d)} />)}
        </View>
      ) : null}
      {opcoes.length > 5 && !todas ? <Botao jeito="texto" texto="Ver todas as datas" onPress={() => setTodas(true)} /> : null}
      {lista.map((x) => <Comparado key={x.grupo} x={x} agora={agora} em={em} />)}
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
          <GraficoDoTempo temas={medicao?.temas ?? GRUPOS.map((g) => ({ grupo: g.id, nome: g.nome, medicoes: [] }))} agora={agora} abrir={(g) => nav.navigate('Grupo', { g })} />
          <Comparar />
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
