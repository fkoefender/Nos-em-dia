import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { OLHAR } from '../content/juntos';
import * as A from '../core/acoes';
import { config } from '../core/config';
import { pedeCuidado } from '../core/descobertas';
import { naoFoiIsso, oQueAparece, tipoDe, type Aparece, type MomentoRevisto, type TipoDeMomento } from '../core/olhar';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import { Bloco, Botao, Campo, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { useRascunho } from '../ui/rascunho';
import { dataCurta } from '../ui/tempo';
import { Regras } from '../ui/regras';
import type { Rotas } from '../ui/rotas';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';
import { Apagar } from '../ui/apagar';
import { BarraQueAbre } from '../ui/barraQueAbre';

type Curso = { passo: number; textos: string[]; tipo?: TipoDeMomento };
const NOVO: Curso = { passo: 0, textos: ['', '', ''] };
const CHAVE = 'olhar';
/** Amarelo e coral: rosa e coral, um embaixo do outro, quase não se separam. */
const TOM = { bom: cor.sol, ruim: cor.coral };
const LADOS = ['bom', 'ruim'] as const;

const Bola = ({ tipo }: { tipo: TipoDeMomento }) => <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: TOM[tipo] }} />;

/** O que a pessoa quer lembrar vem primeiro: é a parte que serve para a próxima vez. */
function Guardado({ o }: { o: MomentoRevisto }) {
  const tipo = tipoDe(o);
  const lembrar = o.textos.at(-1);
  return (
    <Bloco>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Bola tipo={tipo} /><T tipo="pequeno">{OLHAR.tipos[tipo].nome}, {dataCurta(o.em)}</T></View>
      {lembrar ? <Bloco fundo={cor.solClaro}><T tipo="forte">{OLHAR.tipos[tipo].lembrar}</T><T>{lembrar}</T></Bloco> : null}
      {o.textos.slice(0, -1).map((t, i) => (t ? <View key={i} style={{ gap: 2 }}><T tipo="pequeno">{OLHAR.tipos[tipo].perguntas[i]}</T><T>{t}</T></View> : null))}
      <Apagar tipo="olhar" id={o.id} nome={`o texto de ${dataCurta(o.em)}`} />
    </Bloco>
  );
}

/** As frases são da própria pessoa. */
function Barra({ x, total, tipo }: { x: Aparece; total: number; tipo: TipoDeMomento }) {
  const { eu, agir } = useLoja();
  return (
    <BarraQueAbre
      nome={x.nome}
      n={x.n}
      total={total}
      tom={TOM[tipo]}
      vezes={x.vezes.map((v) => ({ id: v.id, em: v.em, textos: v.frases }))}
      errado={(id) => agir((y) => naoFoiIsso(y.pessoas[eu].olhares ?? [], id, x.id))}
    />
  );
}

