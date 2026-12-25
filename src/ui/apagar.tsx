import { useState } from 'react';
import * as A from '../core/acoes';
import { Bloco, Botao, T } from './base';
import { useLoja } from './loja';
import { cor } from './tema';

/** Apaga um item só, depois de a pessoa confirmar. */
export function Apagar({ tipo, id, nome }: { tipo: Parameters<typeof A.apagarItem>[2]; id: string; nome: string }) {
  const { eu, agir, fazer } = useLoja();
  const [certeza, setCerteza] = useState(false);
  if (!certeza) return <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto="Apagar" leitura={`Apagar ${nome}`} onPress={() => setCerteza(true)} />;
  return (
    <Bloco fundo={cor.solClaro}>
      <T>{tipo === 'combinado' ? 'Este combinado e o agradecimento somem do app para vocês dois. Não dá para desfazer.' : tipo === 'guardado' || tipo === 'olhar' ? 'Este trecho some do app. Não dá para desfazer.' : 'Some do app, também do que aparece para o seu par. Não dá para desfazer.'}</T>
      <Botao texto="Apagar agora" onPress={() => (tipo === 'combinado' || tipo === 'frase' ? fazer('apagarDoCasal', { tipo, id }) : agir((x) => A.apagarItem(x, eu, tipo, id)))} />
      <Botao jeito="texto" texto="Voltar" onPress={() => setCerteza(false)} />
    </Bloco>
  );
}
