import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { CONECTAR, SEM_SERVIDOR, ESPERA, LOGIN, PERMISSAO_CASAL, SEMANA_CONVITE, SO_ANDROID } from '../content/textos';
import { ESPERANDO, RECUSA } from '../content/chegada';
import { DIVIDIDO, PARA_QUEM, PRESENTE } from '../content/pagar';
import * as A from '../core/acoes';
import * as S from '../core/assinatura';
import { parteDe, prazoDasPartes, situacaoDividido, situacaoPresente, valor } from '../core/pagar';
import { diasGratis } from '../core/casal';
import { config } from '../core/config';
import { contarEtapa } from '../core/contador';
import { umaVez } from '../core/toques';
import { DIA } from '../core/seguranca';
import { Bloco, Botao, Campo, Circulos, Escolha, T, Tela } from '../ui/base';
import { Celebracao, Encontro } from '../ui/prazer';
import { sortear, marcarVisto, semFesta } from '../core/descobertas';
import { colar, copiar, extrairCodigo } from '../nativo/copiar';
import { compartilhar } from '../nativo/compartilhar';
import { SEM_REDE, useLoja } from '../ui/loja';
import { Passos } from '../ui/passos';
import type { Rotas } from '../ui/rotas';
import { dataCurta, porExtenso } from '../ui/tempo';
import { cor } from '../ui/tema';
import { useFechados } from '../ui/aviso';
import { useProximo } from './escolher';
import { AvisosDoPlano, ParaQuem, PlanoNoConvite } from './pagar';

export function Login() {
  const nav = useNavigation();
  const { inicio, volta } = useRoute<RouteProp<Rotas, 'Login'>>().params ?? {};
  const { eu, e, agir } = useLoja();
  const [qual, setQual] = useState<'com' | 'sem' | null>(null);
  const [ciente, setCiente] = useState(false);
  const depois = () => volta ? nav.goBack() : (inicio && A.faltaNaConexao(e, eu) ? nav.navigate('Convite') : nav.navigate('Casa'));
  const seguir = () => {
    agir((x, em) => {
      if (qual === 'com') { x.pessoas[eu].logada = true; delete x.pessoas[eu].semEmail; } else x.pessoas[eu].semEmail = em;
    });
    depois();
  };
  const F = LOGIN;
  /** Fora da prévia, o cadastro por e-mail ainda não existe: o app não diz que guardou o que não guardou. */
  const semCadastro = qual === 'com' && !config.previa;
  return (
    <Tela
      voltar
      rodape={
        <Botao
          texto={qual === 'com' ? (config.previa ? 'Simular o cadastro' : F.com.nome) : qual === 'sem' ? F.sem.nome : 'Escolha uma das duas'}
          desligado={!qual || semCadastro || (qual === 'sem' && !ciente)}
          onPress={seguir}
        />
      }
    >
      <T tipo="titulo">{F.titulo}</T>
      <T>{F.pergunta}</T>
      {(['com', 'sem'] as const).map((k) => (
        <Bloco key={k} fundo={qual === k ? cor.ceuClaro : undefined}>
          <Escolha marcado={qual === k} texto={F[k].nome} onPress={() => setQual(k)} />
          {F[k].linhas.map((t) => <T key={t}>{t}</T>)}
          {k === 'com' && semCadastro ? <T tipo="forte">{F.com.ainda}</T> : null}
          {k === 'sem' && qual === 'sem' ? <Escolha quadrado marcado={ciente} texto={F.sem.aceito} onPress={() => setCiente(!ciente)} /> : null}
        </Bloco>
      ))}
      {config.previa ? <T tipo="pequeno">Na prévia, o cadastro é simulado e nenhum e-mail é pedido.</T> : null}
    </Tela>
  );
}

/** O tempo que resta, só para quem copiou o link. Corre sempre igual, então não diz se o par abriu o convite. */
function Contagem() {
  const { e, eu } = useLoja();
  const [, bater] = useState(0);
  const resta = A.restaDoMinuto(e, eu, Date.now() + e.relogio);
  const correndo = !!resta;
  useEffect(() => {
    if (!correndo) return;
    const t = setInterval(() => bater((n) => n + 1), 500);
    return () => clearInterval(t);
  }, [correndo]);
  if (resta === null) return null;
  const s = Math.ceil(resta / 1000);
  const dois = (n: number) => String(n).padStart(2, '0');
  // No fim, o relógio fica em 00:00 e a frase conta o que acontece.
  return (
    <Bloco fundo={resta ? cor.sol : cor.solClaro} style={{ alignItems: 'center' }}>
      <T tipo="forte">{resta ? 'O tempo começou' : SEMANA_CONVITE.fim}</T>
      <T tipo="grande">{dois(Math.floor(s / 60))}:{dois(s % 60)}</T>
      {resta ? null : <T style={{ textAlign: 'center' }}>{SEMANA_CONVITE.acabou(diasGratis(e))}</T>}
    </Bloco>
  );
}

