import { useState } from 'react';
import { View } from 'react-native';
import { DATAS } from '../content/datas';
import { LEMBRAR, TITULO_LEMBRETE } from '../content/textos';
import * as A from '../core/acoes';
import { suspenso } from '../core/casal';
import { config } from '../core/config';
import { agendaDeDatas, alternarAviso, avisoDaData, escolherDoCalendario, esconderComemorativa, guardarDatas, lerData, maisPerto, quandoAvisar, type DoCalendario, type NaAgenda } from '../core/datas';
import { comBarras, paraTela, type Dia } from '../core/inicioJuntos';
import type { Estado, Quem } from '../core/tipos';
import { pedirPermissao } from '../nativo/avisos';
import { lerCalendario, temLeitura } from '../nativo/calendario';
import { Apagar } from '../ui/apagar';
import { Bloco, Botao, Campo, Escolha, Linha, NO_NAVEGADOR, T, Tela } from '../ui/base';
import { Coracao } from '../ui/coracao';
import { useLoja } from '../ui/loja';
import { diaMes } from '../ui/tempo';
import { cor } from '../ui/tema';

const NO_COMECO = 6;
/** A largura do desenho inteiro: o coração em si ocupa uns 56, um pouco mais do que o quadrado, para a data caber. */
const CORACAO_T = 80;
const meioDia = (dia: Dia) => new Date(`${dia}T12:00:00`).getTime();

/** Na lista de Um tempo para vocês: a data mais perto, quando há uma. */
export function resumoDasDatas(e: Estado, eu: Quem, agora: number): string {
  const x = maisPerto(e, eu, agora);
  return x ? DATAS.resumo(x.nome, x.faltam) : '';
}

/** O que vem pela frente, em uma lista só. O calendário do celular só é lido no toque, e nada entra sem ser marcado. */
export function Datas() {
  const { e, eu, agora } = useLoja();
  const [abrindo, setAbrindo] = useState<'mao' | 'calendario' | null>(null);
  const [todas, setTodas] = useState(false);
  const [recado, setRecado] = useState('');
  const lista = agendaDeDatas(e, eu, agora);
  const abrir = (qual: typeof abrindo) => {
    setRecado('');
    setAbrindo(qual);
  };
  return (
    <Tela voltar ajuda titulo={DATAS.nome}>
      <T>{DATAS.serve}</T>
      {abrindo === 'calendario' ? <DoCelular pronto={(n) => { setRecado(n ? DATAS.trouxe(n) : ''); setAbrindo(null); }} aMao={() => abrir('mao')} /> : null}
      {abrindo === 'mao' ? <Nova fechar={() => setAbrindo(null)} /> : null}
      {abrindo ? null : (
        <>
          {temLeitura ? <Botao texto={DATAS.trazer} onPress={() => abrir('calendario')} /> : null}
          <Botao jeito={temLeitura ? 'contorno' : 'cheio'} texto={DATAS.nova} onPress={() => abrir('mao')} />
        </>
      )}
      {recado ? <T tipo="forte">{recado}</T> : null}
      <View>
        <T tipo="sub">{DATAS.proximas}</T>
        {(todas ? lista : lista.slice(0, NO_COMECO)).map((x) => <Data key={`${x.tipo}-${x.chave}`} x={x} />)}
      </View>
      {lista.length > NO_COMECO ? <Botao jeito="texto" texto={todas ? DATAS.menos : DATAS.todas(lista.length)} onPress={() => setTodas(!todas)} /> : null}
      <Escondidas />
    </Tela>
  );
}

function Escondidas() {
  const { eu, p, agir } = useLoja();
  return p.datasFora?.length ? <Botao jeito="texto" texto={DATAS.mostrarDeNovo} onPress={() => agir((x) => void (x.pessoas[eu].datasFora = []))} /> : null;
}

