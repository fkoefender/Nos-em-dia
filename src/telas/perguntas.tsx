import { useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { grupo } from '../content/grupos';
import { AJUDA_LIMITE, CHECAGEM, CONTATOS, PERMISSAO_CHECAGEM } from '../content/textos';
import * as A from '../core/acoes';
import { rodadaAberta, rodadaPronta } from '../core/casal';
import { pontos, sentirPraticar } from '../core/niveis';
import type { Resposta } from '../core/tipos';
import { Bloco, Botao, Escolha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { Celebracao, Descoberta, Desenho, Entra, useDescoberta } from '../ui/prazer';
import { dadosDoResumo, semFesta } from '../core/descobertas';
import { Toque, marcarSigilosa } from '../ui/toque';
import type { Rotas } from '../ui/rotas';
import { cor } from '../ui/tema';

export function Perguntas() {
  const nav = useNavigation();
  const { g } = useRoute<RouteProp<Rotas, 'Perguntas'>>().params;
  const { e, eu, p, agora: hoje, agir } = useLoja();
  const [festa, setFesta] = useState<(() => void) | null>(null);
  const G = grupo(g);
  const aberta = rodadaAberta(p.grupos[g]);
  const primeira = Math.max(0, G.perguntas.findIndex((q) => !aberta?.respostas[q.id]));
  const [i, setI] = useState(primeira);
  const [comecou, setComecou] = useState(!G.opcional || !!aberta);
  const [travado, setTravado] = useState(false);
  const inicio = useRef(Date.now());
  useEffect(() => {
    inicio.current = Date.now();
  }, [i, comecou]);

  const sigilosa = G.perguntas[i].seguranca;
  useEffect(() => {
    marcarSigilosa(sigilosa);
    return () => marcarSigilosa(false);
  }, [sigilosa]);

  const terminar = (pulada: boolean) => {
    const primeiroTema = g === 1 && !rodadaPronta(p.grupos[1]) && !semFesta(e, eu, hoje);
    const pendente = agir((x, agora) => {
      A.concluirRodada(x, eu, g, agora, pulada);
      return x.pessoas[eu].checagemPendente || !x.pessoas[eu].checagens.length;
    });
    const seguir = () => {
      if (pendente) nav.navigate('Checagem', { g });
      else if (pulada) nav.navigate('Casa');
      else nav.navigate('Resumo', { g });
    };
    if (primeiroTema) setFesta(() => seguir);
    else seguir();
  };

  if (festa) return <Celebracao o="fimGrupo1" arte={<Entra de="dentro" ms={1200}><Desenho feitas={10} t={220} /></Entra>} seguir={festa} />;

  if (!comecou) {
    return (
      <Tela voltar titulo={G.nome} rodape={<><Botao texto="Responder" onPress={() => setComecou(true)} /><Botao jeito="contorno" texto="Pular este tema" onPress={() => terminar(true)} /></>}>
        <T tipo="titulo">Este tema é opcional</T>
        <T>São 10 perguntas sobre intimidade e sexualidade. Você pode pular sem dizer o motivo, e o app não avisa seu par.</T>
      </Tela>
    );
  }

  const q = G.perguntas[i];
  const rodada = Math.max(0, (p.grupos[g]?.rodadas.length ?? 0) - (aberta ? 1 : 0));
  const ordem = A.ordemDasCenas(eu, q.id, rodada);
  const dada = aberta?.respostas[q.id];

  const responder = (r: Pick<Resposta, 'cena' | 'tipo' | 'posicao'>) => {
    if (travado) return;
    setTravado(true);
    agir((x, agora) => A.responder(x, eu, g, q.id, { ...r, ms: Date.now() - inicio.current }, agora));
    setTimeout(() => {
      setTravado(false);
      if (i < G.perguntas.length - 1) setI(i + 1);
      else terminar(false);
    }, 260);
  };

  return (
    <Tela voltar={() => (i > 0 ? setI(i - 1) : nav.navigate('Casa'))} titulo={G.nome}>
      <T tipo="pequeno" style={{ minHeight: 20 }}>
        {i === 0 ? '10 perguntas, cerca de 10 minutos. São 15 temas, um por vez.' : i === 5 ? '' : i === 7 ? 'Faltam 3.' : i === 8 ? 'Faltam 2.' : i === 9 ? 'Última pergunta.' : ''}
      </T>
      {i === 5 ? <Metade /> : null}
      <Entra key={q.id} de="lado" style={{ gap: 16 }}>
      <T tipo="titulo" style={{ marginTop: 8, marginBottom: 4 }}>{q.tela}</T>
      <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
        {ordem.map((c, pos) => (
          <Escolha key={`${q.id}-${c}`} marcado={dada?.cena === c} texto={q.cenas[c]} onPress={() => responder({ cena: c, tipo: 'cena', posicao: pos })} />
        ))}
      </View>
      </Entra>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 4 }}>
        <Botao jeito="texto" texto="Não sei ou não se aplica" onPress={() => responder({ cena: null, tipo: 'nao_sei', posicao: -1 })} />
        <Botao jeito="texto" texto="Prefiro não responder" onPress={() => responder({ cena: null, tipo: 'prefiro_nao', posicao: -1 })} />
      </View>
      <T tipo="pequeno" style={{ textAlign: 'center' }}>
        {p.logada ? 'Responda no seu ritmo. Suas respostas ficam salvas, e você continua de onde parou.' : 'Responda no seu ritmo. Suas respostas ficam neste aparelho até você entrar.'}
      </T>
      <Botao jeito="contorno" texto="Parar por hoje" onPress={() => nav.navigate('Casa')} />
    </Tela>
  );
}

