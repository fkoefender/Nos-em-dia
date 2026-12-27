import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Linking, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { AceiteCurto } from '../ui/aceite';
import { ACEITE, ACEITE_CURTO, ATIVAR, AVISOS_POR_DIA, CALENDARIO, COPIA_TELAS_DO_CASAL, DESFAZER, GESTOS, LOGIN, MARCAR_PARA_OUTRO, PAUSA, WIDGET, PERMISSOES, PERMISSAO_INTIMIDADE, PREVISAO, SOL_E_NUVEM, USO } from '../content/textos';
import { BODAS } from '../content/bodas';
import { DADOS } from '../content/dados';
import { COMBINADOS } from '../content/juntos';
import * as A from '../core/acoes';
import { desdeQuando, primeiroDia, meusDados } from '../core/meusDados';
import { montarPdf } from '../core/pdf';
import { letrasDoApp } from '../nativo/letras';
import { entregarPdf, limparPdf } from '../nativo/pdf';
import { GRUPOS } from '../content/grupos';
import { NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, suspenso, visaoDoGrupo } from '../core/casal';
import { querPrevisao, retratoParaVer } from '../core/previsao';
import { diasDoPlano, planoDoCasal, temPlanoPago } from '../core/assinatura';
import { config } from '../core/config';
import { contarAcao } from '../core/preencher';
import type { Estado, Gesto, Lembrete } from '../core/tipos';
import { fraseDiscreta, perguntaDoAviso } from '../core/momentos';
import { agendar, pedirPermissao } from '../nativo/avisos';
import { SAIR, TRAVA } from '../content/trava';
import { EscolhasDaTrava } from './trava';
import { porNoCalendario, temCalendario } from '../nativo/calendario';
import { fixarWidget, podeFixar, temWidget } from '../nativo/widget';
import { Bloco, Botao, Campo, Circulos, Escolha, Linha, Nuvem, Sol, T, Tela } from '../ui/base';
import { Cadeado } from '../ui/fechado';
import { DiaEHora, Opcao } from '../ui/lembrar';
import { EscolhasDeJuntos } from '../ui/avisosJuntos';
import { QuadrosDosDados } from '../ui/dados';
import { useLoja } from '../ui/loja';
import { Toque } from '../ui/toque';
import type { Rotas } from '../ui/rotas';
import { diaHora, diaMes, horaCurta, periodo } from '../ui/tempo';
import { cor } from '../ui/tema';

function Confirmar({ botao, aviso, sim, fazer }: { botao: string; aviso: string; sim: string; fazer: () => void }) {
  const [abrir, setAbrir] = useState(false);
  if (!abrir) return <Botao jeito="contorno" texto={botao} onPress={() => setAbrir(true)} />;
  return (
    <Bloco fundo={cor.solClaro}>
      <T>{aviso}</T>
      <Botao texto={sim} onPress={fazer} />
      <Botao jeito="texto" texto="Voltar" onPress={() => setAbrir(false)} />
    </Bloco>
  );
}

type Desenho = 'lista' | 'numeros' | 'ajuda' | 'lembrar' | 'sino' | 'casal' | 'plano' | 'permissao' | 'dados' | 'pdf' | 'escudo' | 'conta' | 'sobre';
const TRACOS: Record<Desenho, string> = {
  lista: 'M5 7l1.5 1.5L9 6M5 16l1.5 1.5L9 15M12 7.5h7M12 16.5h7',
  numeros: 'M5 20h14M7.5 16v-4M12 16V6M16.5 16v-7',
  ajuda: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM9.8 9.8a2.2 2.2 0 1 1 3.2 2c-.7.4-1 .8-1 1.6M12 16.2v.1',
  lembrar: 'M5 7h14v13H5zM5 11h14M9 4v4M15 4v4',
  sino: 'M6 17h12c-1.5-1.5-1.5-3-1.5-6a4.5 4.5 0 0 0-9 0c0 3 0 4.5-1.5 6zM10.5 20h3',
  casal: 'M9 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM15 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z',
  plano: 'M4 7h16v10H4zM4 11h16M7 14.5h3',
  permissao: 'M5 12.5l4.5 4.5L19 7.5',
  dados: 'M7 4h7l4 4v12H7zM10 12h5M10 16h5',
  pdf: 'M12 4v10M8 10.5l4 4 4-4M5 19h14',
  escudo: 'M12 4l7 2.5v5c0 4-3 7-7 8.5-4-1.5-7-4.5-7-8.5v-5z',
  conta: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c.5-3.5 3-5.5 7-5.5s6.5 2 7 5.5',
  sobre: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 11v5M12 8v.1',
};

type Item = { nome: string; detalhe: string; desenho: Desenho; ir: () => void; /** O toque não entra no registro. */ sigiloso?: boolean };

/** Um assunto por quadro, com poucas linhas. O que cada linha faz fica na página dela. */
function Grupo({ titulo, tom, itens, children }: { titulo?: string; tom: string; itens: Item[]; children?: ReactNode }) {
  return (
    <View style={{ gap: 6, marginTop: 6 }}>
      {titulo ? <T tipo="sub">{titulo}</T> : null}
      <View style={{ borderWidth: 1, borderColor: cor.linha, borderRadius: 20, overflow: 'hidden' }}>
        {itens.map((x, i) => (
          <Toque key={x.nome} tipo="link" sigiloso={x.sigiloso} accessibilityRole="button" onPress={x.ir} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: i ? 1 : 0, borderTopColor: cor.linha, backgroundColor: pressed ? cor.ceuClaro : cor.branco })}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: tom, alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={24} height={24} viewBox="0 0 24 24">
                <Path d={TRACOS[x.desenho]} stroke={cor.tinta} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
            <View style={{ flex: 1 }}>
              <T tipo="forte">{x.nome}</T>
              <T tipo="pequeno">{x.detalhe}</T>
            </View>
            <Svg width={18} height={18} viewBox="0 0 18 18">
              <Path d="M7 4l5 5-5 5" stroke={cor.texto2} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Toque>
        ))}
      </View>
      {children}
    </View>
  );
}

