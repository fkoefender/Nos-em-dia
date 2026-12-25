import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { ATIVAR, CONFIGURAR, PERMISSAO_MOMENTOS, SOL_NUVEM_LIMITE, WIDGET } from '../content/textos';
import * as A from '../core/acoes';
import { config } from '../core/config';
import { perguntaDoAviso } from '../core/momentos';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import type { MomentoRotina } from '../core/tipos';
import { agendar, pedirPermissao } from '../nativo/avisos';
import { fixarWidget, podeFixar } from '../nativo/widget';
import { Bloco, Botao, Escolha, Nuvem, Sol, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { useRascunho } from '../ui/rascunho';
import type { Rotas } from '../ui/rotas';
import { horaCurta } from '../ui/tempo';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';

const CHAVE = 'configurar';
type Curso = { porDia: number; rotina: MomentoRotina[]; tirados: string[]; pergunta: string };

/** A caixa que aparece logo depois do cadastro: sol e nuvem, notificações e efeitos numa tela só. Nada vem marcado por conta própria, menos os efeitos. */
export function Configurar() {
  const nav = useNavigation();
  const inicio = !!useRoute<RouteProp<Rotas, 'Configurar'>>().params?.inicio;
  const { e, eu, par, p, agir } = useLoja();
  const [c, setC] = useState<Curso>(() => (lerRascunho(p, CHAVE) as Curso | undefined) ?? { porDia: p.avisos.porDia, rotina: p.avisos.rotina, tirados: [], pergunta: perguntaDoAviso(p, e.pessoas[par].apelido) });
  // Os aceites não entram no rascunho: quem sai no meio marca de novo.
  const [solNuvem, setSolNuvem] = useState(p.permissoes.momentos);
  const [avisos, setAvisos] = useState(p.avisos.ligados);
  const [efeitos, setEfeitos] = useState(p.efeitos !== false);
  const [widget, setWidget] = useState(false);
  const [recado, setRecado] = useState('');
  const [guardou, setGuardou] = useState(false);
  const foiEntrar = useRef(false);
  useRascunho<Curso>(guardou ? null : c, (x) => agir((y, em) => guardarRascunho(y, eu, CHAVE, x, em)));

  const usados = c.rotina.filter((m) => !c.tirados.includes(m.id));
  const mudar = (id: string, soma: number) => setC({ ...c, rotina: c.rotina.map((m) => (m.id === id ? { ...m, hora: m.hora + soma } : m)) });
  const sair = () => (nav.canGoBack() ? nav.goBack() : nav.reset({ index: 0, routes: [{ name: 'Casa' }] }));

  const guardar = async (logada: boolean) => {
    if (avisos && !logada) {
      foiEntrar.current = true;
      return nav.navigate('Login', { volta: true });
    }
    const liberou = avisos && (await pedirPermissao().catch(() => false));
    const novo = agir((x, em) => {
      const eles = x.pessoas[eu];
      if (solNuvem && !eles.permissoes.momentos) A.mudarPermissao(x, eu, 'momentos', true, em);
      eles.avisos.pergunta = c.pergunta;
      eles.efeitos = efeitos;
      eles.configurou = em;
      A.guardarRotina(x, eu, c.porDia, usados, liberou, em);
      return x;
    });
    agendar(novo, eu).catch(() => {});
    setGuardou(true);
    if (solNuvem && widget && podeFixar) await fixarWidget().catch(() => false);
    if (avisos && !liberou) return setRecado(CONFIGURAR.celularNegou);
    sair();
  };
  // Na volta da criação da conta, a caixa termina sozinha o que a pessoa já tinha escolhido.
  const terminar = useRef(guardar);
  terminar.current = guardar;
  useFocusEffect(useCallback(() => {
    if (!foiEntrar.current) return;
    foiEntrar.current = false;
    if (p.logada) return void terminar.current(true);
    setAvisos(false);
    setRecado(CONFIGURAR.semConta);
  }, [p.logada]));

  const depois = () => {
    agir((x, em) => void (x.pessoas[eu].configurou = em));
    setGuardou(true);
    sair();
  };
  const n = config.avisos;
  return (
    <Tela
      voltar={!inicio}
      fundo={cor.ceuClaro}
      rodape={
        guardou ? <Botao texto="Continuar" onPress={sair} /> : (
          <>
            <Botao texto={avisos && !p.logada ? 'Guardar e criar minha conta' : 'Guardar'} onPress={() => void guardar(p.logada)} />
            <Botao jeito="texto" texto="Agora não" onPress={depois} />
          </>
        )
      }
    >
      <T tipo="grande">{CONFIGURAR.titulo}</T>
      <T>{CONFIGURAR.texto}</T>
      {recado ? <Bloco fundo={cor.sol}><T tipo="forte">{recado}</T></Bloco> : null}

      <Bloco fundo={cor.branco}>
        <T tipo="sub">Sol e nuvem</T>
        <T>{CONFIGURAR.solNuvem}</T>
        {([['Sol', ATIVAR.sol, <Sol key="s" />], ['Nuvem', ATIVAR.nuvem, <Nuvem key="n" />]] as const).map(([nome, texto, arte]) => (
          <View key={nome} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {arte}
            <T style={{ flex: 1 }}><T tipo="forte">{nome}: </T>{texto}</T>
          </View>
        ))}
        <T tipo="pequeno">{ATIVAR.par} {SOL_NUVEM_LIMITE}</T>
        <Escolha quadrado marcado={solNuvem} texto={PERMISSAO_MOMENTOS} onPress={() => setSolNuvem(!solNuvem)} />
        {solNuvem ? (
          <>
            <T tipo="forte" style={{ marginTop: 6 }}>Quantas vezes por dia?</T>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {Array.from({ length: n.maximoPorDia - n.minimoPorDia + 1 }, (_, i) => n.minimoPorDia + i).map((k) => (
                <View key={k} style={{ flex: 1 }}><Escolha marcado={c.porDia === k} texto={`${k}`} onPress={() => setC({ ...c, porDia: k })} /></View>
              ))}
            </View>
            <T tipo="forte" style={{ marginTop: 6 }}>Perto de que horas?</T>
            {c.rotina.map((m) => {
              const usa = !c.tirados.includes(m.id);
              return (
                <View key={m.id} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
                  <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 140 }}>
                    <Escolha quadrado marcado={usa} texto={m.nome} onPress={() => (usa && usados.length === 1 ? undefined : setC({ ...c, tirados: usa ? [...c.tirados, m.id] : c.tirados.filter((x) => x !== m.id) }))} />
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', opacity: usa ? 1 : 0.4 }}>
                    <Passo sinal="menos" rotulo={`${m.nome}, mais cedo`} desligado={!usa || m.hora <= 0} onPress={() => mudar(m.id, -0.5)} />
                    <T tipo="forte" style={{ width: 54, textAlign: 'center' }}>{horaCurta(m.hora)}</T>
                    <Passo sinal="mais" rotulo={`${m.nome}, mais tarde`} desligado={!usa || m.hora >= 23.5} onPress={() => mudar(m.id, 0.5)} />
                  </View>
                </View>
              );
            })}
            <T tipo="pequeno">{CONFIGURAR.horarios}</T>
            {podeFixar || config.previa ? <Escolha quadrado marcado={widget} texto={CONFIGURAR.widget} onPress={() => setWidget(!widget)} /> : null}
            {widget ? <T tipo="pequeno">{WIDGET.explica}{config.previa ? ' Na prévia, isso é só para ver.' : ''}</T> : null}
          </>
        ) : null}
      </Bloco>

      <Bloco fundo={cor.branco}>
        <T tipo="sub">Notificações</T>
        <T>{solNuvem ? CONFIGURAR.avisosComSol(Math.min(c.porDia, usados.length)) : CONFIGURAR.avisosSemSol}</T>
        <Escolha quadrado marcado={avisos} texto="Aceito receber notificações, com texto discreto" onPress={() => { setRecado(''); setAvisos(!avisos); }} />
        {avisos ? <T tipo="pequeno">{p.logada ? '' : `${CONFIGURAR.conta} `}{CONFIGURAR.celular}</T> : solNuvem ? <T tipo="pequeno">{CONFIGURAR.soNoApp}</T> : null}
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
        <T tipo="sub">Movimento e vibração</T>
        <Escolha quadrado marcado={efeitos} texto="Animações na tela e vibração leve ao tocar" onPress={() => setEfeitos(!efeitos)} />
      </Bloco>
    </Tela>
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
export function CartaoConfigurar() {
  const nav = useNavigation();
  const { p, eu, agir } = useLoja();
  if (p.configurou || p.permissoes.momentos) return null;
  return (
    <Bloco fundo={cor.solClaro}>
      <T tipo="sub">{CONFIGURAR.titulo}</T>
      <T>{CONFIGURAR.chamada}</T>
      <Botao texto="Configurar" onPress={() => nav.navigate('Configurar')} />
      <Botao jeito="texto" texto="Agora não" onPress={() => agir((x, em) => void (x.pessoas[eu].configurou = em))} />
    </Bloco>
  );
}