/** Lê as palavras no próprio aparelho. Bons e ruins aparecem sempre os dois, e separados, para um não virar a conta do outro. `contar`: onde não há outro botão para escrever. */
export function OQueAparece({ l, contar }: { l: MomentoRevisto[]; contar?: (t: TipoDeMomento) => void }) {
  const G = OLHAR.grafico;
  if (!l.length) return null;
  const partes = LADOS.map((tipo) => ({ tipo, ...oQueAparece(l, tipo) }));
  return (
    <Bloco style={{ gap: 12 }}>
      <T tipo="sub">{G.titulo}</T>
      {partes.map(({ tipo, total, itens, outros }, i) => (
        <View key={tipo} style={[{ gap: 8 }, i > 0 && { borderTopWidth: 1, borderTopColor: cor.linha, paddingTop: 14, marginTop: 4 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Bola tipo={tipo} /><T tipo="forte" style={{ flex: 1 }}>{total ? G.em[tipo](total) : G.nenhum[tipo]}</T></View>
          {itens.map((x) => <Barra key={x.id} x={x} total={total} tipo={tipo} />)}
          {outros.length ? <BarraQueAbre nome={G.outros} n={outros.length} total={total} tom={cor.neutro} vezes={outros.map((v) => ({ id: v.id, em: v.em, textos: v.frases }))} /> : null}
          {total ? null : <T>{G.nenhum.texto}</T>}
          {total || !contar ? null : <Botao jeito="contorno" sigiloso texto={G.contar[tipo]} onPress={() => contar(tipo)} />}
        </View>
      ))}
      {partes.some((x) => x.total && x.total < config.analise.minimoTemas) ? <T tipo="pequeno">{G.poucos(config.analise.minimoTemas)}</T> : null}
      <Regras o="momentos" de={G.titulo} />
    </Bloco>
  );
}

/** Escrita curta, só da pessoa. Sem relógio, e nada sai do aparelho. */
export function Olhar() {
  const nav = useNavigation();
  const { e, eu, p, agora, agir } = useLoja();
  const pedido = useRoute<RouteProp<Rotas, 'Olhar'>>().params?.tipo;
  const [c, setC] = useState<Curso>(() => lerRascunho<Curso>(p, CHAVE) ?? (pedido ? { ...NOVO, passo: 1, tipo: pedido } : NOVO));
  const [guardou, setGuardou] = useState(false);
  const [exemplo, setExemplo] = useState(false);
  const { passo, textos } = c;
  const tipo = c.tipo ?? 'ruim';
  const { perguntas, dicas } = OLHAR.tipos[tipo];
  const total = perguntas.length;
  const mudar = (x: Partial<Curso>) => setC((y) => ({ ...y, ...x }));
  useRascunho<Curso>(textos.some((t) => t.trim()) ? c : null, (x) => agir((y, em) => guardarRascunho(y, eu, CHAVE, x, em)));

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
    const salvo = guardou ? antigos[0] : undefined;
    const comecar = (t: TipoDeMomento) => {
      setGuardou(false);
      // Quem voltou da primeira pergunta sem guardar encontra o que já tinha escrito.
      setC((y) => ({ ...y, passo: 1, tipo: t }));
    };
    return (
      <Tela voltar ajuda titulo={OLHAR.nome}>
        <T tipo="titulo">{salvo ? OLHAR.guardado : OLHAR.abertura}</T>
        {salvo ? <Guardado o={salvo} /> : <T>{OLHAR.porque}</T>}
        {salvo ? <T tipo="sub" style={{ marginTop: 6 }}>{OLHAR.outro}</T> : null}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {LADOS.map((t) => (
            <Toque key={t} sigiloso accessibilityRole="button" onPress={() => comecar(t)} style={({ pressed }) => [{ flex: 1, minHeight: 64, borderRadius: 18, padding: 12, gap: 6, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: TOM[t], backgroundColor: cor.branco }, pressed && { opacity: 0.75 }]}>
              <Bola tipo={t} />
              <T tipo="forte" style={{ textAlign: 'center' }}>{OLHAR.tipos[t].nome}</T>
            </Toque>
          ))}
        </View>
        {salvo ? null : <T tipo="pequeno">{OLHAR.privado}</T>}
        {antigos.length && !exemplo && !salvo ? <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto={OLHAR.exemplo.ver} onPress={() => setExemplo(true)} /> : null}
        {(exemplo || !antigos.length) && !salvo ? (
          <>
            <T tipo="sub" style={{ marginTop: 6 }}>{OLHAR.exemplo.titulo}</T>
            <Bloco fundo={cor.ceuClaro}><T tipo="forte">{OLHAR.exemplo.seu[0]}</T><T>{OLHAR.exemplo.seu[1]}</T></Bloco>
            <Bloco fundo={cor.solClaro}><T tipo="forte">{OLHAR.exemplo.amigo[0]}</T><T>{OLHAR.exemplo.amigo[1]}</T></Bloco>
          </>
        ) : null}
        <OQueAparece l={antigos} />
        <T tipo="pequeno">{OLHAR.cuidado}</T>
        {antigos.length > (salvo ? 1 : 0) ? <T tipo="sub" style={{ marginTop: 10 }}>{OLHAR.escritos}</T> : null}
        {antigos.filter((o) => o !== salvo).map((o) => <Guardado key={o.id} o={o} />)}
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
    agir((x, em) => void (x.pessoas[eu].olhares ??= []).push({ id: A.novoId(), em, tipo, textos: textos.map((t) => A.limparTexto(x, eu, t)) }));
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
      <T tipo="titulo">{perguntas[passo - 1]}</T>
      <Campo key={passo} rotulo={perguntas[passo - 1]} valor={texto} mudar={(t) => mudar({ textos: textos.map((y, i) => (i === passo - 1 ? t : y)) })} dica={dicas[passo - 1]} linhas={9} maximo={2000} />
      <T tipo="pequeno">Se sair, o texto fica guardado aqui.</T>
    </Tela>
  );
}