export function Voce() {
  const nav = useNavigation();
  const { e, eu, p, agora, agir } = useLoja();
  const lembretes = A.lembretesVisiveis(e, eu).filter((l) => !l.feito).length;
  const plano = planoDoCasal(e, agora);
  const casal: Item[] = e.casal.ativo ? [{ nome: 'O vínculo', detalhe: 'Baixar seus dados ou desfazer o vínculo', desenho: 'casal', ir: () => nav.navigate('Ajustes', { parte: 'casal' }) }] : [];
  return (
    <Tela>
      <T tipo="grande">{p.apelido || 'Você'}</T>
      {/* A primeira linha, para quem precisa achar rápido. */}
      <Grupo tom={cor.sol} itens={[
        { nome: 'Ajuda', detalhe: 'Dúvidas, resultado que não parece certo e contatos', desenho: 'ajuda', sigiloso: true, ir: () => nav.navigate('Contatos') },
        { nome: DADOS.nome, detalhe: DADOS.curto, desenho: 'pdf', ir: () => nav.navigate('Ajustes', { parte: 'pdf' }) },
      ]} />
      <Grupo titulo="No dia a dia" tom={cor.solClaro} itens={[
        { nome: 'Meus lembretes', detalhe: lembretes ? `${lembretes} ${lembretes === 1 ? 'momento separado' : 'momentos separados'}` : 'Separe um momento para o seu par', desenho: 'lembrar', ir: () => nav.navigate('Lembretes', {}) },
        { nome: 'Notificações e widget', detalhe: p.avisos.ligados ? `Ligadas, até ${p.avisos.porDia} por dia` : 'Notificações desligadas', desenho: 'sino', ir: () => nav.navigate('Momentos') },
      ]} />
      <Grupo titulo="Vocês dois" tom={cor.ceuClaro} itens={[
        ...casal,
        { nome: USO.titulo, detalhe: USO.curto, desenho: 'numeros', ir: () => nav.navigate('Uso') },
        { nome: 'Planos e preços', detalhe: plano ? `Plano ${config.assinatura.planos.find((x) => x.id === plano.plano)!.nome}` : 'O grátis, os três planos e as formas de pagar', desenho: 'plano', ir: () => nav.navigate('Planos') },
      ]} />
      <Grupo titulo="Sua privacidade" tom={cor.solClaro} itens={[
        ...(p.logada ? [] : [{ nome: LOGIN.titulo, detalhe: p.semEmail ? LOGIN.semEmail : LOGIN.curto, desenho: 'conta', ir: () => nav.navigate('Login', {}) } satisfies Item]),
        { nome: 'Permissões', detalhe: 'Senha para abrir o app e o que você aceitou', desenho: 'permissao', ir: () => nav.navigate('Ajustes', { parte: 'permissoes' }) },
        { nome: 'Meus dados', detalhe: 'Ver ou apagar tudo', desenho: 'dados', ir: () => nav.navigate('Ajustes', { parte: 'dados' }) },
        { nome: 'Como protegemos você', detalhe: 'O que fica guardado e quem vê', desenho: 'escudo', ir: () => nav.navigate('Protecao') },
        ...(p.logada ? [{ nome: SAIR.nome, detalhe: SAIR.curto, desenho: 'conta', ir: () => nav.navigate('Ajustes', { parte: 'sair' }) } satisfies Item] : []),
      ]} />
      <Grupo titulo="O app" tom={cor.ceuClaro} itens={[{ nome: 'O que o app tem', detalhe: 'Como cada coisa funciona e o que você marcou', desenho: 'lista', ir: () => nav.navigate('Configurar') }, { nome: 'Sobre o app', detalhe: 'Bom saber, privacidade e contato', desenho: 'sobre', ir: () => nav.navigate('Ajustes', { parte: 'sobre' }) }]}>
        <Escolha quadrado marcado={p.efeitos !== false} texto="Movimento e vibração leve" onPress={() => agir((x) => void (x.pessoas[eu].efeitos = p.efeitos === false))} />
      </Grupo>
    </Tela>
  );
}

const TITULO_DO_AJUSTE = { permissoes: 'Permissões', casal: 'O vínculo', resultado: PAUSA.titulo, dados: 'Meus dados', pdf: DADOS.nome, sobre: 'Sobre o app', sair: SAIR.nome };

/** As páginas curtas da aba Você, uma para cada assunto. */
export function Ajustes() {
  const { parte } = useRoute<RouteProp<Rotas, 'Ajustes'>>().params;
  return (
    <Tela voltar ajuda titulo={TITULO_DO_AJUSTE[parte]}>
      {parte === 'permissoes' ? <Permitidas /> : parte === 'sair' ? <Sair /> : parte === 'casal' ? <NossoVinculo /> : parte === 'resultado' ? <MostrarResultado /> : parte === 'dados' ? <MeusDados /> : parte === 'pdf' ? <GerarPdf /> : <Sobre />}
    </Tela>
  );
}

