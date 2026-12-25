import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { View } from 'react-native';
import { useIsFocused, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { ATIVAR, SOL_E_NUVEM } from '../content/textos';
import * as A from '../core/acoes';
import { quadroDoAno } from '../core/ano';
import { inicioDaSemana, mapaDaSemana } from '../core/momentos';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import { DIA } from '../core/seguranca';
import { Bloco, Botao, Campo, Nuvem, Sol, T, Tela } from '../ui/base';
import { Calendario, Seta } from '../ui/calendario';
import { useLevar } from '../ui/levar';
import { useLoja } from '../ui/loja';
import { Entra, useMovimento } from '../ui/prazer';
import { QuandoAparecem } from '../ui/quando';
import { useRascunho } from '../ui/rascunho';
import type { ParteDoSol, Rotas } from '../ui/rotas';
import { dataCurta, diaDaSemana, diaMes, horaDoRelogio } from '../ui/tempo';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';
import { QuadroDoAno } from './ano';
import { Apagar } from '../ui/apagar';

const PARTES: ParteDoSol[] = ['semana', 'horarios', 'ano', 'escritos'];

const ICONE: Record<ParteDoSol, ReactNode> = {
  semana: <Sol t={30} />,
  horarios: (
    <Svg width={30} height={30} viewBox="0 0 30 30">
      <Circle cx={15} cy={15} r={11} fill={cor.branco} stroke={cor.tinta} strokeWidth={2.4} />
      <Path d="M15 8.5V15l4.5 3" stroke={cor.tinta} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  ),
  ano: (
    <Svg width={30} height={30} viewBox="0 0 30 30">
      {[0, 1, 2].flatMap((l) => [0, 1, 2].map((c) => <Rect key={`${l}${c}`} x={3 + c * 8.5} y={3 + l * 8.5} width={7} height={7} rx={2} fill={(l + c) % 3 === 1 ? cor.ceu : cor.sol} />))}
    </Svg>
  ),
  escritos: (
    <Svg width={30} height={30} viewBox="0 0 30 30">
      <Path d="M5 25l1.5-6L20 5.5a2.5 2.5 0 0 1 3.5 0l1 1a2.5 2.5 0 0 1 0 3.5L11 23.5z" fill={cor.coral} stroke={cor.tinta} strokeWidth={2.2} strokeLinejoin="round" />
    </Svg>
  ),
};

/** Quanto tempo cada opção fica aberta no giro. */
const PASSO_DO_GIRO = 2000;

/**
 * Tudo de sol, nuvem e escritos mora aqui. Quem abre a página vê um giro, uma vez, pelas quatro opções, porque um menu assim pode passar sem toque.
 * Qualquer toque para o giro.
 */
export function SolNuvem() {
  const nav = useNavigation();
  const { p } = useLoja();
  const { parte: pedida, calendario } = useRoute<RouteProp<Rotas, 'SolNuvem'>>().params ?? {};
  const { rolagem, topo, alvo, ir } = useLevar();
  useEffect(() => {
    if (!calendario) return;
    // A página termina de entrar antes de descer.
    const t = setTimeout(ir, 450);
    return () => clearTimeout(t);
  }, [calendario]);
  const mover = useMovimento();
  const naFrente = useIsFocused();
  const aceitou = p.permissoes.momentos;
  const inicial = pedida ?? (aceitou ? 'semana' : undefined);
  const [aberta, setAberta] = useState<ParteDoSol | undefined>(inicial);
  const [giro, setGiro] = useState(aceitou && pedida !== 'escritos' && !calendario ? 0 : PARTES.length);
  const girando = mover && giro < PARTES.length;
  const parou = useRef(0);
  useEffect(() => {
    if (!girando) return;
    if (!naFrente) return setGiro(PARTES.length);
    const t = setTimeout(() => setGiro(giro + 1), PASSO_DO_GIRO);
    return () => clearTimeout(t);
  }, [girando, giro, naFrente]);
  const parar = () => {
    if (!girando) return;
    parou.current = Date.now();
    setAberta(PARTES[giro]);
    setGiro(PARTES.length);
  };
  // O toque que para o giro também abre a opção tocada, mesmo que ela já estivesse em destaque.
  const tocar = (x: ParteDoSol) => setAberta(aberta === x && Date.now() - parou.current > 600 ? undefined : x);
  const destaque = girando ? PARTES[giro] : aberta;
  const partes = aceitou ? PARTES : (['escritos'] as const);
  const cartao = (x: ParteDoSol) => {
    const [nome, sobre] = SOL_E_NUVEM.partes[x];
    const esta = destaque === x;
    return (
      <Toque key={x} accessibilityRole="button" accessibilityLabel={`${nome}. ${sobre}`} aria-expanded={esta} onPress={() => tocar(x)} style={({ pressed }) => ({ flex: 1, borderRadius: 16, padding: 12, gap: 6, borderWidth: 2, borderColor: esta ? cor.tinta : 'transparent', backgroundColor: esta ? cor.solClaro : cor.branco, opacity: pressed ? 0.7 : 1 })}>
        {ICONE[x]}
        <T tipo="forte" style={{ fontSize: 15, lineHeight: 19 }}>{nome}</T>
        <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 16 }}>{sobre}</T>
      </Toque>
    );
  };
  return (
    <Tela voltar ajuda titulo={SOL_E_NUVEM.titulo} rolagem={rolagem}>
      <View ref={topo} onStartShouldSetResponderCapture={() => { parar(); return false; }} style={{ gap: 14 }}>
        <Bloco fundo={cor.ceuClaro}>
          <T>{aceitou ? SOL_E_NUVEM.sobre : SOL_E_NUVEM.soEscritos}</T>
          {[partes.slice(0, 2), partes.slice(2)].map((l) => (l.length ? <View key={l[0]} style={{ flexDirection: 'row', gap: 10 }}>{l.map(cartao)}</View> : null))}
          {aceitou ? null : (
            <>
              <T>{SOL_E_NUVEM.convite}</T>
              <Botao jeito="contorno" texto="Saber mais" leitura="Saber mais sobre sol e nuvem" onPress={() => nav.navigate('Ativar')} />
            </>
          )}
        </Bloco>
        {destaque ? (
          <Entra key={destaque} style={{ gap: 14 }}>
            {destaque === 'escritos' ? (girando ? <T>{SOL_E_NUVEM.guardados(p.guardados.length)}</T> : <Escritos />) : !aceitou ? null : destaque === 'semana' ? <Semana alvo={alvo} /> : destaque === 'horarios' ? <QuandoAparecem /> : <QuadroDoAno />}
            {destaque === 'semana' || destaque === 'horarios' ? <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto={SOL_E_NUVEM.ajustar} onPress={() => nav.navigate('Momentos')} /> : null}
          </Entra>
        ) : null}
      </View>
    </Tela>
  );
}

