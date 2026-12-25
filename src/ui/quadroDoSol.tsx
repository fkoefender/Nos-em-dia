import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SOL_E_NUVEM } from '../content/textos';
import { DADOS } from '../content/dados';
import { diasDoPlano } from '../core/assinatura';
import { config } from '../core/config';
import { desdeQuando, marcasDoSol } from '../core/meusDados';
import { Bloco, Botao, Nuvem, Sol, T } from './base';
import { useNaTela } from './grafico';
import { useLoja } from './loja';
import { useSubir } from './prazer';
import { cor, fonte } from './tema';
import { periodo } from './tempo';

/** A parte do sol e a da nuvem, com o número de marcas e uma barra. `f` vai de 0 a 1, para a barra encher. */
export function SolContraNuvem({ sol, nuvem, f = 1 }: { sol: number; nuvem: number; f?: number }) {
  const total = sol + nuvem;
  const parteSol = Math.round((sol / total) * 100);
  const lados = [['Sol', sol, parteSol, Sol, cor.sol], ['Nuvem', nuvem, 100 - parteSol, Nuvem, cor.ceu]] as const;
  return (
    <View accessible accessibilityLabel={lados.map(([nome, n, v]) => `${nome}: ${v}%, ${n} ${n === 1 ? 'marca' : 'marcas'}`).join('. ')} style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {lados.map(([nome, n, v, Arte]) => (
          <View key={nome} style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Arte t={42} />
              <T style={{ fontFamily: fonte.titulo, fontSize: 32, lineHeight: 38 }}>{Math.round(v * f)}%</T>
            </View>
            <T tipo="pequeno">{nome}, {n} {n === 1 ? 'marca' : 'marcas'}</T>
          </View>
        ))}
      </View>
      <View style={{ height: 14, flexDirection: 'row', gap: 3, width: `${f * 100}%` }}>
        {lados.map(([nome, n, , , tom]) => (n ? <View key={nome} style={{ flex: n, borderRadius: 7, backgroundColor: tom }} /> : null))}
      </View>
    </View>
  );
}

/** O resumo da própria pessoa, no Início, com os dias do plano. Só ela vê, e dá para tirar em Notificações e widget. */
export function MeuSolENuvem() {
  const nav = useNavigation();
  const { e, p, agora } = useLoja();
  const { caixa, vista } = useNaTela();
  const [viu, setViu] = useState(false);
  useEffect(() => { if (vista) setViu(true); }, [vista]);
  const f = useSubir(viu, 1000);
  if (!p.permissoes.momentos || p.solNoInicio === false) return null;
  const dias = diasDoPlano(e, agora);
  const desde = desdeQuando(dias, agora);
  const marcas = marcasDoSol(p, agora, desde);
  if (marcas.length < config.analise.minimoTemas) return null;
  const sol = marcas.filter((m) => m.valor === 'sol').length;
  return (
    <View ref={caixa}>
      <Bloco fundo={cor.cinza} style={{ gap: 14 }}>
        <View>
          <T tipo="sub">{SOL_E_NUVEM.meu}</T>
          <T tipo="pequeno">{DADOS.ultimos(dias)}{dias === null ? '' : `: ${periodo(desde, agora)}`}. {SOL_E_NUVEM.soEscritos}</T>
        </View>
        <SolContraNuvem sol={sol} nuvem={marcas.length - sol} f={f} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 16 }}>
          <Botao jeito="texto" style={{ paddingHorizontal: 0 }} texto="Ver minha semana" onPress={() => nav.navigate('Casa', { aba: 'relatorio', sol: 'semana' })} />
          <Botao jeito="texto" sigiloso style={{ paddingHorizontal: 0 }} texto="Ajuda" onPress={() => nav.navigate('Contatos')} />
        </View>
      </Bloco>
    </View>
  );
}
