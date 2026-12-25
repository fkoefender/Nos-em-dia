import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { AVISOS_JUNTOS, JUNTOS } from '../content/juntos';
import * as A from '../core/acoes';
import { config } from '../core/config';
import { diasDaPergunta, type ComData } from '../core/juntos';
import { agendar, pedirPermissao } from '../nativo/avisos';
import { Bloco, Botao, Escolha, T } from './base';
import { useLoja } from './loja';
import { cor } from './tema';

function useAviso(tipo: ComData) {
  const { e, eu, p, agora, agir } = useLoja();
  const [recado, setRecado] = useState('');
  const quer = !!p.avisos.juntos?.includes(tipo);
  const ligado = quer && p.logada && p.avisos.ligados;
  // Nos dias da brincadeira, o aviso dela vem no lugar do da pergunta.
  const tomados = p.avisos.juntos?.includes('cartao') ? config.juntos.avisos.marcar.dias : [];
  const texto = tipo === 'cartao' ? AVISOS_JUNTOS.cartao : AVISOS_JUNTOS.pergunta(diasDaPergunta(e, agora).filter((d) => !tomados.includes(d)));
  const mudar = async (sim: boolean) => {
    setRecado('');
    const liberou = !sim || p.avisos.ligados || (await pedirPermissao().catch(() => false));
    const novo = agir((x, em) => {
      const a = x.pessoas[eu].avisos;
      a.juntos = [...(a.juntos ?? []).filter((t) => t !== tipo), ...(sim && liberou ? [tipo] : [])];
      A.guardarRotina(x, eu, a.porDia, a.rotina, sim && liberou, em);
      return x;
    });
    agendar(novo, eu).catch(() => {});
    if (!liberou) setRecado(AVISOS_JUNTOS.negou);
  };
  return { ligado, mudar, recado, texto };
}

/** As duas escolhas em Notificações e widget, para mudar tudo num lugar só. */
export function EscolhasDeJuntos() {
  const [pergunta, cartao] = [useAviso('pergunta'), useAviso('cartao')];
  return (
    <>
      <T tipo="forte" style={{ marginTop: 6 }}>{JUNTOS.titulo}</T>
      <Escolha quadrado marcado={pergunta.ligado} texto={pergunta.texto} onPress={() => void pergunta.mudar(!pergunta.ligado)} />
      <Escolha quadrado marcado={cartao.ligado} texto={cartao.texto} onPress={() => void cartao.mudar(!cartao.ligado)} />
    </>
  );
}

/** Liga e desliga, na própria página, o aviso da pergunta ou do cartão. Só vale para a pessoa, e o texto não entrega o assunto. */
export function AvisosDeJuntos({ tipo }: { tipo: ComData }) {
  const nav = useNavigation();
  const { p } = useLoja();
  const { ligado, mudar, recado, texto } = useAviso(tipo);
  const N = AVISOS_JUNTOS;
  return (
    <Bloco>
      <T tipo="sub">{N.titulo}</T>
      {tipo === 'cartao' ? <T>{N.cartaoComo}</T> : null}
      {p.logada ? <Escolha quadrado marcado={ligado} texto={texto} onPress={() => void mudar(!ligado)} /> : (
        <>
          <T>{texto}.</T>
          <T tipo="pequeno">{N.conta}</T>
          <Botao jeito="contorno" texto="Criar minha conta" onPress={() => nav.navigate('Login', { volta: true })} />
        </>
      )}
      {ligado ? (
        <>
          <T tipo="pequeno">{N.assim}</T>
          <Bloco fundo={cor.tinta} style={{ gap: 4 }}>
            <T tipo="forte" style={{ color: cor.branco }}>{N.titulos[tipo === 'pergunta' ? 'pergunta' : 'marcar']}</T>
            {tipo === 'cartao' ? <T style={{ color: cor.branco }}>{`${N.sim}    ${N.nao}`}</T> : null}
          </Bloco>
        </>
      ) : p.logada && !p.avisos.ligados ? <T tipo="pequeno">{N.liga}</T> : null}
      {recado ? <T tipo="forte">{recado}</T> : null}
      <T tipo="pequeno">{N.so}{config.previa ? ` ${N.previa}` : ''}</T>
    </Bloco>
  );
}
