import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { ANALISE, PARA_PENSAR } from '../content/textos';
import { EM_TELAS, RETRO } from '../content/juntos';
import { percentuais } from '../core/analise';
import { NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA } from '../core/casal';
import { config } from '../core/config';
import { temFestaNasTelas } from '../core/descobertas';
import { chamadaDoTema, medirCasal } from '../core/medicao';
import { resumoDoCasal, resumoMeu, type ResumoCasal, type ResumoMeu } from '../core/resumo';
import { retrospectiva } from '../core/retrospectiva';
import { DIA } from '../core/seguranca';
import { marcaDe, marcarTelas, telasASeguir, telasNovas, type Telas } from '../core/telasCurtas';
import type { Estado, Quem } from '../core/tipos';
import { Botao, T, Tela } from '../ui/base';
import { Aproximou, Chegada, Colunas, Conversa, EuNoCentro, Lacrado, lerMs, NaRoda, Papel, PAROU, Pergunta, TemaNaRoleta, Titulo } from '../ui/cenas';
import { Balao, Batendo, Chuva, Estouro, Etiqueta, Palavras, Soco } from '../ui/efeitos';
import { useLoja } from '../ui/loja';
import { Entra } from '../ui/prazer';
import type { Rotas } from '../ui/rotas';
import { ASeguir, ConviteTelas, DoisCirculos, type OutrasTelas, TelasCurtas, type TelaCurta } from '../ui/telas';
import { dataCurta, diaMes, periodo } from '../ui/tempo';
import { Regras } from '../ui/regras';
import { cor } from '../ui/tema';

const { letraMs } = config.telas;
const temas = (n: number) => `${n} ${n === 1 ? 'tema' : 'temas'}`;
/** O nome de cada um, na mesma ordem nos dois celulares. */
export const nomesDosDois = (e: Estado): [string, string] => [e.pessoas.A.apelido || 'Um', e.pessoas.B.apelido || 'Outro'];

/** A pergunta para tocar antes da resposta. A resposta vem na tela seguinte. */
export const telaDoPalpite = (pergunta: string, opcoes: string[]): TelaCurta => ({ id: 'palpite', fundo: cor.tinta, claro: true, vida: ['ondas', cor.coral], palpite: opcoes, corpo: (
  <>
    <Titulo t={pergunta} tom={cor.branco} tam={32} />
    <Entra espera={600} ms={300} style={{ marginTop: 8 }}><T cresce={1.2} style={{ color: cor.branco, textAlign: 'center' }}>{EM_TELAS.toque}</T></Entra>
  </>
) });