function Semana({ alvo }: { /** Onde o calendário do mês começa. */ alvo: RefObject<ComponentRef<typeof View> | null> }) {
  const { p, agora } = useLoja();
  // O sentido só aparece se a pessoa pedir: alguém pode estar olhando a tela.
  const [sentido, setSentido] = useState(false);
  const [atras, setAtras] = useState(0);
  const em = agora - atras * 7 * DIA;
  const mapa = mapaDaSemana(p.momentos, p.avisos.rotina, em);
  const temAntes = !!p.momentos.length && Math.min(...p.momentos.map((m) => m.em)) < inicioDaSemana(em);
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <T tipo="sub" style={{ flex: 1 }}>{atras ? `Semana de ${diaMes(inicioDaSemana(em))}` : 'Esta semana'}</T>
        <Seta lado="antes" desligada={!temAntes} onPress={() => setAtras(atras + 1)} />
        <Seta lado="depois" desligada={!atras} onPress={() => setAtras(atras - 1)} />
      </View>
      <View accessibilityLabel="Mapa da semana" style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row' }}>
          <View style={{ width: 88 }} />
          {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => <T key={i} tipo="pequeno" style={{ flex: 1, textAlign: 'center' }}>{d}</T>)}
        </View>
        {mapa.map((l) => (
          <View key={l.momento.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <T tipo="pequeno" style={{ width: 88 }}>{l.momento.nome}</T>
            {l.dias.map((v, i) => !v && inicioDaSemana(em) + i * DIA + l.momento.hora * 3_600_000 > agora ? (
              // O que ainda não chegou fica em branco: o ponto é só das perguntas desativadas.
              <View key={i} style={{ flex: 1, height: 44 }} />
            ) : (
              <View key={i} accessibilityLabel={v ? { sol: 'Sol', nuvem: 'Nuvem', pulou: 'Pulou', sem_resposta: 'Sem resposta' }[v] : 'Perguntas desativadas'} style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                {v === 'sol' ? <Sol t={34} /> : v === 'nuvem' ? <Nuvem t={34} /> : <View style={{ width: v ? 14 : 5, height: v ? 14 : 5, borderRadius: 7, borderWidth: v ? 2 : 0, borderColor: cor.texto2, backgroundColor: v ? 'transparent' : cor.linha }} />}
              </View>
            ))}
          </View>
        ))}
      </View>
      <T tipo="pequeno">{SOL_E_NUVEM.legenda}</T>
      <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto={sentido ? 'Esconder' : 'O que querem dizer o sol e a nuvem?'} onPress={() => setSentido(!sentido)} />
      {sentido ? <T>Sol: {ATIVAR.sol} Nuvem: {ATIVAR.nuvem}</T> : null}
      <View ref={alvo} collapsable={false}><T tipo="sub">{SOL_E_NUVEM.calendario}</T></View>
      <T tipo="pequeno">{SOL_E_NUVEM.comoLer}</T>
      <MeuCalendario />
    </>
  );
}

