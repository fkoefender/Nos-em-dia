import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { ANALISE, PARA_PENSAR } from '../content/textos';
import { EM_TELAS, RETRO } from '../content/juntos';
import { NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, NOME_NIVEL } from '../core/casal';
import { chamadaDoTema, medirCasal } from '../core/medicao';
import { resumoDoCasal, resumoMeu, type ResumoCasal, type ResumoMeu } from '../core/resumo';
import { DIA } from '../core/seguranca';
import { Botao, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { Entra } from '../ui/prazer';
import type { Rotas } from '../ui/rotas';
import { Conta, ConviteTelas, DISTANCIA, DoisCirculos, gigante, grande, Pontos, TelasCurtas, type TelaCurta } from '../ui/telas';
import { dataCurta, diaMes, periodo } from '../ui/tempo';
import { Regras } from '../ui/regras';
import { cor } from '../ui/tema';

const medio = { fontSize: 18, lineHeight: 26 } as const;
/** Um texto longo diminui para caber na menor tela, sem rolar. */
const cabe = (t: string) => (t.length > 100 ? { fontSize: 24, lineHeight: 30 } : t.length > 40 ? { fontSize: 28, lineHeight: 34 } : { fontSize: 36, lineHeight: 42 });
const Teaser = ({ t }: { t: string }) => <Entra ms={400}><T tipo="titulo">{t}</T></Entra>;

/** Percentual com a contagem embaixo e uma bolinha por tema. Com poucos temas, só a contagem. */
function Quantos({ teaser, n, total, pct, frase }: { teaser: string; n: number; total: number; pct?: number; frase: string }) {
  return (
    <>
      <Teaser t={teaser} />
      <Entra espera={1100} ms={350} de="dentro" style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        <Conta ate={pct ?? n} espera={1100} style={gigante} />
        {pct === undefined ? null : <T style={{ ...gigante, fontSize: 64, lineHeight: 104 }}>%</T>}
      </Entra>
      <Entra espera={1900} ms={400}><T tipo="titulo">{frase}</T></Entra>
      <Pontos cheios={n} total={total} />
    </>
  );
}

/** Barras que crescem do chão, com o número em cima. */
function Barras({ itens, maior }: { itens: { nome: string; n: number; tom: string }[]; maior: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 16, marginTop: 24, height: 236 }}>
      {itens.map((x, k) => (
        <Entra key={x.nome} espera={900 + k * 700} ms={450} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
          <T tipo="grande">{x.n}</T>
          <View style={{ alignSelf: 'stretch', height: 10 + (140 * x.n) / Math.max(1, maior), borderRadius: 14, backgroundColor: x.tom }} />
          <T tipo="forte" style={{ textAlign: 'center' }}>{x.nome}</T>
        </Entra>
      ))}
    </View>
  );
}

const abertura = (titulo: string, detalhe: string): TelaCurta => ({ id: 'abre', fundo: cor.tinta, claro: true, corpo: (
  <>
    <DoisCirculos de={1.12} para={0.42} raio={72} />
    <View style={{ height: 28 }} />
    <Entra espera={900} ms={500}><T tipo="grande" style={[grande, { color: cor.branco }]}>{titulo}</T></Entra>
    <Entra espera={1400} ms={500}><T style={{ ...medio, color: cor.branco }}>{detalhe}</T></Entra>
  </>
) });

const fechamento = (teaser: string, semPergunta: string, p?: { nome: string; texto: string }): TelaCurta => ({ id: 'fim', fundo: cor.sol, corpo: (
  <>
    <Teaser t={teaser} />
    <View style={{ height: 14 }} />
    <Entra espera={700} ms={450}><T tipo="grande" style={cabe(p ? p.texto : semPergunta)}>{p ? p.texto : semPergunta}</T></Entra>
    {p ? <Entra espera={1200} ms={400} style={{ marginTop: 10 }}><T style={medio}>Tema: <T tipo="forte" style={medio}>{p.nome}</T></T></Entra> : null}
  </>
) });

