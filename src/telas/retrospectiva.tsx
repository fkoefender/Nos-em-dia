import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, ClipPath, Defs, G, Rect, Text as TextoSvg } from 'react-native-svg';
import { DIAS } from '../content/dias';
import { RETRO } from '../content/juntos';
import { QUEM } from '../content/quem';
import { NOME_APP } from '../content/textos';
import { percentuais } from '../core/analise';
import { planoDoCasal } from '../core/assinatura';
import { NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA } from '../core/casal';
import { config } from '../core/config';
import { paraTela } from '../core/inicioJuntos';
import { lembrancaDosDois, retrospectiva, type Retro } from '../core/retrospectiva';
import { marcas, telasNovas } from '../core/telasCurtas';
import type { Estado, Quem } from '../core/tipos';
import { enviarDesenho } from '../nativo/imagem';
import { Botao, T, Tela } from '../ui/base';
import { Chegada, Colunas, Conversa, DoPalpite, Escada, lerMs, NaRoda, Pilha, Semanas, Titulo, useEspaco } from '../ui/cenas';
import { Brilho, Chuva, Conta, CoracaoChapado, Estouro, Etiqueta, Palavras, Rolo, Selo, Soco } from '../ui/efeitos';
import { useLoja } from '../ui/loja';
import { Entra } from '../ui/prazer';
import { ASeguir, ConviteTelas, TelasCurtas, type TelaCurta } from '../ui/telas';
import { dataCurta, diaMes } from '../ui/tempo';
import { Regras } from '../ui/regras';
import { cor, fonte } from '../ui/tema';
import { nomesDosDois, telaDoPalpite, useTelasCurtas } from './emTelas';

const [L, H] = [360, 540];

