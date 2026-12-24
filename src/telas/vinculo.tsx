import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { PERMISSAO_CASAL } from '../content/textos';
import * as A from '../core/acoes';
import { config } from '../core/config';
import { DIA } from '../core/seguranca';
import { Bloco, Botao, Campo, Circulos, Escolha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import type { Rotas } from '../ui/rotas';
import { cor } from '../ui/tema';

export function Login() {
  const nav = useNavigation();
  const inicio = useRoute<RouteProp<Rotas, 'Login'>>().params?.inicio;
  const { eu, e, agir } = useLoja();
  const depois = () => (inicio && !e.casal.ativo ? nav.navigate('Convite') : nav.navigate('Casa'));
  return (
    <Tela
      voltar
      rodape={
        <>
          <Botao
            texto={config.previa ? 'Simular a entrada' : 'Entrar com e-mail'}
            onPress={() => {
              agir((x) => (x.pessoas[eu].logada = true));
              depois();
            }}
          />
          <Botao jeito="texto" texto="Agora não" onPress={depois} />
        </>
      }
    >
      <T tipo="titulo">Salvar seu caminho</T>
      <T>Entre para salvar suas respostas e continuar depois. Com o login você também recebe notificações e usa outro aparelho.</T>
      <T>Sem login, tudo funciona neste aparelho, mas se perde se o app for removido.</T>
      {config.previa ? <Bloco fundo={cor.solClaro}><T>Na prévia, a entrada é simulada e nenhum e-mail é pedido.</T></Bloco> : null}
    </Tela>
  );
}

export function Convite() {
  const nav = useNavigation();
  const { e, eu, par, p, agora, agir } = useLoja();
  const [apelido, setApelido] = useState(p.apelido);
  const [aceita, setAceita] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const conv = e.casal.convite;
  const euConfirmei = e.casal.confirmou[eu];
  const parConfirmou = e.casal.confirmou[par];
  const vencido = conv && agora - conv.em > config.convite.dias * DIA;
  const pronto = apelido.trim().length > 0 && aceita;

  if (e.casal.ativo) {
    return (
      <Tela fundo={cor.ceuClaro} rodape={<Botao texto="Ver o casal" onPress={() => nav.navigate('Casa')} />}>
        <Circulos visao={{ situacao: 'comecar' }} largura={260} />
        <T tipo="grande">{e.pessoas.A.apelido} e {e.pessoas.B.apelido}, vínculo confirmado.</T>
        <T>O primeiro nível aparece quando os dois terminarem o grupo 1. O app não diz quem falta.</T>
      </Tela>
    );
  }
  const guardar = (x: typeof e, em: number) => {
    x.pessoas[eu].apelido = apelido.trim();
    A.confirmarVinculo(x, eu, em);
  };
  const recebeu = !!conv && parConfirmou && !euConfirmei;
  return (
    <Tela voltar={() => nav.navigate('Casa')} titulo="Convidar seu par">
      {euConfirmei && conv && !vencido ? (
        <>
          <T tipo="titulo">Envie este código para seu par</T>
          <Bloco fundo={cor.sol} style={{ alignItems: 'center', paddingVertical: 26 }}>
            <T tipo="grande" style={{ letterSpacing: 6 }}>{conv.codigo}</T>
          </Bloco>
          <T>Ele vale 7 dias e serve uma vez. Nada é mostrado antes de os dois confirmarem.</T>
          {config.previa ? <T tipo="pequeno">Para seguir na prévia, use o botão Trocar, no alto, e entre como a outra pessoa.</T> : null}
          <Botao jeito="contorno" texto="Criar outro código" onPress={() => agir((x, em) => void A.criarConvite(x, em))} />
          <Botao jeito="texto" texto="Continuar sem esperar" onPress={() => nav.navigate('Casa')} />
        </>
      ) : (
        <>
          <T tipo="titulo">{recebeu ? 'Confirmar o vínculo' : 'Como seu par chama você?'}</T>
          <Campo rotulo="Seu apelido" valor={apelido} mudar={setApelido} dica="Um apelido, sem sobrenome" linhas={1} maximo={20} />
          {recebeu ? (
            <>
              <T>Digite o código de 6 letras que você recebeu de {e.pessoas[par].apelido}.</T>
              <Campo rotulo="Código do convite" valor={codigo} mudar={(t) => { setCodigo(t.toUpperCase()); setErro(''); }} dica="ABCDEF" linhas={1} maximo={6} />
              {config.previa && conv ? <Botao jeito="texto" texto="Usar o código da prévia" onPress={() => setCodigo(conv.codigo)} /> : null}
              {erro ? <T tipo="forte">{erro}</T> : null}
            </>
          ) : null}
          <Escolha quadrado marcado={aceita} texto={PERMISSAO_CASAL} onPress={() => setAceita(!aceita)} />
          <Botao
            texto={recebeu ? 'Confirmar' : 'Criar convite'}
            desligado={!pronto || (recebeu && codigo.length < 6)}
            onPress={() => {
              if (recebeu && !A.conviteValido(e, codigo, agora)) return setErro('Este código não vale mais ou foi digitado diferente. Peça outro a seu par.');
              agir((x, em) => {
                if (!recebeu) A.criarConvite(x, em);
                guardar(x, em);
              });
            }}
          />
          <Botao jeito="texto" texto="Deixar para depois" onPress={() => nav.navigate('Casa')} />
        </>
      )}
      <View />
    </Tela>
  );
}
