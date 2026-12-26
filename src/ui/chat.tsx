import { useEffect, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { T } from './base';
import { Desenho, Entra, useMovimento } from './prazer';
import { horaDoRelogio } from './tempo';
import { cor, fonte, LARGURA } from './tema';
import { Toque } from './toque';

const PAPEL = '#F6E6EB';
const centro = { width: '100%', maxWidth: LARGURA, alignSelf: 'center' } as const;

/** Tela de mensagens: nome no alto, balões no meio e o campo sempre embaixo. Quem lê com a IA vê que é uma IA o tempo todo. */
export function Chat({ titulo, sub, voltar, children, rodape }: { titulo: string; sub: string; voltar: () => void; children: ReactNode; rodape?: ReactNode }) {
  const lista = useRef<ScrollViewInstance | null>(null);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: cor.branco }} edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <View style={[centro, { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 12, paddingRight: 20, paddingVertical: 8, minHeight: 60 }]}>
          <Toque tipo="voltar" accessibilityRole="button" accessibilityLabel="Voltar" hitSlop={8} onPress={voltar} style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M15 5l-7 7 7 7" stroke={cor.tinta} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
          </Toque>
          <View accessible={false} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: cor.ceuClaro, alignItems: 'center', justifyContent: 'center' }}><Desenho feitas={10} t={34} /></View>
          <View style={{ flex: 1 }}>
            <T tipo="forte">{titulo}</T>
            <T tipo="pequeno">{sub}</T>
          </View>
        </View>
        <ScrollView ref={lista} style={{ flex: 1, backgroundColor: PAPEL }} contentContainerStyle={[centro, { flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: 14, paddingVertical: 16, gap: 8 }]} keyboardShouldPersistTaps="handled" onContentSizeChange={() => lista.current?.scrollToEnd({ animated: false })} onLayout={() => lista.current?.scrollToEnd({ animated: false })}>
          {children}
        </ScrollView>
        {rodape ? <View style={[centro, { paddingHorizontal: 12, paddingVertical: 10, gap: 8 }]}>{rodape}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Balao({ minha, nome, em, fundo, children }: { minha: boolean; /** Só na conversa a três. */ nome?: string; em?: number; fundo?: string; children: string }) {
  const tom = fundo ?? (minha ? cor.sol : cor.branco);
  return (
    <Entra ms={180} style={{ maxWidth: '84%', alignSelf: minha ? 'flex-end' : 'flex-start' }}>
      <View style={{ backgroundColor: tom, borderRadius: 18, borderBottomRightRadius: minha ? 4 : 18, borderBottomLeftRadius: minha ? 18 : 4, paddingHorizontal: 14, paddingTop: 9, paddingBottom: em ? 6 : 9 }}>
        {nome ? <T tipo="forte" style={{ fontSize: 14, lineHeight: 20 }}>{nome}</T> : null}
        <T>{children}</T>
        {em ? <T tipo="pequeno" style={{ fontSize: 12, lineHeight: 16, alignSelf: 'flex-end', color: minha ? cor.tinta : cor.texto2 }}>{horaDoRelogio(em)}</T> : null}
      </View>
    </Entra>
  );
}

/** Aviso no meio da conversa, como a data nos aplicativos de mensagem. */
export function Recado({ children }: { children: string }) {
  return (
    <View style={{ alignSelf: 'center', maxWidth: '92%', backgroundColor: cor.solClaro, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, marginVertical: 4 }}>
      <T tipo="pequeno" style={{ textAlign: 'center', color: cor.tinta }}>{children}</T>
    </View>
  );
}

/** Resposta pronta para tocar, embaixo da mensagem. */
export function Pronta({ texto, onPress }: { texto: string; onPress: () => void }) {
  return (
    <Toque tipo="escolha" accessibilityRole="radio" accessibilityState={{ checked: false }} onPress={onPress} style={({ pressed }) => ({ alignSelf: 'stretch', minHeight: 46, justifyContent: 'center', backgroundColor: pressed ? cor.solClaro : cor.branco, borderWidth: 1.5, borderColor: cor.tinta, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 9 })}>
      <T style={{ textAlign: 'center' }}>{texto}</T>
    </Toque>
  );
}

/** Três pontinhos enquanto a outra ponta escreve. */
export function Digitando() {
  const mover = useMovimento();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!mover) return;
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
    a.start();
    return () => a.stop();
  }, [mover, v]);
  return (
    <View accessible accessibilityLabel="Digitando" style={{ alignSelf: 'flex-start', flexDirection: 'row', gap: 5, backgroundColor: cor.branco, borderRadius: 18, borderBottomLeftRadius: 4, paddingHorizontal: 16, paddingVertical: 15 }}>
      {[0, 1, 2].map((i) => (
        <Animated.View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: cor.texto2, opacity: v.interpolate({ inputRange: [0, 0.15 + i * 0.2, 0.35 + i * 0.2, 1], outputRange: [0.3, 1, 0.3, 0.3] }) }} />
      ))}
    </View>
  );
}

/** Campo de mensagem com o botão redondo de enviar. Cresce com o texto até um limite. */
export function Compositor({ rotulo, valor, mudar, dica, maximo, enviar, leitura = 'Enviar' }: { rotulo: string; valor: string; mudar: (t: string) => void; dica: string; maximo: number; enviar: () => void; /** O nome do botão para leitor de tela. */ leitura?: string }) {
  const [altura, setAltura] = useState(0);
  const campo = useRef<ComponentRef<typeof TextInput> | null>(null);
  // No navegador, o campo é medido solto, uma vez por mudança do texto. Medir já com a altura aplicada fazia
  // cada medida pedir outra, um pouco maior, quando a tela estava com zoom, e o app parava.
  useLayoutEffect(() => {
    const el = Platform.OS === 'web' ? (campo.current as unknown as HTMLTextAreaElement | null) : null;
    if (!el) return;
    const antes = el.style.height;
    el.style.height = 'auto';
    setAltura(el.scrollHeight);
    el.style.height = antes;
  }, [valor]);
  const pode = !!valor.trim();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
      <TextInput
        ref={campo}
        accessibilityLabel={rotulo}
        value={valor}
        onChangeText={mudar}
        placeholder={dica}
        placeholderTextColor={cor.texto2}
        multiline
        numberOfLines={1}
        maxLength={maximo}
        // No teclado do computador, Enter envia e Shift com Enter pula a linha.
        onKeyPress={(x) => {
          const k = x.nativeEvent as unknown as KeyboardEvent;
          if (Platform.OS !== 'web' || k.key !== 'Enter' || k.shiftKey || k.isComposing) return;
          x.preventDefault();
          if (pode) enviar();
        }}
        style={{ flex: 1, fontFamily: fonte.corpo, fontSize: 16, lineHeight: 22, color: cor.tinta, backgroundColor: cor.cinza, borderRadius: 24, borderWidth: 1, borderColor: cor.linha, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12, height: Platform.OS === 'web' ? Math.min(132, Math.max(48, valor ? altura + 2 : 48)) : undefined, minHeight: 48, maxHeight: 132, textAlignVertical: 'center' }}
      />
      <Toque accessibilityRole="button" accessibilityLabel={leitura} accessibilityState={{ disabled: !pode }} disabled={!pode} onPress={enviar} style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: cor.tinta, opacity: pode ? (pressed ? 0.75 : 1) : 0.35 })}>
        <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M3.5 20.5l18-8.5-18-8.5v6.6l11 1.9-11 1.9z" fill={cor.branco} /></Svg>
      </Toque>
    </View>
  );
}