function Permitidas() {
  const nav = useNavigation();
  const { e, eu, p, agir } = useLoja();
  const permissao = (c: 'estatisticas' | 'percurso') => agir((x, em) => A.mudarPermissao(x, eu, c, !p.permissoes[c], em));
  return (
    <>
      <T tipo="sub">{TRAVA.titulo}</T>
      <EscolhasDaTrava />
      <T tipo="sub" style={{ marginTop: 16 }}>O que você aceitou</T>
      <T>Toque para aceitar ou retirar. O app continua funcionando sem elas.</T>
      <Escolha quadrado marcado={p.permissoes.estatisticas} texto={PERMISSOES.estatisticas} onPress={() => permissao('estatisticas')} />
      <AceiteCurto marcado={p.permissoes.percurso} curto={ACEITE_CURTO.percurso} inteiro={PERMISSOES.percurso} mudar={() => permissao('percurso')} />
      <T tipo="pequeno">Quem sai deixa de entrar nas próximas somas. Os totais já somados não mudam.</T>
      {e.casal.ativo ? <Escolha quadrado marcado={p.permissoes.intimidade} texto={PERMISSAO_INTIMIDADE} onPress={() => agir((x, em) => A.mudarPermissao(x, eu, 'intimidade', !p.permissoes.intimidade, em))} /> : null}
      {/* Fora da primeira página da aba, a pedido. Parar é retirar um aceite, então mora junto dos outros, e Ajuda também leva até lá. */}
      {e.casal.ativo ? <Linha sigiloso titulo={PAUSA.titulo} detalhe={PAUSA.linha} onPress={() => nav.navigate('Ajustes', { parte: 'resultado' })} /> : null}
      {p.permissoes.momentos ? (
        <Confirmar botao="Retirar a permissão de sol e nuvem" aviso="O app para de perguntar e apaga o seu mapa. Lembretes e outros avisos continuam como estão." sim="Retirar e apagar o mapa" fazer={() => {
          const novo = agir((x, em) => { A.retirarMomentos(x, eu, em); return x; });
          agendar(novo, eu).catch(() => {});
        }} />
      ) : null}
    </>
  );
}

/** Fecha o app neste celular sem apagar nada. Sem e-mail não existe volta, então quem não cadastrou não vê esta opção. */
function Sair() {
  const { eu, agir } = useLoja();
  return (
    <>
      {SAIR.linhas.map((t) => <T key={t}>{t}</T>)}
      <Botao texto={SAIR.sim} onPress={() => { const novo = agir((x, em) => { x.pessoas[eu].saiu = em; A.atualizarAgenda(x, eu, em); return x; }); agendar(novo, eu).catch(() => {}); }} />
    </>
  );
}

/** Uma coluna curta: um X no que sai do ar, um visto no que fica. */
function Muda({ titulo, itens, fica }: { titulo: string; itens: readonly string[]; fica?: boolean }) {
  return (
    <View style={{ borderRadius: 18, padding: 16, gap: 8, backgroundColor: fica ? cor.solClaro : cor.ceuClaro }}>
      <T tipo="forte">{titulo}</T>
      {itens.map((x) => (
        <View key={x} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: fica ? cor.sol : cor.branco }}>
            <Svg width={12} height={12} viewBox="0 0 12 12"><Path d={fica ? 'M2 6.5l2.6 2.6L10 3.4' : 'M2.5 2.5l7 7M9.5 2.5l-7 7'} stroke={cor.tinta} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
          </View>
          <T style={{ flex: 1 }}>{x}</T>
        </View>
      ))}
    </View>
  );
}

/** Parar e voltar a mostrar. Antes de parar, a pessoa vê o que muda; depois, vê aqui como voltar. Nada disto entra no registro de toques. */
function MostrarResultado() {
  const { e, eu, fazer } = useLoja();
  const pausado = e.casal.pausas.includes(eu);
  const [vendo, setVendo] = useState(false);
  const [voltou, setVoltou] = useState(false);
  const mudar = (parar: boolean) => { fazer('pausar', { valor: parar }); setVendo(false); setVoltou(!parar); };
  if (pausado) return (
    <Bloco fundo={cor.solClaro}>
      <T tipo="sub">{PAUSA.parou}</T>
      <T>{PAUSA.parouComo}</T>
      <Botao sigiloso texto={PAUSA.mostrar} onPress={() => mudar(false)} />
    </Bloco>
  );
  if (vendo) return (
    <Bloco>
      <T tipo="sub">{PAUSA.pergunta}</T>
      <Muda titulo={PAUSA.some} itens={PAUSA.somem} />
      <Muda titulo={PAUSA.segue} itens={PAUSA.seguem} fica />
      <T>{PAUSA.como}</T>
      <Botao sigiloso texto={PAUSA.sim} onPress={() => mudar(true)} />
      <Botao jeito="contorno" sigiloso texto={PAUSA.nao} onPress={() => setVendo(false)} />
    </Bloco>
  );
  const fora = suspenso(e);
  return (
    <>
      {voltou ? <Bloco fundo={cor.ceuClaro}><T tipo="forte">{PAUSA.voltou}</T><T>{fora ? `${PAUSA.ainda} ${NAO_DISPONIVEL_EXPLICA}` : PAUSA.voltouComo}</T></Bloco> : <T>{fora ? `${NAO_DISPONIVEL}.` : PAUSA.agora}</T>}
      <Botao jeito="contorno" sigiloso texto={PAUSA.parar} onPress={() => { setVendo(true); setVoltou(false); }} />
    </>
  );
}

