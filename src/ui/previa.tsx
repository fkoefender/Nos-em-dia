import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions, type NavigationContainerRefWithCurrent } from '@react-navigation/native';
import { GRUPOS } from '../content/grupos';
import * as A from '../core/acoes';
import { recalcular, rodadaPronta } from '../core/casal';
import { pontos, sentirPraticar } from '../core/niveis';
import { marcarVisto } from '../core/descobertas';
import { DIA } from '../core/seguranca';
import type { Estado, Quem } from '../core/tipos';
import { Botao, T } from './base';
import { useLoja } from './loja';
import type { Rotas } from './rotas';
import { cor, LARGURA } from './tema';

/** Barra que só existe na prévia: troca de pessoa, passa o tempo e preenche respostas inventadas. */
export function BarraPrevia({ nav }: { nav: NavigationContainerRefWithCurrent<Rotas> }) {
  const { e, eu, par, agir, trocarTudo } = useLoja();
  const margem = useSafeAreaInsets();
  const [aberto, setAberto] = useState(false);
  const nome = (q: Quem) => e.pessoas[q].apelido || (q === 'A' ? 'Primeira pessoa' : 'Segunda pessoa');
  const ir = (...nomes: ('Casa' | 'Entrada')[]) => nav.dispatch(CommonActions.reset({ index: nomes.length - 1, routes: nomes.map((name) => ({ name })) }));
  // A projeção da simulação troca o estado inteiro por um evento da página e escolhe a aba. Só existe na prévia.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.addEventListener) return;
    const mostrar = (x: Event) => {
      const { estado, aba } = (x as CustomEvent<{ estado?: Estado; aba?: string }>).detail;
      if (estado) {
        const novo = { ...A.estadoInicial(), ...estado };
        A.completar(novo);
        trocarTudo(novo);
      }
      nav.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'Casa', params: { aba } as never }] }));
    };
    window.addEventListener('nosemdia:mostrar', mostrar);
    return () => window.removeEventListener('nosemdia:mostrar', mostrar);
  });
  const trocar = () => {
    agir((x, em) => {
      // A segunda pessoa sempre chega por convite, como no app: sem isso, as duas ficariam se convidando.
      if (x.pessoas[eu].entrou && !x.pessoas[par].entrou && !x.casal.convite && !x.casal.desfeito) A.criarConvite(x, eu, em);
      A.juntarNaPrevia(x, em);
      x.ativa = par;
    });
    if (!e.pessoas[par].entrou) ir('Entrada');
    else ir('Casa');
  };
  /** Sete dias depois, os dois respondem de novo aos temas prontos, com outro resultado, para ver as bolinhas andarem. */
  const responderDeNovo = () => {
    agir((x) => {
      x.relogio += 7 * DIA;
      const em = Date.now() + x.relogio;
      const pares = [[3, 2], [1, 2], [3, 3], [2, 3], [3, 1], [2, 2], [1, 3]] as const;
      for (const { id } of GRUPOS) {
        if (!rodadaPronta(x.pessoas.A.grupos[id]) || !rodadaPronta(x.pessoas.B.grupos[id])) continue;
        const ativo = x.casal.ativo;
        x.casal.ativo = false;
        for (const q of ['A', 'B'] as Quem[]) {
          const rodadas = x.pessoas[q].grupos[id].rodadas;
          const antes = sentirPraticar(id, pontos(rodadaPronta(x.pessoas[q].grupos[id])!));
          // Só resultados bem diferentes do anterior, para toda bolinha andar.
          const outros = pares.filter(([s, f]) => Math.abs((s - f) * 33 - (antes.sentir - antes.praticar)) > 15);
          A.preencherExemplo(x, q, id, 'alinhados', em, [...outros[(id + rodadas.length + (q === 'B' ? 2 : 0)) % outros.length]]);
        }
        x.casal.ativo = ativo;
        recalcular(x, id, em);
      }
    });
    setAberto(false);
    ir('Casa');
  };
  const preencher = (perfil: A.Perfil) => {
    agir((x, em) => {
      for (const q of ['A', 'B'] as Quem[]) {
        if (!x.pessoas[q].entrou) A.entrar(x, q, { estatisticas: false, percurso: false }, em);
        if (!x.pessoas[q].checagens.length) A.salvarChecagem(x, q, [], em);
        x.pessoas[q].apelido ||= q === 'A' ? 'Lua' : 'Teo';
        if (!x.casal.confirmou[q]) A.confirmarVinculo(x, q, em);
        if (!x.pessoas[q].vistos?.chegada) marcarVisto(x.pessoas[q], 'chegada', 0);
      }
      const g = GRUPOS.find((y) => !y.opcional && !(rodadaPronta(x.pessoas.A.grupos[y.id]) && rodadaPronta(x.pessoas.B.grupos[y.id])))?.id ?? 1;
      // O nível sai só depois dos dois: senão, a resposta nova de um cruzaria com uma antiga do outro.
      const ativo = x.casal.ativo;
      x.casal.ativo = false;
      for (const q of ['A', 'B'] as Quem[]) A.preencherExemplo(x, q, g, perfil, em);
      x.casal.ativo = ativo;
      recalcular(x, g, em);
    });
    setAberto(false);
    ir('Casa');
  };
  return (
    <View style={{ backgroundColor: cor.tinta, paddingTop: margem.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: LARGURA, alignSelf: 'center', paddingLeft: 20, paddingRight: 8, minHeight: 46 }}>
        <T tipo="pequeno" style={{ color: cor.branco, flex: 1 }}>Prévia: {nome(eu)}</T>
        {[['Trocar', trocar], ['Atalhos', () => setAberto(true)]].map(([t, f]) => (
          <Pressable key={t as string} accessibilityRole="button" onPress={f as () => void} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }}>
            <T tipo="forte" style={{ color: cor.sol, fontSize: 15 }}>{t as string}</T>
          </Pressable>
        ))}
      </View>
      <Modal visible={aberto} transparent animationType="fade" onRequestClose={() => setAberto(false)}>
        <Pressable accessibilityLabel="Fechar" onPress={() => setAberto(false)} style={{ flex: 1, backgroundColor: 'rgba(18,38,63,0.55)' }} />
        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, maxHeight: '88%', backgroundColor: cor.fundo, borderTopLeftRadius: 28, borderTopRightRadius: 28 }}>
          <ScrollView contentContainerStyle={{ width: '100%', maxWidth: LARGURA, alignSelf: 'center', padding: 20, paddingBottom: 24 + margem.bottom, gap: 10 }}>
            <T tipo="titulo">Atalhos da prévia</T>
            <T>Nada disso existe no app final. As respostas são inventadas e ficam só neste aparelho.</T>
            <T tipo="forte">Preencher o próximo tema pelos dois, com resultado:</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {([['alinhados', 'Alinhados'], ['alinhando', 'Alinhando'], ['desalinhando', 'Desalinhando'], ['desalinhados', 'Desalinhados'], ['fronteira', 'Falta confirmar']] as [A.Perfil, string][]).map(([p, t]) => (
                <Botao key={p} jeito="contorno" texto={t} onPress={() => preencher(p)} />
              ))}
            </View>
            <Botao jeito="contorno" texto="7 dias depois, responder de novo aos temas prontos" onPress={responderDeNovo} />
            <T tipo="forte">Passar o tempo:</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {[['20 minutos', 20 / 1440], ['7 dias', 7], ['31 dias', 31]].map(([t, d]) => (
                <Botao key={t} jeito="contorno" texto={t as string} onPress={() => { agir((x) => { x.relogio += (d as number) * DIA; A.limparVencidos(x, Date.now() + x.relogio); }); setAberto(false); }} />
              ))}
            </View>
            <Botao texto="Abrir o casal de exemplo" onPress={() => { trocarTudo(A.casalDeExemplo(Date.now())); setAberto(false); ir('Casa'); }} />
            <Botao jeito="contorno" texto="Recomeçar do zero" onPress={() => { trocarTudo(A.estadoInicial()); setAberto(false); ir('Entrada'); }} />
            <Botao jeito="texto" texto="Fechar" onPress={() => setAberto(false)} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
