import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as A from '../core/acoes';
import { rodadaPronta, suspenso } from '../core/casal';
import { inicioDoDia } from '../core/momentos';
import { marcarEtapa, planoGratis, type EtapaPlano } from '../core/plano';
import { GRUPOS } from '../content/grupos';
import { agendar } from '../nativo/avisos';
import { Aviso, useFechados } from '../ui/aviso';
import { Bloco, Botao, Campo, Escolha, T, Tela } from '../ui/base';
import { Celebracao, Desenho, Entra } from '../ui/prazer';
import { combinados, contar } from '../core/descobertas';
import { useLoja } from '../ui/loja';
import { dataCurta, diaHora } from '../ui/tempo';
import { cor } from '../ui/tema';
import { useProximo } from './escolher';

const MOTIVO: Record<EtapaPlano, [string, string, string]> = {
  tema2: ['Um tema novo, escolhido por você', 'São 10 perguntas, no seu ritmo.', 'Responder'],
  bom: ['O que foi bom nesta semana?', 'Uma frase basta.', 'Escrever'],
  relatorio: ['O retrato da semana está pronto', 'Veja o que mudou e conversem, se quiserem.', 'Abrir o retrato'],
  tema3: ['Mais um tema e a situação dos pedidos', 'São 10 perguntas, no seu ritmo.', 'Responder'],
  balanco: ['Nossos primeiros dias', 'O que vocês fizeram juntos até aqui.', 'Ver'],
};

/** Cartão da tela inicial: um motivo de volta por vez, com a data final sempre à vista. `semData`: outro aviso da tela já diz até quando vai. */
export function CartaoPlano({ semData }: { semData?: boolean }) {
  const { e, eu, agora } = useLoja();
  const nav = useNavigation();
  const p = planoGratis(e, eu, agora);
  const proximo = useProximo();
  const { fechou, fechar } = useFechados();
  // Fechado, volta no dia seguinte: a data final não some até o fim.
  const chave = p && `g${p.ate}-${p.dia}`;
  if (!p || fechou(chave!)) return null;
  const m = p.atual && MOTIVO[p.atual];
  if (semData && !m) return null;
  const abrir = () => {
    if (p.atual === 'relatorio') nav.navigate('Casa', { aba: 'relatorio' });
    else if (p.atual === 'bom') nav.navigate('Bom');
    else if (p.atual === 'balanco') nav.navigate('Balanco');
    else proximo?.ir();
  };
  return (
    <Aviso quando={semData ? undefined : `Dia ${p.dia} de ${p.total} grátis. Vai até ${dataCurta(p.ate)}, sem cartão e sem cobrança automática.`} titulo={m?.[0]} fechar={() => fechar(chave!)}>
      {m ? (
        <>
          <T>{m[1]}</T>
          <Botao texto={m[2]} onPress={abrir} />
        </>
      ) : null}
    </Aviso>
  );
}

export function Bom() {
  const nav = useNavigation();
  const { e, eu, agir, fazer } = useLoja();
  const [texto, setTexto] = useState('');
  const [levar, setLevar] = useState(false);
  const comPar = e.casal.ativo && !suspenso(e);
  const guardar = () => {
    const s = agir((x, em) => {
      const lido = A.conferirTexto(x, eu, texto);
      x.pessoas[eu].guardados.push({ id: String(em), texto: A.limparTexto(x, eu, texto), em, de: 'bom' });
      marcarEtapa(x, eu, 'bom');
      return lido;
    });
    // A frase só chega ao outro celular pelo servidor. Com sinal de violência ou de sofrimento, fica só com a pessoa.
    if (comPar && levar && !s.violencia && !s.vida) fazer('podeLevar', { texto, g: 1 });
    if (s.vida || s.violencia) nav.navigate('Contatos');
    else nav.navigate('Casa');
  };
  return (
    <Tela voltar rodape={<Botao texto="Guardar" desligado={!texto.trim()} onPress={guardar} />}>
      <T tipo="titulo">O que foi bom nesta semana?</T>
      <Campo rotulo="Algo bom desta semana" valor={texto} mudar={setTexto} dica="Uma frase sua" maximo={200} />
      {comPar ? <Escolha quadrado marcado={levar} texto="Pode levar: mostrar esta frase ao meu par no Retrato" onPress={() => setLevar(!levar)} /> : null}
      <T tipo="pequeno">Sem essa marca, só você vê.</T>
    </Tela>
  );
}

export function Balanco() {
  const nav = useNavigation();
  const { e, eu, agora, agir } = useLoja();
  const p = planoGratis(e, eu, agora);
  const casa = () => nav.navigate('Casa');
  if (!p) return <Tela voltar={casa}><T>Esta página abre durante os dias grátis.</T></Tela>;
  const juntos = GRUPOS.filter((g) => !g.opcional && e.casal.niveis[g.id]).length;
  const feitas = combinados(e);
  return (
    <Celebracao
      o="balanco"
      dados={{ total: String(p.total), temas: contar(juntos, 'tema', 'temas'), combinados: contar(feitas.length, 'combinado', 'combinados'), dias: p.dia > 1 ? String(p.dia - 1) : undefined }}
      arte={<Entra de="dentro" ms={1200}><Desenho feitas={10} t={150} /></Entra>}
      seguir={() => { agir((x) => marcarEtapa(x, eu, 'balanco')); casa(); }}
    >
      <Entra espera={700}><Bloco fundo={cor.branco}><T tipo="titulo">{juntos} {juntos === 1 ? 'tema respondido' : 'temas respondidos'} pelos dois</T></Bloco></Entra>
      <Entra espera={900}><Bloco fundo={cor.branco}>
        <T tipo="titulo">{feitas.length} {feitas.length === 1 ? 'combinado' : 'combinados'} de vocês</T>
        {feitas.map((x) => <T key={x.id}>{x.proposta ?? x.texto}</T>)}
      </Bloco></Entra>
      {e.casal.frases.length ? <Entra espera={1100}><Bloco fundo={cor.branco}>
        <T tipo="sub">Frases que vocês dividiram</T>
        {e.casal.frases.map((f) => <T key={f.id}>“{f.texto}” ({e.pessoas[f.de].apelido})</T>)}
      </Bloco></Entra> : null}
      <Bloco fundo={cor.branco}>
        <T>O período grátis vai até {dataCurta(p.ate)}. Depois disso, vocês veem o preço e decidem se querem assinar. O que já foi salvo continua visível.</T>
      </Bloco>
    </Celebracao>
  );
}
