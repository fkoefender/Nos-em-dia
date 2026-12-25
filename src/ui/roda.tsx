import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, Platform, View, type ViewProps, type ViewStyle } from 'react-native';
import { T } from './base';
import { useMovimento } from './prazer';
import { cor, fonte } from './tema';
import { tique, Toque } from './toque';

const ALTURA = 38;
const LINHAS = 5;
const WEB = Platform.OS === 'web';
/** No navegador, quem encaixa a linha no meio é o próprio estilo. */
const encaixa = (WEB ? { scrollSnapType: 'y mandatory', overscrollBehavior: 'contain', scrollbarWidth: 'none', cursor: 'grab', userSelect: 'none' } : {}) as ViewStyle;
const noMeio = (WEB ? { scrollSnapAlign: 'center' } : {}) as ViewStyle;

export type Coluna = {
  /** O que o leitor de tela diz, como "Dia". */
  nome: string;
  itens: string[];
  i: number;
  mudar: (i: number) => void;
  /** Depois do último vem o primeiro, como nas horas. */
  volta?: boolean;
  largura: number;
};

/** Uma coluna que gira. A linha do meio é a escolhida, e as outras vão sumindo para cima e para baixo. */
function Gira({ nome, itens, i, mudar, volta, largura }: Coluna) {
  const mover = useMovimento();
  const n = itens.length;
  const voltas = volta ? Math.max(3, Math.ceil(36 / n)) : 1;
  const base = n * Math.floor(voltas / 2);
  const rolo = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const [y] = useState(() => new Animated.Value((base + i) * ALTURA));
  const linha = useRef(base + i);
  const parou = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pronto = useRef(false);
  const ir = (k: number, animado: boolean) => rolo.current?.scrollTo({ y: k * ALTURA, animated: animado && mover });
  /** Põe a escolha no meio, sem movimento, assim que há altura para rolar. */
  const comecar = () => {
    linha.current = base + i;
    y.setValue(linha.current * ALTURA);
    pronto.current = true;
    ir(linha.current, false);
  };
  const assentar = () => {
    const k = linha.current;
    // De volta à cópia do meio, para nunca faltar linha em cima nem embaixo.
    if (volta && Math.abs(k - (base + (k % n))) >= n) { linha.current = base + (k % n); ir(linha.current, false); }
    if (k % n !== i) mudar(k % n);
  };
  const assenta = useRef(assentar);
  assenta.current = assentar;

  // A escolha também muda por fora: um horário que já passou, ou a coluna ao lado.
  useEffect(() => {
    if (!pronto.current || linha.current % n === i) return;
    const perto = Array.from({ length: voltas }, (_, v) => v * n + i).sort((a, b) => Math.abs(a - linha.current) - Math.abs(b - linha.current))[0];
    ir(perto, true);
  }, [i, n, voltas]);
  // Ao sair da tela, um último aviso de rolagem ainda chega, com a posição zerada. Ele não é uma escolha.
  useEffect(() => () => { pronto.current = false; clearTimeout(parou.current); }, []);

  // No computador, dá para arrastar com o mouse, como o dedo no celular.
  useEffect(() => {
    if (!WEB) return;
    const el = rolo.current?.getScrollableNode() as unknown as HTMLElement | undefined;
    if (!el) return;
    let de: { y: number; topo: number } | undefined;
    let andou = false;
    const desce = (ev: MouseEvent) => { de = { y: ev.clientY, topo: el.scrollTop }; andou = false; };
    const move = (ev: MouseEvent) => {
      if (!de) return;
      if (Math.abs(ev.clientY - de.y) > 4) { andou = true; el.style.scrollSnapType = 'none'; }
      if (andou) el.scrollTop = de.topo - (ev.clientY - de.y);
    };
    const solta = () => {
      if (!de) return;
      de = undefined;
      if (!andou) return;
      rolo.current?.scrollTo({ y: Math.round(el.scrollTop / ALTURA) * ALTURA, animated: true });
      setTimeout(() => void (el.style.scrollSnapType = 'y mandatory'), 260);
    };
    const clique = (ev: MouseEvent) => { if (andou) { ev.stopPropagation(); ev.preventDefault(); andou = false; } };
    el.addEventListener('mousedown', desce);
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', solta);
    el.addEventListener('click', clique, true);
    return () => {
      el.removeEventListener('mousedown', desce);
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', solta);
      el.removeEventListener('click', clique, true);
    };
  }, []);

  const texto = itens.join('|');
  const linhas = useMemo(() => Array.from({ length: n * voltas }, (_, k) => {
    const em = (l: number) => (k + l) * ALTURA;
    const passo = (saida: number[] | string[]) => y.interpolate({ inputRange: [em(-3), em(-1), em(0), em(1), em(3)], outputRange: saida as number[], extrapolate: 'clamp' });
    return (
      <Animated.View key={k} style={[{ height: ALTURA, opacity: passo([0.12, 0.5, 1, 0.5, 0.12]), transform: [{ perspective: 400 }, { rotateX: passo(['58deg', '24deg', '0deg', '-24deg', '-58deg']) }, { scale: passo([0.8, 0.92, 1, 0.92, 0.8]) }] }, noMeio]}>
        <Toque focusable={false} tabIndex={-1} onPress={() => ir(k, true)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ fontFamily: fonte.forte, fontSize: 20, lineHeight: 26, color: cor.tinta, fontVariant: ['tabular-nums'] }}>{itens[k % n]}</T>
        </Toque>
      </Animated.View>
    );
  }), [texto, voltas, y, mover]);

  const pular = (d: number) => mudar(volta ? (i + d + n) % n : Math.max(0, Math.min(n - 1, i + d)));
  const tecla = (ev: { key: string; preventDefault: () => void }) => {
    const d = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
    if (d) { ev.preventDefault(); pular(d); }
  };
  const teclado = (WEB ? { tabIndex: 0, onKeyDown: tecla } : {}) as unknown as ViewProps;
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={nome}
      aria-valuenow={i}
      aria-valuetext={itens[i]}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(ev) => pular(ev.nativeEvent.actionName === 'increment' ? 1 : -1)}
      style={{ flex: largura, height: ALTURA * LINHAS }}
      {...teclado}
    >
      <Animated.ScrollView
        ref={rolo}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={ALTURA}
        decelerationRate="fast"
        scrollEventThrottle={16}
        style={encaixa}
        contentContainerStyle={{ paddingVertical: (ALTURA * (LINHAS - 1)) / 2 }}
        contentOffset={{ x: 0, y: (base + i) * ALTURA }}
        onContentSizeChange={() => { if (!pronto.current) comecar(); }}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], {
          useNativeDriver: !WEB,
          listener: (ev: { nativeEvent: { contentOffset: { y: number } } }) => {
            // Antes de chegar ao lugar certo, a posição zero não é uma escolha.
            if (!pronto.current) return;
            const k = Math.max(0, Math.min(n * voltas - 1, Math.round(ev.nativeEvent.contentOffset.y / ALTURA)));
            if (k !== linha.current) { linha.current = k; tique(); }
            clearTimeout(parou.current);
            parou.current = setTimeout(() => assenta.current(), 140);
          },
        })}
      >
        {linhas}
      </Animated.ScrollView>
    </View>
  );
}

/** Colunas que giram juntas, como a roda de data e hora do celular. */
export function Roda({ colunas }: { colunas: Coluna[] }) {
  return (
    <View style={{ borderRadius: 20, borderWidth: 1, borderColor: cor.linha, backgroundColor: cor.branco, overflow: 'hidden', paddingHorizontal: 8 }}>
      <View style={{ position: 'absolute', left: 8, right: 8, top: (ALTURA * (LINHAS - 1)) / 2, height: ALTURA, borderRadius: 12, backgroundColor: cor.solClaro }} />
      <View style={{ flexDirection: 'row' }}>{colunas.map((c) => <Gira key={c.nome} {...c} />)}</View>
    </View>
  );
}
