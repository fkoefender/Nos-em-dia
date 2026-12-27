import type { ReactNode } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { EM_TELAS } from '../content/juntos';
import { NOME_NIVEL } from '../core/casal';
import { NOMES_NA_ROLETA, type NossaResposta } from '../core/resumo';
import type { Passo } from '../core/tipos';
import { T } from './base';
import { Balao, Batendo, Conta, CoracaoChapado, Estouro, Etiqueta, Palavras, Roda, Roleta, Selo, Soco, useLinha, useNaHora } from './efeitos';
import { Entra, useMovimento } from './prazer';
import { DISTANCIA, DoisCirculos, NomeNoCirculo } from './telas';
import { cor, fonte, LARGURA } from './tema';
import { tique } from './toque';

/** As cenas das telas curtas, usadas pelo Retrato e pela Retrospectiva. */

/** O espaço livre, para cada desenho caber da menor tela à maior. */
export function useEspaco() {
  const { width, height } = useWindowDimensions();
  return { l: Math.min(width, LARGURA) - 48, a: height };
}
/** Um texto longo diminui para caber na menor tela, sem rolar. */
export const cabe = (t: string, maior = 38) => Math.min(maior, t.length > 150 ? 21 : t.length > 100 ? 24 : t.length > 60 ? 28 : t.length > 34 ? 32 : 38);
export function Titulo({ t, tom, espera = 80, tam }: { t: string; tom?: string; espera?: number; tam?: number }) {
  const { a } = useEspaco();
  return <Palavras meio texto={t} tom={tom} espera={espera} passo={55} tam={tam ?? cabe(t, a > 740 ? 31 : 26)} />;
}
const Meio = ({ children, style }: { children: ReactNode; style?: object }) => <View style={[{ alignItems: 'center' }, style]}>{children}</View>;

/** Os dois vêm de lados opostos e se encontram, com o nome de cada um. O tranco e a festa são no encontro. */
export function Chegada({ nomes }: { nomes: [string, string] }) {
  const { l, a } = useEspaco();
  const raio = Math.min(88, l / 3.4, a * 0.13);
  return (
    <Soco espera={640} forca={1.1}>
      <View style={{ height: raio * 2, alignItems: 'center', justifyContent: 'center' }}>
        <DoisCirculos bate de={3.4} para={0.62} raio={raio} espera={100} ms={820} nomes={nomes} />
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><Selo espera={620} gira={0}><CoracaoChapado t={raio * 0.46} tom={cor.branco} /></Selo></View>
        <Estouro espera={660} raio={raio * 2.1} />
      </View>
    </Soco>
  );
}

/** Só um círculo, com o nome da pessoa e três pontos girando em volta. */
export function EuNoCentro({ nome }: { nome: string }) {
  const { l, a } = useEspaco();
  const raio = Math.min(80, l / 3.8, a * 0.125);
  const v = useLinha(700, 80, Easing.out(Easing.back(1.8)));
  const gira = useLinha(9000, 0);
  return (
    <View style={{ height: raio * 2 + 40, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ position: 'absolute', width: raio * 2 + 44, height: raio * 2 + 44, transform: [{ rotate: gira.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '540deg'] }) }] }}>
        {[[0.5, 0], [0.93, 0.75], [0.07, 0.75]].map(([x, y], k) => <View key={k} style={{ position: 'absolute', left: x * (raio * 2 + 44) - 8, top: y * (raio * 2 + 44) - (k ? 8 : 0), width: 16, height: 16, borderRadius: 8, backgroundColor: [cor.sol, cor.coral, cor.branco][k] }} />)}
      </Animated.View>
      <Animated.View style={{ width: raio * 2, height: raio * 2, borderRadius: raio, backgroundColor: cor.ceu, alignItems: 'center', justifyContent: 'center', transform: [{ scale: v }] }}>
        <NomeNoCirculo nome={nome} largura={raio * 1.7} maior={40} />
      </Animated.View>
      <Estouro espera={620} raio={raio * 2} />
    </View>
  );
}

