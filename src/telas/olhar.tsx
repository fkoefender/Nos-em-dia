import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { OLHAR } from '../content/juntos';
import * as A from '../core/acoes';
import { config } from '../core/config';
import { pedeCuidado } from '../core/descobertas';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import { Bloco, Botao, Campo, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { useRascunho } from '../ui/rascunho';
import { dataCurta } from '../ui/tempo';
import { cor } from '../ui/tema';
import { Apagar } from './historia';

type Curso = { passo: number; textos: string[]; segundos: number };
const NOVO: Curso = { passo: 0, textos: ['', '', ''], segundos: 0 };
const CHAVE = 'olhar';

/** Escrita curta, só da pessoa. O relógio nunca corta, nenhuma IA lê, e nada sai do aparelho. */
export function Olhar() {
  const nav = useNavigation();
  const { e, eu, p, agora, agir } = useLoja();
  const [c, setC] = useState<Curso>(() => lerRascunho<Curso>(p, CHAVE) ?? NOVO);
  const [guardou, setGuardou] = useState(false);
  const { passo, textos, segundos } = c;
  const total = OLHAR.perguntas.length;
  const mudar = (x: Partial<Curso>) => setC((y) => ({ ...y, ...x }));
  useRascunho<Curso>(passo && textos.some((t) => t.trim()) ? c : null, (x) => agir((y, em) => guardarRascunho(y, eu, CHAVE, x, em)));
  const escrevendo = passo > 0;
  useEffect(() => {
    if (!escrevendo) return;
    const t = setInterval(() => setC((y) => ({ ...y, segundos: y.segundos + 5 })), 5000);
    return () => clearInterval(t);
  }, [escrevendo]);

  if (pedeCuidado(e, eu, agora)) {
    return (
      <Tela voltar ajuda titulo={OLHAR.nome}>
        <T tipo="titulo">Este exercício não está disponível agora</T>
        <T>Em Ajuda há com quem conversar, por telefone ou por mensagem.</T>
      </Tela>
    );
  }
  if (!passo) {
    const antigos = [...(p.olhares ?? [])].reverse();
    return (
      <Tela voltar ajuda titulo={OLHAR.nome} rodape={<Botao texto="Começar a escrever" onPress={() => { setGuardou(false); setC({ ...NOVO, passo: 1 }); }} />}>
        {guardou ? <Bloco fundo={cor.solClaro}><T tipo="forte">Guardado, só para você.</T></Bloco> : null}
        <T tipo="titulo">{OLHAR.abertura}</T>
        <T>São {total} perguntas em cerca de {config.olharMinutos} minutos. {OLHAR.privado}</T>
        <T tipo="pequeno">{OLHAR.cuidado}</T>
        {antigos.length ? <T tipo="sub" style={{ marginTop: 10 }}>O que você já escreveu</T> : null}
        {antigos.map((o) => (
          <Bloco key={o.id}>
            <T tipo="pequeno">{dataCurta(o.em)}</T>
            {o.textos.map((t, i) => (t ? <View key={i} style={{ gap: 2 }}><T tipo="pequeno">{OLHAR.perguntas[i]}</T><T>{t}</T></View> : null))}
            <Apagar tipo="olhar" id={o.id} nome={`o texto de ${dataCurta(o.em)}`} />
          </Bloco>
        ))}
      </Tela>
    );
  }
  const texto = textos[passo - 1];
  const seguir = () => {
    const s = agir((x) => A.conferirTexto(x, eu, texto));
    if (s.violencia || s.vida) {
      setC(NOVO);
      return nav.navigate('Contatos');
    }
    if (passo < total) return mudar({ passo: passo + 1 });
    agir((x, em) => void (x.pessoas[eu].olhares ??= []).push({ id: A.novoId(), em, textos: textos.map((t) => A.limparTexto(x, eu, t)) }));
    setC(NOVO);
    setGuardou(true);
  };
  return (
    <Tela
      voltar={() => mudar({ passo: passo - 1 })}
      ajuda
      titulo={OLHAR.nome}
      rodape={<Botao texto={passo < total ? 'Próxima pergunta' : 'Guardar só para mim'} desligado={!textos.some((t) => t.trim())} onPress={seguir} />}
    >
      <T tipo="pequeno">{OLHAR.tempo(config.olharMinutos - Math.floor(segundos / 60))}</T>
      <T tipo="titulo">{OLHAR.perguntas[passo - 1]}</T>
      <Campo key={passo} rotulo={OLHAR.perguntas[passo - 1]} valor={texto} mudar={(t) => mudar({ textos: textos.map((y, i) => (i === passo - 1 ? t : y)) })} dica="Escreva do seu jeito" linhas={9} maximo={2000} />
      <T tipo="pequeno">Pergunta {passo} de {total}. Se sair, o texto fica guardado aqui.</T>
    </Tela>
  );
}