/** O dia e o mês em um quadradinho, como uma folha de calendário. Nas datas do casal, dentro do coração do app, no mesmo espaço. */
function Folha({ x }: { x: NaAgenda }) {
  const casal = x.tipo === 'casal';
  const [dia, mes] = diaMes(meioDia(x.dia)).split(' ');
  return (
    <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: casal ? undefined : x.tipo === 'comemorativa' ? cor.cinza : cor.ceuClaro, alignItems: 'center', justifyContent: 'center', paddingBottom: casal ? 1 : 0 }}>
      {casal ? <View style={{ position: 'absolute', left: (48 - CORACAO_T) / 2, top: 24 - (CORACAO_T * 21) / 44 }}><Coracao sol="calmo" t={CORACAO_T} /></View> : null}
      <T tipo="forte" cresce={1.1} style={{ fontSize: 17, lineHeight: 20 }}>{dia}</T>
      <T tipo="pequeno" cresce={1.1} style={{ fontSize: 12, lineHeight: 15, color: cor.tinta }}>{mes}</T>
    </View>
  );
}

function Data({ x }: { x: NaAgenda }) {
  const { e, eu, par, p, agora, agir } = useLoja();
  const [aberta, setAberta] = useState(false);
  const [recado, setRecado] = useState('');
  const nomeDoPar = e.pessoas[par].apelido;
  const conectado = e.casal.ativo && !suspenso(e);
  const { minha } = x;
  const origem = minha ? (minha.doCasal && conectado ? DATAS.origem.osDois : DATAS.origem.soVoce) : x.tipo === 'dele' ? DATAS.origem.dele(nomeDoPar) : x.tipo === 'casal' ? DATAS.origem.casal : DATAS.origem.comemorativa;
  const quando = quandoAvisar(x, agora);
  const aviso = avisoDaData(e, eu, x.chave, agora);
  const avisar = async () => {
    setRecado('');
    if (!agir((y, em) => alternarAviso(y, eu, x, em)) || !p.logada || p.avisos.ligados) return;
    if (await pedirPermissao().catch(() => false)) agir((y, em) => A.guardarRotina(y, eu, y.pessoas[eu].avisos.porDia, y.pessoas[eu].avisos.rotina, true, em));
    else setRecado(LEMBRAR.negou);
  };
  return (
    <View>
      <Linha esquerda={<Folha x={x} />} titulo={x.nome} detalhe={`${paraTela(x.dia)}, ${DATAS.faltam(x.faltam)}`} agora={origem} aberta={aberta} onPress={() => setAberta(!aberta)} />
      {aberta ? (
        <View style={{ gap: 12, paddingVertical: 14 }}>
          {aviso || quando ? (
            <>
              <Escolha quadrado marcado={!!aviso} texto={(quando?.antes ?? true) ? DATAS.avisarAntes : DATAS.avisarNoDia} onPress={() => void avisar()} />
              <T tipo="pequeno">{DATAS.avisoDiscreto(TITULO_LEMBRETE)}{aviso && !p.logada ? ` ${LEMBRAR.conta}` : ''}</T>
              {recado ? <T tipo="pequeno">{recado}</T> : null}
            </>
          ) : null}
          {minha && conectado ? <Escolha quadrado marcado={minha.doCasal} texto={DATAS.dividir(nomeDoPar)} onPress={() => agir((y) => { const d = y.pessoas[eu].datas?.find((z) => z.id === minha.id); if (d) d.doCasal = !d.doCasal; })} /> : null}
          {x.tipo === 'comemorativa' ? <Botao jeito="contorno" texto={DATAS.esconder} onPress={() => agir((y) => esconderComemorativa(y, eu, x.chave))} /> : null}
          {minha ? <Apagar tipo="data" id={minha.id} nome={x.nome} /> : null}
        </View>
      ) : null}
    </View>
  );
}

const cheio = (n: number) => n >= config.datas.maximo;