/** Um número no meio de uma roda, com uma bolinha para cada item. `boa`: comemora na chegada. */
export function NaRoda({ titulo, n, total, pct, embaixo, boa = true, coracao = cor.coral, children }: { titulo: string; n: number; total: number; pct?: number; embaixo: string; boa?: boolean; /** A cor do coração, quando os itens são poucos para uma roda. */ coracao?: string; /** O que chega depois do número. */ children?: ReactNode }) {
  const { l, a } = useEspaco();
  const lado = Math.min(336, l, a * 0.42);
  const letra = { fontFamily: fonte.titulo, fontSize: lado * 0.36, lineHeight: lado * 0.4, color: cor.tinta } as const;
  const numero = (
    <Soco espera={1980}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        <Conta ate={pct ?? n} espera={600} ms={1400} style={letra} />
        {pct === undefined ? null : <T cresce={1.1} style={{ ...letra, fontSize: lado * 0.19, lineHeight: lado * 0.31 }}>%</T>}
      </View>
    </Soco>
  );
  const legenda = <Entra espera={1950} ms={300} style={{ maxWidth: total < 3 ? undefined : lado * 0.7 }}><T tipo="forte" cresce={1.15} style={{ textAlign: 'center', fontSize: 18, lineHeight: 24 }}>{embaixo}</T></Entra>;
  return (
    <View style={{ gap: 22 }}>
      <Titulo t={titulo} />
      <View>
        {total < 3 ? (
          <View style={{ gap: 6 }}>
            <View style={{ height: lado * 0.86, alignItems: 'center', justifyContent: 'center' }}>
              <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><Batendo t={lado * 0.92} tom={coracao} espera={250} /></View>
              {numero}
            </View>
            {legenda}
          </View>
        ) : <Roda cheios={n} total={total} lado={lado} espera={600} ms={1400}>{numero}{legenda}</Roda>}
        <Estouro espera={1990} raio={lado * 0.66} boa={boa} />
      </View>
      {children}
    </View>
  );
}

type Coluna = { nome: string; embaixo?: string; n: number; topo: string; tom: string; /** Sobe primeiro até aqui, para, e depois vai ao valor. */ de?: number; /** A hora de subir, quando não é a da fila. */ quando?: number };
/** As barras sobem de baixo, com o número em cima delas. */
export function Colunas({ l, espera = 500, entre = 550, estreitas }: { l: Coluna[]; espera?: number; entre?: number; /** Muitas colunas lado a lado. */ estreitas?: boolean }) {
  const { a } = useEspaco();
  const alto = Math.min(estreitas ? 170 : 210, a * (estreitas ? 0.24 : 0.28));
  const maior = Math.max(1, ...l.map((x) => Math.max(x.n, x.de ?? 0)));
  return (
    <View style={{ flexDirection: 'row', gap: estreitas ? 7 : 16 }}>
      {l.map((x, k) => (
        <View key={x.nome} style={{ flex: 1, alignItems: 'center' }}>
          <Barra alto={alto} h={14 + (alto - 14) * (x.n / maior)} de={x.de === undefined ? undefined : 14 + (alto - 14) * (x.de / maior)} topo={x.topo} tom={x.tom} espera={x.quando ?? espera + k * entre} estreita={estreitas} />
          <T tipo="forte" cresce={1.1} style={estreitas ? { fontSize: 15, lineHeight: 22 } : { textAlign: 'center', marginTop: 4 }}>{x.nome}</T>
          {x.embaixo ? <T cresce={1.1} style={{ textAlign: 'center', fontSize: 15, lineHeight: 20 }}>{x.embaixo}</T> : null}
        </View>
      ))}
    </View>
  );
}
function Barra({ alto, h, de, topo, tom, espera, estreita }: { alto: number; h: number; de?: number; topo: string; tom: string; espera: number; estreita?: boolean }) {
  const letra = estreita ? 24 : 48;
  const janela = alto + letra;
  const sobe = useLinha(620, espera, Easing.out(Easing.back(1.3)));
  const muda = useLinha(620, espera + 900, Easing.out(Easing.back(1.8)));
  useNaHora(espera + 420, tique);
  useNaHora(espera + 1320, tique, de !== undefined);
  const primeira = de ?? h;
  const y = Animated.add(sobe.interpolate({ inputRange: [0, 1], outputRange: [janela, janela - letra - primeira] }), muda.interpolate({ inputRange: [0, 1], outputRange: [0, primeira - h] }));
  return (
    <View style={{ height: janela, alignSelf: 'stretch', overflow: 'hidden' }}>
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, transform: [{ translateY: y }] }}>
        <View style={{ height: letra, alignItems: 'center', justifyContent: 'flex-end' }}><T cresce={1} style={{ fontFamily: fonte.titulo, fontSize: estreita ? 17 : 34, lineHeight: estreita ? 22 : 44, color: cor.tinta }}>{topo}</T></View>
        {/* Sobra para baixo: ao passar do ponto e voltar, a barra não descola do chão. */}
        <View style={{ height: alto + 60, borderTopLeftRadius: estreita ? 9 : 18, borderTopRightRadius: estreita ? 9 : 18, backgroundColor: tom }} />
      </Animated.View>
    </View>
  );
}

