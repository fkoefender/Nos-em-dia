import { useState } from 'react';
import Svg, { Path } from 'react-native-svg';
import * as A from '../core/acoes';
import { contarAcao } from '../core/preencher';
import type { AcaoContada } from '../core/tipos';
import { Bloco, Botao, T } from './base';
import { useLoja } from './loja';
import { cor } from './tema';
import { Toque } from './toque';

const CONTA: Partial<Record<Parameters<typeof A.apagarItem>[2], AcaoContada>> = { combinado: 'combinados:apagou', sonho: 'sonhos:apagou', guardado: 'escritos:apagou', olhar: 'momentos:apagou' };

/** Apaga um item só, depois de a pessoa confirmar. */
export function Apagar({ tipo, id, nome, icone }: { tipo: Parameters<typeof A.apagarItem>[2]; id: string; nome: string; /** Uma lixeira no lugar da palavra. */ icone?: boolean }) {
  const { eu, agir, fazer } = useLoja();
  const [certeza, setCerteza] = useState(false);
  const apagar = () => {
    // O item some por inteiro. Fica só que esta pessoa já apagou algo desse tipo, sem dizer o quê.
    const conta = CONTA[tipo];
    if (conta) agir((x) => contarAcao(x, eu, conta));
    if (tipo === 'combinado' || tipo === 'frase') fazer('apagarDoCasal', { tipo, id });
    else agir((x) => A.apagarItem(x, eu, tipo, id));
  };
  if (!certeza && icone) return (
    <Toque accessibilityRole="button" accessibilityLabel={`Apagar ${nome}`} onPress={() => setCerteza(true)} style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
      <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5" stroke={cor.texto2} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
    </Toque>
  );
  if (!certeza) return <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto="Apagar" leitura={`Apagar ${nome}`} onPress={() => setCerteza(true)} />;
  return (
    <Bloco fundo={icone ? cor.branco : cor.solClaro} style={icone ? { width: '100%' } : undefined}>
      <T>{tipo === 'combinado' ? 'Este combinado e o agradecimento somem do app para vocês dois. Não dá para desfazer.' : tipo === 'guardado' || tipo === 'olhar' ? 'Este trecho some do app. Não dá para desfazer.' : 'Some do app, também do que aparece para o seu par. Não dá para desfazer.'}</T>
      <Botao texto="Apagar agora" onPress={apagar} />
      <Botao jeito="texto" texto="Voltar" onPress={() => setCerteza(false)} />
    </Bloco>
  );
}
