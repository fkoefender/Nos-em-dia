import { Outfit_600SemiBold } from '@expo-google-fonts/outfit/600SemiBold';
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { DefaultTheme, NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { config } from './src/core/config';
import { limparPdf } from './src/nativo/pdf';
import { nomeDaTela } from './src/core/toques';
import { Casa } from './src/telas/casa';
import { Entrada, Permissoes, Protecao } from './src/telas/entrada';
import { Checagem, Contatos, Perguntas, Resumo } from './src/telas/perguntas';
import { Escolher } from './src/telas/escolher';
import { Contestar } from './src/telas/contestar';
import { Respostas, Separada, Tema } from './src/telas/tema';
import { Bom, Balanco } from './src/telas/plano';
import { Ativar } from './src/telas/ativar';
import { Configurar } from './src/telas/configurar';
import { Grade } from './src/telas/grade';
import { Combinados } from './src/telas/combinados';
import { Cartao, Juntos } from './src/telas/juntos';
import { Bodas } from './src/telas/bodas';
import { Datas } from './src/telas/datas';
import { Dias } from './src/telas/dias';
import { QuemDeNos } from './src/telas/quem';
import { Olhar } from './src/telas/olhar';
import { Sonhos } from './src/telas/sonhos';
import { RelatorioEmTelas } from './src/telas/emTelas';
import { Retrospectiva } from './src/telas/retrospectiva';
import { MinhasMudancas } from './src/telas/historia';
import { Guardado } from './src/telas/relatorio';
import { Creditos } from './src/telas/limite';
import { TelaTrio } from './src/telas/trio';
import { Planos } from './src/telas/planos';
import { Conectar, Convite, Login } from './src/telas/vinculo';
import { Preenchi } from './src/telas/preenchi';
import { SolNuvem } from './src/telas/solNuvem';
import { Trava } from './src/telas/trava';
import { Ajustes, Lembretes, Momentos } from './src/telas/voce';
import { ProvedorLoja, useLoja } from './src/ui/loja';
import { ouvirFalhas } from './src/ui/falhas';
import { Abrindo } from './src/ui/naoabriu';
import { Protecao as SemTelaBranca } from './src/ui/protecao';
import { BarraPrevia } from './src/ui/previa';
import { ouvirRetrato } from './src/nativo/avisos';
import type { Rotas } from './src/ui/rotas';
import { telaAberta } from './src/ui/toque';
import { cor } from './src/ui/tema';
import { porTema, voltarParaAberta } from './src/ui/voltar';

const Pilha = createNativeStackNavigator<Rotas>();
const tema = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: cor.fundo, text: cor.tinta, primary: cor.tinta } };

