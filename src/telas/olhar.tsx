import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { OLHAR } from '../content/juntos';
import * as A from '../core/acoes';
import { pedeCuidado } from '../core/descobertas';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import { Bloco, Botao, Campo, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { useRascunho } from '../ui/rascunho';
import { dataCurta } from '../ui/tempo';
import { cor } from '../ui/tema';
import { Apagar } from './historia';

type Curso = { passo: number; textos: string[] };
const NOVO: Curso = { passo: 0, textos: ['', '', ''] };
const CHAVE = 'olhar';

type Escrito = { id: string; em: number; textos: string[] };
/** O que a pessoa quer lembrar vem primeiro: é a parte que serve para a próxima vez. */
function Guardado({ o }: { o: Escrito }) {
  const lembrar = o.textos.at(-1);
  return (
    <Bloco>
      <T tipo="pequeno">{dataCurta(o.em)}</T>
      {lembrar ? <Bloco fundo={cor.solClaro}><T tipo="forte">{OLHAR.lembrar}</T><T>{lembrar}</T></Bloco> : null}
      {o.textos.slice(0, -1).map((t, i) => (t ? <View key={i} style={{ gap: 2 }}><T tipo="pequeno">{OLHAR.perguntas[i]}</T><T>{t}</T></View> : null))}
      <Apagar tipo="olhar" id={o.id} nome={`o texto de ${dataCurta(o.em)}`} />
    </Bloco>
  );
}

/** Escrita curta, só da pessoa. Sem relógio, nenhuma IA lê, e nada sai do aparelho. */
export function Olhar() {
  const nav = useNavigation();
  const { e, eu, p, agora, agir } = useLoja();
  const [c, setC] = useState<Curso>(() => lerRascunho<Curso>(p, CHAVE) ?? NOVO);
  const [guardou, setGuardou] = useState(false);
  const { passo, textos } = c;
  const total = OLHAR.perguntas.length;
  const mudar = (x: Partial<Curso>) => setC((y) => ({ ...y, ...x }));
  useRascunho<Curso>(passo && textos.some((t) => t.trim()) ? c : null, (x) => agir((y, em) => guardarRascunho(y, eu, CHAVE, x, em)));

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
      <Tela voltar ajuda titulo={OLHAR.nome} rodape={<Botao jeito={guardou && antigos.length ? 'contorno' : undefined} texto={guardou && antigos.length ? 'Escrever sobre outra' : 'Começar a escrever'} onPress={() => { setGuardou(false); setC({ ...NOVO, passo: 1 }); }} />}>
        {guardou && antigos.length ? (
          <>
            <T tipo="titulo">{OLHAR.guardado}</T>
            <T>{OLHAR.volta}</T>
            <Guardado o={antigos[0]} />
            <T tipo="pequeno">{OLHAR.cuidado}</T>
          </>
        ) : (
          <>
            <T tipo="titulo">{OLHAR.abertura}</T>
            <T>{OLHAR.porque}</T>
            <T tipo="sub" style={{ marginTop: 6 }}>{OLHAR.exemplo.titulo}</T>
            <Bloco fundo={cor.ceuClaro}><T tipo="forte">{OLHAR.exemplo.seu[0]}</T><T>{OLHAR.exemplo.seu[1]}</T></Bloco>
            <Bloco fundo={cor.solClaro}><T tipo="forte">{OLHAR.exemplo.amigo[0]}</T><T>{OLHAR.exemplo.amigo[1]}</T></Bloco>
            <T>{OLHAR.total(total)} {OLHAR.privado}</T>
            <T tipo="pequeno">{OLHAR.cuidado}</T>
            {antigos.length ? <T tipo="sub" style={{ marginTop: 10 }}>O que você já escreveu</T> : null}
            {antigos.map((o) => <Guardado key={o.id} o={o} />)}
          </>
        )}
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
      <T tipo="pequeno">{OLHAR.onde(passo, total)}</T>
      <T tipo="titulo">{OLHAR.perguntas[passo - 1]}</T>
      <Campo key={passo} rotulo={OLHAR.perguntas[passo - 1]} valor={texto} mudar={(t) => mudar({ textos: textos.map((y, i) => (i === passo - 1 ? t : y)) })} dica={OLHAR.dicas[passo - 1]} linhas={9} maximo={2000} />
      <T tipo="pequeno">Se sair, o texto fica guardado aqui.</T>
    </Tela>
  );
}
