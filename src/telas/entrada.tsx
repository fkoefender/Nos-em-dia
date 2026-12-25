import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AceiteCurto } from '../ui/aceite';
import { ACEITE, ACEITE_CURTO, CONTA_PARADA, CONVITE, ESPERA, NOME_APP, PAGINA_CONVITE, PERMISSOES, PROTECAO, SOBRE_O_PAR } from '../content/textos';
import { CHEGADA } from '../content/chegada';
import { COMECO } from '../content/gratis';
import * as A from '../core/acoes';
import { noGratis } from '../core/gratis';
import { diasGratis } from '../core/casal';
import { config } from '../core/config';
import { Bloco, Botao, Campo, Circulos, Escolha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { Passos } from '../ui/passos';
import { porExtenso } from '../ui/tempo';
import { cor } from '../ui/tema';

const IDADE_NA_LOJA = 'No app das lojas, a idade também é conferida pelo sinal da loja ou do celular.';

export function Entrada() {
  const nav = useNavigation();
  const { trocarTudo, e, eu, par, agora } = useLoja();
  const [viu, setViu] = useState(false);
  const [idade, setIdade] = useState(false);
  const conv = e.casal.convite;
  const convidada = config.previa && !viu && conv?.de === par && A.conviteValido(e, conv.codigo, agora);
  if (convidada) {
    return (
      <Tela fundo={cor.ceuClaro} rodape={<Botao texto="Baixar o app" onPress={() => { setViu(true); nav.navigate('Conectar'); }} />}>
        <T tipo="pequeno">Na prévia: esta é a página que abre pelo link do convite.</T>
        <Circulos visao={{ situacao: 'comecar' }} largura={200} />
        <T tipo="grande">Você recebeu um convite para o {NOME_APP}</T>
        <T>{PAGINA_CONVITE.texto(diasGratis(e))}</T>
        {A.restaDoMinuto(e, par, agora) ? <Bloco fundo={cor.solClaro}><T>{PAGINA_CONVITE.extra(porExtenso(config.convite.semana.segundos), config.convite.semana.dias)}</T></Bloco> : null}
        {CONVITE.oQueE.map((t) => (
          <T key={t}>{t}</T>
        ))}
      </Tela>
    );
  }
  // Já tocou em Conectar: a tela não oferece convite nem casal de exemplo, e diz o que vem antes das perguntas.
  if (e.casal.conectou[eu]) {
    return (
      <Tela fundo={cor.ceuClaro} rodape={<Botao texto={CHEGADA.botao} desligado={!idade} onPress={() => nav.navigate('Permissoes')} />}>
        <View style={{ alignItems: 'center' }}><Circulos visao={{ situacao: 'nivel', passo: 'alinhando' }} largura={210} /></View>
        <T tipo="grande">{CHEGADA.titulo(e.pessoas[par].apelido)}</T>
        <T>{CHEGADA.texto}</T>
        <Passos feitos={0} lista={CHEGADA.passos} />
        {ACEITE.itens.map((t) => (
          <T key={t}>{t}</T>
        ))}
        <T>
          <T tipo="forte">Bom saber: </T>
          {ACEITE.bomSaber}
        </T>
        <Escolha quadrado marcado={idade} texto="Tenho 18 anos ou mais" onPress={() => setIdade(!idade)} />
        {config.previa ? <T tipo="pequeno">{IDADE_NA_LOJA}</T> : null}
      </Tela>
    );
  }
  return (
    <Tela
      fundo={cor.ceuClaro}
      rodape={
        <>
          <Botao texto={ACEITE.botao} desligado={!idade} onPress={() => nav.navigate('Permissoes')} />
          <Botao jeito="texto" texto="Recebi um convite" onPress={() => nav.navigate('Conectar')} />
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
        <Circulos visao={{ situacao: 'nivel', passo: 'alinhados' }} largura={250} />
      </View>
      <T tipo="grande">{ACEITE.titulo}</T>
      <T tipo="forte">Que bom ter você aqui. Para começar, são 10 perguntas.</T>
      <View style={{ gap: 2 }}>
        <T>{COMECO.oferta(config.assinatura.diasGratis)}</T>
        <Botao jeito="texto" texto="Ver preço" onPress={() => nav.navigate('Planos')} />
      </View>
      {ACEITE.itens.map((t) => (
        <T key={t}>{t}</T>
      ))}
      <T>
        <T tipo="forte">Bom saber: </T>
        {ACEITE.bomSaber}
      </T>
      <Escolha quadrado marcado={idade} texto="Tenho 18 anos ou mais" onPress={() => setIdade(!idade)} />
      {config.previa ? <T tipo="pequeno">{IDADE_NA_LOJA}</T> : null}
    </Tela>
  );
}

export function Permissoes() {
  const nav = useNavigation();
  const { e, eu, p, agir, fazer } = useLoja();
  const conectada = e.casal.conectou[eu];
  const [nome, setNome] = useState(p.apelido);
  const [m, setM] = useState({ resultado: false, estatisticas: false, percurso: false });
  const comecar = () => {
    agir((x, agora) => {
      A.entrar(x, eu, { estatisticas: m.estatisticas, percurso: m.percurso }, agora);
    });
    if (conectada) {
      fazer('apelido', { texto: nome });
      fazer('chegar');
    }
    const perguntas = noGratis(e, Date.now() + e.relogio) ? ({ name: 'Escolher', params: { inicio: true } } as const) : ({ name: 'Perguntas', params: { g: 1 } } as const);
    // Quem não veio por convite pode chamar o par já ao chegar às perguntas.
    const convidar = conectada || e.casal.convite ? [] : [{ name: 'Convite', params: { inicio: true } } as const];
    // De cima para baixo na pilha: as perguntas de segurança, o convite, a configuração (que segue para a grade dos planos) e a escolha dos temas. Depois, as de segurança só voltam pela Ajuda.
    const routes = [{ name: 'Casa' } as const, perguntas, { name: 'Configurar', params: { inicio: true } } as const, ...convidar, { name: 'Checagem' } as const];
    nav.reset({ index: routes.length - 1, routes });
  };
  return (
    <Tela voltar rodape={<Botao texto="Começar" desligado={!m.resultado || (conectada && !nome.trim())} onPress={comecar} />}>
      {conectada ? (
        <>
          <T tipo="titulo">Como seu par chama você?</T>
          <Campo rotulo="Seu nome ou apelido" valor={nome} mudar={setNome} dica="Seu nome ou apelido" linhas={1} maximo={20} />
        </>
      ) : null}
      <T tipo="titulo">Três permissões: você escolhe</T>
      <T>Só a primeira é necessária. Quem não marcar as outras usa o app normalmente.</T>
      <T tipo="forte">Necessária</T>
      <Escolha quadrado marcado={m.resultado} texto={PERMISSOES.resultado} onPress={() => setM({ ...m, resultado: !m.resultado })} />
      <T tipo="forte">Opcionais</T>
      <Escolha quadrado marcado={m.estatisticas} texto={PERMISSOES.estatisticas} onPress={() => setM({ ...m, estatisticas: !m.estatisticas })} />
      <AceiteCurto marcado={m.percurso} curto={ACEITE_CURTO.percurso} inteiro={PERMISSOES.percurso} mudar={() => setM({ ...m, percurso: !m.percurso })} />
      <T>{SOBRE_O_PAR}</T>
      <T tipo="forte">{ESPERA}</T>
      <T tipo="pequeno">Antes da primeira pergunta: são só duas pessoas, então o nível do casal já permite supor algo sobre as respostas de cada um. Por isso, o casal vê só o nível de cada tema, sem notas nem perguntas.</T>
      <T tipo="pequeno">{CONTA_PARADA.texto(config.retencao)}</T>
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
      {[...PROTECAO, [CONTA_PARADA.curto, CONTA_PARADA.texto(config.retencao)]].map(([forte, resto]) => (
        <View key={forte} style={{ gap: 4 }}>
          <T tipo="sub">{forte}</T>
          <T>{resto}</T>
        </View>
      ))}
    </Tela>
  );
}
