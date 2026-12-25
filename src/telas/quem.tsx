import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ESCOLHER, FECHADO } from '../content/gratis';
import { QUEM, RODADAS } from '../content/quem';
import { limitesJuntos, planoDoCasal, planos } from '../core/assinatura';
import { suspenso } from '../core/casal';
import { abertos, abrirJunto, cartasDe, iguais, juntoDa, prontos, rodadaAtual, rodadaFechada, textoDo } from '../core/juntos';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import type { Estado, Junto, Quem } from '../core/tipos';
import { outra } from '../core/tipos';
import { Bloco, Botao, T, Tela } from '../ui/base';
import { Cadeado, Rasura } from '../ui/fechado';
import { useLoja } from '../ui/loja';
import { Entra } from '../ui/prazer';
import { useRascunho } from '../ui/rascunho';
import { Confete } from '../ui/recompensa';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';
import { Fora } from './juntos';

const doJogo = (e: Estado, q: Quem) => prontos(e, q).filter((x) => x.tipo === 'jogo');

/** O que dizer na lista de "Um tempo para vocês". */
export function resumoDoJogo(e: Estado, q: Quem, agora: number): string {
  if (doJogo(e, q).length) return QUEM.prontas;
  const x = juntoDa(e, 'jogo', rodadaAtual(e));
  if (rodadaFechada(e, x, agora)) return QUEM.acabaram;
  if (x.partes[q]) return QUEM.guardada;
  return x.partes[outra(q)] ? QUEM.jaJogou(e.pessoas[outra(q)].apelido) : QUEM.noInicio(x.vez, textoDo(x));
}

/** As opções são sempre as mesmas, na mesma ordem e cor nos dois celulares: 0 é A, 1 é B e 2 são os dois. */
const FUNDOS = [cor.sol, cor.ceu, cor.branco];
const useNomes = () => {
  const { e } = useLoja();
  return [e.pessoas.A.apelido, e.pessoas.B.apelido, QUEM.osDois];
};

/** Um jogo leve para os dois. Cada um joga no próprio celular, e nada aparece antes de os dois terminarem. */
export function QuemDeNos() {
  const nav = useNavigation();
  const { e, eu, par, p, agora, agir, fazer } = useLoja();
  const [vendo, setVendo] = useState<string | null>(null);
  const [jogando, setJogando] = useState(false);
  const atras = useRef<(() => void) | null>(null);
  if (!e.casal.ativo || suspenso(e)) return <Fora titulo={QUEM.nome} />;
  const pronta = doJogo(e, eu)[0];
  const jaAbertas = abertos(e, eu, 'jogo');
  const vista = jaAbertas.find((x) => x.id === vendo);
  const atual = juntoDa(e, 'jogo', rodadaAtual(e));
  const semMais = rodadaFechada(e, atual, agora);
  const nome = e.pessoas[par].apelido || 'seu par';
  const comecou = (lerRascunho<number[]>(p, `jogo-${atual.id}`) ?? []).length > 0;
  const antigas = jaAbertas.filter((x) => x !== vista);
  const somadas = jaAbertas.reduce((n, x) => n + cartasDe(x).length, 0);
  const jogar = () => { setVendo(null); setJogando(true); };

  if (jogando && !atual.partes[eu] && !semMais) {
    return (
      <Tela voltar={() => (atras.current ? atras.current() : setJogando(false))} ajuda titulo={QUEM.nome}>
        <Rodada key={atual.id} x={atual} atras={atras} pronto={(cartas) => { fazer('guardarJunto', { tipo: 'jogo', vez: atual.vez, cartas }); setJogando(false); }} />
      </Tela>
    );
  }
  return (
    <Tela voltar={() => nav.goBack()} ajuda titulo={QUEM.nome}>
      {vista ? <Resultado x={vista} festa /> : null}
      {pronta && !vista ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="pequeno">{QUEM.rodada(pronta.vez, textoDo(pronta))}</T>
          <T tipo="titulo">{QUEM.prontas}</T>
          <Botao texto={QUEM.abrir} onPress={() => { agir((y) => abrirJunto(y, eu, pronta.id)); setVendo(pronta.id); }} />
        </Bloco>
      ) : atual.partes[eu] ? (
        <Bloco fundo={cor.ceuClaro}>
          <T tipo="pequeno">{QUEM.rodada(atual.vez, textoDo(atual))}</T>
          <T tipo="sub">{QUEM.espera(nome)}</T>
          <Botao jeito="texto" style={s.solto} texto={QUEM.refazer} onPress={() => { fazer('apagarDoCasal', { tipo: 'junto', id: atual.id }); jogar(); }} />
        </Bloco>
      ) : semMais ? (
        vista ? null : <Bloco fundo={cor.ceuClaro}><T tipo="titulo">{QUEM.acabaram}</T></Bloco>
      ) : (
        <Bloco fundo={cor.ceuClaro}>
          <T tipo="pequeno">{QUEM.rodada(atual.vez, textoDo(atual))}</T>
          {vista ? null : <T tipo="titulo">{QUEM.pergunta}</T>}
          {atual.partes[par] ? <T tipo="forte">{QUEM.jaJogou(nome)}</T> : null}
          <Botao texto={comecou ? QUEM.continuar : vista ? QUEM.proxima : QUEM.jogar} onPress={jogar} />
        </Bloco>
      )}
      {vista ? null : <><T>{QUEM.como}</T><T tipo="pequeno">{QUEM.naoConta}</T></>}
      {antigas.length ? (
        <>
          <T tipo="sub" style={{ marginTop: 16 }}>{QUEM.anteriores}</T>
          {jaAbertas.length > 1 ? <T>{QUEM.total(jaAbertas.reduce((n, x) => n + iguais(x), 0), somadas)}</T> : null}
          {antigas.map((x) => <Botao key={x.id} jeito="contorno" texto={`${textoDo(x)}: ${iguais(x)} de ${cartasDe(x).length} iguais`} onPress={() => setVendo(x.id)} />)}
        </>
      ) : null}
      <RodadasFechadas />
    </Tela>
  );
}