function doCasal(r: ResumoCasal, agora: number, nomes: [string, string], eu: Quem): TelaCurta[] {
  const t = EM_TELAS.nosso;
  const mais = r.antes ? r.antes.hoje - r.antes.antes : 0;
  // Em porcentagem só quando ela é a mesma da tela anterior: contando menos temas, os números não bateriam.
  const partes = r.antes && [r.antes.antes, r.antes.hoje].map((n) => percentuais([n, r.antes!.total - n])[0]);
  const emPct = !!partes && partes[1] === r.pct;
  const de = r.antes?.total ?? 0;
  return [
    { id: 'abre', fundo: cor.tinta, claro: true, vida: ['estrelas', cor.sol], ms: 3300, corpo: (
      <View style={{ gap: 30 }}>
        <Chegada nomes={nomes} />
        <View style={{ gap: 8 }}>
          <Palavras meio texto={t.abre} tom={cor.branco} espera={950} passo={110} tam={42} />
          <Entra espera={1500} ms={400}><T cresce={1.2} style={{ fontSize: 18, lineHeight: 26, color: cor.branco, textAlign: 'center' }}>{periodo(agora - 6 * DIA, agora)}</T></Entra>
        </View>
      </View>
    ) },
    { id: 'alinhados', fundo: cor.sol, vida: ['raios', cor.solClaro], corpo: r.alinhados ? (
      <NaRoda titulo={r.pct === undefined ? t.alinhadosPoucos : t.alinhados} n={r.alinhados} total={r.total} pct={r.pct} embaixo={r.quais ?? (r.pct === undefined ? `de ${temas(r.total)}` : `${r.alinhados} de ${temas(r.total)}`)} boa={r.antes ? mais > 0 : r.alinhados * 2 >= r.total} />
    ) : (
      <NaRoda titulo={t.comRetrato} n={r.total} total={r.abertos} embaixo={`de ${temas(r.abertos)}`} boa={r.alinhando > 0}>
        {r.alinhando ? <Etiqueta espera={2350} texto={t.quase(r.alinhando)} /> : <Entra espera={2350} ms={350}><T cresce={1.2} style={{ textAlign: 'center' }}>{t.nenhum}</T></Entra>}
      </NaRoda>
    ) },
    ...(r.antes && partes ? [{ id: 'antes', fundo: cor.ceu, vida: ['bolhas', cor.branco], ms: 4900, corpo: (
      <View style={{ gap: 16 }}>
        <Titulo t={t.antes} />
        <View>
          <Colunas entre={650} l={[
            { nome: `Em ${diaMes(r.antes.em)}`, n: r.antes.antes, topo: emPct ? `${partes[0]}%` : `${r.antes.antes}`, embaixo: `${r.antes.antes} de ${temas(de)}`, tom: cor.branco },
            { nome: 'Hoje', n: r.antes.hoje, de: r.antes.antes, topo: emPct ? `${partes[1]}%` : `${r.antes.hoje}`, embaixo: `${r.antes.hoje} de ${temas(de)}`, tom: cor.tinta },
          ]} />
          <Estouro espera={2500} boa={mais > 0} />
        </View>
        {mais > 0 ? <Etiqueta espera={2700} texto={t.mais(mais)} /> : null}
        {de === r.total ? null : <Entra espera={3000} ms={350}><T tipo="pequeno" cresce={1.2} style={{ textAlign: 'center' }}>{t.mesmos(de)}</T></Entra>}
      </View>
    ) } satisfies TelaCurta] : []),
    ...(r.tema && r.palpite ? [telaDoPalpite(t.palpite, r.palpite)] : []),
    ...(r.tema ? [{ id: 'tema', fundo: cor.ceuClaro, vida: ['coracoes', cor.ceu], ms: 4900, corpo: (palpite) => (
      <TemaNaRoleta titulo={t.tema} certo={r.tema!.nome} palpite={palpite}><Aproximou de={r.tema!.de} para={r.tema!.para} espera={PAROU + 370} /></TemaNaRoleta>
    ) } satisfies TelaCurta] : []),
    ...(r.respostas ? [{ id: 'respostas', fundo: cor.solClaro, vida: ['bolhas', cor.sol], ms: lerMs(3900, letraMs, r.respostas.pergunta, r.respostas.A, r.respostas.B), corpo: <Conversa rotulo={t.respostas} r={r.respostas} nomes={nomes} /> } satisfies TelaCurta] : []),
    ...(r.frase ? [{ id: 'frase', fundo: cor.solClaro, vida: ['coracoes', cor.sol], ms: lerMs(3600, letraMs, r.frase.texto), corpo: (
      <View style={{ gap: 24 }}>
        <Titulo t={r.frase.de === eu ? t.suaFrase : t.frase(nomes[r.frase.de === 'A' ? 0 : 1])} />
        <Balao nome={nomes[r.frase.de === 'A' ? 0 : 1]} texto={`“${r.frase.texto}”`} lado={r.frase.de === 'A' ? 'esquerda' : 'direita'} fundo={r.frase.de === 'A' ? cor.sol : cor.ceu} espera={800} tam={r.frase.texto.length > 90 ? 22 : 28} />
      </View>
    ) } satisfies TelaCurta] : []),
    ...(r.combinado ? [{ id: 'combinado', fundo: cor.coral, vida: ['raios', cor.sol], ms: 4200, corpo: (
      <View style={{ gap: 24 }}>
        <Titulo t={t.combinado(r.combinado.quantos)} />
        <View><Papel texto={r.combinado.texto} nomes={nomes} espera={600} embaixo={`Vale até ${dataCurta(r.combinado.ate)}.`} /><Estouro espera={1850} raio={190} /></View>
      </View>
    ) } satisfies TelaCurta] : []),
    { id: 'fim', fundo: cor.sol, vida: ['raios', cor.solClaro], corpo: <Pergunta rotulo={t.fim} texto={r.pergunta?.texto ?? t.semPergunta} tema={r.pergunta?.nome} /> },
  ];
}

