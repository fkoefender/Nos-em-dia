import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { DESCOBERTAS } from '../content/descobertas';
import { COMBINADOS, JUNTOS } from '../content/juntos';
import { PEDIDO } from '../content/textos';
import * as A from '../core/acoes';
import { NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, suspenso } from '../core/casal';
import { config } from '../core/config';
import { combinados, seloNovo, semFesta } from '../core/descobertas';
import { contarAcao } from '../core/preencher';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import { DIA } from '../core/seguranca';
import type { Estado, Pedido, Quem } from '../core/tipos';
import { Aviso, useFechados } from '../ui/aviso';
import { Bloco, Botao, Campo, Escolha, T, Tela } from '../ui/base';
import { EmNumeros } from '../ui/emNumeros';
import { MeuHorario, Opcao } from '../ui/lembrar';
import { useLoja } from '../ui/loja';
import { Descoberta } from '../ui/prazer';
import { useRascunho } from '../ui/rascunho';
import { dataCurta, diaHora, diaMes, quandoFoi } from '../ui/tempo';
import { cor } from '../ui/tema';
import { Apagar } from '../ui/apagar';

/** O que espera uma resposta da pessoa: um pedido do par ou outra proposta para o pedido dela. */
export const pedidosParaMim = (e: Estado, q: Quem, agora: number) =>
  A.pedidosAbertos(e, agora).filter((x) => (x.situacao === 'enviado' ? x.de !== q : x.de === q));
const pedidosEnviados = (e: Estado, q: Quem, agora: number) =>
  A.pedidosAbertos(e, agora).filter((x) => x.tipo === 'tarefa' && (x.situacao === 'enviado' ? x.de === q : x.de !== q));
const valendo = (e: Estado, agora: number) => combinados(e).filter((x) => agora - x.em <= config.combinadoDias * DIA);
const agradecimentoNovo = (e: Estado, q: Quem) => combinados(e).find((x) => x.de !== q && x.obrigado && !x.obrigado.visto);

/** O que mudou, em uma linha, para a lista de Um tempo para vocês. */
function novidade(e: Estado, q: Quem, agora: number): string | undefined {
  const nome = e.pessoas[q === 'A' ? 'B' : 'A'].apelido;
  const x = pedidosParaMim(e, q, agora).find((y) => y.tipo === 'tarefa');
  if (x) return x.situacao === 'enviado' ? COMBINADOS.pediu(nome) : COMBINADOS.propos(nome);
  const selo = seloNovo(e, q, agora);
  if (selo) return COMBINADOS.novo(selo.proposta ?? selo.texto);
  return agradecimentoNovo(e, q) ? COMBINADOS.agradeceu(nome) : undefined;
}

export function resumoDosCombinados(e: Estado, q: Quem, agora: number) {
  const n = valendo(e, agora).length;
  return novidade(e, q, agora) ?? (n ? COMBINADOS.valendo(n) : pedidosEnviados(e, q, agora).length ? COMBINADOS.esperando(e.pessoas[q === 'A' ? 'B' : 'A'].apelido) : '');
}

/** No alto do Início, só quando há algo para a pessoa ver. Tudo se resolve na página dos combinados, e fechar aqui não responde nada. */
export function AvisoDeCombinado() {
  const nav = useNavigation();
  const { e, eu, par, agora, agir, fazer } = useLoja();
  const { fechou, fechar } = useFechados();
  if (!e.casal.ativo || suspenso(e)) return null;
  const nome = e.pessoas[par].apelido;
  const N = COMBINADOS.aviso;
  const oQue = (x: Pedido) => x.proposta ?? x.texto;
  const ir = (texto: string) => <Botao texto={texto} onPress={() => nav.navigate('Combinados')} />;
  // A outra proposta para o mesmo pedido é um aviso novo.
  const chave = (x: Pedido) => `c${x.id}${x.em}`;
  const x = pedidosParaMim(e, eu, agora).find((y) => y.tipo === 'tarefa' && !fechou(chave(y)));
  if (x) {
    const pediu = x.situacao === 'enviado';
    const ate = diaMes(x.em + config.pedidoDias * DIA);
    return (
      <Aviso titulo={(pediu ? N.pediu : N.propos)(nome, oQue(x))} quando={N.chegou(quandoFoi(x.em, agora))} fechar={() => fechar(chave(x))}>
        <T>{(pediu ? N.responder : N.aceitar)(ate)}</T>
        {ir(N.irResponder)}
      </Aviso>
    );
  }
  const selo = seloNovo(e, eu, agora);
  if (selo) {
    return (
      <Aviso titulo={N.novo(oQue(selo))} quando={N.vale(quandoFoi(selo.em, agora), diaMes(A.combinadoAte(e, selo.id)!))} fechar={() => agir((y) => void (y.pessoas[eu].selos ??= []).push(selo.id))}>
        <T>{N.marcar}</T>
        {ir(N.irMarcar)}
      </Aviso>
    );
  }
  const obrigado = agradecimentoNovo(e, eu);
  if (!obrigado) return null;
  return (
    <Aviso titulo={N.agradeceu(nome, oQue(obrigado))} quando={N.chegou(quandoFoi(obrigado.obrigado!.em, agora))} fechar={() => fazer('viObrigado', { id: obrigado.id })}>
      <T>“{obrigado.obrigado!.texto}”</T>
    </Aviso>
  );
}