/** As rodadas que o plano ainda não abre, riscadas como os temas do grátis. O toque leva aos preços. */
function RodadasFechadas() {
  const nav = useNavigation();
  const { e, agora } = useLoja();
  const jogadas = new Set(e.casal.juntos.filter((x) => x.tipo === 'jogo').map((x) => x.tema));
  const { jogo } = limitesJuntos(e, agora);
  const plano = planos().find((x) => x.id === planoDoCasal(e, agora)?.plano);
  const fechadas = RODADAS.map((r, tema) => ({ nome: r.nome, tema })).filter((r) => r.tema >= jogo && !jogadas.has(r.tema));
  if (!fechadas.length) return null;
  const total = RODADAS.length;
  return (
    <>
      <T tipo="sub" style={{ marginTop: 16 }}>{plano ? QUEM.outroPlano : ESCOLHER.fechados}</T>
      <T>{QUEM.mais(total - fechadas.length, total)}{plano ? ` ${QUEM.ritmo(plano.jogoPorMes)}` : ''}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {/* As próximas a abrir. A lista inteira passaria de quarenta nomes. */}
        {fechadas.slice(0, 6).map((r) => (
          <Toque key={r.tema} tipo="link" accessibilityRole="button" accessibilityLabel={`${r.nome}. Rodada fechada`} onPress={() => nav.navigate('Planos')} style={({ pressed }) => [s.fechada, pressed && { opacity: 0.8 }]}>
            <Rasura />
            <T tipo="forte" style={{ color: cor.texto2 }}>{r.nome}</T>
            <Cadeado />
          </Toque>
        ))}
      </View>
      {fechadas.length > 6 ? <T tipo="pequeno">{QUEM.maisUmas(fechadas.length - 6)}</T> : null}
      <T>{QUEM.planos(planos())}</T>
      <Botao jeito="contorno" texto={FECHADO.botao} onPress={() => nav.navigate('Planos')} />
    </>
  );
}

