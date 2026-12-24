import { Outfit_600SemiBold } from '@expo-google-fonts/outfit/600SemiBold';
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { DefaultTheme, NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { config } from './src/core/config';
import { nomeDaTela } from './src/core/toques';
import { Casa } from './src/telas/casa';
import { Entrada, Permissoes, Protecao } from './src/telas/entrada';
import { Checagem, Contatos, Perguntas, Resumo } from './src/telas/perguntas';
import { Contestar } from './src/telas/contestar';
import { Respostas, Separada, Tema } from './src/telas/tema';
import { Bom, Balanco, Proximo } from './src/telas/plano';
import { Ativar } from './src/telas/ativar';
import { Guardado } from './src/telas/relatorio';
import { Creditos } from './src/telas/limite';
import { TelaTrio } from './src/telas/trio';
import { Planos } from './src/telas/planos';
import { Conectar, Convite, Login } from './src/telas/vinculo';
import { Lembretes, Momentos } from './src/telas/voce';
import { abreComPerguntas, novaAbertura } from './src/ui/abertura';
import { ProvedorLoja, useLoja } from './src/ui/loja';
import { BarraPrevia } from './src/ui/previa';
import type { Rotas } from './src/ui/rotas';
import { telaAberta } from './src/ui/toque';
import { cor } from './src/ui/tema';

const Pilha = createNativeStackNavigator<Rotas>();
const tema = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: cor.fundo, text: cor.tinta, primary: cor.tinta } };

function Navegacao() {
  const { p, eu } = useLoja();
  // Com o app já em uso, ele abre nas cinco perguntas e só depois segue para a tela inicial.
  const [inicio] = useState(() => (p.entrou && abreComPerguntas(eu) ? { index: 1, routes: [{ name: 'Casa' as const }, { name: 'Checagem' as const }] } : undefined));
  const nav = useNavigationContainerRef<Rotas>();
  const { top } = useSafeAreaInsets();
  const entrou = p.entrou;
  useEffect(() => {
    let saiu: number | undefined;
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return void (saiu ??= Date.now());
      const fora = saiu === undefined ? 0 : Date.now() - saiu;
      saiu = undefined;
      if (!entrou || fora < config.seguranca.voltaMinutos * 60_000 || nav.getCurrentRoute()?.name === 'Checagem') return;
      novaAbertura();
      abreComPerguntas(eu);
      nav.navigate('Checagem');
    });
    return () => sub.remove();
  }, [entrou, eu, nav]);
  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <StatusBar style={config.previa ? 'light' : 'dark'} />
      {config.previa ? <BarraPrevia nav={nav} /> : <View style={{ height: top }} />}
      <NavigationContainer ref={nav} initialState={inicio} theme={tema} documentTitle={{ enabled: false }} onStateChange={() => telaAberta(nomeDaTela(nav.getCurrentRoute()))} onReady={() => telaAberta(nomeDaTela(nav.getCurrentRoute()))}>
        <Pilha.Navigator initialRouteName={p.entrou ? 'Casa' : 'Entrada'} screenOptions={{ headerShown: false }}>
          <Pilha.Screen name="Entrada" component={Entrada} />
          <Pilha.Screen name="Permissoes" component={Permissoes} />
          <Pilha.Screen name="Protecao" component={Protecao} />
          <Pilha.Screen name="Casa" component={Casa} />
          <Pilha.Screen name="Perguntas" component={Perguntas} />
          <Pilha.Screen name="Checagem" component={Checagem} options={{ gestureEnabled: false }} />
          <Pilha.Screen name="Resumo" component={Resumo} options={{ gestureEnabled: false }} />
          <Pilha.Screen name="Login" component={Login} />
          <Pilha.Screen name="Convite" component={Convite} />
          <Pilha.Screen name="Planos" component={Planos} />
          <Pilha.Screen name="Creditos" component={Creditos} />
          <Pilha.Screen name="Conectar" component={Conectar} />
          <Pilha.Screen name="Grupo" component={Tema} />
          <Pilha.Screen name="Separada" component={Separada} />
          <Pilha.Screen name="Trio" component={TelaTrio} />
          <Pilha.Screen name="Contestar" component={Contestar} />
          <Pilha.Screen name="Respostas" component={Respostas} />
          <Pilha.Screen name="Guardado" component={Guardado} />
          <Pilha.Screen name="Momentos" component={Momentos} />
          <Pilha.Screen name="Lembretes" component={Lembretes} />
          <Pilha.Screen name="Proximo" component={Proximo} />
          <Pilha.Screen name="Bom" component={Bom} />
          <Pilha.Screen name="Balanco" component={Balanco} />
          <Pilha.Screen name="Ativar" component={Ativar} />
          <Pilha.Screen name="Contatos" component={Contatos} />
        </Pilha.Navigator>
      </NavigationContainer>
    </View>
  );
}

export default function App() {
  const [prontas, erro] = useFonts({ Outfit_600SemiBold, Figtree_400Regular, Figtree_600SemiBold });
  if (!prontas && !erro) return null;
  return (
    <SafeAreaProvider>
      <ProvedorLoja>
        <Navegacao />
      </ProvedorLoja>
    </SafeAreaProvider>
  );
}