export function CartaoPedido({ id }: { id: string }) {
  const { e, eu, p, agir, fazer } = useLoja();
  const [outra, setOutra] = useState<string | null>(() => lerRascunho<string>(p, `proposta-${id}`) ?? null);
  const limpar = useRascunho<string>(outra?.trim() ? outra : null, (v) => agir((y, em) => guardarRascunho(y, eu, `proposta-${id}`, v, em)));
  const x = e.casal.pedidos.find((y) => y.id === id)!;
  const nome = e.pessoas[eu === 'A' ? 'B' : 'A'].apelido;
  const r = (v: 'aceito' | 'recusado' | 'outra_proposta', t?: string) => fazer('responderPedido', { id, r: v, proposta: t });
  return (
    <Bloco>
      <T tipo="pequeno">{x.situacao === 'enviado' ? (x.tipo === 'lembrete' ? `Algo importante para ${nome}` : `${nome} pediu`) : `${nome} propôs outra coisa`}</T>
      <T tipo="sub">{x.proposta ?? x.texto}</T>
      {x.quando ? <T tipo="pequeno">{diaHora(x.quando)}</T> : null}
      {outra === null ? (
        <>
          {x.tipo === 'tarefa' ? <T>{PEDIDO.recebeu}</T> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Botao style={{ flex: 1 }} texto={x.tipo === 'lembrete' ? 'Quero estar presente' : 'Aceitar'} onPress={() => { limpar(); r('aceito'); }} />
            <Botao style={{ flex: 1 }} jeito="contorno" texto={x.tipo === 'lembrete' ? 'Agora não' : 'Recusar'} onPress={() => { limpar(); r('recusado'); }} />
          </View>
          {x.situacao === 'enviado' ? <Botao jeito="texto" texto="Propor outra coisa" onPress={() => setOutra('')} /> : null}
        </>
      ) : (
        <>
          <Campo rotulo="Sua proposta" valor={outra} mudar={setOutra} linhas={2} />
          <Botao texto="Enviar proposta" desligado={!outra.trim()} onPress={() => { limpar(); r('outra_proposta', outra); setOutra(null); }} />
        </>
      )}
    </Bloco>
  );
}

function Agradecer({ id }: { id: string }) {
  const { fazer } = useLoja();
  const [abrir, setAbrir] = useState(false);
  const [palavra, setPalavra] = useState('Obrigado');
  if (!abrir) return <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto="Agradecer" onPress={() => setAbrir(true)} />;
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {['Obrigado', 'Obrigada'].map((x) => (
          <View key={x} style={{ flex: 1 }}>
            <Escolha marcado={palavra === x} texto={x} onPress={() => setPalavra(x)} />
          </View>
        ))}
      </View>
      <T tipo="pequeno">Toque em uma frase para enviar.</T>
      {DESCOBERTAS.agradecer.map((t) => {
        const texto = t.replace('{obrigado}', palavra);
        return <Botao key={t} jeito="contorno" texto={texto} onPress={() => fazer('agradecer', { id, texto })} />;
      })}
    </>
  );
}

