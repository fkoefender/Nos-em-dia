import { useState } from 'react';
import { DENUNCIA } from '../content/textos';
import { config } from '../core/config';
import { Bloco, Botao, T } from '../ui/base';
import { useLoja } from '../ui/loja';
import { cor } from '../ui/tema';

/** Exigência do Google Play para IA: denunciar sem sair do app. Vai só a fala da IA, sem ligar à pessoa. */
export function Denunciar({ fala }: { fala: string }) {
  const { sinc } = useLoja();
  const [aberto, setAberto] = useState(false);
  const [recado, setRecado] = useState('');
  if (recado) return <T tipo="pequeno">{recado}</T>;
  if (!aberto) return <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto="Denunciar esta fala da IA" onPress={() => setAberto(true)} />;
  const enviar = async (motivo: string) => {
    const foi = config.previa || (await sinc.denunciar(fala, motivo));
    setRecado(foi ? `${DENUNCIA.obrigado}${config.previa ? ' Na prévia, nada é enviado.' : ''}` : DENUNCIA.semRede);
  };
  return (
    <Bloco fundo={cor.ceuClaro}>
      <T tipo="forte">O que há de errado nesta fala?</T>
      <T tipo="pequeno">{DENUNCIA.oQueVai}</T>
      {Object.entries(DENUNCIA.motivos).map(([id, t]) => <Botao key={id} jeito="contorno" texto={t} onPress={() => void enviar(id)} />)}
      <Botao jeito="texto" texto="Voltar" onPress={() => setAberto(false)} />
    </Bloco>
  );
}
