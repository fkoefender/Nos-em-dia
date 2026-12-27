import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AVISOS_JUNTOS, JUNTOS } from '../content/juntos';
import * as A from '../core/acoes';
import { config } from '../core/config';
import { diasDaPergunta, type ComData } from '../core/juntos';
import { agendar, pedirPermissao } from '../nativo/avisos';
import { Aviso, useFechados } from './aviso';
import { Bloco, Botao, Escolha, NO_NAVEGADOR, T } from './base';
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

/** O que cada notificação é, como ela aparece e o que o celular respondeu. */
function Escolher({ tipo }: { tipo: ComData }) {
  const { p } = useLoja();
  const { ligado, mudar, recado, texto } = useAviso(tipo);
  const N = AVISOS_JUNTOS;
  return (
    <>
      <Escolha quadrado marcado={ligado} texto={texto} onPress={() => void mudar(!ligado)} />
      {ligado ? (
        <>
          <T tipo="pequeno">{N.assim}</T>
          <Bloco fundo={cor.tinta} style={{ gap: 4 }}>
            <T tipo="forte" style={{ color: cor.branco }}>{N.titulos[tipo === 'pergunta' ? 'pergunta' : 'marcar']}</T>
            {tipo === 'cartao' ? <T style={{ color: cor.branco }}>{`${N.sim}    ${N.nao}`}</T> : null}
          </Bloco>
        </>
      ) : p.avisos.ligados ? null : <T tipo="pequeno">{N.liga}</T>}
      {recado ? <T tipo="forte">{recado}</T> : null}
    </>
  );
}

/** As duas escolhas em Notificações e widget, cada uma com o nome da página dela. Aparecem mesmo com as outras notificações desligadas. */
export function EscolhasDeJuntos() {
  return (
    <>
      <T tipo="sub" style={{ marginTop: 12 }}>{JUNTOS.titulo}</T>
      {(['cartao', 'pergunta'] as const).map((tipo) => (
        <View key={tipo} style={{ gap: 10, marginTop: 4 }}>
          <T tipo="forte">{JUNTOS[tipo].nome}</T>
          <Escolher tipo={tipo} />
        </View>
      ))}
      <T tipo="pequeno">{AVISOS_JUNTOS.so}</T>
    </>
  );
}

/** Na própria página, o convite para ligar o aviso da pergunta ou da brincadeira. Fechado no X, a escolha continua em Notificações e widget. */
export function AvisosDeJuntos({ tipo }: { tipo: ComData }) {
  const nav = useNavigation();
  const { p } = useLoja();
  const { fechou, fechar } = useFechados();
  const { texto } = useAviso(tipo);
  const N = AVISOS_JUNTOS;
  const id = `fixo:avisar-${tipo}`;
  if (fechou(id)) return null;
  return (
    <Aviso fundo={null} titulo={N.titulo} fechar={() => fechar(id)}>
      {tipo === 'cartao' ? <T>{N.cartaoComo}</T> : null}
      {p.logada ? <Escolher tipo={tipo} /> : (
        <>
          <T>{texto}.</T>
          <T tipo="pequeno">{N.conta}</T>
          <Botao jeito="contorno" texto="Criar minha conta" onPress={() => nav.navigate('Login', { volta: true })} />
        </>
      )}
      <T tipo="pequeno">{N.so} {N.onde}{NO_NAVEGADOR ? ` ${N.previa}` : ''}</T>
    </Aviso>
  );
}