function NossoVinculo() {
  const nav = useNavigation();
  const { e, eu, agora, fazer } = useLoja();
  if (!e.casal.ativo) return <T>Não há um vínculo agora.</T>;
  return (
    <>
      <Botao jeito="contorno" texto={DESFAZER.pdf} onPress={() => nav.navigate('Ajustes', { parte: 'pdf' })} />
      <Confirmar
        botao="Desfazer o vínculo"
        aviso={DESFAZER.aviso(temPlanoPago(e, agora))}
        sim="Desfazer agora"
        fazer={() => fazer('desfazer')}
      />
    </>
  );
}

const Desenhado = ({ d }: { d: string }) => (
  <Svg width={34} height={34} viewBox="0 0 24 24">
    <Path d={d} stroke={cor.tinta} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

function GerarPdf() {
  const nav = useNavigation();
  const { e, eu, agora } = useLoja();
  const [recado, setRecado] = useState('');
  const [gerando, setGerando] = useState(false);
  const dias = diasDoPlano(e, agora);
  const primeiro = primeiroDia(e, eu, agora);
  const curto = dias !== null && primeiro > desdeQuando(dias, agora);
  const desde = curto ? primeiro : desdeQuando(dias, agora);
  const plano = planoDoCasal(e, agora);
  const noPlano = DADOS.noPlano(dias, plano ? config.assinatura.planos.find((x) => x.id === plano.plano)!.nome : undefined);
  const dados = useMemo(() => meusDados(e, eu, agora, { desde }), [e, eu, agora, desde]);
  const mostra = `${DADOS.ultimos(dias, curto)}${dias === null ? '' : `: ${periodo(desde, agora)}`}`;
  const gerar = async () => {
    setGerando(true);
    setRecado('');
    const letras = await letrasDoApp();
    const { numeros } = DADOS;
    setRecado(await entregarPdf(() => montarPdf({
      titulo: DADOS.titulo(dias, curto),
      sob: `Nós em Dia, ${diaMes(agora)} de ${new Date(agora).getFullYear()}`,
      dias: mostra,
      numeros: ([[dados.temas, numeros.temas], [dados.escritos, numeros.escritos], [dados.marcas, numeros.marcas], [dados.combinados, numeros.combinados]] as const).flatMap(([n, nome]) => (n ? [[n, nome(n)] as [number, string]] : [])),
      recado: `${noPlano} ${DADOS.tituloFora}: ${DADOS.fora[0].toLowerCase()}${DADOS.fora.slice(1)} ${DADOS.pedir}`,
      rodape: DADOS.rodape,
      blocos: dados.secoes.length ? dados.secoes.flatMap((s) => [{ tipo: 'secao' as const, texto: s.nome }, ...s.blocos]) : [{ tipo: 'cartoes', itens: [{ texto: DADOS.vazio }] }],
    }, letras)));
    setGerando(false);
  };
  const { quadros, conta } = DADOS;
  const semNada = (n: number, texto: (n: number) => string) => (n ? texto(n) : DADOS.semNada);
  const itens: [string, string, string, ReactNode][] = [
    [quadros.respostas, semNada(dados.temas, conta.temas), cor.ceuClaro, <Desenhado key="r" d="M4 5h16v11H11l-4 4v-4H4zM8 9h8M8 12h5" />],
    [quadros.escritos, semNada(dados.escritos, conta.escritos), cor.solClaro, <Desenhado key="e" d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />],
    [quadros.solENuvem, semNada(dados.marcas, conta.marcas), cor.solClaro, <View key="s" style={{ flexDirection: 'row' }}><Sol t={34} /><Nuvem t={34} /></View>],
    [quadros.casal, !e.casal.ativo ? DADOS.semNada : suspenso(e) ? NAO_DISPONIVEL : conta.casal(dados.combinados), cor.ceuClaro, <Circulos key="c" visao={{ situacao: 'nivel', passo: 'alinhados' }} largura={58} />],
  ];
  return (
    <>
      <T>{DADOS.serve}</T>
      <Bloco fundo={cor.sol}>
        <T tipo="titulo">{DADOS.ultimos(dias, curto)}</T>
        {dias === null ? null : <T tipo="forte">{periodo(desde, agora)}</T>}
        <T>{noPlano}</T>
      </Bloco>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {itens.map(([nome, quanto, tom, desenho]) => (
          <View key={nome} accessible style={{ flexGrow: 1, flexBasis: '45%', gap: 4, borderRadius: 20, padding: 16, backgroundColor: tom }}>
            <View style={{ height: 38, justifyContent: 'center', alignItems: 'flex-start' }}>{desenho}</View>
            <T tipo="forte">{nome}</T>
            <T tipo="pequeno">{quanto}</T>
          </View>
        ))}
      </View>
      <Bloco>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Cadeado />
          <T tipo="forte" style={{ flex: 1 }}>{DADOS.tituloFora}</T>
        </View>
        <T tipo="pequeno">{DADOS.fora}</T>
      </Bloco>
      <Bloco fundo={cor.solClaro}><T tipo="forte">{DADOS.aviso}</T></Bloco>
      <Botao texto={DADOS.gerar} desligado={gerando} onPress={() => void gerar()} />
      {recado ? <T style={{ textAlign: 'center' }}>{recado}</T> : null}
      {/* A cópia sem limite fica ao lado do PDF, com o mesmo tamanho: o acesso aos próprios dados não depende de plano. */}
      <Botao jeito="contorno" sigiloso texto={DADOS.querCopia} onPress={() => nav.navigate('Contatos', { copia: true })} />
    </>
  );
}

function MeusDados() {
  const nav = useNavigation();
  const { e, eu, p, agora, agir, fazer, sinc } = useLoja();
  const [copia, setCopia] = useState(false);
  const [tecnico, setTecnico] = useState(false);
  const [noServidor, setNoServidor] = useState<unknown>(null);
  return (
    <>
      <Botao jeito="contorno" texto={copia ? 'Esconder meus dados' : 'Ver tudo o que guardei'} onPress={() => { if (!copia) sinc.baixar().then(setNoServidor); setCopia(!copia); }} />
      <T tipo="pequeno">O app anota neste aparelho por quais etapas você passou e que tipo de coisa já fez, como criar, marcar ou apagar, sem texto, código nem data. Isso não é enviado a ninguém.</T>
      {copia ? (
        <>
          <T tipo="pequeno">{DADOS.foraDaTela}</T>
          <QuadrosDosDados secoes={meusDados(e, eu, agora, { tudo: true }).secoes} />
          <Botao jeito="contorno" texto={tecnico ? 'Esconder os registros de uso' : 'Ver os registros de uso'} onPress={() => setTecnico(!tecnico)} />
        </>
      ) : null}
      {copia && tecnico ? <Bloco><T tipo="pequeno">{JSON.stringify({ apelido: p.apelido, permissoes: p.permissoes, contagens: p.contagens, rascunhos: p.rascunhos, temas: Object.fromEntries(Object.entries(p.grupos).map(([g, x]) => [g, x.rodadas.length])), percurso: { toques: e.percurso[eu].toques, eventos: e.percurso[eu].eventos, ultima: e.percurso[eu].ultima }, etapas: Object.keys(e.contador?.[eu] ?? {}), noServidor: noServidor ?? undefined }, null, 1)}</T></Bloco> : null}
      {copia ? <T tipo="pequeno">{COPIA_TELAS_DO_CASAL}</T> : null}
      <Botao jeito="contorno" texto={DESFAZER.pdf} onPress={() => nav.navigate('Ajustes', { parte: 'pdf' })} />
      {e.casal.casamento?.data || e.casal.casamento?.partes[eu] ? <Confirmar botao={BODAS.apagar} aviso={BODAS.apagarAviso} sim={BODAS.apagarMesmo} fazer={() => fazer('tirarCasamento')} /> : null}
      <Confirmar
        botao="Apagar tudo"
        aviso={`Suas respostas, frases e escritos somem deste app, inclusive do retrato do casal, e o vínculo é desfeito. ${temPlanoPago(e, agora) ? `${DESFAZER.plano} ` : ''}A prova dos seus aceites fica guardada por 5 anos, sem respostas. Não dá para voltar atrás.`}
        sim="Apagar tudo agora"
        fazer={() => {
          agir((x) => A.apagarTudo(x, eu));
          sinc.apagar();
          limparPdf();
          nav.reset({ index: 0, routes: [{ name: 'Entrada' }] });
        }}
      />
    </>
  );
}

function Sobre() {
  return (
    <>
      <T>{ACEITE.bomSaber}</T>
      {([['Política de privacidade', config.links.privacidade], ['Apagar conta e dados pela internet', config.links.apagar]] as const).map(([nome, url]) =>
        url ? <Botao key={nome} jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto={nome} onPress={() => void Linking.openURL(url).catch(() => {})} /> : <T key={nome} tipo="pequeno">{nome}: ainda não publicada</T>,
      )}
      {['Empresa', 'CNPJ', 'Endereço', 'Atendimento, com resposta em até 5 dias', 'Encarregado de dados'].map((x) => (
        <T key={x} tipo="pequeno">{x}: ainda não definido</T>
      ))}
      <T tipo="pequeno">Nesta versão, nada é cobrado.</T>
    </>
  );
}

export function Momentos() {
  const { p, eu, par, agir, e } = useLoja();
  const nav = useNavigation();
  const [frase, setFrase] = useState<string | null>(null);
  const propria = !config.avisos.perguntas.includes(perguntaDoAviso(p, e.pessoas[par].apelido));
  const botoes = `☀ Sol      ☁ Nuvem      🕧 ${config.avisos.adiarMinutos} min`;
  const mudar = async (campo: Partial<typeof p.avisos>) => {
    if (campo.ligados && !(await pedirPermissao())) return;
    const novo = agir((x, em) => {
      const a = x.pessoas[eu].avisos;
      Object.assign(a, campo);
      if (campo.ligados) a.desde = em;
      A.atualizarAgenda(x, eu, em);
      return x;
    });
    agendar(novo, eu).catch(() => {});
  };
  return (
    <Tela voltar ajuda titulo="Notificações e widget">
      {p.permissoes.momentos ? null : (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">{ATIVAR.titulo}</T>
          <T>{SOL_E_NUVEM.convite}</T>
          <Botao texto="Saber mais" onPress={() => nav.navigate('Ativar')} />
        </Bloco>
      )}
      {p.permissoes.momentos ? (
        <>
          <T tipo="forte">Que pergunta deve aparecer?</T>
          {config.avisos.perguntas.map((t) => (
            <Escolha key={t} marcado={frase === null && perguntaDoAviso(p, e.pessoas[par].apelido) === t} texto={t} onPress={() => { setFrase(null); mudar({ pergunta: t }); }} />
          ))}
          <Escolha marcado={frase !== null || propria} texto={propria && frase === null ? `A minha: ${perguntaDoAviso(p, e.pessoas[par].apelido)}` : 'Escrever a minha frase'} onPress={() => setFrase(propria ? perguntaDoAviso(p, e.pessoas[par].apelido) : '')} />
          {frase !== null ? (
            <Bloco>
              <Campo rotulo="Minha frase" valor={frase} mudar={setFrase} dica="Escolha algo que só você entenda" linhas={1} maximo={config.avisos.fraseMaximo} />
              {frase.trim() ? (
                <Bloco fundo={cor.tinta}>
                  <T tipo="forte" style={{ color: cor.branco }}>{frase.trim()}</T>
                  <T style={{ color: cor.branco }}>{botoes}</T>
                </Bloco>
              ) : null}
              {fraseDiscreta(frase, e.pessoas[par].apelido) ? null : <T tipo="forte">Quem olhar a tela pode entender o assunto. Tente outra frase.</T>}
              <Botao texto="Usar esta frase" desligado={!frase.trim() || !fraseDiscreta(frase, e.pessoas[par].apelido)} onPress={() => { mudar({ pergunta: frase.trim() }); setFrase(null); }} />
              <T tipo="pequeno">Sua frase fica só neste aparelho.</T>
            </Bloco>
          ) : null}
          <Escolha quadrado marcado={p.solNoInicio !== false} texto={SOL_E_NUVEM.noInicio} onPress={() => agir((x) => void (x.pessoas[eu].solNoInicio = p.solNoInicio === false))} />
          {temWidget ? <CartaoWidget pergunta={perguntaDoAviso(p, e.pessoas[par].apelido)} /> : null}
        </>
      ) : null}

      <T tipo="sub" style={{ marginTop: 12 }}>Notificações</T>
      {p.logada ? (
        <>
          <Escolha quadrado marcado={p.avisos.ligados} texto={`Aceito receber até ${p.avisos.porDia} notificações por dia, com texto discreto`} onPress={() => mudar({ ligados: !p.avisos.ligados })} />
          {p.avisos.ligados ? (
            <>
              <T>{AVISOS_POR_DIA(p.avisos.porDia)}</T>
              <View>
                {p.avisos.rotina.map((m) => (
                  <View key={m.id} accessible style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: cor.linha }}>
                    <T>{m.nome}</T>
                    <T tipo="forte">{horaCurta(m.hora)}</T>
                  </View>
                ))}
              </View>
              <T tipo="pequeno">Assim ela aparece na tela do celular:</T>
              <Bloco fundo={cor.tinta}>
                <T tipo="forte" style={{ color: cor.branco }}>{perguntaDoAviso(p, e.pessoas[par].apelido)}</T>
                <T style={{ color: cor.branco }}>{botoes}</T>
              </Bloco>
              <T tipo="pequeno">O relógio adia a pergunta uma vez, por {config.avisos.adiarMinutos} minutos. Na volta, dá para pular.</T>
              {p.permissoes.momentos ? <Botao jeito="contorno" texto="Mudar quantidade e momentos" onPress={() => nav.navigate('Ativar', { passo: 2 })} /> : null}
              {e.casal.ativo ? <LembreteDoRetrato mudar={mudar} /> : null}
              {config.previa && p.agenda.length ? <T tipo="pequeno">Próximas, visíveis só na prévia: {[...p.agenda].sort((a, b) => a.em - b.em).slice(0, 3).map((a) => diaHora(a.em)).join('; ')}.</T> : null}
            </>
          ) : null}
          {e.casal.ativo && !suspenso(e) ? <EscolhasDeJuntos /> : null}
        </>
      ) : (
        <>
          <T>Para receber notificações, entre primeiro.</T>
          <Botao jeito="contorno" texto="Entrar" onPress={() => nav.navigate('Login', {})} />
        </>
      )}
    </Tela>
  );
}