/** Confirma com calma a permissão dada enquanto o minuto corria. */
export function CartaoUso() {
  const nav = useNavigation();
  const { fazer } = useLoja();
  const decidir = (manter: boolean) => {
    fazer(manter ? 'manterUso' : 'retirarUso');
    if (!manter) nav.reset({ index: 0, routes: [{ name: 'Entrada' }] });
  };
  return (
    <Bloco fundo={cor.ceuClaro}>
      <T tipo="sub">Você acabou de permitir o uso das suas respostas. Quer manter?</T>
      <T>Se retirar, o app apaga as respostas que você já deu. Seus dias grátis continuam iguais.</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Botao jeito="contorno" texto="Manter" onPress={() => decidir(true)} /></View>
        <View style={{ flex: 1 }}><Botao jeito="contorno" texto="Retirar" onPress={() => decidir(false)} /></View>
      </View>
    </Bloco>
  );
}

export function Convite() {
  const nav = useNavigation();
  const { inicio } = useRoute<RouteProp<Rotas, 'Convite'>>().params ?? {};
  const { e, eu, par, p, agora, agir, fazer, perguntar } = useLoja();
  const [apelido, setApelido] = useState(p.apelido);
  const [aceita, setAceita] = useState(false);
  const [mensagem, setMensagem] = useState(SEMANA_CONVITE.mensagem);
  const [enviado, setEnviado] = useState('');
  const [mudando, setMudando] = useState(false);
  const [certeza, setCerteza] = useState(false);
  /** Depois de "Não é meu par": o apelido de quem ficou de fora. */
  const [saiu, setSaiu] = useState('');
  const { fechou, fechar } = useFechados();
  const { casal } = e;
  const conv = casal.convite;
  const meu = conv?.de === eu ? conv : undefined;
  const vencido = !!meu && agora - meu.em > config.convite.dias * DIA;
  const nomePar = e.pessoas[par].apelido || 'Seu par';
  const usoAberto = p.conferirUso !== undefined;
  const [, bater] = useState(0);
  useEffect(() => {
    if (!usoAberto) return;
    const t = setInterval(() => bater((n) => n + 1), 2000);
    return () => clearInterval(t);
  }, [usoAberto]);
  const sair = () => (inicio ? nav.goBack() : nav.navigate('Casa'));
  // O que já foi pago vai com o convite: um presente ou a metade do plano.
  const presente = casal.presente?.de === eu && situacaoPresente(e, agora) === 'enviado';
  const d = casal.dividido;
  const pago = presente ? 'presente' : d && d.pagou[eu] && situacaoDividido(e, agora) === 'espera' ? 'parte' : undefined;

  if (casal.ativo && !semFesta(e, eu, agora)) {
    return (
      <Celebracao o="chegada" dados={{ apelidoA: e.pessoas.A.apelido, apelidoB: e.pessoas.B.apelido }} arte={<Encontro a={e.pessoas.A.apelido} b={e.pessoas.B.apelido} />} seguir={() => nav.navigate('Casa')}>
        <T style={{ textAlign: 'center' }}>{ESPERA}</T>
      </Celebracao>
    );
  }
  if (casal.ativo) {
    return (
      <Tela fundo={cor.ceuClaro} rodape={<Botao texto="Ver o casal" onPress={() => nav.navigate('Casa')} />}>
        <Circulos visao={{ situacao: 'comecar' }} largura={260} />
        <T tipo="grande">{e.pessoas.A.apelido} e {e.pessoas.B.apelido}, vínculo confirmado.</T>
        <T>{ESPERA}</T>
      </Tela>
    );
  }

  // Quem entrou e não foi confirmado sai daqui sabendo só que a conexão não foi feita.
  const fora = casal.recusado?.quem === eu ? casal.recusado : undefined;
  if (fora && !fechou(`recusa${fora.em}`)) {
    return (
      <Tela voltar={sair} titulo="Convite">
        <View style={{ alignItems: 'center' }}><Circulos visao={{ situacao: 'comecar' }} largura={200} /></View>
        <T tipo="titulo">{RECUSA.saida}</T>
        <T>{RECUSA.saidaComo}</T>
        <T>{RECUSA.saidaEngano}</T>
        <Botao texto={RECUSA.soParaMim} onPress={() => { fechar(`recusa${fora.em}`); sair(); }} />
        <Botao jeito="contorno" texto={RECUSA.tenhoOutro} onPress={() => nav.navigate('Conectar')} />
      </Tela>
    );
  }
  if (saiu) {
    return (
      <Tela voltar={sair} titulo="Convite">
        <View style={{ alignItems: 'center' }}><Circulos visao={{ situacao: 'comecar' }} largura={200} /></View>
        <T tipo="titulo">{RECUSA.feita(saiu)}</T>
        <T>{RECUSA.feitaComo}{pago ? ` ${RECUSA.continua[pago]}` : ''}</T>
        <Botao texto={RECUSA.outro} onPress={() => setSaiu('')} />
        <Botao jeito="contorno" texto={inicio ? 'Continuar' : RECUSA.inicio} onPress={sair} />
      </Tela>
    );
  }

  // O par já tocou em Conectar: quem convidou confirma o apelido antes de qualquer dado do casal.
  if (casal.conectou[par] && !casal.conectou[eu] && certeza) {
    return (
      <Tela voltar={() => setCerteza(false)} titulo="Convite">
        <T tipo="titulo">{RECUSA.certeza(nomePar)}</T>
        <T>{RECUSA.muda(nomePar)}</T>
        {e.pessoas[par].assinatura ? <T tipo="forte">{RECUSA.dele(nomePar)}</T> : null}
        {pago ? <T>{RECUSA.continua[pago]}</T> : null}
        <Botao texto={RECUSA.voltar} onPress={() => setCerteza(false)} />
        <Botao jeito="contorno" texto={RECUSA.sim} onPress={() => { fazer('cancelarConvite'); setCerteza(false); setEnviado(''); setSaiu(nomePar); }} />
      </Tela>
    );
  }
  if (casal.conectou[par] && !casal.conectou[eu]) {
    return (
      <Tela voltar={sair} titulo="Convite">
        <T tipo="titulo">{nomePar} entrou pelo seu convite. É seu par?</T>
        {pago ? <ParaQuem o={pago} soDesenho /> : null}
        {pago ? <T>{PARA_QUEM.seFor[pago](nomePar)}</T> : null}
        <T>O app só mostra algo do casal depois da sua confirmação.</T>
        <Botao texto="Sim, é meu par" onPress={() => fazer('confirmarConexao')} />
        <Botao jeito="contorno" texto={RECUSA.sim} onPress={() => setCerteza(true)} />
      </Tela>
    );
  }
  if (casal.conectou[par] && casal.confirmou[eu] && !(usoAberto && A.conferirUso(e, eu, Date.now() + e.relogio))) {
    return (
      <Tela voltar={sair} titulo="Conexão">
        <View style={{ alignItems: 'center' }}><Circulos visao={{ situacao: 'a_confirmar' }} largura={220} /></View>
        <T tipo="grande">{ESPERANDO.titulo2(nomePar)}</T>
        <T>{ESPERANDO.textoConectado}</T>
        <Passos feitos={3} lista={casal.convite?.de === par ? ESPERANDO.passosDeQuemEntrou : ESPERANDO.passos} />
        <EnquantoIsso inicio={inicio} sair={sair} />
      </Tela>
    );
  }
  if (casal.conectou[eu]) {
    return (
      <Tela voltar={sair} titulo="Conexão">
        <View style={{ alignItems: 'center' }}><Circulos visao={{ situacao: 'comecar' }} largura={220} /></View>
        <T tipo="titulo">{casal.conectou[par] ? `Você e ${nomePar} estão conectados` : `Falta ${nomePar} confirmar que é você`}</T>
        {usoAberto && A.conferirUso(e, eu, Date.now() + e.relogio) ? <CartaoUso /> : null}
        <AvisosDoPlano />
        {casal.conectou[par] ? (
          <>
            <T>Falta uma permissão, que é sua e pode esperar.</T>
            <Escolha quadrado marcado={aceita} texto={PERMISSAO_CASAL} onPress={() => setAceita(!aceita)} />
            {p.apelido ? null : <Campo rotulo="Como seu par chama você?" valor={apelido} mudar={setApelido} dica="Um apelido, sem sobrenome" linhas={1} maximo={20} />}
            <Botao texto="Permitir" desligado={!aceita || usoAberto || !(p.apelido || apelido.trim())} onPress={() => { if (!p.apelido) fazer('apelido', { texto: apelido }); fazer('permitirNiveis'); }} />
            {usoAberto ? <T tipo="pequeno">{A.conferirUso(e, eu, Date.now() + e.relogio) ? CONECTAR.abreAgora : CONECTAR.abreDepois}</T> : null}
          </>
        ) : null}
        <Botao jeito="texto" texto="Continuar" onPress={sair} />
      </Tela>
    );
  }

  const minhaParte = d && pago === 'parte' ? S.reais(parteDe(d.plano, d.ciclo)) : '';
  const junto = presente ? PRESENTE.noConvite : minhaParte ? DIVIDIDO.mensagem(d!.ciclo, S.nomePlano(d!.plano), minhaParte, S.reais(valor(d!.plano, d!.ciclo)), dataCurta(prazoDasPartes(d!))) : '';
  const texto = (codigo: string) => `${mensagem.trim()} ${A.linkDoConvite(codigo)}${junto ? ` ${junto}` : ''}`;
  const enviou = () => agir((x, em) => {
    contarEtapa(x, eu, 'convite');
    umaVez(x, eu, 'convite', 'enviado', em);
  });
  const copiarLink = async () => {
    setEnviado('');
    fazer('apelido', { texto: apelido });
    const codigo = meu && !vencido ? meu.codigo : await perguntar('convidar');
    if (typeof codigo !== 'string') return setEnviado(SEM_SERVIDOR);
    // O tempo só começa se o link foi mesmo para a área de transferência.
    const copiou = await copiar(texto(codigo));
    if (!copiou && !config.previa) return setEnviado('Não deu para copiar. Tente de novo.');
    fazer('copiarConvite');
    enviou();
    setEnviado(copiou ? 'Convite copiado. Cole na conversa com seu par.' : 'Na prévia, seu navegador não deixou copiar, mas o convite vale para testar.');
  };
  const { segundos, dias } = config.convite.semana;
  const oferta = A.ofereceSemana(e, eu);
  const escrever = (
    <>
      <T tipo="forte">Como seu par chama você?</T>
      <Campo rotulo="Seu apelido" valor={apelido} mudar={setApelido} dica="Um apelido, sem sobrenome" linhas={1} maximo={20} />
      <T tipo="forte">Mensagem que vai com o link</T>
      <Campo rotulo="Mensagem do convite" valor={mensagem} mudar={setMensagem} linhas={3} />
      <Botao
        jeito="texto"
        texto="Ver outra sugestão"
        onPress={() => {
          const x = sortear(p, 'convite')!;
          agir((s) => marcarVisto(s.pessoas[eu], 'convite', x.i));
          setMensagem(x.texto);
        }}
      />
      {junto ? <Bloco fundo={cor.solClaro}><T tipo="forte">Vai junto na mensagem</T><T>{junto}</T></Bloco> : null}
      <T>{SO_ANDROID}</T>
    </>
  );
  if (meu && !vencido) {
    return (
      // Outra chave: a tela abre no alto, com o relógio inteiro, e não onde a pessoa tocou em Copiar link.
      <Tela key="esperando" voltar={sair} titulo="Seu convite">
        {pago ? <ParaQuem o={pago} soDesenho /> : <View style={{ alignItems: 'center' }}><Circulos visao={{ situacao: 'a_confirmar' }} largura={200} /></View>}
        <T tipo="grande">{pago ? PARA_QUEM.foi[pago] : ESPERANDO.titulo}</T>
        <Contagem />
        <T>{ESPERANDO.textoCopiado}</T>
        <Passos feitos={pago ? 2 : 1} lista={pago ? PARA_QUEM.caminho[pago] : ESPERANDO.passos} />
        <EnquantoIsso inicio={inicio} sair={sair} />
        <PlanoNoConvite />
        <T tipo="sub" style={{ marginTop: 10 }}>{ESPERANDO.deNovo}</T>
        <Bloco>
          <T>Seu par também pode digitar este código no app:</T>
          <T tipo="titulo" style={{ letterSpacing: 6 }}>{meu.codigo}</T>
          <T tipo="pequeno">Vale {config.convite.dias} dias e serve uma vez. A conexão só acontece com o sim do seu par.</T>
          {enviado ? <T tipo="forte">{enviado}</T> : null}
          <Botao jeito="contorno" texto="Copiar de novo" desligado={!apelido.trim()} onPress={() => void copiarLink()} />
          <Botao jeito="contorno" texto="Enviar por outro app" onPress={() => compartilhar(texto(meu.codigo)).then((t) => { setEnviado(t); if (t) enviou(); }, () => setEnviado('Não deu para abrir o envio. Tente de novo.'))} />
          <Botao jeito="texto" texto={ESPERANDO.mudar} onPress={() => setMudando(!mudando)} />
          {mudando ? escrever : null}
        </Bloco>
        <Botao jeito="texto" texto="Cancelar o convite" onPress={() => { fazer('cancelarConvite'); setEnviado(''); }} />
        {config.previa ? <T tipo="pequeno">Na prévia o link não abre. Para seguir, toque em Trocar, no alto, e entre como a outra pessoa.</T> : null}
      </Tela>
    );
  }
  return (
    <Tela voltar={sair} titulo="Convidar seu par">
      {pago ? (
        <View style={{ backgroundColor: cor.ceuClaro, borderRadius: 24, padding: 20, gap: 12 }}>
          <ParaQuem o={pago} soDesenho />
          <T tipo="titulo" style={{ textAlign: 'center' }}>{PARA_QUEM.mandar[pago]}</T>
          <T style={{ textAlign: 'center' }}>{PARA_QUEM.mandarComo}</T>
        </View>
      ) : <T tipo="titulo">Convide seu par</T>}
      <T>{oferta ? `${SEMANA_CONVITE.chamada} ` : ''}{SEMANA_CONVITE.vontade}</T>
      {oferta ? <Bloco fundo={cor.solClaro}>
        <T>{SEMANA_CONVITE.antes(porExtenso(segundos), diasGratis(e))}</T>
        <T>Se der tempo, vocês dois ganham mais {dias} dias.</T>
        <T>{SEMANA_CONVITE.juntos}</T>
      </Bloco> : null}
      {escrever}
      <Botao texto={pago ? PARA_QUEM.copiar[pago] : 'Copiar link'} desligado={!apelido.trim()} onPress={() => void copiarLink()} />
      {enviado ? <T tipo="forte">{enviado}</T> : null}
      <PlanoNoConvite />
      <Botao jeito="contorno" texto="Agora não" onPress={sair} />
      <Botao jeito="texto" texto="Recebi um convite" onPress={() => nav.navigate('Conectar')} />
    </Tela>
  );
}

