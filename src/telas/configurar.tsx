import { useCallback, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { StackActions, useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { GRUPOS_DE_ITENS, ITENS, LISTA } from '../content/itens';
import { AVISOS_JUNTOS } from '../content/juntos';
import { ATIVAR, CONFIGURAR, PERMISSAO_MOMENTOS, SOL_NUVEM_LIMITE, WIDGET } from '../content/textos';
import * as A from '../core/acoes';
import { config } from '../core/config';
import { marcadosEm, mesesDaRetrospectiva, planosDoItem, quandoAparece, TODOS_OS_ITENS } from '../core/itens';
import { diasDaPergunta, type ComData } from '../core/juntos';
import { ajustarRotina, perguntaDoAviso } from '../core/momentos';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import type { ItemId, MomentoRotina, Pessoa } from '../core/tipos';
import { agendar, pedirPermissao } from '../nativo/avisos';
import { fixarWidget, podeFixar } from '../nativo/widget';
import { Bloco, Botao, Caixa, Escolha, Nuvem, Sol, T, Tela } from '../ui/base';
import { Icone } from '../ui/icones';
import { useLoja } from '../ui/loja';
import { useRascunho } from '../ui/rascunho';
import { TRAVA } from '../content/trava';
import { EscolhasDaTrava } from './trava';
import type { Rotas } from '../ui/rotas';
import { horaCurta } from '../ui/tempo';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';

const CHAVE = 'configurar';
const COM_AVISO: ComData[] = ['pergunta', 'cartao'];
/** `rotina`: os quatro momentos, com a hora da pessoa. Aparecem tantos quantos ela escolheu por dia. */
type Curso = { porDia: number; rotina: MomentoRotina[]; pergunta: string; quero?: ItemId[] };

/** A configuração inicial: tudo o que o app tem, para ler, marcar e ajustar num lugar só. Nada vem marcado por conta própria, menos os efeitos. Depois dela vem a grade dos planos. */
export function Configurar() {
  const nav = useNavigation();
  const inicio = !!useRoute<RouteProp<Rotas, 'Configurar'>>().params?.inicio;
  const { e, eu, par, p, agora, agir } = useLoja();
  const [c, setC] = useState<Curso>(() => (lerRascunho(p, CHAVE) as Curso | undefined) ?? { porDia: p.avisos.porDia, rotina: ajustarRotina(p.avisos.rotina, 4), pergunta: perguntaDoAviso(p, e.pessoas[par].apelido), quero: p.quero });
  // Os aceites não entram no rascunho: quem sai no meio marca de novo.
  const [aceitaSol, setAceitaSol] = useState(p.permissoes.momentos);
  const [avisos, setAvisos] = useState(p.avisos.ligados);
  const [daSemana, setDaSemana] = useState<ComData[]>(() => COM_AVISO.filter((x) => p.avisos.juntos?.includes(x)));
  const [efeitos, setEfeitos] = useState(p.efeitos !== false);
  const [widget, setWidget] = useState(false);
  const [recado, setRecado] = useState('');
  const [guardou, setGuardou] = useState(false);
  const foiEntrar = useRef(false);
  useRascunho<Curso>(guardou ? null : c, (x) => agir((y, em) => guardarRascunho(y, eu, CHAVE, x, em)));

  const quero = marcadosEm(c.quero);
  const marcar = (x: ItemId) => {
    if (quero.includes(x)) setDaSemana(daSemana.filter((y) => y !== x));
    setC({ ...c, quero: quero.includes(x) ? quero.filter((y) => y !== x) : [...quero, x] });
  };
  // Marcar o item só abre os ajustes. O que pede aceite continua com a sua própria caixa.
  const solNuvem = aceitaSol && (quero.includes('sol') || p.permissoes.momentos);
  const querAviso = avisos || daSemana.length > 0;
  const usados = ajustarRotina([], c.porDia, c.rotina);
  const mudar = (id: string, soma: number) => setC({ ...c, rotina: c.rotina.map((m) => (m.id === id ? { ...m, hora: m.hora + soma } : m)) });
  const sair = () => (nav.canGoBack() ? nav.goBack() : nav.reset({ index: 0, routes: [{ name: 'Casa' }] }));
  const seguir = () => nav.dispatch(StackActions.replace('Grade'));

  const guardar = async (logada: boolean) => {
    if (querAviso && !logada) {
      foiEntrar.current = true;
      return nav.navigate('Login', { volta: true });
    }
    const liberou = querAviso && (p.avisos.ligados || (await pedirPermissao().catch(() => false)));
    const novo = agir((x, em) => {
      const eles = x.pessoas[eu];
      if (solNuvem && !eles.permissoes.momentos) A.mudarPermissao(x, eu, 'momentos', true, em);
      eles.avisos.pergunta = c.pergunta;
      eles.efeitos = efeitos;
      eles.configurou = em;
      eles.quero = quero;
      eles.avisos.juntos = [...(eles.avisos.juntos ?? []).filter((t) => !(COM_AVISO as string[]).includes(t)), ...(liberou ? daSemana : [])];
      A.guardarRotina(x, eu, c.porDia, usados, liberou, em);
      return x;
    });
    agendar(novo, eu).catch(() => {});
    setGuardou(true);
    if (solNuvem && widget && podeFixar) await fixarWidget().catch(() => false);
    if (querAviso && !liberou) return setRecado(CONFIGURAR.celularNegou);
    seguir();
  };
  // Na volta da criação da conta, a caixa termina sozinha o que a pessoa já tinha escolhido.
  const terminar = useRef(guardar);
  terminar.current = guardar;
  useFocusEffect(useCallback(() => {
    if (!foiEntrar.current) return;
    foiEntrar.current = false;
    if (p.logada) return void terminar.current(true);
    setAvisos(false);
    setDaSemana([]);
    setRecado(CONFIGURAR.semConta);
  }, [p.logada]));

  const depois = () => {
    agir((x, em) => void (x.pessoas[eu].configurou = em));
    setGuardou(true);
    sair();
  };
  const n = config.avisos;
  const jaLigado = (
    <>
      <T tipo="pequeno">{LISTA.jaLigado}</T>
      <Botao jeito="texto" texto={LISTA.mudar} onPress={() => nav.navigate('Momentos')} />
    </>
  );
  const ajusteDoSol = (
    <>
      {([['Sol', ATIVAR.sol, <Sol key="s" />], ['Nuvem', ATIVAR.nuvem, <Nuvem key="n" />]] as const).map(([nome, texto, arte]) => (
        <View key={nome} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {arte}
          <T style={{ flex: 1 }}><T tipo="forte">{nome}: </T>{texto}</T>
        </View>
      ))}
      <T tipo="pequeno">{ATIVAR.par} {SOL_NUVEM_LIMITE}</T>
      <Escolha quadrado marcado={aceitaSol} texto={PERMISSAO_MOMENTOS} onPress={() => setAceitaSol(!aceitaSol)} />
      {solNuvem ? (
        <>
          <T tipo="forte" style={{ marginTop: 6 }}>Quantas vezes por dia?</T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {Array.from({ length: n.maximoPorDia - n.minimoPorDia + 1 }, (_, i) => n.minimoPorDia + i).map((k) => (
              <View key={k} style={{ flex: 1 }}><Escolha marcado={c.porDia === k} texto={`${k}`} onPress={() => setC({ ...c, porDia: k })} /></View>
            ))}
          </View>
          <T tipo="forte" style={{ marginTop: 6 }}>Perto de que horas?</T>
          {usados.map((m) => (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <T style={{ flex: 1 }}>{m.nome}</T>
              <Passo sinal="menos" rotulo={`${m.nome}, mais cedo`} desligado={m.hora <= 0} onPress={() => mudar(m.id, -0.5)} />
              <T tipo="forte" style={{ width: 54, textAlign: 'center' }}>{horaCurta(m.hora)}</T>
              <Passo sinal="mais" rotulo={`${m.nome}, mais tarde`} desligado={m.hora >= 23.5} onPress={() => mudar(m.id, 0.5)} />
            </View>
          ))}
          <T tipo="pequeno">{CONFIGURAR.horarios}</T>
          {podeFixar || config.previa ? <Escolha quadrado marcado={widget} texto={CONFIGURAR.widget} onPress={() => setWidget(!widget)} /> : null}
          {widget ? <T tipo="pequeno">{WIDGET.explica}{config.previa ? ' Na prévia, isso é só para ver.' : ''}</T> : null}
        </>
      ) : null}
    </>
  );
  return (
    <Tela
      voltar={!inicio}
      fundo={cor.ceuClaro}
      rodape={
        guardou ? <Botao texto="Continuar" onPress={seguir} /> : (
          <>
            <T tipo="pequeno" style={{ textAlign: 'center' }}>{LISTA.marcados(quero.length, TODOS_OS_ITENS.length)}</T>
            <Botao texto={querAviso && !p.logada ? 'Guardar e criar minha conta' : 'Guardar'} onPress={() => void guardar(p.logada)} />
            <Botao jeito="texto" texto="Agora não" onPress={depois} />
          </>
        )
      }
    >
      <T tipo="grande">{CONFIGURAR.titulo}</T>
      <T>{CONFIGURAR.texto}</T>
      <T tipo="pequeno">{CONFIGURAR.livre}</T>
      {recado ? <Bloco fundo={cor.sol}><T tipo="forte">{recado}</T></Bloco> : null}

      {GRUPOS_DE_ITENS.map((g) => (
        <View key={g.titulo} style={{ gap: 12, marginTop: 8 }}>
          <T tipo="titulo">{g.titulo}</T>
          {g.itens.map((x) => (
            <Cartao key={x} item={x} marcado={quero.includes(x)} onPress={() => marcar(x)}>
              {x === 'sol' ? (p.permissoes.momentos ? jaLigado : ajusteDoSol) : null}
              {x === 'pergunta' || x === 'cartao' ? (
                <Escolha quadrado marcado={daSemana.includes(x)} texto={x === 'cartao' ? AVISOS_JUNTOS.cartao : AVISOS_JUNTOS.pergunta(diasDaPergunta(e, agora))} onPress={() => { setRecado(''); setDaSemana(daSemana.includes(x) ? daSemana.filter((y) => y !== x) : [...daSemana, x]); }} />
              ) : null}
            </Cartao>
          ))}
        </View>
      ))}

      <T tipo="titulo" style={{ marginTop: 8 }}>No celular</T>
      <Bloco fundo={cor.branco}>
        <T tipo="sub">Notificações</T>
        <T>{solNuvem ? CONFIGURAR.avisosComSol(c.porDia) : CONFIGURAR.avisosSemSol}</T>
        {p.avisos.ligados ? jaLigado : <Escolha quadrado marcado={avisos} texto="Aceito receber notificações, com texto discreto" onPress={() => { setRecado(''); setAvisos(!avisos); }} />}
        {p.avisos.ligados ? null : querAviso ? <T tipo="pequeno">{p.logada ? '' : `${CONFIGURAR.conta} `}{CONFIGURAR.celular}</T> : solNuvem ? <T tipo="pequeno">{CONFIGURAR.soNoApp}</T> : null}
        {solNuvem ? (
          <>
            <T tipo="forte" style={{ marginTop: 6 }}>Que pergunta deve aparecer?</T>
            {n.perguntas.map((t) => <Escolha key={t} marcado={c.pergunta === t} texto={t} onPress={() => setC({ ...c, pergunta: t })} />)}
            {avisos ? (
              <>
                <T tipo="pequeno">Assim ela aparece na tela do celular:</T>
                <View style={{ backgroundColor: cor.tinta, borderRadius: 16, padding: 14, gap: 6 }}>
                  <T tipo="forte" style={{ color: cor.branco }}>{c.pergunta}</T>
                  <T style={{ color: cor.branco }}>{`☀ Sol    ☁ Nuvem    🕧 ${n.adiarMinutos} min`}</T>
                </View>
              </>
            ) : null}
          </>
        ) : null}
      </Bloco>

      <Bloco fundo={cor.branco}>
        <T tipo="sub">{TRAVA.titulo}</T>
        <T>{TRAVA.texto}</T>
        <EscolhasDaTrava />
      </Bloco>

      <Bloco fundo={cor.branco}>
        <T tipo="sub">Movimento e vibração</T>
        <Escolha quadrado marcado={efeitos} texto="Animações na tela e vibração leve ao tocar" onPress={() => setEfeitos(!efeitos)} />
      </Bloco>
    </Tela>
  );
}

/** Um item do app: o desenho, o nome e como funciona. O toque marca, e o que dá para ajustar abre embaixo. */
function Cartao({ item, marcado, onPress, children }: { item: ItemId; marcado: boolean; onPress: () => void; children: ReactNode }) {
  const { e, eu, agora } = useLoja();
  const x = ITENS[item];
  const como = marcado ? quandoAparece(e, eu, item, agora) : undefined;
  const Q = LISTA.quando;
  const quando = como && (como === 'combinados' ? Q.combinados(config.analise.minimoTemas) : como === 'meses' ? Q.meses(mesesDaRetrospectiva()) : como === 'plano' ? Q.plano(planosDoItem(item)) : Q[como]);
  return (
    <Bloco fundo={cor.branco} style={{ padding: 0, gap: 0 }}>
      <Toque tipo="escolha" accessibilityRole="checkbox" accessibilityLabel={`${x.nome}. ${x.como} ${LISTA.quero}`} accessibilityState={{ checked: marcado }} aria-checked={marcado} onPress={onPress} style={({ pressed }) => ({ padding: 16, gap: 10, opacity: pressed ? 0.8 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icone qual={item} />
          <T tipo="sub" style={{ flex: 1 }}>{x.nome}</T>
        </View>
        <T>{x.como}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Caixa marcada={marcado} />
          <T tipo="forte">{LISTA.quero}</T>
        </View>
      </Toque>
      {marcado ? (
        <View style={{ marginHorizontal: 16, paddingTop: 12, paddingBottom: 16, gap: 10, borderTopWidth: 1, borderTopColor: cor.linha }}>
          {x.ajuste ? <T tipo="pequeno">{x.ajuste}</T> : null}
          {children}
          <T tipo="pequeno" style={{ color: cor.tinta }}><T tipo="forte" style={{ fontSize: 14, lineHeight: 20 }}>{LISTA.onde} </T>{x.onde}.{quando ? ` ${quando}` : ''}</T>
        </View>
      ) : null}
    </Bloco>
  );
}

function Passo({ sinal, rotulo, desligado, onPress }: { sinal: 'mais' | 'menos'; rotulo: string; desligado: boolean; onPress: () => void }) {
  const traco = { position: 'absolute', backgroundColor: cor.tinta, borderRadius: 1 } as const;
  return (
    <Toque accessibilityRole="button" accessibilityLabel={rotulo} accessibilityState={{ disabled: desligado }} disabled={desligado} onPress={onPress} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: cor.linha, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 14, height: 14, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ ...traco, width: 14, height: 2.4 }} />
        {sinal === 'mais' ? <View style={{ ...traco, width: 2.4, height: 14 }} /> : null}
      </View>
    </Toque>
  );
}

/** Para quem saiu antes de passar pela caixa. Some depois de configurar ou de "Agora não". */
export const faltaConfigurar = (p: Pessoa) => !p.configurou && !p.permissoes.momentos;
export function CartaoConfigurar() {
  const nav = useNavigation();
  const { p, eu, agir } = useLoja();
  if (!faltaConfigurar(p)) return null;
  return (
    <Bloco fundo={cor.solClaro}>
      <T tipo="sub">{CONFIGURAR.titulo}</T>
      <T>{CONFIGURAR.chamada}</T>
      <Botao texto="Configurar" onPress={() => nav.navigate('Configurar')} />
      <Botao jeito="texto" texto="Agora não" onPress={() => agir((x, em) => void (x.pessoas[eu].configurou = em))} />
    </Bloco>
  );
}