/** Se a pessoa deu um palpite, diz se foi aquele. Errar não tem festa nem crítica. */
export const DoPalpite = ({ palpite, certo, espera }: { palpite?: string; certo: string; espera: number }) =>
  !palpite ? null : palpite === certo ? <Etiqueta espera={espera} gira={-4} fundo={cor.coral} tom={cor.tinta} texto={EM_TELAS.acertou} /> : <Entra espera={espera} ms={300} style={{ alignSelf: 'center' }}><T cresce={1.15} style={{ textAlign: 'center' }}>{EM_TELAS.seuPalpite(palpite)}</T></Entra>;

/** Quando o nome certo para no meio. A roleta ainda termina de frear depois disso, mas já não dá para ver. */
export const PAROU = 1750;
/** A roleta de temas que para no certo, com o tranco e a festa. */
export function TemaNaRoleta({ titulo, certo, palpite, children }: { titulo: string; certo: string; palpite?: string; children?: ReactNode }) {
  const { l } = useEspaco();
  return (
    <View>
      <Titulo t={titulo} />
      <View style={{ marginTop: 4 }}>
        <Soco espera={PAROU} forca={1.14}><Roleta nomes={NOMES_NA_ROLETA.filter((x) => x !== certo)} certo={certo} espera={250} ms={1900} tam={36} largura={l} /></Soco>
        <Estouro espera={PAROU + 20} raio={150} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 2, alignItems: 'center' }}><DoPalpite palpite={palpite} certo={certo} espera={PAROU + 220} /></View>
      </View>
      {children}
    </View>
  );
}

/** Os círculos do tema se aproximando, de um nível ao outro. */
export function Aproximou({ de, para, espera }: { de: Passo; para: Passo; espera: number }) {
  const { l, a } = useEspaco();
  const raio = Math.min(72, l / 4.6, a * 0.092);
  return (
    <Meio style={{ gap: 12, marginTop: 6 }}>
      <Entra espera={espera - 350} ms={300} de="dentro"><Soco espera={espera + 900} forca={1.12}><DoisCirculos de={DISTANCIA[de]} para={DISTANCIA[para]} raio={raio} espera={espera + 50} ms={1000} /></Soco></Entra>
      <Entra espera={espera + 150} ms={350}><T cresce={1.2} style={{ fontSize: 18, lineHeight: 26, textAlign: 'center' }}>De {NOME_NIVEL[de]} para <T tipo="forte" cresce={1.2} style={{ fontSize: 18, lineHeight: 26 }}>{NOME_NIVEL[para]}</T></T></Entra>
    </Meio>
  );
}

const SUBIDA: Passo[] = ['desalinhados', 'desalinhando', 'alinhando', 'alinhados'];
/** O coração sobe pulando de nível em nível, do primeiro retrato até hoje. */
export function Escada({ de, para, espera }: { de: Passo; para: Passo; espera: number }) {
  const { a } = useEspaco();
  const alto = Math.min(56, a * 0.078);
  const [i, f] = [SUBIDA.indexOf(de), SUBIDA.indexOf(para)];
  const n = f - i;
  const ms = n * 620;
  const v = useLinha(ms, espera);
  // Cada pulo sobe um degrau, passando um pouco dele antes de assentar.
  const [quando, y, escala] = [[0], [0], [1]] as [number[], number[], number[]];
  for (let k = 0; k < n; k++) for (const [t, d, s] of [[0.2, 0.06, 0.84], [0.62, 1.28, 1.16], [0.82, 1, 0.9], [1, 1, 1]]) { quando.push((k + t) / n); y.push(-(k + d) * (alto + 8)); escala.push(s); }
  return (
    <View accessible accessibilityLabel={`De ${NOME_NIVEL[de]} para ${NOME_NIVEL[para]}`} style={{ gap: 8 }}>
      {[...SUBIDA].reverse().map((p) => {
        const k = SUBIDA.indexOf(p);
        return <Degrau key={p} nome={NOME_NIVEL[p]} alto={alto} acende={k >= i && k <= f ? espera + (k - i) * 620 - (k > i ? 120 : 0) : undefined} fim={k === f} largo={0.7 + k * 0.1} />;
      })}
      <Animated.View style={{ position: 'absolute', right: 14, bottom: i * (alto + 8) + (alto - 34) / 2, transform: [{ translateY: v.interpolate({ inputRange: quando, outputRange: y }) }, { scale: v.interpolate({ inputRange: quando, outputRange: escala }) }] }}><CoracaoChapado t={36} tom={cor.tinta} /></Animated.View>
    </View>
  );
}
function Degrau({ nome, alto, acende, fim, largo }: { nome: string; alto: number; acende?: number; fim: boolean; largo: number }) {
  const v = useLinha(acende === undefined ? 1 : 260, acende ?? 0);
  useNaHora(acende ?? 0, tique, acende !== undefined);
  return (
    <View style={{ height: alto, borderRadius: alto / 2, justifyContent: 'center', paddingHorizontal: 20, overflow: 'hidden', backgroundColor: cor.branco, alignSelf: 'flex-end', width: `${largo * 100}%` }}>
      {acende === undefined ? null : <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: fim ? cor.coral : cor.sol, opacity: v }]} />}
      <T tipo={fim ? 'forte' : 'corpo'} cresce={1.1}>{nome}</T>
    </View>
  );
}

