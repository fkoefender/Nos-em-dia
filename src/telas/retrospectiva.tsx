import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Svg, { Circle, ClipPath, Defs, G, Rect, Text as TextoSvg } from 'react-native-svg';
import { RETRO } from '../content/juntos';
import { NOME_APP } from '../content/textos';
import { planoDoCasal } from '../core/assinatura';
import { NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, NOME_NIVEL } from '../core/casal';
import { config } from '../core/config';
import { retrospectiva, type Retro } from '../core/retrospectiva';
import { enviarDesenho } from '../nativo/imagem';
import { Botao, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { Entra } from '../ui/prazer';
import { Conta, ConviteTelas, DISTANCIA, DoisCirculos, gigante, grande, Pontos, TelasCurtas, type TelaCurta } from '../ui/telas';
import { diaMes } from '../ui/tempo';
import { Regras } from '../ui/regras';
import { cor, fonte } from '../ui/tema';

const [L, H] = [360, 540];

/** As telas que têm o que mostrar, na ordem. A última é sempre o cartão. */
function montar(r: Retro, agora: number, cartao: ReactNode): TelaCurta[] {
  const pontos = r.totalSemanas <= 53 ? r.totalSemanas : 0;
  return [
    { id: 'abre', fundo: cor.tinta, claro: true, corpo: (
      <>
        <DoisCirculos de={1.12} para={0.42} raio={72} />
        <View style={{ height: 28 }} />
        <Entra espera={900} ms={500}><T tipo="grande" style={[grande, { color: cor.branco }]}>{r.titulo} {RETRO.cuidando}</T></Entra>
        <Entra espera={1400} ms={500}><T style={{ color: cor.branco, fontSize: 18, lineHeight: 26 }}>{diaMes(r.desde)} a {diaMes(agora)}</T></Entra>
      </>
    ) },
    { id: 'semanas', fundo: cor.sol, corpo: (
      <>
        <Entra ms={400}><T tipo="titulo">{RETRO.semanasTeaser}</T></Entra>
        <Entra espera={1100} ms={350} de="dentro"><Conta ate={r.semanas} espera={1100} style={gigante} /></Entra>
        <Entra espera={1900} ms={400}><T tipo="titulo">{RETRO.semanasDe(r.semanas, r.totalSemanas)}</T></Entra>
        <Pontos cheios={r.semanas} total={pontos} />
      </>
    ) },
    ...(r.tema ? [{ id: 'tema', fundo: cor.ceuClaro, corpo: (
      <>
        <Entra ms={400}><T tipo="titulo">{RETRO.temaTeaser}</T></Entra>
        <View style={{ height: 24 }} />
        <DoisCirculos de={DISTANCIA[r.tema.de]} para={DISTANCIA[r.tema.para]} raio={62} espera={1000} />
        <View style={{ height: 24 }} />
        <Entra espera={1300} ms={450}><T tipo="grande" style={grande}>{r.tema.nome}</T></Entra>
        <Entra espera={2100} ms={450}><T style={{ fontSize: 18, lineHeight: 26 }}>De {NOME_NIVEL[r.tema.de]} para <T tipo="forte" style={{ fontSize: 18, lineHeight: 26 }}>{NOME_NIVEL[r.tema.para]}</T></T></Entra>
      </>
    ) }] : []),
    ...(r.combinados || r.sonhos ? [{ id: 'combinados', fundo: cor.coral, corpo: (
      <>
        <Entra ms={400}><T tipo="titulo">{RETRO.combinadosTeaser}</T></Entra>
        <Entra espera={900} ms={350} de="dentro"><Conta ate={r.combinados || r.sonhos} espera={900} style={gigante} /></Entra>
        <Entra espera={1500} ms={400}><T tipo="titulo">{(r.combinados ? RETRO.combinados(r.combinados) : RETRO.sonhos(r.sonhos)).replace(/^\d+ /, '')}</T></Entra>
        {r.ultimoCombinado ? <Entra espera={2100} ms={450} style={{ marginTop: 14 }}><T>{RETRO.ultimo}</T><T tipo="sub">“{r.ultimoCombinado}”</T></Entra> : null}
        {r.combinados && r.sonhos ? <Entra espera={2700} ms={400} style={{ marginTop: 18, alignSelf: 'flex-start' }}><View style={{ backgroundColor: cor.tinta, borderRadius: 24, paddingVertical: 10, paddingHorizontal: 18 }}><T tipo="forte" style={{ color: cor.branco }}>E {RETRO.sonhos(r.sonhos)}</T></View></Entra> : null}
      </>
    ) }] : []),
    ...(r.dia ? [{ id: 'dia', fundo: cor.ceu, corpo: (
      <>
        <Entra ms={400}><T tipo="titulo">{RETRO.diaTeaser}</T></Entra>
        <Entra espera={1200} ms={400} de="dentro"><T tipo="grande" style={{ fontSize: 64, lineHeight: 72 }}>{RETRO.dias[r.dia.qual]}</T></Entra>
        <Entra espera={1500} ms={400}><T>{RETRO.diaVezes(r.dia.vezes[r.dia.qual], r.dia.vezes.reduce((a, b) => a + b))}</T></Entra>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 24, height: 200 }}>
          {r.dia.vezes.map((n, d) => (
            <Entra key={d} espera={500 + d * 90} ms={350} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <T tipo="forte" style={{ fontSize: 17, lineHeight: 22 }}>{n}</T>
              <View style={{ alignSelf: 'stretch', height: 10 + (130 * n) / Math.max(...r.dia!.vezes), borderRadius: 8, backgroundColor: d === r.dia!.qual ? cor.tinta : cor.branco }} />
              <T tipo="forte" style={{ fontSize: 14, lineHeight: 20 }}>{RETRO.dias[d][0]}</T>
            </Entra>
          ))}
        </View>
      </>
    ) }] : []),
    { id: 'cartao', fundo: cor.sol, corpo: cartao },
  ];
}