/** Fica igual com o resultado fora do ar: a escolha é da pessoa e não conta nada sobre ele. */
function LembreteDoRetrato({ mudar }: { mudar: (x: { previsao: boolean }) => void }) {
  const nav = useNavigation();
  const { e, eu, agora } = useLoja();
  const quer = querPrevisao(e, eu);
  const g = retratoParaVer(e, eu, agora)?.g ?? GRUPOS.find((x) => visaoDoGrupo(e, x.id, agora).situacao === 'nivel')?.id;
  const aviso = <Bloco fundo={cor.tinta}><T tipo="forte" style={{ color: cor.branco }}>{PREVISAO.titulo}</T></Bloco>;
  return (
    <>
      <T tipo="forte" style={{ marginTop: 6 }}>Retrato novo</T>
      <Escolha quadrado marcado={quer} texto={PREVISAO.opcao} onPress={() => mudar({ previsao: !quer })} />
      {quer ? (
        <>
          {config.previa && g ? <Toque tipo="link" accessibilityRole="button" accessibilityLabel={PREVISAO.titulo} onPress={() => nav.navigate('Grupo', { g })}>{aviso}</Toque> : aviso}
          <T tipo="pequeno">{PREVISAO.como} {PREVISAO.bloqueada}{config.previa && g ? ` ${PREVISAO.previa}` : ''}</T>
        </>
      ) : null}
    </>
  );
}

