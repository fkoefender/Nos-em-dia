import { useState } from 'react';
import { View } from 'react-native';
import { StackActions, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { ESCOLHER } from '../content/gratis';
import { grupo, TEMAS } from '../content/grupos';
import { rodadaAberta } from '../core/casal';
import { acessoAo, escolherTemas, faltaEscolher, iguaisNoGratis, noGratis, osDoisEscolheram, paraEscolher, proximoTema, temasDoGratis } from '../core/gratis';
import { Bloco, Botao, T, Tela } from '../ui/base';
import { Cadeado } from '../ui/fechado';
import { useLoja } from '../ui/loja';
import type { Rotas } from '../ui/rotas';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';

/** O caminho de quem ainda tem o que responder: continuar, escolher os temas do grátis ou começar o próximo. */
export function useProximo(): { g?: number; parou: boolean; escolher: number; ir: () => void } | null {
  const nav = useNavigation();
  const { e, eu, p, agora } = useLoja();
  const parou = TEMAS.find((g) => rodadaAberta(p.grupos[g.id]))?.id;
  const escolher = noGratis(e, agora) ? faltaEscolher(e, eu) : 0;
  const g = parou ?? proximoTema(e, eu, agora);
  if (g) return { g, parou: !!parou, escolher, ir: () => nav.navigate('Perguntas', { g }) };
  return escolher ? { parou: false, escolher, ir: () => nav.navigate('Escolher') } : null;
}

export function Escolher() {
  const nav = useNavigation();
  const { inicio, g: pedido } = useRoute<RouteProp<Rotas, 'Escolher'>>().params ?? {};
  const { e, eu, p, agora, agir } = useLoja();
  const mais = osDoisEscolheram(e);
  const meus = mais ? [] : temasDoGratis(e, eu);
  const lista = paraEscolher(e, eu);
  const quantos = mais ? faltaEscolher(e, eu) : Math.max(faltaEscolher(e, eu), meus.length);
  const [marcados, setMarcados] = useState<number[]>(() => [...new Set([...meus, ...(pedido && lista.some((x) => x.id === pedido) ? [pedido] : [])])].slice(0, Math.max(quantos, 1)));
  const preso = (g: number) => meus.includes(g) && !!p.grupos[g]?.rodadas.length;
  const tocar = (g: number) => {
    if (preso(g)) return;
    if (marcados.includes(g)) return setMarcados(marcados.filter((x) => x !== g));
    // Com a conta cheia, o novo entra no lugar do mais antigo que ainda dá para trocar.
    const sai = marcados.length < quantos ? undefined : marcados.find((x) => !preso(x));
    if (marcados.length >= quantos && sai === undefined) return;
    setMarcados([...marcados.filter((x) => x !== sai), g]);
  };
  const fechados = TEMAS.filter((g) => acessoAo(e, eu, g.id, agora) === 'plano');
  const iguais = iguaisNoGratis(e);
  if (!quantos) return <Tela voltar titulo={ESCOLHER.nome}><T tipo="titulo">Os temas de vocês já estão escolhidos</T>{temasDoGratis(e, eu).map((g) => <T key={g}>{grupo(g).nome}</T>)}</Tela>;
  const guardar = () => {
    agir((x, em) => void escolherTemas(x, eu, marcados, em));
    const g = marcados.find((x) => !p.grupos[x]?.rodadas.some((r) => r.fim)) ?? marcados[0];
    nav.dispatch(StackActions.replace('Perguntas', { g }));
  };
  return (
    <Tela
      voltar={inicio ? () => nav.navigate('Casa') : true}
      titulo={ESCOLHER.nome}
      rodape={<><T tipo="pequeno" style={{ textAlign: 'center' }}>{ESCOLHER.marcados(marcados.length, quantos)}</T><Botao texto={ESCOLHER.botao(quantos)} desligado={marcados.length !== quantos} onPress={guardar} /></>}
    >
      <T tipo="titulo">{ESCOLHER.titulo(quantos, mais)}</T>
      {mais && iguais.length ? <T>{ESCOLHER.igual(iguais.map((g) => grupo(g).nome).join(' e '))}</T> : <T>{ESCOLHER.como}</T>}
      {mais ? null : <T tipo="pequeno">{e.casal.ativo ? '' : `${ESCOLHER.sozinho} `}{ESCOLHER.aparece} {ESCOLHER.trocar}</T>}
      <View style={{ gap: 10 }}>
        {lista.map((g) => {
          const sim = marcados.includes(g.id);
          return (
            <Toque key={g.id} tipo="escolha" accessibilityRole="checkbox" accessibilityLabel={`${g.nome}. ${g.sobre}`} accessibilityState={{ checked: sim }} aria-checked={sim} onPress={() => tocar(g.id)}
              style={({ pressed }) => ({ borderWidth: 1.5, borderColor: sim ? cor.tinta : cor.linha, borderRadius: 18, padding: 14, gap: 4, backgroundColor: sim ? cor.solClaro : pressed ? cor.ceuClaro : cor.branco })}>
              <T tipo="forte">{g.nome}</T>
              <T tipo="pequeno">{g.sobre}</T>
            </Toque>
          );
        })}
      </View>
      {fechados.length ? (
        <Bloco fundo={cor.cinza}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Cadeado /><T tipo="forte" style={{ flex: 1 }}>{ESCOLHER.fechados}</T></View>
          <T tipo="pequeno">{fechados.map((g) => g.nome).join('; ')}.</T>
          {inicio ? null : <Botao jeito="contorno" texto="Ver os planos" onPress={() => nav.navigate('Planos')} />}
        </Bloco>
      ) : null}
    </Tela>
  );
}