/** O que já dá para fazer sozinho enquanto o par não chega. Na criação da conta, o caminho segue pelo botão de continuar. */
function EnquantoIsso({ inicio, sair }: { inicio?: boolean; sair: () => void }) {
  const nav = useNavigation();
  const proximo = useProximo();
  if (inicio) return <Botao texto="Continuar" onPress={sair} />;
  return (
    <Bloco fundo={cor.solClaro}>
      <T tipo="sub">{ESPERANDO.enquanto}</T>
      {proximo ? <Botao texto={proximo.g ? ESPERANDO.responder : ESPERANDO.escolher} onPress={proximo.ir} /> : null}
      <Botao jeito="texto" texto={ESPERANDO.inicio} onPress={() => nav.navigate('Casa')} />
    </Bloco>
  );
}

const NAO_VALE = 'Este código não vale mais ou foi digitado diferente. Peça outro a seu par.';
/** O par decide se quer se conectar. Sem relógio e sem falar da semana extra. */
export function Conectar() {
  const nav = useNavigation();
  const { e, par, p, agora, fazer, perguntar, sinc } = useLoja();
  const conv = e.casal.convite;
  // No Android a loja entrega o código. Na prévia ele já está no aparelho.
  const pronto = config.previa && conv?.de === par && A.conviteValido(e, conv.codigo, agora) ? conv.codigo : '';
  const [codigo, setCodigo] = useState(pronto);
  const [digitado, setDigitado] = useState('');
  const [nome, setNome] = useState(p.apelido);
  const [erro, setErro] = useState('');
  const { fechar } = useFechados();
  const [recusando, setRecusando] = useState<{ pago: 'presente' | 'parte' | null; feito?: boolean }>();
  const conferir = (t: string) => {
    const c = extrairCodigo(t);
    // Com servidor, só ele sabe se o código vale. Aqui dá para conferir o formato.
    if (sinc.ligado && c.length === config.convite.letras) return setCodigo(c);
    if (conv?.de === par && A.conviteValido(e, c, agora)) return setCodigo(c);
    setErro(NAO_VALE);
  };
  const voltar = () => (nav.canGoBack() ? nav.goBack() : nav.navigate(p.entrou ? 'Casa' : 'Entrada'));
  if (!codigo) {
    return (
      <Tela voltar={voltar} titulo="Recebi um convite">
        <T tipo="titulo">Cole ou digite o convite</T>
        <Botao texto="Colar convite" onPress={() => void colar().then(conferir)} />
        <Campo rotulo="Código do convite" valor={digitado} mudar={(t) => { setDigitado(t.toUpperCase()); setErro(''); }} dica="As 6 letras" linhas={1} maximo={config.convite.letras} />
        <Botao jeito="contorno" texto="Continuar" desligado={digitado.length < config.convite.letras} onPress={() => conferir(digitado)} />
        {erro ? <T tipo="forte">{erro}</T> : null}
      </Tela>
    );
  }
  const quem = e.pessoas[par].apelido || RECUSA.quem;
  // Sem internet, a pergunta aparece do mesmo jeito, só sem o aviso do que foi pago.
  const recusar = async () => {
    const pago = await perguntar('pagoNoConvite', { codigo });
    setRecusando({ pago: pago === 'presente' || pago === 'parte' ? pago : null });
  };
  if (recusando?.feito) {
    return (
      <Tela titulo={RECUSA.recusado}>
        <T tipo="titulo">{RECUSA.recusado}</T>
        <T>{RECUSA.recusar} {RECUSA.semAviso}</T>
        <Botao texto={p.entrou ? RECUSA.inicio : RECUSA.soParaMim} onPress={() => nav.navigate(p.entrou ? 'Casa' : 'Entrada')} />
      </Tela>
    );
  }
  if (recusando) {
    return (
      <Tela voltar={() => setRecusando(undefined)} titulo="Convite">
        <T tipo="titulo">{RECUSA.pergunta}</T>
        {recusando.pago ? <T tipo="forte">{RECUSA.pago[recusando.pago](quem)}</T> : null}
        <T>{RECUSA.recusar} {RECUSA.semAviso}</T>
        <Botao texto={RECUSA.voltar} onPress={() => setRecusando(undefined)} />
        <Botao jeito="contorno" texto={RECUSA.botao} onPress={() => { fechar(`convite${codigo}`); setRecusando({ ...recusando, feito: true }); }} />
      </Tela>
    );
  }
  const sim = async () => {
    const r = await perguntar('conectar', { codigo });
    if (r !== 'ok') {
      setCodigo('');
      return setErro(r === SEM_REDE ? SEM_SERVIDOR : NAO_VALE);
    }
    if (p.entrou) {
      fazer('apelido', { texto: nome });
      fazer('chegar');
    }
    nav.navigate(p.entrou ? 'Convite' : 'Entrada');
  };
  return (
    <Tela fundo={cor.ceuClaro}>
      <View style={{ alignItems: 'center' }}><Circulos visao={{ situacao: 'comecar' }} largura={200} /></View>
      <T tipo="grande">{e.pessoas[par].apelido ? `${e.pessoas[par].apelido} convidou você. Quer se conectar?` : 'Quer se conectar com quem convidou você?'}</T>
      <T>{CONECTAR.oQue}</T>
      <T>{CONECTAR.recusar(diasGratis(e))}</T>
      {p.entrou ? <Campo rotulo="Seu nome ou apelido" valor={nome} mudar={setNome} dica="Seu nome ou apelido" linhas={1} maximo={20} /> : null}
      <Botao texto="Conectar" desligado={p.entrou && !nome.trim()} onPress={() => void sim()} />
      <Botao jeito="contorno" texto="Agora não" onPress={voltar} />
      <Botao jeito="texto" texto={RECUSA.botao} onPress={() => void recusar()} />
    </Tela>
  );
}
