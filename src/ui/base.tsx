import { createContext, useState, type ReactNode, type RefObject, useContext } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import type { VisaoGrupo } from '../core/casal';
import { config } from '../core/config';
import { cor, fonte, LARGURA } from './tema';
import { Toque } from './toque';

/** A prévia aberta no navegador: ali senha, calendário e notificação são de mentira. Instalada no celular, até a prévia usa os de verdade. */
export const NO_NAVEGADOR = config.previa && Platform.OS === 'web';

export function Tela({ children, fundo = cor.fundo, voltar, titulo, ajuda, rodape, rolar = true, rolagem }: { /** Para levar a pessoa a uma parte da tela. */ rolagem?: RefObject<ScrollViewInstance | null>; /** Link para a Ajuda no alto, igual ao das abas. */ ajuda?: boolean; children: ReactNode; fundo?: string; voltar?: boolean | (() => void); titulo?: string; rodape?: ReactNode; rolar?: boolean }) {
  const nav = useNavigation();
  const topo = (voltar || titulo) && (
    <View style={[s.topo, !voltar && { paddingLeft: 20 }]}>
      {voltar ? (
        <Toque tipo="voltar" accessibilityRole="button" accessibilityLabel="Voltar" hitSlop={8} style={s.voltar} onPress={() => (typeof voltar === 'function' ? voltar() : nav.goBack())}>
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Path d="M15 5l-7 7 7 7" stroke={cor.tinta} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Toque>
      ) : null}
      {titulo ? <T tipo="forte" style={{ flex: 1 }}>{titulo}</T> : null}
      {ajuda ? (
        <Toque sigiloso accessibilityRole="button" onPress={() => nav.navigate('Contatos')} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}>
          <T tipo="forte" style={{ fontSize: 15 }}>Ajuda</T>
        </Toque>
      ) : null}
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: fundo }} edges={useContext(NaAba) ? LADOS : EDGES}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {topo}
        {rolar ? (
          <ScrollView ref={rolagem} contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        ) : (
          <View style={[s.conteudo, { flex: 1 }]}>{children}</View>
        )}
        {rodape ? <View style={s.rodape}>{rodape}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const LADOS = ['left', 'right'] as const;
const EDGES = [...LADOS, 'bottom'] as const;
/** Dentro das abas, quem já deixa livre a faixa de baixo do celular é a barra delas. */
export const NaAba = createContext(false);

type Tipo = 'grande' | 'titulo' | 'sub' | 'forte' | 'corpo' | 'pequeno';
/** Sobre rosa forte ou coral, o texto pequeno escurece: na cor de sempre, o contraste fica abaixo do recomendado para leitura. */
const SobreForte = createContext(false);
export const FundoForte = ({ fundo, children }: { fundo?: string; children: ReactNode }) => <SobreForte.Provider value={fundo === cor.ceu || fundo === cor.coral}>{children}</SobreForte.Provider>;
export function T({ tipo = 'corpo', children, style, cresce }: { tipo?: Tipo; children: ReactNode; style?: StyleProp<TextStyle>; /** Até quanto a letra grande do celular aumenta este texto, onde não há espaço para mais. */ cresce?: number }) {
  const forte = useContext(SobreForte);
  const cabecalho = tipo === 'grande' || tipo === 'titulo' || tipo === 'sub';
  return (
    <Text accessibilityRole={cabecalho ? 'header' : undefined} maxFontSizeMultiplier={cresce} style={[tipos[tipo], forte && tipo === 'pequeno' && { color: cor.tinta }, style]}>
      {children}
    </Text>
  );
}

export function Botao({ texto, embaixo, onPress, jeito = 'cheio', desligado, style, leitura, sigiloso }: { /** Uma segunda linha, pequena: de qual tema o botão fala. */ embaixo?: string; /** O toque não entra no registro. */ sigiloso?: boolean; texto: string; onPress: () => void; jeito?: 'cheio' | 'contorno' | 'texto'; desligado?: boolean; /** Nome para leitor de tela, quando o texto sozinho não basta. */ leitura?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Toque
      sigiloso={sigiloso}
      accessibilityRole="button"
      accessibilityLabel={leitura}
      accessibilityState={{ disabled: !!desligado }}
      disabled={desligado}
      onPress={onPress}
      style={({ pressed }) => [s.botao, jeito === 'cheio' && s.cheio, jeito === 'contorno' && s.contorno, jeito === 'texto' && s.soTexto, desligado && { opacity: 0.4 }, pressed && { opacity: 0.75 }, style]}
    >
      <Text style={[tipos.forte, { textAlign: 'center', color: jeito === 'cheio' ? cor.branco : cor.tinta }, jeito === 'texto' && { textDecorationLine: 'underline' }]}>{texto}</Text>
      {embaixo ? <Text style={[tipos.pequeno, { textAlign: 'center', color: jeito === 'cheio' ? cor.branco : cor.texto2 }]}>{embaixo}</Text> : null}
    </Toque>
  );
}

export function Campo({ valor, mudar, dica, rotulo, linhas = 3, maximo = 600, foco: jaComFoco, numeros }: { /** Abre o teclado de números. */ numeros?: boolean; /** Já abre com o teclado, quando a pessoa tocou para escrever. */ foco?: boolean; valor: string; mudar: (t: string) => void; dica?: string; rotulo: string; linhas?: number; maximo?: number }) {
  const [foco, setFoco] = useState(false);
  return (
    <TextInput
      accessibilityLabel={rotulo}
      autoFocus={jaComFoco}
      inputMode={numeros ? 'numeric' : undefined}
      value={valor}
      onChangeText={mudar}
      placeholder={dica}
      placeholderTextColor={cor.texto2}
      multiline={linhas > 1}
      numberOfLines={linhas}
      maxLength={maximo}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      style={[s.campo, linhas > 1 && { minHeight: 26 * linhas + 24, textAlignVertical: 'top' }, foco && { borderColor: cor.tinta }]}
    />
  );
}

export function Caixa({ marcada }: { marcada: boolean }) {
  return (
    <View style={[s.caixa, marcada && { backgroundColor: cor.tinta }]}>
      {marcada ? (
        <Svg width={16} height={16} viewBox="0 0 16 16">
          <Path d="M3 8.5l3.2 3L13 4.5" stroke={cor.branco} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      ) : null}
    </View>
  );
}

export function Escolha({ marcado, texto, onPress, quadrado, sigiloso, centro }: { centro?: boolean; sigiloso?: boolean; marcado: boolean; texto: string; onPress: () => void; quadrado?: boolean }) {
  return (
    <Toque tipo="escolha" sigiloso={sigiloso} accessibilityRole={quadrado ? 'checkbox' : 'radio'} accessibilityState={{ checked: marcado }} aria-checked={marcado} onPress={onPress} style={({ pressed }) => [s.escolha, marcado && s.escolhaMarcada, pressed && { opacity: 0.8 }]}>
      {quadrado ? <Caixa marcada={marcado} /> : null}
      <T style={[{ flex: 1 }, centro && { textAlign: 'center' }]}>{texto}</T>
    </Toque>
  );
}

/** O alto de Retrato e de História: o título, o que o lado escolhido mostra e os dois lados. */
export function DoisLados<L extends string>({ titulo, frase, lados, lado, mudar }: { titulo: string; frase: readonly string[]; lados: readonly (readonly [L, string])[]; lado: L; mudar: (l: L) => void }) {
  return (
    <>
      {/* A frase fica ao lado do título e desce só quando a tela é estreita demais. */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 4, marginBottom: 6 }}>
        <T tipo="grande">{titulo}</T>
        <T tipo="pequeno" style={{ flexGrow: 1, flexShrink: 1, flexBasis: 165, fontSize: 13, lineHeight: 17 }}><T tipo="forte" style={{ fontSize: 13, lineHeight: 17 }}>{frase[0]}</T>{frase[1]}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {lados.map(([x, nome]) => <View key={x} style={{ flex: 1 }}><Escolha centro marcado={lado === x} texto={nome} onPress={() => mudar(x)} /></View>)}
      </View>
    </>
  );
}