/** O último combinado que terminou volta como convite. Quem recebe continua podendo dizer não. */
function PedirDeNovo() {
  const { e, par, agora, fazer } = useLoja();
  const [abrir, setAbrir] = useState(false);
  const validade = config.combinadoDias * DIA;
  const x = combinados(e).filter((y) => agora - y.em > validade && agora - y.em < 2 * validade).at(-1);
  if (!x) return null;
  const texto = x.proposta ?? x.texto;
  if (e.casal.pedidos.some((y) => y.em > x.em && (y.proposta ?? y.texto) === texto)) return null;
  const nome = e.pessoas[par].apelido;
  return (
    <Bloco>
      <T tipo="pequeno">Terminou em {dataCurta(x.em + validade)}</T>
      <T tipo="forte">{texto}</T>
      <T>Vocês podem combinar de novo, mudar ou deixar para trás.</T>
      {abrir ? (
        <>
          <T>{nome} vai ler “{texto}” e pode aceitar, propor outra coisa ou dizer não.</T>
          <Botao texto={`Enviar para ${nome}`} onPress={() => fazer('pedir', { id: A.novoId(), texto, tipo: 'tarefa' })} />
          <Botao jeito="texto" texto="Voltar" onPress={() => setAbrir(false)} />
        </>
      ) : <Botao jeito="contorno" texto="Combinar de novo" onPress={() => setAbrir(true)} />}
    </Bloco>
  );
}

/** Escrever um pedido para o par. Nada sai antes de a pessoa ler como fica e tocar em Enviar. */
const CHAVE = 'combinado-novo';
function Criar({ fechar }: { fechar: (enviou: boolean) => void }) {
  const nav = useNavigation();
  const { e, eu, par, p, agir, fazer } = useLoja();
  const [texto, setTexto] = useState(() => lerRascunho<string>(p, CHAVE) ?? '');
  const [conferindo, setConferindo] = useState(false);
  const limpar = useRascunho<string>(texto.trim() ? texto : null, (v) => agir((y, em) => guardarRascunho(y, eu, CHAVE, v, em)));
  const nome = e.pessoas[par].apelido || 'Seu par';
  const limpo = A.limparTexto(e, eu, texto);
  const conferir = () => {
    const s = agir((y) => A.conferirTexto(y, eu, texto));
    if (!s.violencia && !s.vida) return setConferindo(true);
    setTexto('');
    nav.navigate('Contatos');
  };
  if (conferindo) {
    return (
      <Tela voltar={() => setConferindo(false)} ajuda titulo={COMBINADOS.criar} rodape={<Botao texto={`Enviar para ${nome}`} onPress={() => { fazer('pedir', { id: A.novoId(), texto: limpo, tipo: 'tarefa' }); limpar(); setTexto(''); fechar(true); }} />}>
        <T tipo="titulo">{JUNTOS.pergunta.confere(nome)}</T>
        <Bloco fundo={cor.solClaro}><T tipo="sub">“{limpo}”</T></Bloco>
        <T>{PEDIDO.escrever(nome)}</T>
      </Tela>
    );
  }
  return (
    <Tela voltar={() => fechar(false)} ajuda titulo={COMBINADOS.criar} rodape={<Botao texto="Continuar" desligado={!texto.trim()} onPress={conferir} />}>
      <T tipo="titulo">{COMBINADOS.oQue(nome)}</T>
      <Campo rotulo={COMBINADOS.oQue(nome)} valor={texto} mudar={setTexto} dica={PEDIDO.dica} linhas={3} maximo={160} />
      <T tipo="forte">{COMBINADOS.ideiasTitulo}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {COMBINADOS.ideias.map((x) => <Opcao key={x} marcado={texto === x} t={x} f={() => setTexto(x)} />)}
      </View>
    </Tela>
  );
}

