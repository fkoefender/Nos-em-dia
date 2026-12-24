import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { ATIVAR, PERMISSAO_MOMENTOS, SOL_NUVEM_LIMITE } from '../content/textos';
import * as A from '../core/acoes';
import { config } from '../core/config';
import { rotinaPadrao } from '../core/momentos';
import type { MomentoRotina } from '../core/tipos';
import { agendar, pedirPermissao } from '../nativo/avisos';
import { Bloco, Botao, Campo, Escolha, Nuvem, Sol, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import type { Rotas } from '../ui/rotas';
import { horaCurta } from '../ui/tempo';
import { cor } from '../ui/tema';

/** Ativação de sol, nuvem e notificações: explica, pede a permissão própria e deixa a pessoa escolher a rotina. */
export function Ativar() {
  const nav = useNavigation();
  const direto = useRoute<RouteProp<Rotas, 'Ativar'>>().params?.passo === 2;
  const { eu, p, agir } = useLoja();
  const [passo, setPasso] = useState(direto ? 2 : 1);
  const [aceita, setAceita] = useState(p.permissoes.momentos);
  const [porDia, setPorDia] = useState(p.avisos.porDia);
  const [rotina, setRotina] = useState<MomentoRotina[]>(p.avisos.rotina);
  const [negou, setNegou] = useState(false);

  if (passo === 1) {
    return (
      <Tela
        voltar
        fundo={cor.ceuClaro}
        rodape={
          <>
            <Botao texto="Escolher meus momentos" desligado={!aceita} onPress={() => { agir((x, em) => A.mudarPermissao(x, eu, 'momentos', true, em)); setPasso(2); }} />
            <Botao jeito="texto" texto="Agora não" onPress={() => nav.goBack()} />
          </>
        }
      >
        <T tipo="grande">{ATIVAR.titulo}</T>
        <T>{ATIVAR.texto}</T>
        {([['Sol', ATIVAR.sol, <Sol key="s" />], ['Nuvem', ATIVAR.nuvem, <Nuvem key="n" />]] as const).map(([nome, texto, arte]) => (
          <View key={nome} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            {arte}
            <T style={{ flex: 1 }}><T tipo="forte">{nome}: </T>{texto}</T>
          </View>
        ))}
        <T>{SOL_NUVEM_LIMITE}</T>
        <T>{ATIVAR.par}</T>
        <Escolha quadrado marcado={aceita} texto={PERMISSAO_MOMENTOS} onPress={() => setAceita(!aceita)} />
      </Tela>
    );
  }

  const c = config.avisos;
  const mudar = (id: string, campo: Partial<MomentoRotina>) => setRotina(rotina.map((m) => (m.id === id ? { ...m, ...campo } : m)));
  const tirados = rotinaPadrao().filter((m) => !rotina.some((x) => x.id === m.id));
  const guardar = async (ligar: boolean) => {
    const liberou = ligar && (await pedirPermissao());
    const novo = agir((x, em) => {
      A.guardarRotina(x, eu, porDia, rotina, liberou, em);
      return x;
    });
    agendar(novo, eu).catch(() => {});
    if (ligar && !liberou) return setNegou(true);
    nav.navigate('Momentos');
  };
  return (
    <Tela
      voltar
      titulo="Meus momentos"
      rodape={
        p.logada ? (
          <>
            <Botao texto={p.avisos.ligados ? 'Guardar' : 'Ligar notificações'} onPress={() => guardar(!p.avisos.ligados)} />
            {p.avisos.ligados ? null : <Botao jeito="contorno" texto="Guardar e usar só no app" onPress={() => guardar(false)} />}
          </>
        ) : (
          <>
            <Botao texto="Guardar e usar só no app" onPress={() => guardar(false)} />
            <Botao jeito="texto" texto="Entrar para receber notificações" onPress={() => nav.navigate('Login', { volta: true })} />
          </>
        )
      }
    >
      {negou ? <Bloco fundo={cor.solClaro}><T>Suas escolhas ficaram guardadas. O celular não liberou as notificações, e tudo funciona sem elas. Se quiser ligar, use os ajustes do aparelho.</T></Bloco> : null}
      <T tipo="titulo">Quantas por dia?</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {Array.from({ length: c.maximoPorDia - c.minimoPorDia + 1 }, (_, i) => c.minimoPorDia + i).map((n) => (
          <View key={n} style={{ flex: 1 }}>
            <Escolha marcado={porDia === n} texto={`${n} vezes`} onPress={() => setPorDia(n)} />
          </View>
        ))}
      </View>
      <T tipo="pequeno">Sugerimos {c.porDia}. Esse é o máximo do dia, somando perguntas, lembretes e avisos do app. Só passa disso se você marcar mais lembretes.</T>

      <T tipo="titulo" style={{ marginTop: 8 }}>Em que momentos da sua rotina?</T>
      <T>O horário é aproximado. Mude o nome ou tire o que não existe no seu dia.</T>
      {rotina.map((m) => (
        <Bloco key={m.id}>
          <Campo rotulo={`Nome do momento ${m.nome}`} valor={m.nome} mudar={(nome) => mudar(m.id, { nome })} linhas={1} maximo={24} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Botao jeito="contorno" texto="Mais cedo" style={{ flex: 1, paddingHorizontal: 8 }} desligado={m.hora <= 0} onPress={() => mudar(m.id, { hora: m.hora - 0.5 })} />
            <T tipo="sub" style={{ minWidth: 62, textAlign: 'center' }}>{horaCurta(m.hora)}</T>
            <Botao jeito="contorno" texto="Mais tarde" style={{ flex: 1, paddingHorizontal: 8 }} desligado={m.hora >= 23.5} onPress={() => mudar(m.id, { hora: m.hora + 0.5 })} />
          </View>
          {rotina.length > 1 ? <Botao jeito="texto" texto="Tirar este momento" onPress={() => setRotina(rotina.filter((x) => x.id !== m.id))} /> : null}
        </Bloco>
      ))}
      {tirados.map((m) => <Botao key={m.id} jeito="contorno" texto={`Voltar com “${m.nome}”`} onPress={() => setRotina([...rotina, m].sort((a, b) => a.hora - b.hora))} />)}
      {rotina.length < porDia ? <T tipo="pequeno">Com {rotina.length} {rotina.length === 1 ? 'momento' : 'momentos'}, o app pergunta no máximo {rotina.length} {rotina.length === 1 ? 'vez' : 'vezes'} por dia.</T> : null}
      <T tipo="pequeno">Seu par não vê a quantidade nem os horários.</T>
    </Tela>
  );
}
