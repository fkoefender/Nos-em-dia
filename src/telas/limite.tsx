import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { CONVERSA, CREDITOS, permissaoIA } from '../content/textos';
import * as A from '../core/acoes';
import { reais } from '../core/assinatura';
import { config } from '../core/config';
import { comprarCreditos, limiteDeUso, podeComprar, saldo, type Vez } from '../core/conversas';
import { semFesta } from '../core/descobertas';
import { agendar } from '../nativo/avisos';
import { Bloco, Botao, Escolha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { diaHora } from '../ui/tempo';
import { cor } from '../ui/tema';

/** A IA só entra com um sim próprio. Quem não quer segue com as perguntas prontas, sem perder nada. */
export function AceiteIA({ marcado, mudar }: { marcado: boolean; mudar: (v: boolean) => void }) {
  return <Escolha quadrado marcado={marcado} texto={permissaoIA(config.ia)} onPress={() => mudar(!marcado)} />;
}

/** Só aparece quando a pessoa tenta abrir outra conversa. Primeiro a hora que já é dela, depois o crédito. */
export function EsperaConversa({ vez, usar, prontas }: { vez: Exclude<Vez, { pode: true }>; usar: () => void; prontas: () => void }) {
  const nav = useNavigation();
  const { e, eu, p, agora, agir } = useLoja();
  const [recado, setRecado] = useState('');
  if (vez.motivo === 'plano') {
    return (
      <>
        <T tipo="titulo">{CONVERSA.acabouGratis}</T>
        <Botao jeito="contorno" texto="Responder às 5 perguntas" onPress={prontas} />
        <Botao jeito="contorno" texto="Ver os planos" onPress={() => nav.navigate('Planos')} />
        <Botao jeito="contorno" sigiloso texto="Preciso de ajuda agora" onPress={() => nav.navigate('Contatos')} />
      </>
    );
  }
  const barra = limiteDeUso(p, agora);
  const avisar = () => {
    const novo = agir((x, em) => {
      if (!x.pessoas[eu].lembretes.some((l) => l.quando === vez.quando)) A.criarLembrete(x, eu, 'Abrir minha próxima conversa', vez.quando);
      A.atualizarAgenda(x, eu, em);
      return x;
    });
    agendar(novo, eu).catch(() => {});
    setRecado(p.avisos.ligados ? `Combinado. O aviso chega ${diaHora(vez.quando)}.` : 'Ficou nos seus lembretes. Para o celular avisar, ligue as notificações em Você.');
  };
  return (
    <>
      <T tipo="titulo">Sua próxima conversa abre {diaHora(vez.quando)}.</T>
      <T>{CONVERSA.jaFazParte}</T>
      {recado ? <T tipo="forte">{recado}</T> : <Botao jeito="contorno" texto="Me avise" onPress={avisar} />}
      {/* Depois de um relato de medo ou de muita tristeza, nada é oferecido. */}
      {semFesta(e, eu, agora) ? null : barra ? (
        <T>O próximo crédito pode ser usado {diaHora(barra.quando)}.</T>
      ) : (
        <Botao jeito="contorno" texto="Usar 1 crédito agora" onPress={() => (saldo(p) ? usar() : nav.navigate('Creditos'))} />
      )}
      <Botao jeito="contorno" sigiloso texto="Preciso de ajuda agora" onPress={() => nav.navigate('Contatos')} />
      <Bloco fundo={cor.ceuClaro}>
        <T>{CONVERSA.prontas}</T>
        <Botao jeito="contorno" texto="Responder às 5 perguntas" onPress={prontas} />
      </Bloco>
    </>
  );
}

export function Creditos() {
  const nav = useNavigation();
  const { eu, p, agora, agir } = useLoja();
  const [qual, setQual] = useState<number | null>(null);
  const [comprou, setComprou] = useState(false);
  const tem = saldo(p);
  const pacote = config.creditos.pacotes.find((x) => x.quantidade === qual);
  const nome = (n: number) => `${n} ${n === 1 ? 'crédito' : 'créditos'}`;
  if (comprou) {
    return (
      <Tela voltar titulo="Créditos" rodape={<Botao texto="Voltar para a conversa" onPress={() => nav.goBack()} />}>
        <T tipo="grande">Você tem {nome(tem)}.</T>
        <T>{CREDITOS.regra(config.creditos.porSemana)}</T>
      </Tela>
    );
  }
  return (
    <Tela voltar titulo="Créditos">
      <T tipo="titulo">{CREDITOS.oQue}</T>
      {tem ? <T tipo="forte">Você tem {nome(tem)}.</T> : null}
      <T>{CREDITOS.regra(config.creditos.porSemana)}</T>
      {config.creditos.pacotes.map((x) => (
        <Escolha key={x.quantidade} marcado={qual === x.quantidade} texto={`${nome(x.quantidade)}, ${reais(x.preco)}`} onPress={() => setQual(x.quantidade)} />
      ))}
      {pacote && !podeComprar(p, pacote.quantidade, agora) ? <T tipo="forte">Cada pessoa compra até {config.creditos.compraPorMes} créditos em 30 dias. Este pacote passa disso agora.</T> : null}
      <Botao
        texto={pacote ? `Comprar ${nome(pacote.quantidade)} por ${reais(pacote.preco)}` : 'Escolha um pacote'}
        desligado={!pacote || !config.previa || !podeComprar(p, pacote.quantidade, agora)}
        onPress={() => setComprou(agir((x, em) => comprarCreditos(x.pessoas[eu], pacote!.quantidade, A.novoId(), em)))}
      />
      <Botao jeito="contorno" texto="Agora não" onPress={() => nav.goBack()} />
      <T tipo="pequeno">{config.previa ? 'Na prévia, a compra é simulada e nada é cobrado.' : 'A compra ainda não está aberta nesta versão.'}</T>
      <T tipo="pequeno">{CREDITOS.devolver(config.creditos.devolverDias)} {CREDITOS.privado}</T>
    </Tela>
  );
}
