import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions, type NavigationContainerRefWithCurrent } from '@react-navigation/native';
import { GRUPOS } from '../content/grupos';
import * as A from '../core/acoes';
import { quadroDoAno } from '../core/ano';
import { inicioDoGratis, recalcular, rodadaPronta, suspenso, visaoDoGrupo } from '../core/casal';
import { pontos, sentirPraticar } from '../core/niveis';
import { config } from '../core/config';
import { escolherTemas, faltaEscolher, oQueAbre, paraEscolher, temasEscolhidos } from '../core/gratis';
import { abrirRetrato, marcarVisto, temSurpresa } from '../core/descobertas';
import { proximaPergunta } from '../core/momentos';
import { juntosDeExemplo } from '../core/exemplo';
import { DIA } from '../core/seguranca';
import { assinar, planos } from '../core/assinatura';
import type { Estado, PlanoId, Quem } from '../core/tipos';
import { gravar, ler } from '../nativo/guardar';
import { Botao, T } from './base';
import { useLoja } from './loja';
import type { Rotas } from './rotas';
import { cor, LARGURA } from './tema';

const base = globalThis as unknown as { casal13?: { em: number; estado: Estado; abrir: boolean } };
const JA_ABRIU = 'previa-13-semanas';
const ANTES = 'previa-antes-das-13';
const COM_SONHOS = 'previa-sonhos-do-teo';
/** A simulação não guardou sonhos do Teo. Estes são inventados, para a página mostrar os dos dois. */
const sonhosDoTeo = (x: Estado, em: number) => {
  if (x.pessoas.A.apelido !== 'Lua' || x.pessoas.B.apelido !== 'Teo' || x.pessoas.B.desejos.length) return;
  x.pessoas.B.desejos.push(
    { id: 'teo-1', texto: 'Aprender a velejar', em: em - 40 * DIA, situacao: 'realizado', mudouEm: em - 5 * DIA, doCasal: true },
    { id: 'teo-2', texto: 'Morar perto do mar', em: em - 12 * DIA, situacao: 'aberto', doCasal: true },
  );
};

const COM_ESCRITOS = 'previa-escritos-da-lua';
/** A simulação não guardou textos. Estes são inventados, para mostrar a página com mais de um. */
const escritosDaLua = (x: Estado, em: number) => {
  if (x.pessoas.A.apelido !== 'Lua' || x.pessoas.B.apelido !== 'Teo' || x.pessoas.A.guardados.length > 1) return;
  const p = x.pessoas.A;
  /** O dia mais recente do tipo pedido, a partir de `ha` dias atrás, na hora dada. */
  const dia = (tipo: 'sol' | 'nuvem', ha: number, h: number, min: number) => {
    const d = new Date(quadroDoAno(p, em).findLast((y) => y.valor === tipo && y.em < em - ha * DIA)?.em ?? em - ha * DIA);
    return d.setHours(h, min, 0, 0);
  };
  p.guardados.push(
    { id: 'lua-1', texto: 'Rimos muito fazendo o jantar. Queria mais noites assim.', em: dia('sol', 2, 22, 10), de: 'bom' },
    { id: 'lua-2', texto: 'Cheguei cansada e quase não conversamos. Senti falta de um abraço.', em: dia('nuvem', 7, 23, 5) },
    { id: 'lua-3', texto: 'Quando a gente se escuta até o fim, eu me acalmo.', em: dia('sol', 30, 20, 30), de: 3 },
  );
};

