import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { inicioDoDia } from '../core/momentos';
import { inicioDoMes, outroMes, semanasDoMes } from '../core/calendario';
import type { ItemId } from '../core/tipos';
import { T } from './base';
import { Icone } from './icones';
import { dataCurta, mesDe } from './tempo';
import { cor } from './tema';
import { Toque } from './toque';

export function Seta({ lado, desligada, onPress, leitura }: { lado: 'antes' | 'depois'; desligada: boolean; onPress: () => void; leitura?: string }) {
  return (
    <Toque accessibilityRole="button" accessibilityLabel={leitura ?? (lado === 'antes' ? 'Data anterior' : 'Próxima data')} disabled={desligada} onPress={onPress} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: cor.linha, backgroundColor: cor.branco, alignItems: 'center', justifyContent: 'center', opacity: desligada ? 0.35 : 1 }}>
      <Svg width={18} height={18} viewBox="0 0 18 18">
        <Path d={lado === 'antes' ? 'M11 4L6 9l5 5' : 'M7 4l5 5-5 5'} stroke={cor.tinta} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Toque>
  );
}

/** O que entra no quadradinho de um dia. */
export type DiaNoCalendario = { leitura: string; arte: ReactNode; /** Uma linha curta embaixo do desenho. */ texto?: string; fundo?: string };

/** Até dois desenhos do que foi feito no dia, e quantos tipos faltam. */
export const comDesenhos = (tipos: ItemId[], leitura: string): DiaNoCalendario => ({
  leitura,
  arte: <View style={{ flexDirection: 'row', marginHorizontal: -4 }}>{tipos.slice(0, 2).map((x, i) => <View key={x} style={{ marginLeft: i ? -4 : 0 }}><Icone qual={x} t={tipos.length > 1 ? 24 : 30} /></View>)}</View>,
  texto: tipos.length > 2 ? `+${tipos.length - 2}` : undefined,
  fundo: cor.cinza,
});

/** Uma coisa feita no dia aberto. */
export const FeitoNesseDia = ({ qual, titulo, sobre, texto, children }: { qual: ItemId; titulo: string; sobre?: string; texto?: string; children?: ReactNode }) => (
  <View style={{ flexDirection: 'row', gap: 10 }}>
    <Icone qual={qual} t={34} />
    <View style={{ flex: 1 }}>
      <T tipo="forte">{titulo}</T>
      {sobre ? <T tipo="pequeno">{sobre}</T> : null}
      {texto ? <T>“{texto}”</T> : null}
      {children}
    </View>
  </View>
);

/** Um mês por vez, de segunda a domingo. Tocar em um dia com conteúdo abre `aberto` embaixo do calendário. */
export function Calendario({ agora, desde, dia, aberto }: { agora: number; /** O primeiro dia com algo para mostrar. */ desde: number; dia: (em: number) => DiaNoCalendario | null; aberto: (em: number) => ReactNode }) {
  const [mes, setMes] = useState(() => inicioDoMes(agora));
  const [escolhido, setEscolhido] = useState<number | null>(null);
  const ir = (n: number) => { setMes(outroMes(mes, n)); setEscolhido(null); };
  const nome = mesDe(mes);
  const hoje = inicioDoDia(agora);
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <T tipo="forte" style={{ flex: 1, fontSize: 17 }}>{nome[0].toUpperCase()}{nome.slice(1)} de {new Date(mes).getFullYear()}</T>
        <Seta lado="antes" leitura="Mês anterior" desligada={mes <= inicioDoMes(desde)} onPress={() => ir(-1)} />
        <Seta lado="depois" leitura="Próximo mês" desligada={mes >= inicioDoMes(agora)} onPress={() => ir(1)} />
      </View>
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => <T key={i} tipo="pequeno" style={{ flex: 1, textAlign: 'center' }}>{d}</T>)}
        </View>
        {semanasDoMes(mes).map((s, k) => (
          <View key={k} style={{ flexDirection: 'row', gap: 4 }}>
            {s.map((em, i) => {
              if (em === null) return <View key={i} style={{ flex: 1 }} />;
              const c = em > agora ? null : dia(em);
              const numero = <T tipo={em === hoje ? 'forte' : 'pequeno'} style={{ fontSize: 12, lineHeight: 15, color: c ? cor.tinta : cor.texto2 }}>{new Date(em).getDate()}</T>;
              const quadro = { flex: 1, height: 64, borderRadius: 10, paddingTop: 4, alignItems: 'center' as const, borderWidth: 2 };
              if (!c) return <View key={i} accessible accessibilityLabel={`${dataCurta(em)}: nada`} style={{ ...quadro, borderColor: 'transparent', backgroundColor: em > agora ? 'transparent' : cor.cinza }}>{numero}</View>;
              return (
                <Toque key={i} accessibilityRole="button" accessibilityLabel={`${dataCurta(em)}: ${c.leitura}`} aria-expanded={escolhido === em} onPress={() => setEscolhido(escolhido === em ? null : em)}
                  style={({ pressed }) => ({ ...quadro, backgroundColor: c.fundo ?? cor.cinza, borderColor: escolhido === em ? cor.coral : 'transparent', opacity: pressed ? 0.6 : 1 })}>
                  {numero}
                  <View style={{ height: 24, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }}>{c.arte}</View>
                  {c.texto ? <T tipo="forte" style={{ fontSize: 11, lineHeight: 14 }}>{c.texto}</T> : null}
                </Toque>
              );
            })}
          </View>
        ))}
      </View>
      {escolhido === null ? null : aberto(escolhido)}
    </View>
  );
}
