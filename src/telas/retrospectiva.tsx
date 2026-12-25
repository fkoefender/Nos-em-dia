import { useRef, useState, type ComponentRef } from 'react';
import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Rect, Text as TextoSvg } from 'react-native-svg';
import { RETRO } from '../content/juntos';
import { NOME_APP } from '../content/textos';
import { planoDoCasal } from '../core/assinatura';
import { NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA } from '../core/casal';
import { config } from '../core/config';
import { retrospectiva } from '../core/retrospectiva';
import { enviarDesenho } from '../nativo/imagem';
import { Bloco, Botao, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { cor, fonte } from '../ui/tema';

const [L, H] = [360, 540];

/** O cartão aparece inteiro antes de qualquer envio, e só sai do aparelho se a pessoa tocar em compartilhar. */
export function Retrospectiva() {
  const { e, agora } = useLoja();
  const desenho = useRef<ComponentRef<typeof Svg>>(null);
  const [aviso, setAviso] = useState('');
  const r = retrospectiva(e, agora, config.previa);
  if (!r) {
    return (
      <Tela voltar titulo={RETRO.titulo}>
        <T tipo="titulo">{NAO_DISPONIVEL}</T>
        <T>{NAO_DISPONIVEL_EXPLICA}</T>
      </Tela>
    );
  }
  const linhas = [r.semanas && RETRO.semanas(r.semanas), r.combinados && RETRO.combinados(r.combinados), r.sonhos && RETRO.sonhos(r.sonhos)].filter((x) => !!x) as string[];
  return (
    <Tela voltar titulo={RETRO.titulo} rodape={<Botao texto="Compartilhar" onPress={() => void enviarDesenho(desenho.current, 'nos-em-dia.png', { width: L * 3, height: H * 3 }).then(setAviso)} />}>
      <View style={{ width: '100%', maxWidth: 340, aspectRatio: L / H, alignSelf: 'center' }}>
        <Svg ref={desenho} width="100%" height="100%" viewBox={`0 0 ${L} ${H}`} accessibilityLabel={`${NOME_APP}. ${r.titulo} ${RETRO.cuidando}. ${linhas.join('. ')}`}>
          <Defs><ClipPath id="retro"><Circle cx={138} cy={186} r={84} /></ClipPath></Defs>
          <Rect width={L} height={H} rx={28} fill={cor.tinta} />
          <TextoSvg x={28} y={50} fill={cor.sol} fontSize={20} fontFamily={fonte.titulo}>{NOME_APP}</TextoSvg>
          <Circle cx={138} cy={186} r={84} fill={cor.sol} />
          <Circle cx={222} cy={186} r={84} fill={cor.ceu} />
          <G clipPath="url(#retro)"><Circle cx={222} cy={186} r={84} fill={cor.coral} /></G>
          <TextoSvg x={28} y={350} fill={cor.branco} fontSize={36} fontFamily={fonte.titulo}>{r.titulo}</TextoSvg>
          <TextoSvg x={28} y={390} fill={cor.branco} fontSize={36} fontFamily={fonte.titulo}>{RETRO.cuidando}</TextoSvg>
          {linhas.map((t, i) => <TextoSvg key={t} x={28} y={436 + i * 26} fill={cor.branco} fontSize={17} fontFamily={fonte.corpo}>{t}</TextoSvg>)}
        </Svg>
      </View>
      <T tipo="pequeno">{RETRO.aviso}</T>
      {aviso ? <T tipo="forte">{aviso}</T> : null}
      {config.previa && planoDoCasal(e, agora)?.plano !== config.retrospectiva.plano ? <Bloco fundo={cor.solClaro}><T tipo="pequeno">Só na prévia: no app, a retrospectiva vem com o plano Completo, depois de 3 meses.</T></Bloco> : null}
    </Tela>
  );
}
