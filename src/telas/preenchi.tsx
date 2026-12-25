import { useNavigation } from '@react-navigation/native';
import { PREENCHI } from '../content/juntos';
import { oQuePreenchi } from '../core/preencher';
import type { Preenchido } from '../core/tipos';
import { Bloco, Linha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { cor } from '../ui/tema';

/** Quanto a pessoa já preencheu e o que ficou pela metade. Cada linha leva para onde aquilo se faz. */
export function Preenchi() {
  const nav = useNavigation();
  const { e, eu, agora } = useLoja();
  const tudo = oQuePreenchi(e, eu, agora);
  const ir: Record<Preenchido, () => void> = {
    temas: () => nav.navigate('Casa', { aba: 'inicio' }),
    combinados: () => nav.navigate('Combinados'),
    lembretes: () => nav.navigate('Lembretes', {}),
    sonhos: () => nav.navigate('Casa', { aba: 'historia' }),
    sol_nuvem: () => nav.navigate('Casa', { aba: 'relatorio', sol: 'semana' }),
    escritos: () => nav.navigate('Casa', { aba: 'relatorio', sol: 'escritos' }),
    momentos: () => nav.navigate('Olhar'),
    perguntas: () => nav.navigate('Juntos'),
    brincadeira: () => nav.navigate('Cartao'),
    jogo: () => nav.navigate('Quem'),
  };
  const nomes = Object.keys(PREENCHI.itens) as Preenchido[];
  const meio = nomes.filter((k) => tudo[k].meio);
  const feito = nomes.filter((k) => tudo[k].n);
  const detalhe = (k: Preenchido) => {
    const { n, feitos } = tudo[k];
    const [, um, varios] = PREENCHI.itens[k];
    return `${n} ${n === 1 ? um : varios}${feitos ? `, ${k === 'sonhos' ? PREENCHI.realizados(feitos) : PREENCHI.feitos(feitos)}` : ''}`;
  };
  return (
    <Tela voltar ajuda titulo={PREENCHI.nome}>
      <T tipo="titulo">{PREENCHI.titulo}</T>
      <T>{PREENCHI.so}</T>
      {meio.length ? (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">{PREENCHI.continuar}</T>
          <T>{PREENCHI.meio}</T>
          {meio.map((k) => <Linha key={k} titulo={PREENCHI.itens[k][0]} onPress={ir[k]} />)}
        </Bloco>
      ) : null}
      {feito.length ? <T tipo="sub" style={{ marginTop: 10 }}>{PREENCHI.feito}</T> : <T>{PREENCHI.vazio}</T>}
      {feito.map((k) => <Linha key={k} titulo={PREENCHI.itens[k][0]} detalhe={detalhe(k)} onPress={ir[k]} />)}
      {tudo.combinados.n || tudo.lembretes.n ? <T tipo="pequeno">{PREENCHI.prazo}</T> : null}
    </Tela>
  );
}