/** Tudo dos combinados em um lugar: criar, responder, marcar o dia, acompanhar e apagar. */
export function Combinados() {
  const { e, eu, par, agora, agir, fazer } = useLoja();
  const [criando, setCriando] = useState(false);
  if (!e.casal.ativo || suspenso(e)) return <Tela voltar ajuda titulo={COMBINADOS.nome}><T tipo="titulo">{NAO_DISPONIVEL}</T><T>{NAO_DISPONIVEL_EXPLICA}</T></Tela>;
  if (criando) return <Criar fechar={() => setCriando(false)} />;
  const nome = e.pessoas[par].apelido;
  const paraMim = pedidosParaMim(e, eu, agora).filter((x) => x.tipo === 'tarefa');
  const enviados = pedidosEnviados(e, eu, agora);
  const selo = seloNovo(e, eu, agora);
  const fecharSelo = () => agir((x) => void (x.pessoas[eu].selos ??= []).push(selo!.id));
  const obrigado = agradecimentoNovo(e, eu);
  const lista = valendo(e, agora).filter((x) => x.id !== selo?.id);
  const apelidos = { apelidoA: e.pessoas.A.apelido, apelidoB: e.pessoas.B.apelido };
  const texto = selo ? selo.proposta ?? selo.texto : '';
  return (
    <Tela voltar ajuda titulo={COMBINADOS.nome} rodape={<Botao texto={COMBINADOS.criar} onPress={() => setCriando(true)} />}>
      {/* O que chegou e espera a pessoa vem antes; some depois da resposta. */}
      {paraMim.map((x) => <CartaoPedido key={x.id} id={x.id} />)}
      {selo && semFesta(e, eu, agora) ? (
        <Bloco key={selo.id} fundo={cor.solClaro}>
          <T tipo="sub">{PEDIDO.combinaram}</T>
          <T>{texto}</T>
          <MeuHorario id={selo.id} fechar={fecharSelo} />
        </Bloco>
      ) : selo ? (
        <Descoberta key={selo.id} o="combinado" dados={{ ...apelidos, combinado: texto }}>
          {(frase) => (
            <>
              {frase.includes(texto) ? null : <T>{texto}</T>}
              <View style={{ alignSelf: 'flex-start', borderWidth: 2, borderColor: cor.coral, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6, transform: [{ rotate: '-3deg' }] }}>
                <T tipo="forte">{apelidos.apelidoA} + {apelidos.apelidoB}</T>
              </View>
              <MeuHorario id={selo.id} fechar={fecharSelo} />
            </>
          )}
        </Descoberta>
      ) : null}
      {obrigado ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="pequeno">{nome}, sobre “{obrigado.proposta ?? obrigado.texto}”</T>
          <T tipo="sub">{obrigado.obrigado!.texto}</T>
          <Botao jeito="contorno" texto="Fechar" onPress={() => fazer('viObrigado', { id: obrigado.id })} />
        </Bloco>
      ) : null}
      <EmNumeros />
      <T tipo="titulo">{COMBINADOS.titulo}</T>
      <T>{COMBINADOS.como(nome)}</T>
      {lista.length ? <T tipo="sub" style={{ marginTop: 10 }}>{COMBINADOS.agora}</T> : null}
      {lista.map((x) => {
        const comigo = x.de === par;
        const oQue = x.proposta ?? x.texto;
        return (
          <Bloco key={x.id}>
            <T tipo="forte">{oQue}</T>
            <T tipo="pequeno">{comigo ? `Pedido de ${nome}, com você` : `Seu pedido, com ${nome}`}. Vale até {dataCurta(A.combinadoAte(e, x.id)!)}.</T>
            {agora - x.em >= config.combinadoComoFoiDias * DIA ? <T>Como está sendo este combinado para cada um de vocês?</T> : null}
            {comigo ? (
              <>
                <Escolha quadrado marcado={!!x.feitaEm} texto="Feito" onPress={() => fazer('marcarTarefa', { id: x.id })} />
                <T tipo="pequeno">Só você vê esta marca.</T>
              </>
            ) : x.obrigado ? <T>Você enviou: “{x.obrigado.texto}”</T> : <Agradecer id={x.id} />}
            <MeuHorario id={x.id} />
            <Apagar tipo="combinado" id={x.id} nome={oQue} />
          </Bloco>
        );
      })}
      {enviados.length ? <T tipo="sub" style={{ marginTop: 10 }}>{COMBINADOS.esperando(nome)}</T> : null}
      {enviados.map((x) => (
        <Bloco key={x.id}>
          <T>{x.proposta ?? x.texto}</T>
          {x.de === eu ? <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto="Desistir deste pedido" leitura={`Desistir do pedido: ${x.texto}`} onPress={() => { agir((y) => contarAcao(y, eu, 'combinados:desistiu')); fazer('cancelarPedido', { id: x.id }); }} /> : null}
        </Bloco>
      ))}
      <PedirDeNovo />
    </Tela>
  );
}