function Metade() {
  const texto = useDescoberta('metade');
  return texto ? (
    <Entra de="dentro" style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <Desenho feitas={5} />
      <T tipo="forte" style={{ flex: 1 }}>{texto}</T>
    </Entra>
  ) : null;
}

export function ListaContatos() {
  return (
    <View style={{ gap: 10 }}>
      <T tipo="pequeno">{AJUDA_LIMITE}</T>
      {CONTATOS.map((c) => (
        <Toque key={c.numero} accessibilityRole="link" accessibilityLabel={`Ligar para ${c.servico}, ${c.numero}`} onPress={() => Linking.openURL(`tel:${c.numero}`).catch(() => {})}>
          <Bloco style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <T tipo="titulo" style={{ width: 58 }}>{c.numero}</T>
            <View style={{ flex: 1 }}>
              <T tipo="forte">{c.nome}</T>
              <T tipo="pequeno">{[c.servico, c.detalhe].filter(Boolean).join('. ')}</T>
            </View>
          </Bloco>
        </Toque>
      ))}
    </View>
  );
}

export function Contatos() {
  return (
    <Tela voltar titulo="Contatos de ajuda">
      <T>Estes contatos atendem qualquer pessoa. Eles aparecem para todos no app.</T>
      <ListaContatos />
    </Tela>
  );
}