export function Bloco({ children, fundo, style }: { children: ReactNode; fundo?: string; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.bloco, fundo ? { backgroundColor: fundo } : { borderWidth: 1, borderColor: cor.linha }, style]}><FundoForte fundo={fundo}>{children}</FundoForte></View>;
}

export function Linha({ titulo, detalhe, agora, onPress, esquerda, sigiloso, aberta, solta }: { sigiloso?: boolean; /** Sozinha no quadro, sem o traço de baixo. */ solta?: boolean; titulo: string; detalhe?: string; /** Como está neste momento, embaixo da explicação. */ agora?: string; onPress: () => void; esquerda?: ReactNode; /** Só na linha que abre o conteúdo embaixo dela. */ aberta?: boolean }) {
  return (
    <Toque tipo="link" sigiloso={sigiloso} accessibilityRole="button" accessibilityState={aberta === undefined ? undefined : { expanded: aberta }} onPress={onPress} style={({ pressed }) => [s.linha, solta && { borderBottomWidth: 0 }, pressed && { backgroundColor: cor.ceuClaro }]}>
      {esquerda}
      <View style={{ flex: 1 }}>
        <T tipo="forte">{titulo}</T>
        {detalhe ? <T tipo="pequeno">{detalhe}</T> : null}
        {agora ? <T tipo="pequeno" style={{ color: cor.tinta, marginTop: 4 }}>{agora}</T> : null}
      </View>
      <Svg width={18} height={18} viewBox="0 0 18 18">
        <Path d={aberta === undefined ? 'M7 4l5 5-5 5' : aberta ? 'M4 11l5-5 5 5' : 'M4 7l5 5 5-5'} stroke={cor.texto2} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Toque>
  );
}