/** O mês com o sol ou a nuvem de cada dia e a parte dele nas marcas. Depois que a hora é apagada, fica só o desenho. */
function MeuCalendario() {
  const { p, agora } = useLoja();
  const dias = new Map(quadroDoAno(p, agora).filter((d) => d.valor).map((d) => [d.em, d]));
  const conta = (em: number) => {
    const d = dias.get(em)!;
    const [sol, total] = [d.marcas.filter((m) => m.valor === 'sol').length, d.marcas.length];
    const parteSol = total ? Math.round((sol / total) * 100) : undefined;
    return { ...d, total, parte: parteSol === undefined ? undefined : d.valor === 'nuvem' ? 100 - parteSol : parteSol };
  };
  return (
    <Calendario
      agora={agora}
      desde={Math.min(agora, ...dias.keys())}
      dia={(em) => {
        if (!dias.has(em)) return null;
        const { valor, parte } = conta(em);
        const nome = valor === 'empate' ? 'sol e nuvem, na mesma quantidade' : valor!;
        return {
          leitura: parte === undefined || valor === 'empate' ? nome : `${nome}, ${parte}%`,
          arte: valor === 'empate' ? <View style={{ flexDirection: 'row' }}><Sol t={17} /><Nuvem t={17} /></View> : valor === 'sol' ? <Sol t={24} /> : <Nuvem t={24} />,
          texto: parte === undefined ? undefined : `${parte}%`,
          fundo: valor === 'sol' ? cor.solClaro : valor === 'nuvem' ? cor.ceuClaro : cor.cinza,
        };
      }}
      aberto={(em) => {
        const { marcas, total } = conta(em);
        const horas = marcas.map((m) => ({ ...m, hora: horaDoRelogio(m.em) }));
        return (
          <Bloco fundo={cor.cinza}>
            <T tipo="forte">{diaDaSemana(em)}{total ? `: ${total} ${total === 1 ? 'marca' : 'marcas'}` : ''}</T>
            {total ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
                {horas.map((m) => (
                  <View key={m.em} accessible accessibilityLabel={`${m.valor === 'sol' ? 'Sol' : 'Nuvem'}, às ${m.hora}`} style={{ alignItems: 'center', gap: 2 }}>
                    {m.valor === 'sol' ? <Sol t={30} /> : <Nuvem t={30} />}
                    <T tipo="pequeno">{m.hora}</T>
                  </View>
                ))}
              </View>
            ) : <T>{SOL_E_NUVEM.semHora}</T>}
          </Bloco>
        );
      }}
    />
  );
}

/** O que a pessoa escreve para si e os trechos que guardou das conversas, no mesmo lugar. */
function Escritos() {
  const nav = useNavigation();
  const { eu, p, agir } = useLoja();
  const [texto, setTexto] = useState(() => lerRascunho<string>(p, 'escrito') ?? '');
  const [tudo, setTudo] = useState(false);
  useRascunho<string>(texto.trim() ? texto : null, (v) => agir((x, em) => guardarRascunho(x, eu, 'escrito', v, em)));
  const lista = [...p.guardados].sort((a, b) => b.em - a.em);
  return (
    <>
      <Campo rotulo="Escrever só para mim" valor={texto} mudar={setTexto} dica="O que aconteceu entre vocês hoje?" linhas={3} />
      <Botao jeito="contorno" texto="Guardar" leitura="Guardar o que escrevi" desligado={!texto.trim()} onPress={() => {
        const s = agir((x, em) => {
          const lido = A.conferirTexto(x, eu, texto);
          x.pessoas[eu].guardados.push({ id: String(em), texto: A.limparTexto(x, eu, texto), em });
          return lido;
        });
        setTexto('');
        if (s.vida || s.violencia) nav.navigate('Contatos');
      }} />
      {lista.length ? null : <T>{SOL_E_NUVEM.nenhumEscrito}</T>}
      {lista.slice(0, tudo ? undefined : 3).map((g) => (
        <Bloco key={g.id}>
          <T>“{g.texto}”</T>
          <T tipo="pequeno">{dataCurta(g.em)}</T>
          <Apagar tipo="guardado" id={g.id} nome={g.texto} />
        </Bloco>
      ))}
      {lista.length > 3 && !tudo ? <Botao jeito="texto" texto={`Ver os ${lista.length}`} onPress={() => setTudo(true)} /> : null}
    </>
  );
}
