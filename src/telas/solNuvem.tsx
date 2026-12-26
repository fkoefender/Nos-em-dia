import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useIsFocused, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { ATIVAR, PERMISSAO_MOMENTOS, SOL_E_NUVEM } from '../content/textos';
import * as A from '../core/acoes';
import { quadroDoAno } from '../core/ano';
import { escritos, type Escrito } from '../core/escritos';
import { grupo } from '../content/grupos';
import { inicioDaSemana, mapaDaSemana } from '../core/momentos';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import { DIA } from '../core/seguranca';
import { agendar } from '../nativo/avisos';
import { Bloco, Botao, Campo, Escolha, Nuvem, Sol, T, Tela } from '../ui/base';
import { Calendario, Seta } from '../ui/calendario';
import { useLoja } from '../ui/loja';
import { Entra, useMovimento } from '../ui/prazer';
import { QuandoAparecem } from '../ui/quando';
import { useRascunho } from '../ui/rascunho';
import type { ParteDoSol, Rotas } from '../ui/rotas';
import { dataCurta, diaDaSemana, diaMes, horaCurta, horaDoRelogio, mesDe } from '../ui/tempo';
import { Regras } from '../ui/regras';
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
  const pedida = useRoute<RouteProp<Rotas, 'SolNuvem'>>().params?.parte;
  const mover = useMovimento();
  const naFrente = useIsFocused();
  const aceitou = p.permissoes.momentos;
  const inicial = pedida ?? (aceitou ? 'semana' : undefined);
  const [aberta, setAberta] = useState<ParteDoSol | undefined>(inicial);
  const [giro, setGiro] = useState(aceitou && pedida !== 'escritos' ? 0 : PARTES.length);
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
    <Tela voltar ajuda titulo={SOL_E_NUVEM.titulo}>
      <View onStartShouldSetResponderCapture={() => { parar(); return false; }} style={{ gap: 14 }}>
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
            {destaque === 'escritos' ? (girando ? <T>{SOL_E_NUVEM.guardados(p.guardados.length)}</T> : <Escritos />) : !aceitou ? null : destaque === 'semana' ? <Semana /> : destaque === 'horarios' ? <QuandoAparecem /> : <QuadroDoAno />}
            {destaque === 'semana' || destaque === 'horarios' ? <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto={SOL_E_NUVEM.ajustar} onPress={() => nav.navigate('Momentos')} /> : null}
          </Entra>
        ) : null}
      </View>
    </Tela>
  );
}

function Semana() {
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
      <Regras o="solSemana" de="mapa da semana" />
      <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto={sentido ? 'Esconder' : 'O que querem dizer o sol e a nuvem?'} onPress={() => setSentido(!sentido)} />
      {sentido ? <T>Sol: {ATIVAR.sol} Nuvem: {ATIVAR.nuvem}</T> : null}
      <T tipo="sub">{SOL_E_NUVEM.calendario}</T>
      <T tipo="pequeno">{SOL_E_NUVEM.comoLer}</T>
      <MeuCalendario />
      <Regras o="solMes" de={SOL_E_NUVEM.calendario} />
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

const E = SOL_E_NUVEM.escrito;
const FUNDO = { sol: cor.solClaro, nuvem: cor.ceuClaro, empate: cor.cinza } as const;

/** Uma informação do dia, com o desenho dela na frente. */
const Etiqueta = ({ arte, texto }: { arte?: ReactNode; texto: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 14, paddingHorizontal: 10, minHeight: 28, paddingVertical: 4, backgroundColor: cor.branco, borderWidth: 1, borderColor: cor.linha }}>
    {arte}
    <T tipo="pequeno" style={{ flexShrink: 1, color: cor.tinta, fontSize: 13, lineHeight: 17 }}>{texto}</T>
  </View>
);