function CartaoWidget({ pergunta }: { pergunta: string }) {
  const { eu, agir } = useLoja();
  const [anotado, setAnotado] = useState(false);
  const [recado, setRecado] = useState('');
  useEffect(() => {
    if (!anotado) return;
    const t = setTimeout(() => setAnotado(false), 3000);
    return () => clearTimeout(t);
  }, [anotado]);
  const tocar = (valor: 'sol' | 'nuvem') => {
    agir((x, em) => A.guardarToquesDoWidget(x, eu, [{ id: String(em), valor, em }], em));
    setAnotado(true);
  };
  return (
    <>
      <T tipo="sub" style={{ marginTop: 12 }}>{WIDGET.titulo}</T>
      <T>{WIDGET.explica}</T>
      {config.previa ? (
        <View style={{ alignSelf: 'center', width: 260, height: 150, borderRadius: 24, padding: 14, gap: 10, backgroundColor: cor.ceuClaro, justifyContent: 'center' }}>
          {anotado ? (
            <T tipo="forte" style={{ textAlign: 'center' }}>{WIDGET.anotado}</T>
          ) : (
            <>
              <T tipo="forte" style={{ textAlign: 'center' }}>{pergunta}</T>
              <View style={{ flex: 1, flexDirection: 'row', gap: 10 }}>
                {([['sol', 'Sol', <Sol key="s" />], ['nuvem', 'Nuvem', <Nuvem key="n" />]] as const).map(([valor, nome, arte]) => (
                  <Toque key={valor} accessibilityRole="button" accessibilityLabel={`${nome} no widget`} onPress={() => tocar(valor)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: cor.branco }}>
                    {arte}
                    <T tipo="pequeno">{nome}</T>
                  </Toque>
                ))}
              </View>
            </>
          )}
        </View>
      ) : null}
      <T tipo="pequeno">{WIDGET.corrige}</T>
      {podeFixar ? (
        <Botao jeito="contorno" texto="Pôr na tela inicial" onPress={() => fixarWidget().then((ok) => setRecado(ok ? '' : WIDGET.comoAndroid)).catch(() => setRecado(WIDGET.comoAndroid))} />
      ) : (
        <T tipo="pequeno">{WIDGET.comoIphone}{config.previa ? ` ${WIDGET.comoAndroid}` : ''}</T>
      )}
      {recado ? <T tipo="pequeno">{recado}</T> : null}
    </>
  );
}