function soMeu(r: ResumoMeu, agora: number, nome: string): TelaCurta[] {
  const t = EM_TELAS.meu;
  const nomes = ANALISE.respostas.nomes;
  const p = r.respostas;
  const pct = p && percentuais(p.partes);
  return [
    { id: 'abre', fundo: cor.tinta, claro: true, vida: ['ondas', cor.ceu], ms: 3000, corpo: (
      <View style={{ gap: 30 }}>
        <EuNoCentro nome={nome} />
        <View style={{ gap: 8 }}>
          <Palavras meio texto={t.abre} tom={cor.branco} espera={650} passo={110} tam={42} />
          <Entra espera={1200} ms={400}><T cresce={1.2} style={{ fontSize: 18, lineHeight: 26, color: cor.branco, textAlign: 'center' }}>{`Até ${dataCurta(agora)}. ${t.soVoce}`}</T></Entra>
        </View>
      </View>
    ) },
    { id: 'parecidos', fundo: cor.ceu, vida: ['raios', cor.ceuClaro], corpo: r.parecidos ? (
      <NaRoda titulo={t.parecidos} n={r.parecidos} total={r.total} pct={r.pct} embaixo={r.quais ?? (r.pct === undefined ? `de ${temas(r.total)}` : `${r.parecidos} de ${temas(r.total)}`)} boa={r.parecidos * 2 >= r.total} coracao={cor.sol} />
    ) : (
      <NaRoda titulo={t.respondidos} n={r.total} total={r.abertos} embaixo={`de ${temas(r.abertos)}`} boa={false} coracao={cor.sol}>
        <Entra espera={2350} ms={350}><T cresce={1.2} style={{ textAlign: 'center' }}>{t.nenhum}</T></Entra>
      </NaRoda>
    ) },
    ...(r.mais && r.palpite ? [telaDoPalpite(t.palpite, r.palpite)] : []),
    ...(r.mais ? [{ id: 'mais', fundo: cor.sol, vida: ['coracoes', cor.coral], ms: 4300, corpo: (palpite) => <TemaNaRoleta titulo={t.mais} certo={r.mais!} palpite={palpite}><View style={{ marginTop: 14 }}><Batendo t={132} tom={cor.coral} espera={PAROU + 70} /></View></TemaNaRoleta> } satisfies TelaCurta] : []),
    ...(p && pct ? [{ id: 'respostas', fundo: cor.ceuClaro, vida: ['bolhas', cor.ceu], ms: 4500, corpo: (
      <View style={{ gap: 14 }}>
        <Titulo t={t.respostas} />
        <Entra espera={400} ms={350}><T cresce={1.2} style={{ textAlign: 'center' }}>{t.comparadas(p.partes[0] + p.partes[2], p.total)}</T></Entra>
        <View>
          <Colunas espera={600} entre={450} l={p.partes.map((n, k) => ({ nome: nomes[k], n, topo: `${pct[k]}%`, embaixo: `${n}`, tom: [cor.tinta, cor.branco, cor.ceu][k] }))} />
          <Estouro espera={2200} boa={p.partes[0] > p.partes[2]} />
        </View>
      </View>
    ) } satisfies TelaCurta] : []),
    ...(r.andou ? [{ id: 'andou', fundo: cor.coral, vida: ['coracoes', cor.sol], ms: 4300, corpo: (
      <View style={{ gap: 22 }}>
        <Titulo t={t.andou} />
        <View><Soco espera={1700} forca={1.1}><DoisCirculos bate de={1.7} para={0.6} raio={72} espera={700} ms={1000} nomes={t.lados} /></Soco><Estouro espera={1720} /></View>
        <Palavras meio texto={r.andou} espera={1900} tam={36} />
      </View>
    ) } satisfies TelaCurta] : []),
    ...(r.escrito ? [{ id: 'escrito', fundo: cor.solClaro, vida: ['bolhas', cor.sol], ms: 5600, corpo: (
      <View style={{ gap: 26 }}>
        <Titulo t={t.escreveu(dataCurta(r.escrito.em))} tam={28} />
        <Lacrado espera={350} />
      </View>
    ), coberta: { botao: t.verEscrito, ms: lerMs(3300, letraMs, r.escrito.texto), aberta: (
      <View style={{ gap: 24 }}>
        <Titulo t={t.escrito} />
        <Papel texto={`“${r.escrito.texto}”`} nomes={[]} espera={150} embaixo={dataCurta(r.escrito.em)} />
      </View>
    ) } } satisfies TelaCurta] : []),
    { id: 'fim', fundo: cor.ceu, vida: ['raios', cor.ceuClaro], corpo: <Pergunta rotulo={t.fim} texto={r.pergunta?.texto ?? t.semPergunta} tema={r.pergunta?.nome} /> },
  ];
}