let proximoId = 0;
/** Duas pessoas, dois círculos: a distância entre eles é o nível. */
export function Circulos({ visao, largura = 220 }: { visao: Pick<VisaoGrupo, 'situacao' | 'passo'>; largura?: number }) {
  const [id] = useState(() => `c${proximoId++}`);
  const cheio = visao.situacao === 'nivel';
  const meio = cheio ? { alinhados: 17, alinhando: 26, desalinhando: 37, desalinhados: 47 }[visao.passo!] : 27;
  const [xa, xb, r] = [90 - meio, 90 + meio, 38];
  const rotulo = cheio ? { alinhados: 'Dois círculos bem sobrepostos', alinhando: 'Dois círculos se juntando', desalinhando: 'Dois círculos que mal se tocam', desalinhados: 'Dois círculos separados' }[visao.passo!] : 'Dois círculos em contorno';
  const traco = visao.situacao === 'a_confirmar' ? '5 5' : undefined;
  return (
    <Svg width={largura} height={largura * 0.45} viewBox="0 0 180 81" accessibilityLabel={rotulo}>
      <Defs>
        <ClipPath id={id}>
          <Circle cx={xa} cy={40.5} r={r} />
        </ClipPath>
      </Defs>
      {cheio ? (
        <>
          <Circle cx={xa} cy={40.5} r={r} fill={cor.sol} />
          <Circle cx={xb} cy={40.5} r={r} fill={cor.ceu} />
          <G clipPath={`url(#${id})`}>
            <Circle cx={xb} cy={40.5} r={r} fill={cor.coral} />
          </G>
        </>
      ) : (
        [xa, xb].map((x) => <Circle key={x} cx={x} cy={40.5} r={r - 1} fill="none" stroke={visao.situacao === 'a_confirmar' ? cor.tinta : cor.texto2} strokeWidth={2} strokeDasharray={traco} opacity={visao.situacao === 'a_confirmar' ? 1 : 0.45} />)
      )}
    </Svg>
  );
}

export const Sol = ({ t = 40 }: { t?: number }) => (
  <Svg width={t} height={t} viewBox="0 0 40 40">
    <Circle cx={20} cy={20} r={8.5} fill={cor.sol} />
    {Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4;
      return <Path key={i} d={`M${20 + Math.cos(a) * 12.5} ${20 + Math.sin(a) * 12.5}L${20 + Math.cos(a) * 17} ${20 + Math.sin(a) * 17}`} stroke={cor.sol} strokeWidth={3} strokeLinecap="round" />;
    })}
  </Svg>
);
export const Nuvem = ({ t = 40 }: { t?: number }) => (
  <Svg width={t} height={t} viewBox="0 0 40 40">
    <Path d="M11 30a7 7 0 0 1-.6-14A10 10 0 0 1 29.6 15 7.5 7.5 0 0 1 29 30z" fill={cor.ceu} />
  </Svg>
);

export const tipos = StyleSheet.create({
  grande: { fontFamily: fonte.titulo, fontSize: 36, lineHeight: 40, color: cor.tinta },
  titulo: { fontFamily: fonte.titulo, fontSize: 27, lineHeight: 33, color: cor.tinta },
  sub: { fontFamily: fonte.titulo, fontSize: 20, lineHeight: 26, color: cor.tinta },
  forte: { fontFamily: fonte.forte, fontSize: 16, lineHeight: 23, color: cor.tinta },
  corpo: { fontFamily: fonte.corpo, fontSize: 16, lineHeight: 24, color: cor.tinta },
  pequeno: { fontFamily: fonte.corpo, fontSize: 14, lineHeight: 20, color: cor.texto2 },
});
const centro: ViewStyle = { width: '100%', maxWidth: LARGURA, alignSelf: 'center' };
const s = StyleSheet.create({
  topo: { ...centro, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, minHeight: 52 },
  voltar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  conteudo: { ...centro, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32, gap: 16, flexGrow: 1 },
  rodape: { ...centro, paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
  botao: { minHeight: 52, borderRadius: 26, paddingHorizontal: 22, paddingVertical: 12, justifyContent: 'center' },
  cheio: { backgroundColor: cor.tinta },
  contorno: { borderWidth: 1.5, borderColor: cor.tinta },
  soTexto: { minHeight: 44, paddingVertical: 8 },
  campo: { fontFamily: fonte.corpo, fontSize: 16, lineHeight: 24, color: cor.tinta, borderWidth: 1.5, borderColor: cor.linha, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, minHeight: 50, backgroundColor: cor.branco },
  escolha: { flexDirection: 'row', gap: 12, borderWidth: 1.5, borderColor: cor.linha, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, minHeight: 56, alignItems: 'center', backgroundColor: cor.branco },
  escolhaMarcada: { borderColor: cor.tinta, backgroundColor: cor.solClaro },
  caixa: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: cor.tinta, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  bloco: { borderRadius: 20, padding: 18, gap: 10 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: cor.linha, minHeight: 60 },
});