function EscolherGesto({ gesto, semanal, mudar }: { gesto?: Gesto; semanal: boolean; mudar: (g: Gesto | undefined, semanal: boolean) => void }) {
  return (
    <>
      <T tipo="pequeno">Um gesto para esse momento, se quiser</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {GESTOS.map((g) => <Opcao key={g.id} caixa marcado={gesto === g.id} t={g.nome} f={() => mudar(gesto === g.id ? undefined : g.id, semanal)} />)}
      </View>
      <Escolha quadrado marcado={semanal} texto="Repetir toda semana" onPress={() => mudar(gesto, !semanal)} />
    </>
  );
}

function CartaoLembrete({ l, salvar }: { l: Lembrete; salvar: (f: (x: Estado, em: number) => void) => void }) {
  const { e, eu, par } = useLoja();
  const [aberto, setAberto] = useState<'gesto' | 'calendario' | null>(null);
  const [recado, setRecado] = useState('');
  const livre = !suspenso(e);
  const convite = livre && GESTOS.find((g) => g.id === l.gesto)?.convite;
  const meu = (x: Estado) => x.pessoas[eu].lembretes.find((y) => y.id === l.id)!;
  return (
    <Bloco>
      <T tipo="forte">{l.texto}</T>
      <T tipo="pequeno">{diaHora(l.quando)}{l.semanal ? ', toda semana' : ''}{l.origem === 'par' ? `, pedido de ${e.pessoas[par].apelido}` : l.origem === 'tarefa' ? ', combinado de vocês' : ''}{l.semAviso ? ', sem notificação' : ''}</T>
      {convite ? <T>{convite}</T> : null}
      <Botao jeito="contorno" texto="Feito" onPress={() => salvar((x, em) => A.concluirLembrete(x, eu, l.id, em))} />
      {aberto === 'gesto' ? (
        <EscolherGesto gesto={l.gesto} semanal={!!l.semanal} mudar={(g, s) => salvar((x) => void Object.assign(meu(x), { gesto: g, semanal: s }))} />
      ) : livre && l.origem !== 'plano' ? (
        <Botao jeito="texto" texto={l.gesto || l.semanal ? 'Mudar gesto ou repetição' : 'Escolher um gesto'} onPress={() => setAberto('gesto')} />
      ) : null}
      {!livre || !temCalendario ? null : !A.podeIrAoCalendario(e, l) ? (
        <T tipo="pequeno">{CALENDARIO.soNoApp}</T>
      ) : aberto === 'calendario' ? (
        <Bloco fundo={cor.solClaro}>
          <T>{CALENDARIO.aviso}</T>
          <T tipo="pequeno">{CALENDARIO.dica}{l.semanal ? ` ${CALENDARIO.semanal}` : ''}</T>
          <Botao texto="Abrir o calendário" onPress={() => { setAberto(null); if (l.origem === 'proprio') salvar((x) => contarAcao(x, eu, 'lembretes:calendario')); porNoCalendario(l.quando).then(setRecado); }} />
          <Botao jeito="texto" texto="Agora não" onPress={() => setAberto(null)} />
        </Bloco>
      ) : (
        <Botao jeito="texto" texto={CALENDARIO.botao} onPress={() => { setRecado(''); setAberto('calendario'); }} />
      )}
      {recado ? <T tipo="pequeno">{recado}</T> : null}
    </Bloco>
  );
}