/** Uma carta por vez: o toque já marca e passa para a próxima. A seta volta uma carta. */
function Rodada({ x, atras, pronto }: { x: Junto; atras: { current: (() => void) | null }; pronto: (cartas: number[]) => void }) {
  const { eu, p, agir } = useLoja();
  const nomes = useNomes();
  const chave = `jogo-${x.id}`;
  const cartas = cartasDe(x);
  const [marcas, setMarcas] = useState<number[]>(() => lerRascunho<number[]>(p, chave) ?? []);
  const i = Math.min(marcas.length, cartas.length - 1);
  const limpar = useRascunho<number[]>(marcas.length && marcas.length < cartas.length ? marcas : null, (v) => agir((y, em) => guardarRascunho(y, eu, chave, v, em)));
  const voltar = () => setMarcas(marcas.slice(0, -1));
  atras.current = marcas.length ? voltar : null;
  const marcar = (n: number) => {
    const novas = [...marcas, n];
    setMarcas(novas);
    if (novas.length < cartas.length) return;
    atras.current = null;
    limpar();
    pronto(novas);
  };
  return (
    <>
      <T tipo="pequeno">{QUEM.rodada(x.vez, textoDo(x))}</T>
      <View style={s.pontos} accessibilityLabel={QUEM.carta(i + 1, cartas.length)}>
        {cartas.map((c, k) => <View key={c} style={[s.ponto, { backgroundColor: k < marcas.length ? cor.coral : k === i ? cor.tinta : cor.linha }]} />)}
      </View>
      <Entra key={i} de="lado">
        <View style={s.carta}>
          <T tipo="sub" style={{ textAlign: 'center' }}>{QUEM.pergunta}</T>
          <T tipo="grande" style={{ textAlign: 'center' }}>{cartas[i]}</T>
        </View>
      </Entra>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[0, 1].map((n) => <Opcao key={n} n={n} texto={nomes[n]} onPress={() => marcar(n)} />)}
      </View>
      <Opcao n={2} texto={nomes[2]} onPress={() => marcar(2)} />
      {marcas.length ? <Botao jeito="texto" texto={QUEM.anterior} onPress={voltar} /> : null}
    </>
  );
}

function Opcao({ n, texto, onPress }: { n: number; texto: string; onPress: () => void }) {
  return (
    <Toque tipo="escolha" accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.opcao, n < 2 && { flex: 1 }, { backgroundColor: FUNDOS[n] }, n === 2 && { borderColor: cor.tinta }, pressed && { opacity: 0.8 }]}>
      <T tipo="sub" style={{ textAlign: 'center' }}>{texto}</T>
    </Toque>
  );
}

/** As marcas dos dois, carta por carta. As iguais acendem; as diferentes não são erro. */
function Resultado({ x, festa }: { x: Junto; festa?: boolean }) {
  const { e } = useLoja();
  const nomes = useNomes();
  const cartas = cartasDe(x);
  const n = iguais(x);
  return (
    <View style={{ gap: 14 }}>
      <Bloco fundo={cor.solClaro}>
        {festa && n * 2 > cartas.length ? <Confete vez={x.vez} /> : null}
        <T tipo="pequeno">{QUEM.rodada(x.vez, textoDo(x))}</T>
        <T tipo="titulo">{QUEM.resultado(n, cartas.length)}</T>
        <T>{QUEM.frase(n, cartas.length)}</T>
      </Bloco>
      {cartas.map((c, i) => {
        const [a, b] = [x.partes.A!.cartas![i], x.partes.B!.cartas![i]];
        return (
          <Entra key={c} espera={i * 180}>
            <View style={[s.linha, a === b && { backgroundColor: cor.solClaro, borderColor: cor.sol }]}>
              <View style={s.alto}>
                <T tipo="forte" style={{ flex: 1 }}>{QUEM.pergunta.slice(0, -1)} {c}</T>
                {a === b ? <T tipo="forte">{QUEM.igual}</T> : null}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {(['A', 'B'] as const).map((q, k) => (
                  <View key={q} style={[s.marca, { backgroundColor: k ? cor.ceuClaro : cor.branco, borderColor: k ? cor.ceu : cor.sol }]}>
                    <T tipo="pequeno" style={{ color: cor.tinta }}>{QUEM.marcou(e.pessoas[q].apelido, nomes[k ? b : a])}</T>
                  </View>
                ))}
              </View>
            </View>
          </Entra>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  solto: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  pontos: { flexDirection: 'row', gap: 8 },
  ponto: { flex: 1, height: 6, borderRadius: 3 },
  carta: { backgroundColor: cor.ceuClaro, borderRadius: 28, minHeight: 220, padding: 24, gap: 10, justifyContent: 'center' },
  fechada: { flexBasis: '45%', flexGrow: 1, minHeight: 72, borderRadius: 16, borderWidth: 1, borderColor: cor.linha, backgroundColor: cor.cinza, padding: 12, gap: 6, justifyContent: 'space-between' },
  opcao: { minHeight: 64, borderRadius: 20, borderWidth: 1.5, borderColor: 'transparent', paddingHorizontal: 12, paddingVertical: 16, justifyContent: 'center' },
  linha: { borderRadius: 18, borderWidth: 1, borderColor: cor.linha, padding: 14, gap: 10 },
  alto: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  marca: { borderRadius: 14, borderWidth: 1.5, paddingHorizontal: 10, paddingVertical: 4 },
});