/** As telas que têm o que mostrar, na ordem. A última é sempre o cartão. */
function montar(r: Retro, l: ReturnType<typeof lembrancaDosDois>, agora: number, nomes: [string, string], cartao: ReactNode): TelaCurta[] {
  const dias = r.juntos?.dias ? r.juntos : undefined;
  const semanas = r.totalSemanas <= 65 ? r.totalSemanas : 0;
  const contagem = { fontFamily: fonte.titulo, fontSize: 104, lineHeight: 114, color: cor.tinta, textAlign: 'center' } as const;
  return [
    { id: 'abre', fundo: cor.tinta, claro: true, vida: ['estrelas', cor.sol], ms: dias ? 5200 : 3400, corpo: (
      <View style={{ gap: 24 }}>
        <Chegada nomes={nomes} />
        <View style={{ gap: 6 }}>
          <Palavras meio texto={`${r.titulo} ${RETRO.cuidando}`} tom={cor.branco} espera={950} passo={100} tam={34} />
          <Entra espera={1400} ms={350}><T cresce={1.2} style={{ fontSize: 18, lineHeight: 26, color: cor.branco, textAlign: 'center' }}>{diaMes(r.desde)} a {diaMes(agora)}</T></Entra>
        </View>
        {dias ? (
          <Entra espera={1600} ms={300} de="dentro" style={{ alignItems: 'center' }}>
            <Soco espera={3500} forca={1.15}><Rolo n={dias.dias} espera={1650} tam={78} tom={cor.sol} ms={1150} /></Soco>
            <Estouro espera={3520} />
            <T tipo="forte" cresce={1.2} style={{ color: cor.branco, fontSize: 19, lineHeight: 26 }}>{DIAS.embaixo(dias.dias)}</T>
            <T cresce={1.2} style={{ color: cor.branco }}>{DIAS.desde(paraTela(dias.desde))}</T>
          </Entra>
        ) : null}
      </View>
    ) },
    { id: 'semanas', fundo: cor.sol, vida: ['raios', cor.solClaro], corpo: (
      <View style={{ gap: 14 }}>
        <Titulo t={RETRO.semanasTeaser} />
        <View><Soco espera={2000}><Conta ate={r.semanas} espera={600} ms={1400} style={contagem} /></Soco><Estouro espera={2020} boa={r.semanas * 2 >= r.totalSemanas} /></View>
        <Semanas cheias={r.semanas} total={semanas} espera={600} ms={1400} />
        <Entra espera={2050} ms={350}><T tipo="forte" cresce={1.2} style={{ textAlign: 'center', fontSize: 18, lineHeight: 24 }}>{RETRO.semanasDe(r.semanas, r.totalSemanas)}</T></Entra>
      </View>
    ) },
    ...(r.tema ? [{ id: 'tema', fundo: cor.ceuClaro, vida: ['bolhas', cor.ceu], ms: 4900, corpo: (
      <View style={{ gap: 20 }}>
        <Titulo t={RETRO.temaTeaser} tam={22} />
        <Palavras meio texto={r.tema.nome} espera={350} passo={110} tam={34} />
        <View><Escada de={r.tema.de} para={r.tema.para} espera={1000} /><Estouro espera={2950} /></View>
      </View>
    ) } satisfies TelaCurta] : []),
    ...(r.combinados ? [{ id: 'combinados', fundo: cor.coral, vida: ['bolhas', cor.sol], ms: 5000, corpo: (
      <View style={{ gap: 14 }}>
        <Titulo t={RETRO.combinadosTeaser} />
        <View><Soco espera={1300}><Conta ate={r.combinados} espera={400} ms={900} style={contagem} /></Soco></View>
        <Entra espera={1150} ms={300}><T tipo="forte" cresce={1.2} style={{ textAlign: 'center', fontSize: 19, lineHeight: 25, marginTop: -10 }}>{RETRO.combinados(r.combinados).replace(/^\d+ /, '')}</T></Entra>
        {r.nomesDosCombinados.length ? <Pilha textos={r.nomesDosCombinados} espera={1300} /> : null}
      </View>
    ) } satisfies TelaCurta] : []),
    ...(r.sonhos ? [{ id: 'sonhos', fundo: cor.tinta, claro: true, vida: ['estrelas', cor.ceu], ms: 4300, corpo: (
      <View style={{ gap: 26 }}>
        <Titulo t={RETRO.sonhosTeaser} tom={cor.branco} />
        {(r.nomesDosSonhos.length ? r.nomesDosSonhos : [RETRO.sonhos(r.sonhos)]).map((x, k) => (
          <View key={k} style={{ alignItems: 'center', gap: 6 }}>
            <Selo espera={550 + k * 750} gira={k % 2 ? 8 : -8}><CoracaoChapado t={44} tom={k % 2 ? cor.ceu : cor.coral} /></Selo>
            <Palavras meio texto={x} tom={cor.sol} espera={650 + k * 750} passo={60} tam={x.length > 40 ? 24 : 30} />
          </View>
        ))}
        {r.nomesDosSonhos.length ? <View><Etiqueta espera={900 + r.nomesDosSonhos.length * 750} texto={RETRO.realizado(r.nomesDosSonhos.length)} fundo={cor.sol} tom={cor.tinta} /><Estouro espera={1100 + r.nomesDosSonhos.length * 750} /></View> : null}
      </View>
    ) } satisfies TelaCurta] : []),
    ...(l.respostas ? [{ id: 'lembranca', fundo: cor.solClaro, vida: ['bolhas', cor.sol], ms: lerMs(3900, config.telas.letraMs, l.respostas.pergunta, l.respostas.A, l.respostas.B), corpo: <Conversa rotulo={RETRO.lembranca(dataCurta(l.respostas.em))} r={l.respostas} nomes={nomes} /> } satisfies TelaCurta] : []),
    ...(l.jogo ? [{ id: 'jogo', fundo: cor.solClaro, vida: ['bolhas', cor.sol], corpo: <NaRoda titulo={QUEM.nome} n={l.jogo.iguais} total={l.jogo.total} pct={percentuais([l.jogo.iguais, l.jogo.total - l.jogo.iguais])[0]} embaixo={QUEM.resultado(l.jogo.iguais, l.jogo.total)} boa={l.jogo.iguais * 2 >= l.jogo.total} /> } satisfies TelaCurta] : []),
    ...(r.dia?.palpite ? [telaDoPalpite(RETRO.palpite, r.dia.palpite.map((d) => RETRO.dias[d]))] : []),
    ...(r.dia ? [{ id: 'dia', fundo: cor.ceu, vida: ['raios', cor.ceuClaro], ms: 4600, corpo: (palpite) => {
      const { qual, vezes } = r.dia!;
      return (
        <View style={{ gap: 12 }}>
          <Titulo t={RETRO.diaTeaser} tam={24} />
          <View><Soco espera={1500} forca={1.25}><Palavras meio texto={RETRO.dias[qual]} espera={1250} tam={62} /></Soco><Estouro espera={1540} /></View>
          <DoPalpite palpite={palpite} certo={RETRO.dias[qual]} espera={1900} />
          {/* O dia certo sobe por último, junto com o nome dele. */}
          <Colunas estreitas espera={300} entre={90} l={[1, 2, 3, 4, 5, 6, 0].map((d) => ({ nome: RETRO.dias[d].slice(0, 3), n: vezes[d], topo: `${vezes[d]}`, tom: d === qual ? cor.tinta : cor.branco, quando: d === qual ? 1200 : undefined }))} />
          <Entra espera={2100} ms={350}><T cresce={1.2} style={{ textAlign: 'center' }}>{RETRO.diaVezes(vezes[qual], vezes.reduce((a, b) => a + b))}</T></Entra>
        </View>
      );
    } } satisfies TelaCurta] : []),
    { id: 'cartao', fundo: cor.sol, vida: ['raios', cor.solClaro], corpo: cartao },
  ];
}
const montarDe = (e: Estado, eu: Quem, agora: number, r: Retro, cartao: ReactNode) => montar(r, lembrancaDosDois(e, eu), agora, nomesDosDois(e), cartao);