function Navegacao() {
  const { p } = useLoja();
  const nav = useNavigationContainerRef<Rotas>();
  const [pronta, setPronta] = useState(false);
  useEffect(() => (pronta && p.entrou ? ouvirRetrato((g) => nav.navigate('Grupo', { g }), () => nav.navigate('Bodas')) : undefined), [pronta, p.entrou, nav]);
  const { top } = useSafeAreaInsets();
  /** As perguntas avisam sozinhas quando começam: a abertura de um tema opcional não entra no registro. */
  const abriu = () => {
    const nome = nomeDaTela(nav.getCurrentRoute());
    telaAberta(nome, nome === 'Perguntas');
  };
  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <StatusBar style={config.previa ? 'light' : 'dark'} />
      {config.previa ? <BarraPrevia nav={nav} /> : <View style={{ height: top }} />}
      <NavigationContainer ref={nav} theme={tema} documentTitle={{ enabled: false }} onStateChange={abriu} onReady={() => { abriu(); setPronta(true); }}>
        <Pilha.Navigator initialRouteName={p.entrou ? 'Casa' : 'Entrada'} screenOptions={{ headerShown: false }} UNSTABLE_router={voltarParaAberta}>
          <Pilha.Screen name="Entrada" component={Entrada} />
          <Pilha.Screen name="Permissoes" component={Permissoes} />
          <Pilha.Screen name="Protecao" component={Protecao} />
          <Pilha.Screen name="Casa" component={Casa} />
          <Pilha.Screen name="Perguntas" component={Perguntas} getId={porTema} />
          <Pilha.Screen name="Escolher" component={Escolher} />
          <Pilha.Screen name="Checagem" component={Checagem} options={{ gestureEnabled: false }} />
          <Pilha.Screen name="Resumo" component={Resumo} getId={porTema} options={{ gestureEnabled: false }} />
          <Pilha.Screen name="Login" component={Login} />
          <Pilha.Screen name="Convite" component={Convite} />
          <Pilha.Screen name="Planos" component={Planos} />
          <Pilha.Screen name="Creditos" component={Creditos} />
          <Pilha.Screen name="Conectar" component={Conectar} />
          <Pilha.Screen name="Grupo" component={Tema} getId={porTema} />
          <Pilha.Screen name="Separada" component={Separada} getId={porTema} />
          <Pilha.Screen name="Trio" component={TelaTrio} />
          <Pilha.Screen name="Contestar" component={Contestar} />
          <Pilha.Screen name="Respostas" component={Respostas} getId={porTema} />
          <Pilha.Screen name="MinhasMudancas" component={MinhasMudancas} />
          <Pilha.Screen name="Guardado" component={Guardado} />
          <Pilha.Screen name="Momentos" component={Momentos} />
          <Pilha.Screen name="Lembretes" component={Lembretes} />
          <Pilha.Screen name="Preenchi" component={Preenchi} />
          <Pilha.Screen name="SolNuvem" component={SolNuvem} />
          <Pilha.Screen name="Bom" component={Bom} />
          <Pilha.Screen name="Balanco" component={Balanco} />
          <Pilha.Screen name="Ativar" component={Ativar} />
          <Pilha.Screen name="Grade" component={Grade} />
          <Pilha.Screen name="Configurar" component={Configurar} />
          <Pilha.Screen name="Combinados" component={Combinados} />
          <Pilha.Screen name="Juntos" component={Juntos} />
          <Pilha.Screen name="Cartao" component={Cartao} />
          <Pilha.Screen name="Dias" component={Dias} />
          <Pilha.Screen name="Datas" component={Datas} />
          <Pilha.Screen name="Bodas" component={Bodas} />
          <Pilha.Screen name="Quem" component={QuemDeNos} />
          <Pilha.Screen name="Retrospectiva" component={Retrospectiva} />
          <Pilha.Screen name="RelatorioEmTelas" component={RelatorioEmTelas} />
          <Pilha.Screen name="Olhar" component={Olhar} />
          <Pilha.Screen name="Sonhos" component={Sonhos} />
          <Pilha.Screen name="Ajustes" component={Ajustes} />
          <Pilha.Screen name="Contatos" component={Contatos} />
        </Pilha.Navigator>
      </NavigationContainer>
    </View>
  );
}

ouvirFalhas();

export default function App() {
  // Uma cópia do PDF dos dados não fica para trás de uma abertura para outra.
  useEffect(limparPdf, []);
  const [prontas, erro] = useFonts({ Outfit_600SemiBold, Figtree_400Regular, Figtree_600SemiBold });
  // As letras podem demorar 12 segundos para desistir. Depois de 2, o app abre com as letras do aparelho.
  const [cansou, setCansou] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setCansou(true), 2000);
    return () => clearTimeout(t);
  }, []);
  if (!prontas && !erro && !cansou) return <Abrindo />;
  return (
    <SafeAreaProvider>
      <SemTelaBranca>
        <ProvedorLoja>
          <Trava><Navegacao /></Trava>
        </ProvedorLoja>
      </SemTelaBranca>
    </SafeAreaProvider>
  );
}
