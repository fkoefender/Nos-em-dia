import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { ACEITE, ATIVAR, AVISOS_POR_DIA, CALENDARIO, COPIA_TELAS_DO_CASAL, GESTOS, MARCAR_PARA_OUTRO, WIDGET, PERMISSOES, PERMISSAO_INTIMIDADE } from '../content/textos';
import * as A from '../core/acoes';
import { NAO_DISPONIVEL, suspenso } from '../core/casal';
import { config } from '../core/config';
import type { Estado, Gesto, Lembrete } from '../core/tipos';
import { ANO } from '../content/juntos';
import { textoDo } from '../core/juntos';
import { inicioDoDia, mapaDaSemana, fraseDiscreta, perguntaDoAviso } from '../core/momentos';
import { agendar, pedirPermissao } from '../nativo/avisos';
import { porNoCalendario, temCalendario } from '../nativo/calendario';
import { fixarWidget, podeFixar, temWidget } from '../nativo/widget';
import { Bloco, Botao, Campo, Escolha, Linha, Nuvem, Sol, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { QuandoAparecem } from '../ui/quando';
import { Toque } from '../ui/toque';
import type { Rotas } from '../ui/rotas';
import { diaHora, horaCurta } from '../ui/tempo';
import { cor } from '../ui/tema';
import { AceiteIA } from './limite';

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

export function Voce() {
  const nav = useNavigation();
  const { e, eu, p, agir, fazer, sinc } = useLoja();
  const [copia, setCopia] = useState(false);
  const [noServidor, setNoServidor] = useState<unknown>(null);
  const pausado = e.casal.pausas.includes(eu);
  const permissao = (c: 'estatisticas' | 'percurso') => agir((x, em) => A.mudarPermissao(x, eu, c, !p.permissoes[c], em));
  return (
    <Tela>
      <T tipo="grande">{p.apelido || 'Você'}</T>
      <View>
        <Linha titulo="Minha semana a dois e notificações" detalhe={p.avisos.ligados ? 'Notificações ligadas' : 'Notificações desligadas'} onPress={() => nav.navigate('Momentos')} />
        <Linha titulo="Meus lembretes" detalhe="Momentos que você separou" onPress={() => nav.navigate('Lembretes', {})} />
        {p.logada ? null : <Linha titulo="Salvar meu caminho" detalhe="Entrar para usar em outro aparelho" onPress={() => nav.navigate('Login', {})} />}
        <Linha titulo="Planos e preços" detalhe="Para os dois, com um só pagamento" onPress={() => nav.navigate('Planos')} />
        <Linha titulo="Como protegemos você" onPress={() => nav.navigate('Protecao')} />
      </View>

      <Escolha quadrado marcado={p.efeitos !== false} texto="Efeitos ligados: movimento e vibração leve" onPress={() => agir((x) => void (x.pessoas[eu].efeitos = p.efeitos === false))} />

      <T tipo="sub" style={{ marginTop: 12 }}>Permissões</T>
      <Escolha quadrado marcado={p.permissoes.estatisticas} texto={PERMISSOES.estatisticas} onPress={() => permissao('estatisticas')} />
      <Escolha quadrado marcado={p.permissoes.percurso} texto={PERMISSOES.percurso} onPress={() => permissao('percurso')} />
      {e.casal.ativo ? <Escolha quadrado marcado={p.permissoes.intimidade} texto={PERMISSAO_INTIMIDADE} onPress={() => agir((x, em) => A.mudarPermissao(x, eu, 'intimidade', !p.permissoes.intimidade, em))} /> : null}
      <AceiteIA marcado={p.permissoes.ia} mudar={(valor) => fazer('permitirIA', { valor })} />
      <T tipo="pequeno">Quem sai deixa de entrar nas próximas somas. Os totais já somados não mudam.</T>
      {p.permissoes.momentos ? (
        <Confirmar botao="Retirar a permissão de sol e nuvem" aviso="O app para de perguntar e apaga o seu mapa. Lembretes e outros avisos continuam como estão." sim="Retirar e apagar o mapa" fazer={() => {
          const novo = agir((x, em) => { A.retirarMomentos(x, eu, em); return x; });
          agendar(novo, eu).catch(() => {});
        }} />
      ) : null}

      {e.casal.ativo ? (
        <>
          <T tipo="sub" style={{ marginTop: 12 }}>O casal</T>
          <Botao jeito="contorno" texto={pausado ? 'Retomar o resultado do casal' : 'Pausar o resultado do casal'} onPress={() => fazer('pausar', { valor: !pausado })} />
          <T tipo="pequeno">{pausado ? 'Você pausou. ' : ''}Os dois veem só “Não disponível agora”, sem saber quem pausou nem por quê.</T>
          <Confirmar
            botao="Desfazer o vínculo"
            aviso="Seu par vai perceber que o vínculo acabou. Cada um fica com o que é seu, e a história do casal deixa de aparecer para os dois. Se você tem medo da reação, ligue antes para o 180 ou o 190."
            sim="Desfazer agora"
            fazer={() => fazer('desfazer')}
          />
        </>
      ) : null}

      <T tipo="sub" style={{ marginTop: 12 }}>Meus dados</T>
      <Botao jeito="contorno" texto={copia ? 'Esconder meus dados' : 'Ver tudo o que guardei'} onPress={() => { if (!copia) sinc.baixar().then(setNoServidor); setCopia(!copia); }} />
      <T tipo="pequeno">O app anota neste aparelho por quais etapas você passou, sem código nem data. Isso não é enviado a ninguém.</T>
      {copia ? <Bloco><T tipo="pequeno">{JSON.stringify({ apelido: p.apelido, permissoes: p.permissoes, sonhos: p.desejos, guardados: p.guardados, momentos: p.momentos, meuAno: p.ano, olharDeFora: p.olhares, retratoParece: p.parece, contagens: p.contagens, juntos: e.casal.juntos.flatMap((x) => (x.partes[eu] ? [{ pergunta: textoDo(x), ...x.partes[eu] }] : [])), rascunhos: p.rascunhos, lembretes: p.lembretes, temas: Object.fromEntries(Object.entries(p.grupos).map(([g, x]) => [g, x.rodadas.length])), percurso: { toques: e.percurso[eu].toques, eventos: e.percurso[eu].eventos, ultima: e.percurso[eu].ultima }, etapas: Object.keys(e.contador?.[eu] ?? {}), noServidor: noServidor ?? undefined }, null, 1)}</T></Bloco> : null}
      {copia ? <T tipo="pequeno">{COPIA_TELAS_DO_CASAL}</T> : null}
      <Confirmar
        botao="Apagar tudo"
        aviso="Suas respostas, frases e conversas somem deste app, inclusive do relatório do casal, e o vínculo é desfeito. A prova dos seus aceites fica guardada por 5 anos, sem respostas. Não dá para voltar atrás."
        sim="Apagar tudo agora"
        fazer={() => {
          agir((x) => A.apagarTudo(x, eu));
          sinc.apagar();
          nav.reset({ index: 0, routes: [{ name: 'Entrada' }] });
        }}
      />

      <T tipo="sub" style={{ marginTop: 12 }}>Sobre o app</T>
      <T>{ACEITE.bomSaber}</T>
      {([['Política de privacidade', config.links.privacidade], ['Apagar conta e dados pela internet', config.links.apagar]] as const).map(([nome, url]) =>
        url ? <Botao key={nome} jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto={nome} onPress={() => void Linking.openURL(url).catch(() => {})} /> : <T key={nome} tipo="pequeno">{nome}: ainda não publicada</T>,
      )}
      {['Empresa', 'CNPJ', 'Endereço', 'Atendimento, com resposta em até 5 dias', 'Encarregado de dados'].map((x) => (
        <T key={x} tipo="pequeno">{x}: ainda não definido</T>
      ))}
      <T tipo="pequeno">Nesta versão, nada é cobrado.</T>
    </Tela>
  );
}

export function Momentos() {
  // O sentido só aparece se a pessoa pedir: alguém pode estar olhando a tela.
  const [sentido, setSentido] = useState(false);
  const { p, eu, par, agora, agir, e } = useLoja();
  const nav = useNavigation();
  const [semana, setSemana] = useState(0);
  const [texto, setTexto] = useState('');
  const [frase, setFrase] = useState<string | null>(null);
  const propria = !config.avisos.perguntas.includes(perguntaDoAviso(p, e.pessoas[par].apelido));
  const botoes = `☀ Sol      ☁ Nuvem      🕧 ${config.avisos.adiarMinutos} min`;
  const mapa = mapaDaSemana(p.momentos, p.avisos.rotina, agora - semana * 7 * 86_400_000);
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
    <Tela voltar ajuda titulo="Minha semana a dois">
      {p.permissoes.momentos ? null : (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">{ATIVAR.titulo}</T>
          <T>Marque sol ou nuvem com um toque e veja a sua semana. O app só guarda isso se você aceitar.</T>
          <Botao texto="Saber mais" onPress={() => nav.navigate('Ativar')} />
        </Bloco>
      )}
      <T tipo="titulo">Só você vê este mapa</T>
      <Botao jeito="texto" texto={sentido ? 'Esconder' : 'O que querem dizer o sol e a nuvem?'} onPress={() => setSentido(!sentido)} />
      {sentido ? <T>Sol: {ATIVAR.sol} Nuvem: {ATIVAR.nuvem}</T> : null}
      <View accessibilityLabel="Mapa da semana" style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row' }}>
          <View style={{ width: 88 }} />
          {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => <T key={i} tipo="pequeno" style={{ flex: 1, textAlign: 'center' }}>{d}</T>)}
        </View>
        {mapa.map((l) => (
          <View key={l.momento.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <T tipo="pequeno" style={{ width: 88 }}>{l.momento.nome}</T>
            {l.dias.map((v, i) => (
              <View key={i} accessibilityLabel={v ? { sol: 'Sol', nuvem: 'Nuvem', pulou: 'Pulou', sem_resposta: 'Sem resposta' }[v] : 'Sem pergunta'} style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                {v === 'sol' ? <Sol t={34} /> : v === 'nuvem' ? <Nuvem t={34} /> : <View style={{ width: v ? 14 : 5, height: v ? 14 : 5, borderRadius: 7, borderWidth: v ? 2 : 0, borderColor: cor.texto2, backgroundColor: v ? 'transparent' : cor.linha }} />}
              </View>
            ))}
          </View>
        ))}
      </View>
      <T tipo="pequeno">Ponto: o app não perguntou. Círculo vazio: sem resposta ou pulou, e isso não conta como nuvem.</T>
      <Botao jeito="texto" texto={semana ? 'Voltar para esta semana' : 'Ver a semana passada'} onPress={() => setSemana(semana ? 0 : 1)} />
      <QuandoAparecem />
      {p.permissoes.momentos ? <Linha titulo={ANO.titulo} detalhe="Um quadradinho por dia, só para você" onPress={() => nav.navigate('MeuAno')} /> : null}
      <Campo rotulo="Anotação privada" valor={texto} mudar={setTexto} dica="Escrever só para mim" />
      <Botao jeito="contorno" texto="Guardar na minha história" desligado={!texto.trim()} onPress={() => {
        const s = agir((x, em) => {
          const lido = A.conferirTexto(x, eu, texto);
          x.pessoas[eu].guardados.push({ id: String(em), texto: A.limparTexto(x, eu, texto), em });
          return lido;
        });
        setTexto('');
        if (s.vida || s.violencia) nav.navigate('Contatos');
      }} />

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
          {temWidget ? <CartaoWidget pergunta={perguntaDoAviso(p, e.pessoas[par].apelido)} /> : null}
        </>
      ) : null}

      <T tipo="sub" style={{ marginTop: 12 }}>Notificações</T>
      {p.logada ? (
        <>
          <Escolha quadrado marcado={p.avisos.ligados} texto={`Aceito receber até ${p.avisos.porDia} notificações por dia, com texto discreto`} onPress={() => mudar({ ligados: !p.avisos.ligados })} />
          {p.avisos.ligados ? (
            <>
              <T>{AVISOS_POR_DIA(p.avisos.porDia, p.avisos.rotina.length)}</T>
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
              {config.previa && p.agenda.length ? <T tipo="pequeno">Próximas, visíveis só na prévia: {p.agenda.slice(0, 3).map((a) => diaHora(a.em)).join('; ')}.</T> : null}
            </>
          ) : null}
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

function Opcao({ marcado, t, f, caixa }: { marcado: boolean; t: string; f: () => void; caixa?: boolean }) {
  return (
    <Toque accessibilityRole={caixa ? 'checkbox' : 'radio'} aria-checked={marcado} onPress={f} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, borderColor: marcado ? cor.tinta : cor.linha, backgroundColor: marcado ? cor.solClaro : cor.branco }}>
      <T tipo="forte" style={{ fontSize: 15 }}>{t}</T>
    </Toque>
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
      <T tipo="pequeno">{diaHora(l.quando)}{l.semanal ? ', toda semana' : ''}{l.origem === 'par' ? `, pedido de ${e.pessoas[par].apelido}` : ''}</T>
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
          <Botao texto="Abrir o calendário" onPress={() => { setAberto(null); porNoCalendario(l.quando).then(setRecado); }} />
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
  const quando = inicioDoDia(agora) + dia * 86_400_000 + hora * 3_600_000;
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
  const pedi = livre ? e.casal.pedidos.filter((x) => x.de === eu && x.tipo === 'lembrete' && x.situacao !== 'recusado' && (x.quando ?? 0) > agora) : [];
  return (
    <Tela voltar titulo="Meus lembretes">
      <T tipo="titulo">O que importa para o seu par nos próximos dias?</T>
      {lista.length ? null : <T>Nenhum momento separado ainda.</T>}
      {lista.map((l) => <CartaoLembrete key={l.id} l={l} salvar={salvar} />)}
      <Campo rotulo="Um momento ou um gesto" valor={texto} mudar={setTexto} dica="Perguntar como foi a entrevista" linhas={2} maximo={160} />
      <T tipo="pequeno">Evite escrever doenças ou segredos do seu par.</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[1, 2, 3, 4, 5, 6, 7].map((d) => <Opcao key={d} marcado={dia === d} t={d === 1 ? 'Amanhã' : diaHora(inicioDoDia(agora) + d * 86_400_000).split(' às')[0]} f={() => setDia(d)} />)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[8, 12, 18, 20].map((h) => <Opcao key={h} marcado={hora === h} t={`${h}h`} f={() => setHora(h)} />)}
      </View>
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
          <Botao jeito="contorno" texto={`Contar para ${e.pessoas[par].apelido}`} desligado={!texto.trim()} onPress={() => criar(true)} />
          <T tipo="pequeno">Seu par decide se quer estar presente. Quem aceita escolhe o gesto e a repetição. Ninguém vê se o outro marcou como feito.</T>
        </>
      )}
      {pedi.length ? <T tipo="sub" style={{ marginTop: 8 }}>O que eu pedi</T> : null}
      {pedi.map((x) => (
        <Bloco key={x.id}>
          <T tipo="forte">{x.proposta ?? x.texto}</T>
          <T tipo="pequeno">{diaHora(x.quando!)}</T>
          <Botao jeito="texto" texto="Cancelar pedido" onPress={() => fazer('cancelarPedido', { id: x.id })} />
        </Bloco>
      ))}
      {livre && aceitei ? <Confirmar botao="Desligar esta opção" aviso={MARCAR_PARA_OUTRO.desligar} sim="Desligar" fazer={() => { fazer('marcarParaOutro', { valor: false }); salvar(() => {}); }} /> : null}
    </Tela>
  );
}