export function Lembretes() {
  const { e, eu, par, p, agora, agir, fazer } = useLoja();
  const rota = useRoute<RouteProp<Rotas, 'Lembretes'>>();
  const [texto, setTexto] = useState(rota.params?.texto ?? '');
  const [dia, setDia] = useState(1);
  const [hora, setHora] = useState(18);
  const [gesto, setGesto] = useState<Gesto | undefined>();
  const [semanal, setSemanal] = useState(false);
  const [autoriza, setAutoriza] = useState(false);
  const lista = A.lembretesVisiveis(e, eu).filter((l) => !l.feito);
  const quando = A.quandoLembrar({ dia, hora }, agora);
  const livre = !suspenso(e);
  const salvar = (f: (x: Estado, em: number) => void) => {
    const novo = agir((x, em) => {
      f(x, em);
      A.atualizarAgenda(x, eu, em);
      return x;
    });
    agendar(novo, eu).catch(() => {});
  };
  const criar = (paraPar: boolean) => {
    if (paraPar) fazer('pedir', { texto, tipo: 'lembrete', quando, calendario: autoriza });
    else salvar((x) => A.criarLembrete(x, eu, texto, quando, gesto, semanal));
    setTexto('');
    setGesto(undefined);
    setSemanal(false);
    setAutoriza(false);
  };
  const podePedir = A.podeMarcarParaOutro(e);
  const aceitei = e.casal.marcarParaOutro.includes(eu);
  // Recusado ou sem resposta no prazo, o pedido sai da lista do mesmo jeito.
  const abertos = A.pedidosAbertos(e, agora);
  const nomePar = e.pessoas[par].apelido;
  const pedi = livre ? e.casal.pedidos.filter((x) => x.de === eu && x.tipo === 'lembrete' && (x.situacao === 'aceito' || abertos.includes(x)) && (x.quando ?? 0) > agora) : [];
  return (
    <Tela voltar titulo="Meus lembretes">
      <T tipo="titulo">O que importa para o seu par nos próximos dias?</T>
      {lista.length ? null : <T>Nenhum momento separado ainda.</T>}
      {lista.map((l) => <CartaoLembrete key={l.id} l={l} salvar={salvar} />)}
      <Campo rotulo="Um momento ou um gesto" valor={texto} mudar={setTexto} dica="Perguntar como foi a entrevista" linhas={2} maximo={160} />
      <T tipo="pequeno">Evite escrever doenças ou segredos do seu par.</T>
      <DiaEHora dia={dia} hora={hora} mudar={(d, h) => { setDia(d); setHora(h); }} />
      {livre ? <EscolherGesto gesto={gesto} semanal={semanal} mudar={(g, s) => { setGesto(g); setSemanal(s); }} /> : null}
      <Botao texto="Separar este momento" desligado={!texto.trim()} onPress={() => criar(false)} />
      <T tipo="pequeno">Só você vê o que marca para si.</T>
      {e.casal.ativo ? <T tipo="sub" style={{ marginTop: 8 }}>{MARCAR_PARA_OUTRO.titulo}</T> : null}
      {!e.casal.ativo ? null : !livre ? (
        <T>{NAO_DISPONIVEL}</T>
      ) : !aceitei ? (
        <>
          <Escolha quadrado marcado={false} texto={MARCAR_PARA_OUTRO.aceite} onPress={() => fazer('marcarParaOutro', { valor: true })} />
          <T tipo="pequeno">{MARCAR_PARA_OUTRO.faltaAceite} {MARCAR_PARA_OUTRO.explica}</T>
        </>
      ) : !podePedir ? (
        <T>{MARCAR_PARA_OUTRO.faltaAceite}</T>
      ) : (
        <>
          <T>Tem algo importante para você? Escreva no campo acima e escolha o dia.</T>
          <Escolha quadrado marcado={autoriza} texto={CALENDARIO.autorizar} onPress={() => setAutoriza(!autoriza)} />
          <Botao jeito="contorno" texto={`Contar para ${nomePar}`} desligado={!texto.trim()} onPress={() => criar(true)} />
          <T tipo="pequeno">Seu par decide se quer estar presente. Quem aceita escolhe o gesto e a repetição. Ninguém vê se o outro marcou como feito.</T>
        </>
      )}
      {pedi.length ? <T tipo="sub" style={{ marginTop: 8 }}>O que eu pedi</T> : null}
      {pedi.map((x) => (
        <Bloco key={x.id}>
          <T tipo="forte">{x.proposta ?? x.texto}</T>
          <T tipo="pequeno">{diaHora(x.quando!)}</T>
          <T>{x.situacao === 'aceito' ? MARCAR_PARA_OUTRO.aceito(nomePar) : x.situacao === 'outra_proposta' ? COMBINADOS.propos(nomePar) : COMBINADOS.esperando(nomePar)}</T>
          <Botao jeito="texto" texto="Cancelar pedido" onPress={() => fazer('cancelarPedido', { id: x.id })} />
        </Bloco>
      ))}
      {livre && aceitei ? <Confirmar botao="Desligar esta opção" aviso={MARCAR_PARA_OUTRO.desligar} sim="Desligar" fazer={() => { fazer('marcarParaOutro', { valor: false }); salvar(() => {}); }} /> : null}
    </Tela>
  );
}
