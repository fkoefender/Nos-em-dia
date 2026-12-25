import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { PanResponder, Platform, type View } from 'react-native';

const WEB = Platform.OS === 'web';
/** Quanto o dedo anda para o lado antes de o gesto ser nosso. Um carrossel ou a rolagem da página começam bem antes disso. */
const COMECO = 26;
const TROCA = 60;

/** Dentro de um carrossel, deslizar para o lado é dele, enquanto houver cartão naquela direção. */
function temCarrossel(alvo: EventTarget | null, caixa: HTMLElement, sentido: number): boolean {
  for (let x = alvo as HTMLElement | null; x && x !== caixa; x = x.parentElement) {
    const falta = sentido > 0 ? x.scrollWidth - x.clientWidth - x.scrollLeft : x.scrollLeft;
    if (falta > 4 && /auto|scroll/.test(getComputedStyle(x).overflowX)) return true;
  }
  return false;
}

/** Deslizar para o lado: um dedo no celular, dois no trackpad. `ir` recebe 1 para a próxima e -1 para a anterior. */
export function useDeslizar(ir: (n: 1 | -1) => void) {
  const caixa = useRef<ComponentRef<typeof View>>(null);
  const agora = useRef(ir);
  useEffect(() => { agora.current = ir; });
  const dedo = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (ev, g) => {
      if (g.numberActiveTouches !== 1 || Math.abs(g.dx) < COMECO || Math.abs(g.dx) < Math.abs(g.dy) * 2) return false;
      if (!WEB) return true;
      const x = ev.nativeEvent as unknown as { touches?: unknown[]; target: EventTarget };
      // Arrastar com o mouse serve para marcar texto.
      return !!x.touches?.length && !temCarrossel(x.target, caixa.current as unknown as HTMLElement, -g.dx);
    },
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) >= TROCA) agora.current(g.dx < 0 ? 1 : -1); },
  }), []);
  useEffect(() => {
    if (!WEB) return;
    const el = caixa.current as unknown as HTMLElement;
    let [soma, ultimo, parado] = [0, 0, false];
    const roda = (ev: WheelEvent) => {
      if (ev.ctrlKey || Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) return;
      // Quem decide é o começo do gesto: o embalo de um carrossel que chegou ao fim não troca de aba.
      const novo = ev.timeStamp - ultimo > 150;
      ultimo = ev.timeStamp;
      if (novo) [soma, parado] = [0, temCarrossel(ev.target, el, ev.deltaX)];
      if (parado && temCarrossel(ev.target, el, ev.deltaX)) return;
      // Sem isto, o navegador entende o gesto como voltar de página.
      ev.preventDefault();
      soma += ev.deltaX;
      if (parado || Math.abs(soma) < TROCA) return;
      // O trackpad continua mandando movimento depois que os dedos saem: um gesto troca uma aba só.
      parado = true;
      agora.current(soma > 0 ? 1 : -1);
    };
    el.addEventListener('wheel', roda, { passive: false });
    return () => el.removeEventListener('wheel', roda);
  }, []);
  return { ref: caixa, ...dedo.panHandlers };
}