function doCasal(r: ResumoCasal, agora: number): TelaCurta[] {
  const t = EM_TELAS.nosso;
  return [
    abertura(t.abre, periodo(agora - 6 * DIA, agora)),
    { id: 'alinhados', fundo: cor.sol, corpo: <Quantos teaser={t.alinhados} n={r.alinhados} total={r.total} pct={r.pct} frase={`${r.alinhados} de ${r.total} ${r.total === 1 ? 'tema' : 'temas'}`} /> },
    ...(r.antes ? [{ id: 'antes', fundo: cor.ceu, corpo: (
      <>
        <Teaser t={t.antes} />
        <Barras maior={Math.max(r.antes.antes, r.antes.hoje)} itens={[{ nome: `Em ${diaMes(r.antes.em)}`, n: r.antes.antes, tom: cor.branco }, { nome: 'Hoje', n: r.antes.hoje, tom: cor.tinta }]} />
        <Entra espera={2300} ms={400} style={{ marginTop: 10 }}><T>{t.mesmos(r.antes.total)}</T></Entra>
      </>
    ) }] : []),
    ...(r.tema ? [{ id: 'tema', fundo: cor.ceuClaro, corpo: (
      <>
        <Teaser t={t.tema} />
        <View style={{ height: 24 }} />
        <DoisCirculos de={DISTANCIA[r.tema.de]} para={DISTANCIA[r.tema.para]} raio={62} espera={1000} />
        <View style={{ height: 24 }} />
        <Entra espera={1300} ms={450}><T tipo="grande" style={grande}>{r.tema.nome}</T></Entra>
        <Entra espera={2100} ms={450}><T style={medio}>De {NOME_NIVEL[r.tema.de]} para <T tipo="forte" style={medio}>{NOME_NIVEL[r.tema.para]}</T></T></Entra>
      </>
    ) }] : []),
    ...(r.combinado ? [{ id: 'combinado', fundo: cor.coral, corpo: (
      <>
        <Teaser t={t.combinado(r.combinado.quantos)} />
        <View style={{ height: 14 }} />
        <Entra espera={900} ms={450} de="dentro"><T tipo="grande" style={cabe(r.combinado.texto)}>“{r.combinado.texto}”</T></Entra>
        <Entra espera={1800} ms={400} style={{ marginTop: 10 }}><T style={medio}>Vale até {dataCurta(r.combinado.ate)}.</T></Entra>
      </>
    ) }] : []),
    fechamento(t.fim, t.semPergunta, r.pergunta),
  ];
}

function soMeu(r: ResumoMeu, agora: number): TelaCurta[] {
  const t = EM_TELAS.meu;
  const nomes = ANALISE.respostas.nomes;
  return [
    abertura(t.abre, `Até ${dataCurta(agora)}. ${t.soVoce}`),
    { id: 'parecidos', fundo: cor.ceu, corpo: <Quantos teaser={t.parecidos} n={r.parecidos} total={r.total} pct={r.pct} frase={`${r.parecidos} de ${r.total} ${r.total === 1 ? 'tema' : 'temas'}`} /> },
    ...(r.extremos ? [{ id: 'extremos', fundo: cor.sol, corpo: (
      <>
        <Teaser t={t.mais} />
        <Entra espera={1000} ms={450} de="dentro"><T tipo="grande" style={grande}>{r.extremos.mais}</T></Entra>
        <View style={{ height: 36 }} />
        <Entra espera={2100} ms={400}><T tipo="titulo">{t.menos}</T></Entra>
        <Entra espera={2900} ms={450} de="dentro"><T tipo="grande">{r.extremos.menos}</T></Entra>
      </>
    ) }] : []),
    ...(r.respostas ? [{ id: 'respostas', fundo: cor.ceuClaro, corpo: (
      <>
        <Teaser t={t.respostas} />
        <Entra espera={600} ms={400}><T style={medio}><T tipo="forte" style={medio}>{r.respostas.partes[0] + r.respostas.partes[2]}</T> {t.comparadas(r.respostas.total)}</T></Entra>
        <Barras maior={Math.max(...r.respostas.partes)} itens={r.respostas.partes.map((n, k) => ({ nome: nomes[k], n, tom: [cor.tinta, cor.branco, cor.ceu][k] }))} />
      </>
    ) }] : []),
    ...(r.andou ? [{ id: 'andou', fundo: cor.coral, corpo: (
      <>
        <Teaser t={t.andou} />
        <View style={{ height: 14 }} />
        <Entra espera={1000} ms={450} de="dentro"><T tipo="grande" style={grande}>{r.andou}</T></Entra>
      </>
    ) }] : []),
    fechamento(t.fim, t.semPergunta, r.pergunta),
  ];
}

