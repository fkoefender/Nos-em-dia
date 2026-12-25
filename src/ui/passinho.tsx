import { View } from 'react-native';
import { PASSINHO } from '../content/juntos';
import { medidasDe } from '../core/casal';
import { abrirPassinho, desceu, semFesta, temSurpresa } from '../core/descobertas';
import { Botao, T } from './base';
import { useLoja } from './loja';
import { Entra } from './prazer';
import { cor } from './tema';

/** O tema desceu: uma ideia leve, no jeito da surpresa e sem festa. Vem por sorteio, para a falta dela não dizer nada sobre ninguém. */
export function Passinho({ g, em }: { g: number; em: number }) {
  const { e, eu, p, agora, agir } = useLoja();
  if (!desceu(medidasDe(e, g)) || !temSurpresa(eu, g, em) || semFesta(e, eu, agora)) return null;
  const x = p.passinhos?.[g];
  const ideia = x?.em === em ? PASSINHO.ideias[g][x.i] : undefined;
  const abrir = () => agir((y) => abrirPassinho(y.pessoas[eu], g, em));
  return (
    <View style={{ backgroundColor: cor.solClaro, borderRadius: 28, padding: 22, gap: 12, alignItems: 'center' }}>
      <T tipo="titulo" style={{ textAlign: 'center' }}>{PASSINHO.titulo}</T>
      <T style={{ textAlign: 'center' }}>{PASSINHO.texto}</T>
      {ideia ? (
        <>
          <Entra key={ideia} de="dentro" ms={420} style={{ alignSelf: 'stretch' }}>
            <View style={{ backgroundColor: cor.branco, borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: cor.ceu, padding: 16, gap: 6, alignItems: 'center', transform: [{ rotate: '-1.5deg' }] }}>
              <T tipo="pequeno">{PASSINHO.vale}</T>
              <T tipo="sub" style={{ textAlign: 'center' }}>{ideia}</T>
              <T tipo="pequeno" style={{ textAlign: 'center' }}>{PASSINHO.nota}</T>
            </View>
          </Entra>
          <Botao jeito="texto" texto={PASSINHO.outra} onPress={abrir} />
        </>
      ) : <Botao texto={PASSINHO.abrir} onPress={abrir} style={{ alignSelf: 'stretch' }} />}
    </View>
  );
}
