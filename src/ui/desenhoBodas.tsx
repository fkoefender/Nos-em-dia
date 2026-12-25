import type { ReactNode } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { CORACAO } from '../core/coracoes';
import { cor } from './tema';

const traco = { stroke: cor.tinta, strokeWidth: 2.2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
const CACAU = '#7A4633';
const pingos = (l: number[][], tom: string, r = 1.6) => l.map(([x, y]) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={tom} />);

/** Um desenho para cada mês, na ordem dos cartões. */
const DESENHOS: ReactNode[] = [
  // Beijinho: a bolinha de coco com o cravo.
  <G key="1"><Path d="M10 32h28l-4 8H14z" fill={cor.ceu} {...traco} /><Circle cx={24} cy={24} r={12} fill={cor.branco} {...traco} />{pingos([[18, 22], [22, 28], [29, 27], [30, 20], [19, 30]], cor.neutro)}<Path d="M24 15v-5M21 9l3 2 3-2" fill="none" stroke={CACAU} strokeWidth={2.6} strokeLinecap="round" /></G>,
  // Sorvete.
  <G key="2"><Path d="M15 24l9 19 9-19z" fill={cor.sol} {...traco} /><Path d="M19 32l8-8M23 40l8-13" stroke={cor.tinta} strokeWidth={1.4} /><Path d="M12 24a12 12 0 0 1 24 0c0 3-4 3-6 1-2 3-5 3-6 0-2 3-5 3-6 0-2 2-6 2-6-1z" fill={cor.coral} {...traco} /><Circle cx={24} cy={9} r={3} fill="#C2274F" /></G>,
  // Algodão-doce.
  <G key="3"><Path d="M22 28h4l-1 16h-2z" fill={cor.branco} {...traco} /><Path d="M14 29a7 7 0 0 1-2-13 9 9 0 0 1 14-8 8 8 0 0 1 11 8 7 7 0 0 1-3 13 12 12 0 0 1-20 0z" fill={cor.ceu} {...traco} /><Path d="M18 20c3-4 8-4 11 0M20 26c3 2 6 2 9-1" fill="none" stroke={cor.branco} strokeWidth={2.4} strokeLinecap="round" /></G>,
  // Pipoca.
  <G key="4">{pingos([[16, 17], [24, 12], [32, 17], [20, 19], [28, 19]], cor.solClaro, 5.4)}{pingos([[16, 17], [25, 12], [32, 18]], cor.sol, 2.2)}<Path d="M11 21h26l-4 22H15z" fill={cor.branco} {...traco} /><Path d="M17.500 21l2.200 22h3L22 21zM26 21l-.7 22h3l2.200-22z" fill={cor.coral} /></G>,
  // Chocolate.
  <G key="5"><G transform="rotate(12 24 24)"><Rect x={13} y={6} width={22} height={34} rx={3} fill={CACAU} {...traco} /><Path d="M24 7v18M14 15.500h20" stroke={cor.solClaro} strokeWidth={1.8} /><Path d="M12 25l4-3 4 3 4-3 4 3 4-3 4 3v14a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z" fill={cor.sol} {...traco} /></G></G>,
  // Pluma.
  <G key="6"><Path d="M11 41C12 22 21 8 38 6c1 16-7 27-22 28z" fill={cor.ceuClaro} {...traco} /><Path d="M9 43C15 30 22 21 33 12M20 26l9 1M24.500 20l8 1M18 29l-1-9M23 22l-1-9" fill="none" stroke={cor.tinta} strokeWidth={1.8} strokeLinecap="round" /></G>,
  // Purpurina.
  <G key="7"><Path d="M22 8l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill={cor.sol} {...traco} /><Path d="M37 6l1.600 4.400L43 12l-4.400 1.600L37 18l-1.600-4.400L31 12l4.400-1.600z" fill={cor.coral} /><Path d="M37 32l1.400 3.600L42 37l-3.600 1.400L37 42l-1.400-3.600L32 37l3.600-1.400z" fill={cor.ceu} />{pingos([[9, 11], [10, 38], [42, 25]], cor.coral, 2)}</G>,
  // Pompom.
  <G key="8"><Path d="M24 26l2 17" stroke={cor.tinta} strokeWidth={3} strokeLinecap="round" />{Array.from({ length: 14 }, (_, i) => <Path key={i} d="M24 21V6" transform={`rotate(${(i * 360) / 14} 24 21)`} stroke={[cor.coral, cor.sol, cor.ceu][i % 3]} strokeWidth={4.600} strokeLinecap="round" />)}<Circle cx={24} cy={21} r={5} fill={cor.branco} {...traco} /></G>,
  // Nove meses: um retrato dos dois.
  <G key="9"><G transform="rotate(-6 24 24)"><Rect x={9} y={7} width={30} height={35} rx={3} fill={cor.branco} {...traco} /><Rect x={13} y={11} width={22} height={20} fill={cor.solClaro} /><Circle cx={20.500} cy={21} r={5.500} fill={cor.sol} /><Circle cx={27.500} cy={21} r={5.500} fill={cor.ceu} opacity={0.9} /></G></G>,
  // Pintinho.
  <G key="10"><Path d="M18 40v4M28 40v4M15 44h5M26 44h5" stroke={CACAU} strokeWidth={2.2} strokeLinecap="round" /><Path d="M24 8c10 0 15 9 15 18s-6 15-15 15S9 35 9 26 14 8 24 8z" fill={cor.sol} {...traco} />{pingos([[19, 20], [29, 20]], cor.tinta, 2)}<Path d="M21 25h6l-3 4z" fill={cor.coral} {...traco} strokeWidth={1.600} /><Path d="M10 28c3 1 5 3 5 6M38 28c-3 1-5 3-5 6" fill="none" {...traco} /></G>,
  // Chiclete.
  <G key="11"><Circle cx={24} cy={18} r={13} fill={cor.ceuClaro} {...traco} />{[[18, 22, cor.coral], [25, 25, cor.sol], [30, 19, cor.ceu], [22, 15, cor.sol], [29, 12, cor.coral], [16, 14, cor.ceu]].map(([x, y, c]) => <Circle key={`${x}`} cx={x as number} cy={y as number} r={3.200} fill={c as string} />)}<Path d="M15 31h18l3 12H12z" fill={cor.coral} {...traco} /><Ellipse cx={24} cy={37} rx={3.500} ry={2.800} fill={cor.branco} /></G>,
  // Papel: a carta com um coração.
  <G key="12"><Rect x={6} y={12} width={36} height={26} rx={3} fill={cor.branco} {...traco} /><Path d="M7 14l17 13 17-13" fill="none" {...traco} /><G transform="translate(12 13) scale(0.6)"><Path d={CORACAO.inteiro} fill="#C2274F" /></G></G>,
];
export const DesenhoDaBoda = ({ i, t = 56 }: { i: number; t?: number }) => <Svg width={t} height={t} viewBox="0 0 48 48">{DESENHOS[i]}</Svg>;
