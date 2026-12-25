import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { ATIVAR, SOL_E_NUVEM } from '../content/textos';
import * as A from '../core/acoes';
import { inicioDaSemana, mapaDaSemana } from '../core/momentos';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import { semanasDeMomentos } from '../core/relatorio';
import { DIA } from '../core/seguranca';
import { Bloco, Botao, Campo, Nuvem, Sol, T } from '../ui/base';
import { useLoja } from '../ui/loja';
import { QuandoAparecem } from '../ui/quando';
import { useRascunho } from '../ui/rascunho';
import type { ParteDoSol } from '../ui/rotas';
import { dataCurta, diaMes } from '../ui/tempo';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';
import { QuadroDoAno } from './ano';
import { Apagar } from '../ui/apagar';
import { Seta } from './historia';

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

/** Tudo de sol, nuvem e escritos mora aqui, no Retrato, em Só meu. Começa fechado, e uma parte aparece por vez. */
export function SolENuvem({ inicial }: { inicial?: ParteDoSol }) {
  const nav = useNavigation();
  const { p } = useLoja();
  const aceitou = p.permissoes.momentos;
  const [aberta, setAberta] = useState<ParteDoSol | undefined>(inicial);
  const partes = aceitou ? PARTES : (['escritos'] as const);
  const cartao = (x: ParteDoSol) => {
    const [nome, sobre] = SOL_E_NUVEM.partes[x];
    const esta = aberta === x;
    return (
      <Toque key={x} accessibilityRole="button" accessibilityLabel={`${nome}. ${sobre}`} accessibilityState={{ expanded: esta }} onPress={() => setAberta(esta ? undefined : x)} style={({ pressed }) => ({ flex: 1, borderRadius: 16, padding: 12, gap: 6, borderWidth: 2, borderColor: esta ? cor.tinta : 'transparent', backgroundColor: cor.branco, opacity: pressed ? 0.7 : 1 })}>
        {ICONE[x]}
        <T tipo="forte" style={{ fontSize: 15, lineHeight: 19 }}>{nome}</T>
        <T tipo="pequeno" style={{ fontSize: 13, lineHeight: 16 }}>{sobre}</T>
      </Toque>
    );
  };
  return (
    <View style={{ gap: 14 }}>
      <Bloco fundo={cor.ceuClaro}>
        <T tipo="titulo">{SOL_E_NUVEM.titulo}</T>
        <T>{aceitou ? SOL_E_NUVEM.sobre : SOL_E_NUVEM.soEscritos}</T>
        {[partes.slice(0, 2), partes.slice(2)].map((l) => (l.length ? <View key={l[0]} style={{ flexDirection: 'row', gap: 10 }}>{l.map(cartao)}</View> : null))}
        {aceitou ? null : (
          <>
            <T>{SOL_E_NUVEM.convite}</T>
            <Botao jeito="contorno" texto="Saber mais" leitura="Saber mais sobre sol e nuvem" onPress={() => nav.navigate('Ativar')} />
          </>
        )}
      </Bloco>
      {aberta === 'escritos' ? <Escritos /> : !aceitou || !aberta ? null : aberta === 'semana' ? <Semana /> : aberta === 'horarios' ? <QuandoAparecem /> : <QuadroDoAno />}
      {aberta ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 16 }}>
          {aberta === 'semana' || aberta === 'horarios' ? <Botao jeito="texto" style={{ paddingHorizontal: 0 }} texto={SOL_E_NUVEM.ajustar} onPress={() => nav.navigate('Momentos')} /> : null}
          {/* Quem vê muita nuvem, ou escreve sobre algo difícil, encontra a Ajuda ali mesmo. */}
          <Botao jeito="texto" sigiloso style={{ paddingHorizontal: 0 }} texto="Ajuda" onPress={() => nav.navigate('Contatos')} />
        </View>
      ) : null}
    </View>
  );
}

function Semana() {
  const { p, agora } = useLoja();
  // O sentido só aparece se a pessoa pedir: alguém pode estar olhando a tela.
  const [sentido, setSentido] = useState(false);
  const [atras, setAtras] = useState(0);
  const [todas, setTodas] = useState(false);
  const em = agora - atras * 7 * DIA;
  const mapa = mapaDaSemana(p.momentos, p.avisos.rotina, em);
  const semanas = semanasDeMomentos(p);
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
            {l.dias.map((v, i) => (
              <View key={i} accessibilityLabel={v ? { sol: 'Sol', nuvem: 'Nuvem', pulou: 'Pulou', sem_resposta: 'Sem resposta' }[v] : 'Sem pergunta'} style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                {v === 'sol' ? <Sol t={34} /> : v === 'nuvem' ? <Nuvem t={34} /> : <View style={{ width: v ? 14 : 5, height: v ? 14 : 5, borderRadius: 7, borderWidth: v ? 2 : 0, borderColor: cor.texto2, backgroundColor: v ? 'transparent' : cor.linha }} />}
              </View>
            ))}
          </View>
        ))}
      </View>
      <T tipo="pequeno">{SOL_E_NUVEM.legenda}</T>
      <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto={sentido ? 'Esconder' : 'O que querem dizer o sol e a nuvem?'} onPress={() => setSentido(!sentido)} />
      {sentido ? <T>Sol: {ATIVAR.sol} Nuvem: {ATIVAR.nuvem}</T> : null}
      {semanas.length ? <T tipo="sub">{SOL_E_NUVEM.porSemana}</T> : null}
      {semanas.slice(0, todas ? 8 : 4).map((x) => <SemanaDeMarcas key={x.de} de={x.de} sol={x.sol} nuvem={x.nuvem} />)}
      {semanas.length > 4 && !todas ? <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto={`Ver as ${Math.min(8, semanas.length)} últimas`} onPress={() => setTodas(true)} /> : null}
    </>
  );
}

/** A parte de cada um nas marcas da semana. O número de marcas vai junto, porque 100% de 2 não é o mesmo que 100% de 20. */
function SemanaDeMarcas({ de, sol, nuvem }: { de: number; sol: number; nuvem: number }) {
  const n = sol + nuvem;
  const parteSol = Math.round((sol / n) * 100);
  const partes = [{ nome: 'sol', arte: <Sol t={26} />, v: parteSol }, { nome: 'nuvem', arte: <Nuvem t={26} />, v: 100 - parteSol }];
  return (
    <View accessible accessibilityLabel={`Semana de ${dataCurta(de)}: ${partes.map((x) => `${x.v}% ${x.nome}`).join(', ')}, em ${n} ${n === 1 ? 'marca' : 'marcas'}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1 }}>
        <T>Semana de {diaMes(de)}</T>
        <T tipo="pequeno">{n} {n === 1 ? 'marca' : 'marcas'}</T>
      </View>
      {partes.map((x) => (
        <View key={x.nome} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {x.arte}
          <T tipo="forte" style={{ width: 48 }}>{x.v}%</T>
        </View>
      ))}
    </View>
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