/** Barra que só existe na prévia: troca de pessoa, passa o tempo e preenche respostas inventadas. */
export function BarraPrevia({ nav }: { nav: NavigationContainerRefWithCurrent<Rotas> }) {
  const { e, eu, par, agir, trocarTudo, agora } = useLoja();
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
  /** Lua e Teo depois de 13 semanas. O que estava na prévia fica guardado, para dar para voltar. */
  const abrir13 = () => {
    if (!base.casal13) return;
    if (e.pessoas.A.entrou && !antes) {
      const x = JSON.stringify(e);
      setAntes(x);
      void gravar(ANTES, x);
    }
    void gravar(JA_ABRIU, 'sim');
    const novo: Estado = { ...A.estadoInicial(), ...JSON.parse(JSON.stringify(base.casal13.estado)) };
    A.completar(novo);
    // Nos primeiros dias, as datas são as de hoje. Depois, a prévia abre no dia em que a simulação terminou.
    const passou = Date.now() - base.casal13.em;
    novo.relogio = passou >= 0 && passou < 7 * DIA ? 0 : -passou;
    juntosDeExemplo(novo, Date.now() + novo.relogio);
    sonhosDoTeo(novo, Date.now() + novo.relogio);
    escritosDaLua(novo, Date.now() + novo.relogio);
    void gravar(COM_SONHOS, 'sim');
    void gravar(COM_ESCRITOS, 'sim');
    for (const q of ['A', 'B'] as Quem[]) novo.pessoas[q].quadroDoAno = novo.pessoas[q].diaNoEscrito = novo.pessoas[q].permissoes.momentos;
    trocarTudo(novo);
    setAberto(false);
    ir('Casa');
  };
  const voltarAoMeu = () => {
    if (!antes) return;
    const novo: Estado = { ...A.estadoInicial(), ...JSON.parse(antes) };
    A.completar(novo);
    setAntes('');
    void gravar(ANTES, '');
    trocarTudo(novo);
    setAberto(false);
    ir('Casa');
  };
  const [antes, setAntes] = useState('');
  // Na primeira vez, a prévia abre sozinha com as 13 semanas, assim que as telas estiverem prontas.
  const [abrirJa, setAbrirJa] = useState(false);
  useEffect(() => {
    let espera: ReturnType<typeof setInterval> | undefined;
    void Promise.all([ler(ANTES), ler(JA_ABRIU)]).then(([a, ja]) => {
      setAntes(a ?? '');
      if (base.casal13?.abrir && !ja) espera = setInterval(() => nav.isReady() && (clearInterval(espera), setAbrirJa(true)), 50);
    });
    return () => clearInterval(espera);
  }, [nav]);
  useEffect(() => {
    if (!abrirJa) return;
    setAbrirJa(false);
    abrir13();
  });
  // Quem já tinha a prévia aberta antes recebe os sonhos do Teo uma vez só. Se apagar, eles não voltam.
  useEffect(() => {
    void ler(COM_SONHOS).then((ja) => {
      if (ja) return;
      void gravar(COM_SONHOS, 'sim');
      agir((x, em) => sonhosDoTeo(x, em));
    });
    void ler(COM_ESCRITOS).then((ja) => {
      if (ja) return;
      void gravar(COM_ESCRITOS, 'sim');
      agir((x, em) => escritosDaLua(x, em));
    });
    // Lua e Teo são inventados: na prévia, os dois já têm o aceite novo do sol e nuvem ao lado dos escritos.
    agir((x) => { for (const q of ['A', 'B'] as Quem[]) if (x.pessoas.A.apelido === 'Lua' && x.pessoas[q].quadroDoAno) x.pessoas[q].diaNoEscrito ??= true; });
  }, []);
  const proxima = proximaPergunta(e.pessoas[eu], agora);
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
  /** Sete dias depois, um tema que estava bem desce, para ver o número do nível e a ideia leve. */
  const descer = () => {
    const pronto = (id: number) => (['A', 'B'] as Quem[]).every((q) => rodadaPronta(e.pessoas[q].grupos[id])) && ['alinhados', 'alinhando'].includes(visaoDoGrupo(e, id, agora).passo ?? '');
    const g = [11, ...GRUPOS.filter((x) => !x.opcional).map((x) => x.id)].find(pronto);
    if (!g) return;
    agir((x) => {
      x.relogio += 7 * DIA;
      let em = Date.now() + x.relogio;
      // Na prévia, o sorteio sempre sai para os dois.
      while (!temSurpresa('A', g, em) || !temSurpresa('B', g, em)) em--;
      const ativo = x.casal.ativo;
      x.casal.ativo = false;
      for (const q of ['A', 'B'] as Quem[]) A.preencherExemplo(x, q, g, 'desalinhando', em);
      x.casal.ativo = ativo;
      recalcular(x, g, em);
      for (const q of ['A', 'B'] as Quem[]) abrirRetrato(x.pessoas[q], g, em);
    });
    setAberto(false);
    nav.dispatch(CommonActions.reset({ index: 1, routes: [{ name: 'Casa' }, { name: 'Grupo', params: { g } }] }));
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
      // Quem escolheu primeiro pode ter um tema repetido para completar: por isso, duas voltas.
      for (const q of ['A', 'B', 'A', 'B'] as Quem[]) {
        const n = faltaEscolher(x, q, em);
        const ja = temasEscolhidos(x, 'A', em);
        if (n) escolherTemas(x, q, paraEscolher(x, q, em).map((y) => y.id).sort((y, z) => y - z).filter((y) => !ja.includes(y)).slice(0, n), em);
      }
      const abre = oQueAbre(x, em);
      const fila = abre ? [...abre.prontos, ...temasEscolhidos(x, 'A', em)] : GRUPOS.filter((y) => !y.opcional).map((y) => y.id);
      const g = fila.find((y) => !(rodadaPronta(x.pessoas.A.grupos[y]) && rodadaPronta(x.pessoas.B.grupos[y]))) ?? fila[0];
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
  /** Lua e Teo no primeiro dia, já conectados e sem plano: é onde cada um escolhe os seus temas. */
  const verGratis = () => {
    const x = A.estadoInicial();
    const em = Date.now();
    for (const q of ['A', 'B'] as Quem[]) {
      A.entrar(x, q, { estatisticas: false, percurso: false }, em);
      A.salvarChecagem(x, q, [], em);
      Object.assign(x.pessoas[q], { apelido: q === 'A' ? 'Lua' : 'Teo', configurou: em, logada: true });
    }
    A.criarConvite(x, 'A', em);
    for (const q of ['A', 'B'] as Quem[]) { A.confirmarVinculo(x, q, em); marcarVisto(x.pessoas[q], 'chegada', 0); }
    trocarTudo(x);
    setAberto(false);
    ir('Casa');
  };
  /** Troca só o plano do casal. Sem plano, os dias grátis já terminaram. */
  const usarPlano = (plano?: PlanoId) =>
    agir((x, em) => {
      for (const q of ['A', 'B'] as Quem[]) delete x.pessoas[q].assinatura;
      delete x.casal.dividido;
      delete x.casal.presente;
      delete x.casal.ofertaAdiada;
      const limite = em - 15 * DIA;
      // Volta aos dias grátis só pelo cadastro do zero.
      x.casal.comecou = Math.min(limite, inicioDoGratis(x) ?? limite);
      if (plano) assinar(x, 'A', plano, 'mes', em);
    });
  /** Ninguém pagou ainda: dá para testar cada forma de pagar, trocando de pessoa no alto. */
  const testarPagar = () => {
    usarPlano();
    setAberto(false);
    nav.dispatch(CommonActions.reset({ index: 1, routes: [{ name: 'Casa' }, { name: 'Planos' }] }));
  };
  /** Só na demonstração: depois de um teste com uma resposta de segurança, os resultados voltam na hora. */
  const trazerDeVolta = () =>
    agir((x) => {
      for (const q of ['A', 'B'] as Quem[]) {
        x.pessoas[q].checagemPendente = false;
        x.pessoas[q].checagens = x.pessoas[q].checagens.slice(-1).map((c) => ({ ...c, risco: false }));
      }
      x.casal.pausas = [];
      delete x.casal.indisponivel;
    });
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
      {suspenso(e) ? (
        <View style={{ backgroundColor: cor.solClaro, paddingHorizontal: 20, paddingVertical: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%', maxWidth: LARGURA - 40, alignSelf: 'center' }}>
            <T tipo="pequeno" style={{ flex: 1, color: cor.tinta }}>Só na prévia: uma resposta de segurança ou uma pausa tirou os resultados do ar.</T>
            <Pressable accessibilityRole="button" onPress={trazerDeVolta} style={{ minHeight: 44, justifyContent: 'center' }}><T tipo="forte" style={{ textDecorationLine: 'underline' }}>Trazer de volta</T></Pressable>
          </View>
        </View>
      ) : null}
      <Modal visible={aberto} transparent animationType="fade" onRequestClose={() => setAberto(false)}>
        <Pressable accessibilityLabel="Fechar" onPress={() => setAberto(false)} style={{ flex: 1, backgroundColor: 'rgba(82,20,54,0.55)' }} />
        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, maxHeight: '88%', backgroundColor: cor.fundo, borderTopLeftRadius: 28, borderTopRightRadius: 28 }}>
          <ScrollView contentContainerStyle={{ width: '100%', maxWidth: LARGURA, alignSelf: 'center', padding: 20, paddingBottom: 24 + margem.bottom, gap: 10 }}>
            <T tipo="titulo">Atalhos da prévia</T>
            <Botao texto="Fazer o cadastro do zero" onPress={() => { trocarTudo(A.estadoInicial()); setAberto(false); ir('Entrada'); }} />
            <T tipo="pequeno">Cadastre a primeira pessoa. Depois, toque em Trocar para cadastrar a segunda.</T>
            <T>Nada disso existe no app final. As respostas são inventadas e ficam só neste aparelho.</T>
            <T tipo="forte">Preencher o próximo tema pelos dois, com resultado:</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {([['alinhados', 'Alinhados'], ['alinhando', 'Alinhando'], ['desalinhando', 'Desalinhando'], ['desalinhados', 'Desalinhados'], ['fronteira', 'Falta confirmar']] as [A.Perfil, string][]).map(([p, t]) => (
                <Botao key={p} jeito="contorno" texto={t} onPress={() => preencher(p)} />
              ))}
            </View>
            <Botao jeito="contorno" texto="7 dias depois, responder de novo aos temas prontos" onPress={responderDeNovo} />
            <Botao jeito="contorno" texto="7 dias depois, ver um tema que desceu" onPress={descer} />
            <T tipo="forte">Passar o tempo:</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {[['20 minutos', 20 / 1440], ['1 dia', 1], ['7 dias', 7], ['31 dias', 31]].map(([t, d]) => (
                <Botao key={t} jeito="contorno" texto={t as string} onPress={() => { agir((x) => { x.relogio += (d as number) * DIA; A.limparVencidos(x, Date.now() + x.relogio); }); setAberto(false); }} />
              ))}
            </View>
            {proxima ? <Botao jeito="contorno" texto="Ir até a próxima pergunta de sol e nuvem" onPress={() => { agir((x, em) => { x.relogio += proxima - em + 60_000; A.limparVencidos(x, Date.now() + x.relogio); }); setAberto(false); ir('Casa'); }} /> : null}
            {base.casal13 ? <Botao texto="Abrir Lua e Teo depois de 13 semanas" onPress={abrir13} /> : null}
            {antes ? <Botao jeito="contorno" texto="Voltar ao que eu tinha antes das 13 semanas" onPress={voltarAoMeu} /> : null}
            <Botao jeito="contorno" texto="Ver o grátis desde a escolha dos temas" onPress={verGratis} />
            <T tipo="forte">Ver o app como em cada plano:</T>
            <T tipo="pequeno">Na prévia, a Retrospectiva aparece em todos. No app, só no Completo.</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {[{ id: undefined, nome: 'Grátis, depois dos 7 dias' }, ...planos()].map((x) => (
                <Botao key={x.nome} jeito="contorno" texto={x.nome} onPress={() => { usarPlano(x.id); setAberto(false); ir('Casa'); }} />
              ))}
            </View>
            <Botao jeito="contorno" texto="Testar as formas de pagar" onPress={testarPagar} />
            <Botao jeito="contorno" texto="Abrir o casal de exemplo" onPress={() => { trocarTudo(A.casalDeExemplo(Date.now())); setAberto(false); ir('Casa'); }} />
            <Botao jeito="texto" texto="Fechar" onPress={() => setAberto(false)} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