type Montado = { telas: TelaCurta[]; pergunta?: { grupo: number; nome: string; confirmar?: boolean }; palpite: boolean };
const montar = (lado: 'nosso' | 'meu', e: Estado, eu: Quem, agora: number): Montado | null => {
  if (lado === 'meu') {
    const r = resumoMeu(e, eu, agora);
    return r && { telas: soMeu(r, agora, e.pessoas[eu].apelido || 'Eu'), pergunta: r.pergunta, palpite: !!r.palpite };
  }
  const r = resumoDoCasal(e, eu, agora);
  return r && { telas: doCasal(r, agora, nomesDosDois(e), eu), pergunta: r.pergunta, palpite: !!r.palpite };
};

/** Como cada conjunto se apresenta no fim de outro. Só promete um palpite quando ele existe. */
function apresentar(x: Telas, e: Estado, eu: Quem, agora: number): OutrasTelas {
  if (x === 'retro') {
    const r = retrospectiva(e, agora, config.previa);
    return { rota: 'Retrospectiva', titulo: RETRO.titulo, detalhe: r && !r.dia?.palpite ? `${r.titulo} ${RETRO.cuidando}` : RETRO.adivinhe };
  }
  const m = montar(x, e, eu, agora);
  return { rota: 'RelatorioEmTelas', lado: x, titulo: EM_TELAS.convite[x], detalhe: x === 'meu' ? EM_TELAS.meu.soVoce : m?.palpite ? EM_TELAS.adivinhe.nosso : RETRO.assistir(m?.telas.length ?? 0) };
}
/** O que fica decidido ao abrir: se há festa e o que vem a seguir. Também anota que estas telas já foram vistas. */
export function useTelasCurtas(x: Telas) {
  const { e, eu, agora, agir } = useLoja();
  const [{ festa, proximas, marca }] = useState(() => {
    const seguinte = telasASeguir(e, eu, x, agora);
    return { festa: temFestaNasTelas(e, eu, agora), proximas: seguinte && apresentar(seguinte, e, eu, agora), marca: marcaDe(x, e, eu, agora) };
  });
  useEffect(() => { if (marca !== undefined) agir((s) => marcarTelas(s.pessoas[eu], x, marca)); }, [marca, x, eu, agir]);
  return { festa, proximas };
}

/** O relatório passando sozinho, uma tela por vez. A última leva ao tema, ao que a pessoa escreve para si ou ao relatório completo. */
export function RelatorioEmTelas() {
  const nav = useNavigation();
  const { lado } = useRoute<RouteProp<Rotas, 'RelatorioEmTelas'>>().params;
  const { e, eu, agora } = useLoja();
  // A tela não muda enquanto é vista, mesmo se chegar algo novo do par.
  const [x] = useState(() => montar(lado, e, eu, agora));
  const { festa, proximas } = useTelasCurtas(lado);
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
    <TelasCurtas titulo={EM_TELAS[lado].abre} telas={x.telas} festa={festa} por={<Chuva />} fim={(deNovo) => (
      <>
        {botao}
        {proximas ? <ASeguir x={proximas} /> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
          <Botao jeito="texto" style={{ paddingHorizontal: 14 }} texto={EM_TELAS.completo} onPress={() => nav.goBack()} />
          <Botao jeito="texto" style={{ paddingHorizontal: 14 }} texto={RETRO.deNovo} onPress={deNovo} />
        </View>
        <Regras o="resumo" de={EM_TELAS[lado].abre} tom={cor.tinta} />
      </>
    )} />
  );
}

/** A entrada, no alto de cada lado do Relatório. */
export function ConviteRelatorio({ lado }: { lado: 'nosso' | 'meu' }) {
  const nav = useNavigation();
  const { e, eu, p, agora } = useLoja();
  const x = montar(lado, e, eu, agora);
  if (!x) return null;
  const marca = marcaDe(lado, e, eu, agora);
  return <ConviteTelas claro novo={marca !== undefined && telasNovas(p, lado, marca)} titulo={EM_TELAS.convite[lado]} detalhe={x.palpite ? EM_TELAS.adivinhe[lado] : RETRO.assistir(x.telas.length)} onPress={() => nav.navigate('RelatorioEmTelas', { lado })} />;
}