/** Só o cartão do fim pode sair do aparelho, e só no toque. */
export function Retrospectiva() {
  const { e, eu, agora } = useLoja();
  const { a } = useEspaco();
  const { top, bottom } = useSafeAreaInsets();
  const desenho = useRef<ComponentRef<typeof Svg>>(null);
  const [aviso, setAviso] = useState('');
  // A tela não muda enquanto é vista, mesmo se chegar algo novo do par.
  const [{ r, em, foto }] = useState(() => ({ r: retrospectiva(e, agora, config.previa), em: agora, foto: e }));
  const { festa, proximas } = useTelasCurtas('retro');
  // O cartão ocupa o que sobra entre o alto e os botões. Em tela baixa, o convite para as outras telas dá o lugar a ele.
  const livre = a - top - bottom - (config.previa ? 46 : 0);
  const cabeOutra = !!proximas && livre >= 650;
  const comDias = !!r?.juntos?.dias;
  const alto = Math.min(480, Math.max(250, livre - (cabeOutra ? 380 : 306) - (comDias ? 20 : 0)));
  const largo = alto * (L / H);
  const linhas = r ? ([r.juntos?.dias && DIAS.resumo(r.juntos.dias), r.semanas && RETRO.semanas(r.semanas), r.combinados && RETRO.combinados(r.combinados), r.sonhos && RETRO.sonhos(r.sonhos)].filter((x) => !!x) as string[]) : [];
  const cartao = r ? (
    <Entra de="dentro" ms={520}>
      <Soco espera={420} forca={1.06}>
        <View style={{ width: largo, height: alto, alignSelf: 'center', borderRadius: (28 * largo) / L, overflow: 'hidden' }}>
          <Svg ref={desenho} width="100%" height="100%" viewBox={`0 0 ${L} ${H}`} accessibilityLabel={`${NOME_APP}. ${r.titulo} ${RETRO.cuidando}. ${linhas.join('. ')}`}>
            <Defs><ClipPath id="retro"><Circle cx={138} cy={176} r={84} /></ClipPath></Defs>
            <Rect width={L} height={H} rx={28} fill={cor.tinta} />
            <TextoSvg x={28} y={50} fill={cor.sol} fontSize={20} fontFamily={fonte.titulo}>{NOME_APP}</TextoSvg>
            <Circle cx={138} cy={176} r={84} fill={cor.sol} />
            <Circle cx={222} cy={176} r={84} fill={cor.ceu} />
            <G clipPath="url(#retro)"><Circle cx={222} cy={176} r={84} fill={cor.coral} /></G>
            <TextoSvg x={28} y={332} fill={cor.branco} fontSize={36} fontFamily={fonte.titulo}>{r.titulo}</TextoSvg>
            <TextoSvg x={28} y={372} fill={cor.branco} fontSize={36} fontFamily={fonte.titulo}>{RETRO.cuidando}</TextoSvg>
            {linhas.map((t, k) => <TextoSvg key={t} x={28} y={416 + k * 27} fill={cor.branco} fontSize={17} fontFamily={fonte.corpo}>{t}</TextoSvg>)}
          </Svg>
          <Brilho largura={largo} />
        </View>
      </Soco>
    </Entra>
  ) : null;
  if (!r || !retrospectiva(e, agora, config.previa)) {
    return (
      <Tela voltar titulo={RETRO.titulo}>
        <T tipo="titulo">{NAO_DISPONIVEL}</T>
        <T>{NAO_DISPONIVEL_EXPLICA}</T>
      </Tela>
    );
  }
  return (
    <TelasCurtas titulo={RETRO.titulo} telas={montarDe(foto, eu, em, r, cartao)} festa={festa} por={<Chuva espera={500} />} fim={(deNovo) => (
      <>
        <T tipo="pequeno" style={{ color: cor.tinta }}>{comDias ? `${RETRO.aviso} ${RETRO.avisoDias}` : RETRO.aviso}</T>
        {aviso ? <T tipo="forte">{aviso}</T> : null}
        {config.previa && planoDoCasal(e, agora)?.plano !== config.retrospectiva.plano ? <T tipo="pequeno" style={{ color: cor.tinta }}>Só na prévia: no app, a retrospectiva vem com o plano Completo, depois de 3 meses.</T> : null}
        <Botao texto="Compartilhar" onPress={() => void enviarDesenho(desenho.current, 'nos-em-dia.png', { width: L * 3, height: H * 3 }).then(setAviso)} />
        {cabeOutra ? <ASeguir x={proximas} /> : null}
        <Botao jeito="texto" texto={RETRO.deNovo} onPress={() => { setAviso(''); deNovo(); }} />
        <Regras o="retro" de={RETRO.titulo} tom={cor.tinta} />
      </>
    )} />
  );
}

/** A entrada na História: mostra o que é antes de abrir. */
export function ConviteRetrospectiva() {
  const { e, eu, p, agora } = useLoja();
  const nav = useNavigation();
  const r = retrospectiva(e, agora, config.previa);
  return r ? <ConviteTelas titulo={RETRO.titulo} detalhe={r.dia?.palpite ? RETRO.adivinhe : RETRO.assistir(montarDe(e, eu, agora, r, null).length)} novo={telasNovas(p, 'retro', marcas.retro(r))} onPress={() => nav.navigate('Retrospectiva')} /> : null;
}