/** A pergunta e o que cada um respondeu, como em uma conversa. */
export function Conversa({ rotulo, r, nomes, tom }: { rotulo: string; r: NossaResposta; nomes: [string, string]; tom?: string }) {
  const maior = Math.max(r.A.length, r.B.length);
  const tam = maior > 120 ? 16 : maior > 70 ? 19 : 23;
  return (
    <View style={{ gap: 16 }}>
      <Entra ms={300}><T tipo="forte" cresce={1.2} style={{ textAlign: 'center', color: tom ?? cor.tinta }}>{rotulo}</T></Entra>
      <Palavras meio texto={r.pergunta} tom={tom} espera={250} passo={55} tam={cabe(r.pergunta, 28)} />
      <View style={{ gap: 12, marginTop: 6 }}>
        <Balao nome={nomes[0]} texto={r.A} lado="esquerda" fundo={cor.sol} espera={1100} tam={tam} />
        <Balao nome={nomes[1]} texto={r.B} lado="direita" fundo={cor.ceu} espera={2050} tam={tam} />
      </View>
    </View>
  );
}
/** Quanto a tela da conversa precisa ficar, conforme o tamanho do que cada um escreveu. */
export const lerMs = (base: number, porLetra: number, ...textos: string[]) => Math.min(11_000, base + textos.join('').length * porLetra);

const Visto = ({ t, tom }: { t: number; tom: string }) => <Svg width={t} height={t} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7.5" stroke={tom} strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;

/** Um papel que cai e recebe o sim dos dois. */
export function Papel({ texto, nomes, espera, embaixo }: { texto: string; /** Vazio quando é só de uma pessoa. */ nomes: string[]; espera: number; embaixo?: string }) {
  const v = useLinha(520, espera, Easing.out(Easing.back(1.5)));
  return (
    <Animated.View style={{ opacity: v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 1] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-180, 0] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-14deg', '-2deg'] }) }] }}>
      <View style={{ backgroundColor: cor.branco, borderRadius: 26, padding: 24, gap: 18 }}>
        <T cresce={1.2} style={{ fontFamily: fonte.titulo, fontSize: cabe(texto, 32), lineHeight: cabe(texto, 32) * 1.2, color: cor.tinta }}>{texto}</T>
        {nomes.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {nomes.map((n, k) => (
            <Selo key={k} espera={espera + 700 + k * 420} gira={k ? 3 : -3} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: k ? cor.ceu : cor.sol, borderRadius: 20, paddingVertical: 7, paddingHorizontal: 14 }}>
              <Visto t={18} tom={cor.tinta} /><T tipo="forte" cresce={1.1}>{n}</T>
            </Selo>
          ))}
        </View> : null}
        {embaixo ? <Entra espera={espera + (nomes.length ? 1500 : 700)} ms={300}><T cresce={1.2}>{embaixo}</T></Entra> : null}
      </View>
    </Animated.View>
  );
}

/** Um papel com um coração por cima: dá para ver que há algo escrito, e não o quê. */
export function Lacrado({ espera }: { espera: number }) {
  const v = useLinha(520, espera, Easing.out(Easing.back(1.5)));
  return (
    <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ alignSelf: 'center', width: 250, opacity: v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 1] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-180, 0] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-14deg', '-3deg'] }) }] }}>
      <View style={{ backgroundColor: cor.branco, borderRadius: 26, paddingVertical: 30, paddingHorizontal: 26, gap: 16 }}>
        {(['100%', '88%', '94%', '58%'] as const).map((l) => <View key={l} style={{ width: l, height: 13, borderRadius: 7, backgroundColor: cor.ceuClaro }} />)}
      </View>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><Batendo t={76} tom={cor.coral} espera={espera + 380} /></View>
    </Animated.View>
  );
}