function Nova({ fechar }: { fechar: () => void }) {
  const { eu, p, agora, agir } = useLoja();
  const [nome, setNome] = useState('');
  const [dia, setDia] = useState('');
  const [todoAno, setTodoAno] = useState(true);
  const [erro, setErro] = useState(false);
  if (cheio(p.datas?.length ?? 0)) return <Bloco fundo={cor.solClaro}><T>{DATAS.cheio(config.datas.maximo)}</T><Botao jeito="texto" texto="Voltar" onPress={fechar} /></Bloco>;
  const guardar = () => {
    const lido = lerData(dia, todoAno, agora);
    if (!lido) return setErro(true);
    agir((x, em) => guardarDatas(x, eu, [{ nome: A.limparTexto(x, eu, nome), dia: lido, todoAno }], em));
    fechar();
  };
  return (
    <Bloco fundo={cor.solClaro}>
      <T tipo="sub">{DATAS.qual}</T>
      <Campo rotulo={DATAS.qual} valor={nome} mudar={setNome} dica={DATAS.dicaNome} linhas={1} maximo={config.datas.letras} foco />
      <T tipo="pequeno">{DATAS.evite}</T>
      <T tipo="sub">{DATAS.quando}</T>
      <Campo numeros rotulo={DATAS.quando} valor={dia} mudar={(t) => { setErro(false); setDia(comBarras(t)); }} dica={DATAS.dicaDia} linhas={1} maximo={10} />
      <Escolha quadrado marcado={todoAno} texto={DATAS.todoAno} onPress={() => { setErro(false); setTodoAno(!todoAno); }} />
      {erro ? <T tipo="forte">{DATAS.invalida}</T> : null}
      <Botao texto={DATAS.guardar} desligado={!nome.trim() || dia.length < 5} onPress={guardar} />
      <Botao jeito="texto" texto="Agora não" onPress={fechar} />
    </Bloco>
  );
}

/** Explica, lê só no toque e mostra o que achou com tudo desmarcado. O que não for marcado some ao fechar. */
function DoCelular({ pronto, aMao }: { pronto: (trouxe: number) => void; aMao: () => void }) {
  const { e, eu, agir } = useLoja();
  const [achadas, setAchadas] = useState<DoCalendario[] | null>(null);
  const [marcadas, setMarcadas] = useState<number[]>([]);
  const [lendo, setLendo] = useState(false);
  const [problema, setProblema] = useState('');
  const procurar = async () => {
    setLendo(true);
    setProblema('');
    try {
      const lido = await lerCalendario();
      if (lido === 'negado') setProblema(DATAS.negou);
      else {
        const l = escolherDoCalendario(e, eu, lido);
        if (l.length) setAchadas(l);
        else setProblema(DATAS.nada);
      }
    } catch {
      setProblema(DATAS.falhou);
    }
    setLendo(false);
  };
  if (!achadas) {
    return (
      <Bloco fundo={cor.ceuClaro}>
        <T tipo="sub">{DATAS.trazer}</T>
        <T>{DATAS.antes}</T>
        <T>{DATAS.fica}</T>
        <T>{DATAS.ondeFica}</T>
        {NO_NAVEGADOR ? <T tipo="pequeno">{DATAS.previa}</T> : null}
        {problema ? <T tipo="forte">{problema}</T> : null}
        <Botao texto={DATAS.procurar} desligado={lendo} onPress={() => void procurar()} />
        {problema ? <Botao jeito="contorno" texto={DATAS.nova} onPress={aMao} /> : null}
        <Botao jeito="texto" texto="Agora não" onPress={() => pronto(0)} />
      </Bloco>
    );
  }
  const vagas = config.datas.maximo - (e.pessoas[eu].datas?.length ?? 0);
  // O botão troca de nome em vez de sumir: a página subiria, e "Agora não" ficaria no lugar de "Trazer".
  const todas = marcadas.length === achadas.length;
  const trocar = (i: number) => setMarcadas(marcadas.includes(i) ? marcadas.filter((x) => x !== i) : [...marcadas, i]);
  return (
    <Bloco fundo={cor.ceuClaro}>
      <T tipo="sub">{DATAS.achou(achadas.length)}</T>
      <T tipo="pequeno">{DATAS.evite}</T>
      {achadas.map((x, i) => <Escolha key={`${x.nome}-${x.dia}`} quadrado sigiloso marcado={marcadas.includes(i)} texto={`${x.nome}, ${paraTela(x.dia)}`} onPress={() => trocar(i)} />)}
      {achadas.length > 2 ? <Botao jeito="texto" texto={todas ? DATAS.desmarcarTodas : DATAS.marcarTodas} onPress={() => setMarcadas(todas ? [] : achadas.map((_, i) => i))} /> : null}
      {marcadas.length > vagas ? <T tipo="forte">{DATAS.cheio(config.datas.maximo)}</T> : null}
      <Botao texto={DATAS.trazerMarcadas(marcadas.length)} desligado={!marcadas.length || marcadas.length > vagas} onPress={() => pronto(agir((x, em) => guardarDatas(x, eu, achadas.filter((_, i) => marcadas.includes(i)), em)))} />
      <Botao jeito="texto" texto="Agora não" onPress={() => pronto(0)} />
    </Bloco>
  );
}