/** Um texto como página de diário: a folha do dia ao lado, a cor do que a pessoa mais marcou e o que ela respondeu naquele dia. */
function Pagina({ g, liga }: { g: Escrito; /** Há outro texto embaixo, no mesmo mês. */ liga: boolean }) {
  const { p, eu, agora, agir } = useLoja();
  const d = new Date(g.em);
  // Só o dia de hoje pode ser marcado daqui: o app não pede para adivinhar um dia que já passou.
  const falta = p.diaNoEscrito && !g.dia.valor && d.toDateString() === new Date(agora).toDateString();
  const marcar = (v: 'sol' | 'nuvem') => {
    const novo = agir((x, em) => { A.marcarMomento(x, eu, v, 'app', em); A.atualizarAgenda(x, eu, em); return x; });
    agendar(novo, eu).catch(() => {});
  };
  const { valor, sol, nuvem, temas } = g.dia;
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ width: 46, alignItems: 'center' }}>
        <View accessible accessibilityLabel={diaDaSemana(g.em)} style={{ width: 46, borderRadius: 12, overflow: 'hidden', borderWidth: 1.5, borderColor: cor.tinta, backgroundColor: cor.branco, alignItems: 'center' }}>
          <View style={{ alignSelf: 'stretch', alignItems: 'center', backgroundColor: cor.tinta }}><T tipo="pequeno" style={{ color: cor.branco, fontSize: 12, lineHeight: 18 }}>{diaDaSemana(g.em).slice(0, 3)}</T></View>
          <T tipo="titulo" style={{ fontSize: 22, lineHeight: 32 }}>{d.getDate()}</T>
        </View>
        {liga ? <View style={{ flex: 1, width: 2, marginTop: 6, marginBottom: -8, backgroundColor: cor.linha }} /> : null}
      </View>
      <View style={{ flex: 1, borderRadius: 20, paddingLeft: 16, paddingRight: 8, paddingTop: 14, paddingBottom: 8, gap: 10, backgroundColor: valor ? FUNDO[valor] : cor.cinza }}>
        <T style={{ fontSize: 18, lineHeight: 26, paddingRight: 8 }}>{g.texto}</T>
        {falta ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 8 }}>
            <T tipo="pequeno" style={{ flex: 1 }}>{E.marcar}</T>
            {(['sol', 'nuvem'] as const).map((v) => (
              <Toque key={v} accessibilityRole="button" accessibilityLabel={`${E.marcar} ${v === 'sol' ? 'Sol' : 'Nuvem'}`} onPress={() => marcar(v)} style={({ pressed }) => ({ width: 48, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: v === 'sol' ? cor.solClaro : cor.ceuClaro, opacity: pressed ? 0.6 : 1 })}>
                {v === 'sol' ? <Sol t={26} /> : <Nuvem t={26} />}
              </Toque>
            ))}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingRight: 8 }}>
          {sol ? <Etiqueta arte={<Sol t={16} />} texto={E.marcas(sol)} /> : null}
          {nuvem ? <Etiqueta arte={<Nuvem t={16} />} texto={E.marcas(nuvem)} /> : null}
          {/* Depois que a hora das marcas sai do app, fica só o resultado do dia. */}
          {!sol && !nuvem && valor ? <Etiqueta arte={valor === 'nuvem' ? <Nuvem t={16} /> : <Sol t={16} />} texto={E.dia[valor]} /> : null}
          {temas.length ? <Etiqueta texto={E.respondeu(temas)} /> : null}
          {g.de === undefined ? null : <Etiqueta texto={g.de === 'bom' ? E.bom : E.conversa(grupo(g.de).opcional ? undefined : grupo(g.de).nome)} />}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <T tipo="pequeno">{horaCurta(d.getHours() + d.getMinutes() / 60)}</T>
          <Apagar icone tipo="guardado" id={g.id} nome={g.texto} />
        </View>
      </View>
    </View>
  );
}

/** Os textos por mês, do mais novo ao mais antigo. O filtro só aparece quando há dias dos dois tipos. */
function Diario({ lista }: { lista: Escrito[] }) {
  const [filtro, setFiltro] = useState<'todos' | 'sol' | 'nuvem'>('todos');
  const [tudo, setTudo] = useState(false);
  const de = (f: typeof filtro) => (f === 'todos' ? lista : lista.filter((g) => g.dia.valor === f));
  const vale = de('sol').length && de('nuvem').length ? filtro : 'todos';
  const mostra = de(vale);
  const vistos = mostra.slice(0, tudo ? undefined : 5);
  const mes = (g: Escrito) => `${new Date(g.em).getFullYear()}-${new Date(g.em).getMonth()}`;
  return (
    <>
      {lista.some((g) => g.dia.valor || g.dia.temas.length) ? <T tipo="pequeno">{E.como}</T> : null}
      {de('sol').length && de('nuvem').length ? (
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(['todos', 'sol', 'nuvem'] as const).map((f) => (
            <Toque key={f} sigiloso accessibilityRole="radio" aria-checked={vale === f} accessibilityLabel={`${E.filtro[f]}, ${de(f).length}`} onPress={() => { setFiltro(f); setTudo(false); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, borderColor: vale === f ? cor.tinta : cor.linha, backgroundColor: vale === f ? cor.solClaro : cor.branco }}>
              {f === 'sol' ? <Sol t={18} /> : f === 'nuvem' ? <Nuvem t={18} /> : null}
              <T tipo="forte" style={{ fontSize: 14, lineHeight: 18 }}>{f === 'todos' ? E.filtro.todos : ''} {de(f).length}</T>
            </Toque>
          ))}
        </View>
      ) : null}
      {vistos.map((g, i) => (
        <View key={g.id} style={{ gap: 12 }}>
          {!i || mes(vistos[i - 1]) !== mes(g) ? <T tipo="sub" style={{ marginTop: i ? 10 : 0 }}>{E.mes(mesDe(g.em), new Date(g.em).getFullYear(), mostra.filter((x) => mes(x) === mes(g)).length)}</T> : null}
          <Pagina g={g} liga={!!vistos[i + 1] && mes(vistos[i + 1]) === mes(g)} />
        </View>
      ))}
      {mostra.length > 5 && !tudo ? <Botao jeito="texto" texto={`Ver os ${mostra.length}`} onPress={() => setTudo(true)} /> : null}
    </>
  );
}

/** O que a pessoa escreve para si e os trechos que guardou das conversas, no mesmo lugar. */
function Escritos() {
  const nav = useNavigation();
  const { eu, p, agora, agir } = useLoja();
  const [texto, setTexto] = useState(() => lerRascunho<string>(p, 'escrito') ?? '');
  useRascunho<string>(texto.trim() ? texto : null, (v) => agir((x, em) => guardarRascunho(x, eu, 'escrito', v, em)));
  const lista = escritos(p, agora);
  const [aceita, setAceita] = useState(false);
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
      {lista.length && p.permissoes.momentos && !p.diaNoEscrito ? (
        <Bloco>
          <T>{E.aceitar}</T>
          <Escolha quadrado marcado={aceita} texto={PERMISSAO_MOMENTOS} onPress={() => setAceita(!aceita)} />
          <Botao texto="Aceitar e ver" desligado={!aceita} onPress={() => agir((x, em) => A.mudarPermissao(x, eu, 'momentos', true, em))} />
        </Bloco>
      ) : null}
      {lista.length ? <Diario lista={lista} /> : <T>{SOL_E_NUVEM.nenhumEscrito}</T>}
    </>
  );
}
