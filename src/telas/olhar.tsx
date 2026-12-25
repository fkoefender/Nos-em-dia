import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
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
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';
import { Apagar } from '../ui/apagar';

type Curso = { passo: number; textos: string[]; tipo?: TipoDeMomento };
const NOVO: Curso = { passo: 0, textos: ['', '', ''] };
const CHAVE = 'olhar';
const TOM = { ruim: cor.coral, bom: cor.ceu };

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

/** Uma barra por coisa que aparece. Ao tocar, as frases da própria pessoa de onde ela saiu. */
function Barra({ x, total, tipo }: { x: Aparece; total: number; tipo: TipoDeMomento }) {
  const { eu, agir } = useLoja();
  const [aberta, setAberta] = useState(false);
  const conta = OLHAR.grafico.conta(x.n, total, total >= config.analise.minimoTemas);
  return (
    <View>
      <Toque sigiloso accessibilityRole="button" accessibilityLabel={`${x.nome}: ${conta}`} accessibilityState={{ expanded: aberta }} onPress={() => setAberta(!aberta)} style={({ pressed }) => [{ gap: 6, minHeight: 48, justifyContent: 'center' }, pressed && { opacity: 0.7 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
          <T tipo="forte" style={{ flexShrink: 1 }}>{x.nome}</T>
          <T tipo="pequeno">{conta}</T>
        </View>
        <View style={{ height: 14, borderRadius: 4, backgroundColor: cor.cinza }}>
          <View style={{ height: 14, borderRadius: 4, width: `${(x.n / total) * 100}%`, backgroundColor: TOM[tipo] }} />
        </View>
      </Toque>
      {aberta ? x.vezes.map((v) => (
        <View key={v.id} style={{ paddingLeft: 12, borderLeftWidth: 3, borderLeftColor: cor.linha, marginVertical: 8 }}>
          <T tipo="pequeno">{dataCurta(v.em)}</T>
          {v.frases.map((f, i) => <T key={i}>“{f}”</T>)}
          <Botao jeito="texto" sigiloso style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto={OLHAR.grafico.errado} leitura={`${OLHAR.grafico.errado}: tirar ${x.nome} de ${dataCurta(v.em)}`} onPress={() => agir((y) => naoFoiIsso(y.pessoas[eu].olhares ?? [], v.id, x.id))} />
        </View>
      )) : null}
    </View>
  );
}

/** Lê as palavras no próprio aparelho. Difíceis e bons ficam separados, para um não virar a conta do outro. */
function OQueAparece({ l }: { l: MomentoRevisto[] }) {
  const partes = (['ruim', 'bom'] as const).map((tipo) => ({ tipo, ...oQueAparece(l, tipo) })).filter((x) => x.itens.length);
  if (!partes.length) return null;
  return (
    <Bloco style={{ gap: 12 }}>
      <T tipo="sub">{OLHAR.grafico.titulo}</T>
      {partes.map((x) => (
        <View key={x.tipo} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Bola tipo={x.tipo} /><T tipo="forte" style={{ flex: 1 }}>{OLHAR.grafico.em[x.tipo](x.total)}</T></View>
          {x.itens.map((i) => <Barra key={i.id} x={i} total={x.total} tipo={x.tipo} />)}
        </View>
      ))}
      {partes.some((x) => x.total < config.analise.minimoTemas) ? <T tipo="pequeno">{OLHAR.grafico.poucos(config.analise.minimoTemas)}</T> : null}
      <T tipo="pequeno">{OLHAR.grafico.como}</T>
    </Bloco>
  );
}

/** Escrita curta, só da pessoa. Sem relógio, nenhuma IA lê, e nada sai do aparelho. */
export function Olhar() {
  const nav = useNavigation();
  const { e, eu, p, agora, agir } = useLoja();
  const [c, setC] = useState<Curso>(() => lerRascunho<Curso>(p, CHAVE) ?? NOVO);
  const [guardou, setGuardou] = useState(false);
  const [exemplo, setExemplo] = useState(false);
  const { passo, textos } = c;
  const tipo = c.tipo ?? 'ruim';
  const { perguntas, dicas } = OLHAR.tipos[tipo];
  const total = perguntas.length;
  const mudar = (x: Partial<Curso>) => setC((y) => ({ ...y, ...x }));
  useRascunho<Curso>(passo && textos.some((t) => t.trim()) ? c : null, (x) => agir((y, em) => guardarRascunho(y, eu, CHAVE, x, em)));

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
          {(['bom', 'ruim'] as const).map((t) => (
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