/** Só o cartão do fim pode sair do aparelho, e só no toque. */
export function Retrospectiva() {
  const { e, agora } = useLoja();
  const desenho = useRef<ComponentRef<typeof Svg>>(null);
  const [aviso, setAviso] = useState('');
  // A tela não muda enquanto é vista, mesmo se chegar algo novo do par.
  const [{ r, em }] = useState(() => ({ r: retrospectiva(e, agora, config.previa), em: agora }));
  const linhas = r ? ([r.semanas && RETRO.semanas(r.semanas), r.combinados && RETRO.combinados(r.combinados), r.sonhos && RETRO.sonhos(r.sonhos)].filter((x) => !!x) as string[]) : [];
  const cartao = r ? (
    <Entra de="dentro" ms={450} style={{ flex: 1, maxHeight: 480 }}>
      <Svg ref={desenho} width="100%" height="100%" viewBox={`0 0 ${L} ${H}`} accessibilityLabel={`${NOME_APP}. ${r.titulo} ${RETRO.cuidando}. ${linhas.join('. ')}`}>
        <Defs><ClipPath id="retro"><Circle cx={138} cy={186} r={84} /></ClipPath></Defs>
        <Rect width={L} height={H} rx={28} fill={cor.tinta} />
        <TextoSvg x={28} y={50} fill={cor.sol} fontSize={20} fontFamily={fonte.titulo}>{NOME_APP}</TextoSvg>
        <Circle cx={138} cy={186} r={84} fill={cor.sol} />
        <Circle cx={222} cy={186} r={84} fill={cor.ceu} />
        <G clipPath="url(#retro)"><Circle cx={222} cy={186} r={84} fill={cor.coral} /></G>
        <TextoSvg x={28} y={350} fill={cor.branco} fontSize={36} fontFamily={fonte.titulo}>{r.titulo}</TextoSvg>
        <TextoSvg x={28} y={390} fill={cor.branco} fontSize={36} fontFamily={fonte.titulo}>{RETRO.cuidando}</TextoSvg>
        {linhas.map((t, k) => <TextoSvg key={t} x={28} y={436 + k * 26} fill={cor.branco} fontSize={17} fontFamily={fonte.corpo}>{t}</TextoSvg>)}
      </Svg>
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
    <TelasCurtas titulo={RETRO.titulo} telas={montar(r, em, cartao)} fim={(deNovo) => (
      <>
        <T tipo="pequeno" style={{ color: cor.tinta }}>{RETRO.aviso}</T>
        {aviso ? <T tipo="forte">{aviso}</T> : null}
        {config.previa && planoDoCasal(e, agora)?.plano !== config.retrospectiva.plano ? <T tipo="pequeno" style={{ color: cor.tinta }}>Só na prévia: no app, a retrospectiva vem com o plano Completo, depois de 3 meses.</T> : null}
        <Botao texto="Compartilhar" onPress={() => void enviarDesenho(desenho.current, 'nos-em-dia.png', { width: L * 3, height: H * 3 }).then(setAviso)} />
        <Botao jeito="texto" texto={RETRO.deNovo} onPress={() => { setAviso(''); deNovo(); }} />
        <Regras o="retro" de={RETRO.titulo} tom={cor.tinta} />
      </>
    )} />
  );
}

/** A entrada na História: mostra o que é antes de abrir. */
export function ConviteRetrospectiva() {
  const { e, agora } = useLoja();
  const nav = useNavigation();
  const r = retrospectiva(e, agora, config.previa);
  return r ? <ConviteTelas titulo={RETRO.titulo} detalhe={RETRO.assistir(montar(r, agora, null).length)} onPress={() => nav.navigate('Retrospectiva')} /> : null;
}
