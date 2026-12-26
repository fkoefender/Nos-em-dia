import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import { SOL_E_NUVEM } from '../content/textos';
import { DADOS } from '../content/dados';
import { diasDoPlano } from '../core/assinatura';
import { config } from '../core/config';
import { coracaoEmPalavras } from '../core/coracoes';
import { contaDoSol } from '../core/ano';
import { desdeQuando } from '../core/meusDados';
import { Bloco, Botao, Nuvem, Sol, T } from './base';
import { Coracao } from './coracao';
import { useNaTela } from './grafico';
import { useLoja } from './loja';
import { useSubir } from './prazer';
import { mostrarSol, useSolAVista } from './solAVista';
import { Regras } from './regras';
import { cor, fonte } from './tema';
import { periodo } from './tempo';
import { Toque } from './toque';

/** A parte do sol e a da nuvem, com o número de marcas e uma barra. `f` vai de 0 a 1, para a barra encher. */
export function SolContraNuvem({ sol, nuvem, f = 1 }: { sol: number; nuvem: number; f?: number }) {
  const total = sol + nuvem;
  const parteSol = Math.round((sol / total) * 100);
  const lados = [['Sol', sol, parteSol, Sol, cor.sol], ['Nuvem', nuvem, 100 - parteSol, Nuvem, cor.ceu]] as const;
  return (
    <View accessible accessibilityLabel={[...lados.map(([nome, n, v]) => `${nome}: ${v}%, ${n} ${n === 1 ? 'marca' : 'marcas'}`), coracaoEmPalavras(parteSol / 100)].join('. ')} style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {lados.map(([nome, n, v, Arte]) => (
          <View key={nome} style={{ flex: 1, gap: 2, alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Arte t={42} />
              <T style={{ fontFamily: fonte.titulo, fontSize: 32, lineHeight: 38 }}>{Math.round(v * f)}%</T>
            </View>
            <T tipo="pequeno">{n} {n === 1 ? 'marca' : 'marcas'}</T>
          </View>
        ))}
      </View>
      <View style={{ height: 44, marginVertical: -8, justifyContent: 'center' }}>
        <View style={{ height: 14, flexDirection: 'row', gap: 3, width: `${f * 100}%` }}>
          {lados.map(([nome, n, , , tom]) => (n ? <View key={nome} style={{ flex: n, borderRadius: 7, backgroundColor: tom }} /> : null))}
        </View>
        {/* O coração anda até onde o sol termina, sem sair da barra. */}
        <View style={{ position: 'absolute', top: 0, left: `${Math.max(7, Math.min(93, parteSol * f))}%`, marginLeft: -23 }}>
          <Coracao t={46} sol={0.5 + (parteSol / 100 - 0.5) * f} />
        </View>
      </View>
    </View>
  );
}

/** O olho de esconder e mostrar, como o do saldo no aplicativo do banco. Riscado quando está escondido. */
function Olho({ oculto, trocar }: { oculto: boolean; trocar: () => void }) {
  return (
    <Toque sigiloso accessibilityRole="button" accessibilityLabel={oculto ? SOL_E_NUVEM.mostrar : SOL_E_NUVEM.ocultar} onPress={trocar} style={({ pressed }) => ({ width: 48, height: 48, marginTop: -10, marginRight: -12, borderRadius: 24, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
      <Svg width={28} height={28} viewBox="0 0 28 28">
        <Path d="M2.5 14C5 8.8 9.2 6 14 6s9 2.8 11.5 8c-2.5 5.2-6.7 8-11.5 8S5 19.2 2.5 14z" fill="none" stroke={cor.tinta} strokeWidth={2.2} strokeLinejoin="round" />
        <Circle cx={14} cy={14} r={3.6} fill={cor.tinta} />
        {oculto ? <Path d="M5 24L23 4" stroke={cor.cinza} strokeWidth={6} /> : null}
        {oculto ? <Path d="M5 24L23 4" stroke={cor.tinta} strokeWidth={2.4} strokeLinecap="round" /> : null}
      </Svg>
    </Toque>
  );
}

/** O mesmo quadro sem nenhum número: a barra fica neutra e inteira, para o tamanho não contar nada. */
function Escondido() {
  return (
    <View accessible accessibilityLabel={SOL_E_NUVEM.oculto} style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {([['Sol', Sol], ['Nuvem', Nuvem]] as const).map(([nome, Arte]) => (
          <View key={nome} style={{ flex: 1, gap: 2, alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Arte t={42} />
              <View style={{ height: 38, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {[0, 1, 2].map((i) => <View key={i} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: cor.tinta }} />)}
              </View>
            </View>
          </View>
        ))}
      </View>
      <View style={{ height: 14, borderRadius: 7, backgroundColor: cor.linha }} />
    </View>
  );
}

/** O resumo da própria pessoa, no Início, com os dias do plano. Só ela vê, e dá para tirar em Notificações e widget. */
export function MeuSolENuvem() {
  const nav = useNavigation();
  const { e, p, agora } = useLoja();
  const aberto = useSolAVista();
  const { caixa, vista } = useNaTela();
  const [viu, setViu] = useState(false);
  useEffect(() => { if (vista) setViu(true); }, [vista]);
  const f = useSubir(viu && aberto, 1000);
  if (!p.permissoes.momentos || p.solNoInicio === false) return null;
  const dias = diasDoPlano(e, agora);
  const desde = desdeQuando(dias, agora);
  const { sol, nuvem, antigos } = contaDoSol(p, agora, desde);
  if (sol + nuvem < config.analise.minimoTemas) return null;
  return (
    <View ref={caixa}>
      <Bloco fundo={cor.cinza} style={{ gap: 14 }}>
        <View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <T tipo="sub" style={{ flex: 1 }}>{SOL_E_NUVEM.meu}</T>
            <Olho oculto={!aberto} trocar={() => mostrarSol(!aberto)} />
          </View>
          <T tipo="pequeno">{DADOS.ultimos(dias)}{dias === null ? '' : `: ${periodo(desde, agora)}`}. {SOL_E_NUVEM.soEscritos}</T>
        </View>
        {!aberto ? <Escondido /> : <SolContraNuvem sol={sol} nuvem={nuvem} f={f} />}
        {aberto && antigos ? <T tipo="pequeno">{SOL_E_NUVEM.antigos(config.retencao.horarioMomentoDias)}</T> : null}
        {aberto ? <Regras o="sol" de={SOL_E_NUVEM.meu} /> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 16 }}>
          <Botao jeito="texto" style={{ paddingHorizontal: 0 }} texto="Ver minha semana" onPress={() => nav.navigate('SolNuvem', { parte: 'semana' })} />
          <Botao jeito="texto" sigiloso style={{ paddingHorizontal: 0 }} texto="Ajuda" onPress={() => nav.navigate('Contatos')} />
        </View>
      </Bloco>
    </View>
  );
}
