import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { ItemId } from '../core/tipos';
import { cor } from './tema';

const AMARELOS: ItemId[] = ['cartao', 'combinados', 'retrato', 'trio', 'lembretes', 'combinam', 'datas'];

/** Um desenho por item, para reconhecer sem ler. */
export function Icone({ qual, t = 52 }: { qual: ItemId; t?: number }) {
  return (
    <View style={{ width: t, height: t, borderRadius: t * 0.31, backgroundColor: AMARELOS.includes(qual) ? cor.solClaro : cor.ceuClaro, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={t * 0.69} height={t * 0.69} viewBox="0 0 36 36">
        {qual === 'combinados' ? (
          <>
            <Path d="M7 8h22a3 3 0 0 1 3 3v17a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3z" fill={cor.branco} stroke={cor.tinta} strokeWidth={2.4} />
            <Path d="M4 14h28M12 4.5v6M24 4.5v6" stroke={cor.tinta} strokeWidth={2.4} strokeLinecap="round" />
            <Path d="M12.5 22l4 4 7.5-7.5" fill="none" stroke={cor.coral} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : qual === 'importantes' ? (
          <>
            <Path d="M7 8h22a3 3 0 0 1 3 3v17a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3zM4 14h28M12 4.5v6M24 4.5v6" fill={cor.branco} stroke={cor.tinta} strokeWidth={2.4} strokeLinecap="round" />
            <Path d="M18 28.200l-4.700-4.500a3 3 0 0 1 4.200-4.300l.5.5.5-.5a3 3 0 0 1 4.200 4.300z" fill={cor.coral} />
          </>
        ) : qual === 'dias' ? (
          <>
            <Circle cx={13.5} cy={19} r={8.5} fill="none" stroke={cor.tinta} strokeWidth={2.6} />
            <Circle cx={22.5} cy={19} r={8.5} fill="none" stroke={cor.coral} strokeWidth={2.6} />
          </>
        ) : qual === 'jogo' ? (
          <>
            <Path d="M6.5 10.5l11-4a2.5 2.5 0 0 1 3.2 1.5l5.5 15a2.5 2.5 0 0 1-1.5 3.200l-11 4a2.5 2.5 0 0 1-3.2-1.500l-5.5-15a2.5 2.5 0 0 1 1.5-3.200z" fill={cor.ceu} />
            <Path d="M17.5 7h11A2.5 2.5 0 0 1 31 9.500v17a2.5 2.5 0 0 1-2.5 2.500h-11a2.5 2.5 0 0 1-2.5-2.500v-17A2.5 2.5 0 0 1 17.5 7z" fill={cor.branco} stroke={cor.tinta} strokeWidth={2.4} />
            <Path d="M20 14.600a3.2 3.2 0 1 1 4.6 3c-1 .5-1.5 1.1-1.5 2.2" fill="none" stroke={cor.coral} strokeWidth={2.6} strokeLinecap="round" />
            <Circle cx={23.1} cy={23.8} r={1.6} fill={cor.coral} />
          </>
        ) : qual === 'pergunta' ? (
          <>
            <Path d="M6 5h15a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-8l-5 4v-4H6a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z" fill={cor.sol} />
            <Path d="M16 13h14a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-2v4l-5-4h-7a4 4 0 0 1-4-4v-6a4 4 0 0 1 4-4z" fill={cor.ceu} />
          </>
        ) : qual === 'cartao' ? (
          <>
            {Array.from({ length: 10 }, (_, i) => {
              const a = (i / 10) * 2 * Math.PI - Math.PI / 2;
              const ate = i % 2 ? 14 : 17;
              return <Path key={i} d={`M${18 + Math.cos(a) * 10.5} ${18 + Math.sin(a) * 10.5}L${18 + Math.cos(a) * ate} ${18 + Math.sin(a) * ate}`} stroke={cor.coral} strokeWidth={2.6} strokeLinecap="round" />;
            })}
            <Circle cx={18} cy={18} r={7} fill={cor.coral} />
          </>
        ) : qual === 'temas' ? (
          <>
            <Path d="M8 5h20a3 3 0 0 1 3 3v20a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z" fill={cor.branco} stroke={cor.tinta} strokeWidth={2.4} />
            <Path d="M16 12.500h10M16 18h10M16 23.500h6" stroke={cor.tinta} strokeWidth={2.4} strokeLinecap="round" />
            <Circle cx={11} cy={12.5} r={1.8} fill={cor.coral} />
            <Circle cx={11} cy={18} r={1.8} fill={cor.coral} />
            <Circle cx={11} cy={23.5} r={1.8} fill={cor.coral} />
          </>
        ) : qual === 'retrato' ? (
          <>
            <Path d="M7 5h22a2 2 0 0 1 2 2v22a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" fill={cor.branco} stroke={cor.tinta} strokeWidth={2.4} />
            <Circle cx={14.5} cy={18} r={5.5} fill={cor.coral} />
            <Circle cx={21.5} cy={18} r={5.5} fill={cor.sol} />
          </>
        ) : qual === 'conversa' || qual === 'trio' ? (
          <>
            <Path d="M8 6h20a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H17l-7 6v-6H8a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z" fill={cor.branco} stroke={cor.tinta} strokeWidth={2.4} strokeLinejoin="round" />
            {(qual === 'trio' ? [11.5, 18, 24.5] : [14.5, 21.5]).map((x, i) => <Circle key={x} cx={x} cy={15} r={2.4} fill={[cor.coral, cor.sol, cor.ceu][i]} />)}
          </>
        ) : qual === 'sol' ? (
          <>
            <Circle cx={14} cy={13} r={7.5} fill={cor.sol} />
            <Path d="M12 30a6 6 0 0 1-.5-12 8 8 0 0 1 15-1.500A6.800 6.800 0 0 1 26 30z" fill={cor.branco} stroke={cor.tinta} strokeWidth={2.4} strokeLinejoin="round" />
          </>
        ) : qual === 'sonhos' ? (
          <Path d="M18 5l3.900 8.200 9 1.200-6.600 6.200 1.700 8.900L18 25.100l-8 4.400 1.700-8.900-6.600-6.200 9-1.200z" fill={cor.sol} stroke={cor.tinta} strokeWidth={2.4} strokeLinejoin="round" />
        ) : qual === 'lembretes' ? (
          <>
            <Path d="M9 25h18c-2.300-2.300-2.300-4.500-2.300-9a6.700 6.700 0 0 0-13.400 0c0 4.500 0 6.700-2.300 9z" fill={cor.branco} stroke={cor.tinta} strokeWidth={2.4} strokeLinejoin="round" />
            <Path d="M15.500 29.500h5" stroke={cor.coral} strokeWidth={3} strokeLinecap="round" />
          </>
        ) : qual === 'historia' ? (
          <>
            <Path d="M5 26l8-7 6 4 11-12" fill="none" stroke={cor.tinta} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx={30} cy={11} r={4} fill={cor.coral} />
          </>
        ) : qual === 'datas' ? (
          <>
            <Path d="M7 8h22a3 3 0 0 1 3 3v17a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3zM4 14h28M12 4.5v6M24 4.5v6" fill={cor.branco} stroke={cor.tinta} strokeWidth={2.4} strokeLinecap="round" />
            <Path d="M10.500 22.500h14M20 18l4.500 4.500L20 27" fill="none" stroke={cor.coral} strokeWidth={2.800} strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : qual === 'frases' ? (
          <Path d="M6 30l2-7.500L24 6.500a3 3 0 0 1 4.200 0l1.300 1.300a3 3 0 0 1 0 4.200L13.500 28z" fill={cor.coral} stroke={cor.tinta} strokeWidth={2.4} strokeLinejoin="round" />
        ) : qual === 'preenchi' ? (
          <>
            <Path d="M9 27v-8M18 27V9M27 27V14" stroke={cor.coral} strokeWidth={5} strokeLinecap="round" />
            <Path d="M4 32h28" stroke={cor.tinta} strokeWidth={2.4} strokeLinecap="round" />
          </>
        ) : qual === 'combinam' ? (
          <Path d="M7 10h22M7 18h15M7 26h9" stroke={cor.coral} strokeWidth={5} strokeLinecap="round" />
        ) : qual === 'retro' ? (
          <>
            <Path d="M10 5h16a3 3 0 0 1 3 3v20a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z" fill={cor.ceu} stroke={cor.tinta} strokeWidth={2.4} />
            <Path d="M15 12.500l8 5.500-8 5.500z" fill={cor.tinta} />
          </>
        ) : (
          <>
            <Path d="M3 18s5.5-9 15-9 15 9 15 9-5.5 9-15 9-15-9-15-9z" fill={cor.branco} stroke={cor.tinta} strokeWidth={2.4} strokeLinejoin="round" />
            <Circle cx={18} cy={18} r={5} fill={cor.tinta} />
          </>
        )}
      </Svg>
    </View>
  );
}
