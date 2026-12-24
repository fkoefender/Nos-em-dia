import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ACEITE, ESPERA, NOME_APP, PERMISSOES, PROTECAO, SOBRE_O_PAR, CONVITE } from '../content/textos';
import * as A from '../core/acoes';
import { config } from '../core/config';
import { Bloco, Botao, Circulos, Escolha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { cor } from '../ui/tema';

export function Entrada() {
  const nav = useNavigation();
  const { trocarTudo, e, eu, par } = useLoja();
  const [viu, setViu] = useState(false);
  const [idade, setIdade] = useState(false);
  const convidada = !viu && !!e.casal.convite && !e.casal.convite.usado && e.casal.confirmou[par] && !e.casal.confirmou[eu];
  if (convidada) {
    return (
      <Tela fundo={cor.ceuClaro} rodape={<Botao texto="Continuar" onPress={() => setViu(true)} />}>
        <Circulos visao={{ situacao: 'comecar' }} largura={220} />
        <T tipo="grande">{e.pessoas[par].apelido} convidou você</T>
        {CONVITE.oQueE.map((t) => (
          <T key={t}>{t}</T>
        ))}
      </Tela>
    );
  }
  return (
    <Tela
      fundo={cor.ceuClaro}
      rodape={
        <>
          <Botao texto={ACEITE.botao} desligado={!idade} onPress={() => nav.navigate('Permissoes')} />
          {config.previa ? (
            <Botao
              jeito="texto"
              texto="Ver com um casal de exemplo"
              onPress={() => {
                trocarTudo(A.casalDeExemplo(Date.now()));
                nav.reset({ index: 0, routes: [{ name: 'Casa' }] });
              }}
            />
          ) : null}
        </>
      }
    >
      <T tipo="sub">{NOME_APP}</T>
      <View style={{ alignItems: 'center' }}>
        <Circulos visao={{ situacao: 'nivel', nivel: 'alinhados' }} largura={250} />
      </View>
      <T tipo="grande">{ACEITE.titulo}</T>
      <T tipo="forte">Que bom ter você aqui. Para começar, são 10 perguntas, cerca de 10 minutos.</T>
      {ACEITE.itens.map((t) => (
        <T key={t}>{t}</T>
      ))}
      <T>
        <T tipo="forte">Bom saber: </T>
        {ACEITE.bomSaber}
      </T>
      <Escolha quadrado marcado={idade} texto="Tenho 18 anos ou mais" onPress={() => setIdade(!idade)} />
      {config.previa ? <T tipo="pequeno">No app das lojas, a idade também é conferida pelo sinal da loja ou do celular.</T> : null}
    </Tela>
  );
}

export function Permissoes() {
  const nav = useNavigation();
  const { eu, agir } = useLoja();
  const [m, setM] = useState({ resultado: false, estatisticas: false, percurso: false });
  const comecar = () => {
    agir((e, agora) => A.entrar(e, eu, { estatisticas: m.estatisticas, percurso: m.percurso }, agora));
    nav.reset({ index: 0, routes: [{ name: 'Casa' }, { name: 'Perguntas', params: { g: 1 } }] });
  };
  return (
    <Tela voltar rodape={<Botao texto="Ir para a primeira pergunta" desligado={!m.resultado} onPress={comecar} />}>
      <T tipo="titulo">Três permissões, você escolhe</T>
      <T>Só a primeira é necessária. Quem não marcar as outras usa o app normalmente.</T>
      <T tipo="forte">Necessária</T>
      <Escolha quadrado marcado={m.resultado} texto={PERMISSOES.resultado} onPress={() => setM({ ...m, resultado: !m.resultado })} />
      <T tipo="forte">Opcionais</T>
      <Escolha quadrado marcado={m.estatisticas} texto={PERMISSOES.estatisticas} onPress={() => setM({ ...m, estatisticas: !m.estatisticas })} />
      <Escolha quadrado marcado={m.percurso} texto={PERMISSOES.percurso} onPress={() => setM({ ...m, percurso: !m.percurso })} />
      <T>{SOBRE_O_PAR}</T>
      <T tipo="forte">{ESPERA}</T>
      <T tipo="pequeno">Antes da primeira pergunta: são só duas pessoas, então o nível do casal já permite supor algo sobre as respostas de cada um. Por isso, o casal vê só o nível de cada tema, sem notas nem perguntas.</T>
      <Botao jeito="texto" texto="Como protegemos você" onPress={() => nav.navigate('Protecao')} />
    </Tela>
  );
}

export function Protecao() {
  return (
    <Tela voltar titulo="Como protegemos você">
      {config.previa ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="forte">Nesta prévia, nada sai do seu aparelho.</T>
          <T>Os textos abaixo descrevem o app lançado, com servidor. Use respostas inventadas por enquanto.</T>
        </Bloco>
      ) : null}
      {PROTECAO.map(([forte, resto]) => (
        <View key={forte} style={{ gap: 4 }}>
          <T tipo="sub">{forte}</T>
          <T>{resto}</T>
        </View>
      ))}
    </Tela>
  );
}