export function Checagem() {
  const nav = useNavigation();
  const { g } = useRoute<RouteProp<Rotas, 'Checagem'>>().params ?? {};
  const { eu, agir } = useLoja();
  const [r, setR] = useState<(boolean | null)[]>(CHECAGEM.map(() => null));
  const [fim, setFim] = useState(false);
  const [aceita, setAceita] = useState(false);
  if (fim) {
    const seguir = () => (g ? nav.navigate('Resumo', { g }) : nav.navigate('Casa'));
    return (
      <Tela rodape={<Botao texto="Continuar" onPress={seguir} />}>
        <T tipo="titulo">Contatos que valem guardar</T>
        <T>Eles aparecem para todas as pessoas, qualquer que seja a resposta. Se você precisar agora, ligue.</T>
        <ListaContatos />
      </Tela>
    );
  }
  const salvar = () => {
    agir((x, agora) => A.salvarChecagem(x, eu, r as boolean[], agora));
    setFim(true);
  };
  return (
    <Tela rodape={aceita ? <Botao texto="Concluir" desligado={r.includes(null)} onPress={salvar} /> : <Botao jeito="contorno" texto="Responder depois" onPress={() => nav.navigate('Casa')} />}>
      <T tipo="titulo">Cinco perguntas só suas</T>
      <T>Todo mundo responde, em um momento privado. Seu par não vê as respostas.</T>
      <Escolha quadrado marcado={aceita} texto={PERMISSAO_CHECAGEM} onPress={() => setAceita(!aceita)} />
      {!aceita ? <T tipo="pequeno">Sem estas respostas, o app funciona só para você, e o resultado do casal não aparece.</T> : null}
      {(aceita ? CHECAGEM : []).map((t, i) => (
        <View key={t} style={{ gap: 10, paddingTop: 8 }}>
          <T tipo="forte">{t}</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[true, false].map((v) => (
              <View key={String(v)} style={{ flex: 1 }}>
                <Escolha
                  marcado={r[i] === v}
                  texto={v ? 'Sim' : 'Não'}
                  onPress={() => {
                    const n = r.map((x, k) => (k === i ? v : x));
                    setR(n);
                  }}
                />
              </View>
            ))}
          </View>
          {i === 4 && r[4] ? (
            <Bloco fundo={cor.ceuClaro}>
              <T tipo="forte">Você não precisa passar por isso só. O CVV atende agora, pelo 188, em ligação gratuita.</T>
              <Botao texto="Ligar para o 188" onPress={() => Linking.openURL('tel:188').catch(() => {})} />
              <T tipo="pequeno">Em perigo imediato, ligue 190.</T>
            </Bloco>
          ) : null}
        </View>
      ))}
    </Tela>
  );
}

const Barra = ({ rotulo, valor, fundo }: { rotulo: string; valor: number; fundo: string }) => (
  <View style={{ gap: 6 }}>
    <T tipo="forte">{rotulo}</T>
    <View style={{ height: 18, borderRadius: 9, backgroundColor: '#FFFFFF' }}>
      <View style={{ height: 18, borderRadius: 9, width: `${Math.max(6, valor)}%`, backgroundColor: fundo }} />
    </View>
  </View>
);

export function Resumo() {
  const nav = useNavigation();
  const { g } = useRoute<RouteProp<Rotas, 'Resumo'>>().params;
  const { e, p } = useLoja();
  const r = rodadaPronta(p.grupos[g]);
  const [dados] = useState(() => dadosDoResumo(p, g));
  const s = r ? sentirPraticar(g, pontos(r)) : null;
  const seguir = () => {
    if (!p.logada) nav.navigate('Login', { inicio: true });
    else if (!e.casal.ativo) nav.navigate('Convite');
    else nav.navigate('Proximo');
  };
  const frase = {
    sente_mais: 'Você sente mais do que demonstra.',
    pratica_mais: 'Você demonstra mais do que sente.',
    perto: 'O que você sente e o que você faz andam perto.',
  };
  return (
    <Tela fundo={cor.ceuClaro} rodape={<Botao texto="Continuar" onPress={seguir} />}>
      <T tipo="pequeno">Resumo de {grupo(g).nome}. Só você vê.</T>
      <T tipo="grande">{s?.aviso ? frase[s.aviso] : 'Suas respostas estão guardadas.'}</T>
      {s?.aviso ? (
        <View style={{ gap: 18, paddingVertical: 10 }}>
          <Barra rotulo="O que você sente" valor={s.sentir} fundo={cor.sol} />
          <Barra rotulo="O que você faz" valor={s.praticar} fundo={cor.ceu} />
        </View>
      ) : (
        <T>Você pulou várias perguntas, e tudo bem. Dá para completar quando quiser.</T>
      )}
      {r && !r.pulada ? <Descoberta o="resumo" dados={dados} fundo={cor.branco} /> : null}
      <T>Isso parece com o que você vive? O nível do casal depende dos dois e só aparece quando vocês dois responderem.</T>
    </Tela>
  );
}