/** Os nomes caem um por cima do outro. O último fica à vista. */
export function Pilha({ textos, espera, entre = 700 }: { textos: string[]; espera: number; entre?: number }) {
  const alto = 128;
  return (
    <View style={{ height: alto + 34 + textos.length * 6, marginTop: 12 }}>
      {textos.map((t, k) => <Carta key={k} texto={t} alto={alto} y={k * 12} gira={[-5, 4, -3, 2][(k + 4 - textos.length) % 4]} espera={espera + k * entre} />)}
    </View>
  );
}
function Carta({ texto, alto, y, gira, espera }: { texto: string; alto: number; y: number; gira: number; espera: number }) {
  const v = useLinha(420, espera, Easing.out(Easing.back(1.4)));
  useNaHora(espera + 230, tique);
  return (
    <Animated.View style={{ position: 'absolute', left: 6, right: 6, top: y, height: alto, opacity: v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 1] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-220, 0] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: [`${gira * -4}deg`, `${gira}deg`] }) }] }}>
      <View style={{ flex: 1, backgroundColor: cor.branco, borderRadius: 24, borderWidth: 2, borderColor: cor.coral, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: cor.sol, alignItems: 'center', justifyContent: 'center' }}><Visto t={22} tom={cor.tinta} /></View>
        <T cresce={1.1} style={{ flex: 1, fontFamily: fonte.titulo, fontSize: texto.length > 60 ? 18 : 22, lineHeight: texto.length > 60 ? 23 : 28, color: cor.tinta }}>{texto}</T>
      </View>
    </Animated.View>
  );
}

/** Um quadradinho por semana, acendendo um a um. */
export function Semanas({ cheias, total, espera, ms = 1300 }: { cheias: number; total: number; espera: number; ms?: number }) {
  const { l } = useEspaco();
  const porLinha = total > 30 ? 13 : total > 14 ? 10 : 7;
  const t = Math.min(38, (l - (porLinha - 1) * 7) / porLinha);
  const v = useLinha(ms + 260, espera);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 7, alignSelf: 'center', width: porLinha * (t + 7) }}>
      {Array.from({ length: total }, (_, i) => {
        const de = ((1 - (1 - (i + 1) / Math.max(1, cheias)) ** (1 / 3)) * ms) / (ms + 260);
        return (
          <View key={i} style={{ width: t, height: t, borderRadius: t * 0.3, borderWidth: 2.5, borderColor: cor.tinta }}>
            {i < cheias ? <Animated.View style={[StyleSheet.absoluteFill, { margin: -2.5, borderRadius: t * 0.3, backgroundColor: cor.tinta, alignItems: 'center', justifyContent: 'center', transform: [{ scale: v.interpolate({ inputRange: [0, Math.max(0.0001, de), Math.min(0.998, de + 0.09) + 0.0002, Math.min(0.999, de + 0.16) + 0.0004, 1.001], outputRange: [0, 0, 1.3, 1, 1] }) }] }]}><CoracaoChapado t={t * 0.5} tom={cor.sol} /></Animated.View> : null}
          </View>
        );
      })}
    </View>
  );
}

/** A última tela: a pergunta em um balão grande. */
export function Pergunta({ rotulo, texto, tema, tom }: { rotulo: string; texto: string; tema?: string; tom?: string }) {
  const v = useLinha(460, 420, Easing.out(Easing.back(1.7)));
  const mover = useMovimento();
  return (
    <View style={{ gap: 14 }}>
      <Titulo t={rotulo} tam={27} tom={tom} />
      <Animated.View style={{ opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }), transform: mover ? [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] : [] }}>
        <View style={{ backgroundColor: cor.branco, borderRadius: 28, borderBottomLeftRadius: 8, padding: 22 }}>
          <Palavras texto={texto} espera={700} passo={60} tam={cabe(texto, 30)} />
          {tema ? <Entra espera={1300} ms={300} style={{ marginTop: 12 }}><T cresce={1.2}>Tema: <T tipo="forte" cresce={1.2}>{tema}</T></T></Entra> : null}
        </View>
      </Animated.View>
    </View>
  );
}