const montar = (lado: 'nosso' | 'meu', e: Parameters<typeof resumoMeu>[0], eu: Parameters<typeof resumoMeu>[1], agora: number): { telas: TelaCurta[]; pergunta?: { grupo: number; nome: string; confirmar?: boolean } } | null => {
  if (lado === 'meu') {
    const r = resumoMeu(e, eu, agora);
    return r && { telas: soMeu(r, agora), pergunta: r.pergunta };
  }
  const r = resumoDoCasal(e, eu, agora);
  return r && { telas: doCasal(r, agora), pergunta: r.pergunta };
};

/** O relatório passando sozinho, uma tela por vez. A última leva ao tema, ao que a pessoa escreve para si ou ao relatório completo. */
export function RelatorioEmTelas() {
  const nav = useNavigation();
  const { lado } = useRoute<RouteProp<Rotas, 'RelatorioEmTelas'>>().params;
  const { e, eu, agora } = useLoja();
  // A tela não muda enquanto é vista, mesmo se chegar algo novo do par.
  const [x] = useState(() => montar(lado, e, eu, agora));
  const vale = !!montar(lado, e, eu, agora);
  if (!x || !vale) {
    return (
      <Tela voltar titulo="Retrato">
        <T tipo="titulo">{NAO_DISPONIVEL}</T>
        <T>{NAO_DISPONIVEL_EXPLICA}</T>
      </Tela>
    );
  }
  const alvo = x.pergunta;
  const tema = alvo && lado === 'nosso' ? medirCasal(e, agora)?.temas.find((t) => t.grupo === alvo.grupo) : undefined;
  const botao: ReactNode = !alvo ? null : (
    <Botao texto={lado === 'meu' ? PARA_PENSAR.escrever : tema ? chamadaDoTema(tema) : 'Abrir o tema'} onPress={() => (lado === 'meu' ? nav.navigate('SolNuvem', { parte: 'escritos' }) : nav.navigate(alvo.confirmar ? 'Cinco' : 'Grupo', { g: alvo.grupo }))} />
  );
  return (
    <TelasCurtas titulo={EM_TELAS[lado].abre} telas={x.telas} fim={(deNovo) => (
      <>
        {botao}
        <Botao jeito="contorno" texto={EM_TELAS.completo} onPress={() => nav.goBack()} />
        <Botao jeito="texto" texto={RETRO.deNovo} onPress={deNovo} />
        <Regras o="resumo" de={EM_TELAS[lado].abre} tom={cor.tinta} />
      </>
    )} />
  );
}

/** A entrada, no alto de cada lado do Relatório. */
export function ConviteRelatorio({ lado }: { lado: 'nosso' | 'meu' }) {
  const nav = useNavigation();
  const { e, eu, agora } = useLoja();
  const x = montar(lado, e, eu, agora);
  return x ? <ConviteTelas claro titulo={EM_TELAS.convite[lado]} detalhe={RETRO.assistir(x.telas.length)} onPress={() => nav.navigate('RelatorioEmTelas', { lado })} /> : null;
}
