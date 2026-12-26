import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SONHOS } from '../content/textos';
import * as A from '../core/acoes';
import { guardarRascunho, lerRascunho } from '../core/rascunhos';
import type { Desejo, Pessoa } from '../core/tipos';
import { Apagar } from '../ui/apagar';
import { Bloco, Botao, Campo, Escolha, Linha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { useRascunho } from '../ui/rascunho';
import { dataCurta } from '../ui/tempo';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';

const SITUACAO: Record<Desejo['situacao'], string> = { aberto: 'Em aberto', caminho: 'A caminho', realizado: 'Realizado', mudou: 'Mudou', passou: 'Não faz mais sentido' };

function Pilula({ texto, marcada, onPress }: { texto: string; marcada: boolean; onPress: () => void }) {
  return (
    <Toque accessibilityRole="radio" aria-checked={marcada} onPress={onPress} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, borderColor: marcada ? cor.tinta : cor.linha, backgroundColor: marcada ? cor.solClaro : cor.branco }}>
      <T tipo="forte" style={{ fontSize: 15 }}>{texto}</T>
    </Toque>
  );
}

/** Na lista de Um tempo para vocês: quantos já existem ou o que ficou pela metade. */
export const resumoDosSonhos = (p: Pessoa) => (lerRascunho<string>(p, 'sonho')?.trim() ? SONHOS.parado : p.desejos.length ? SONHOS.quantos(p.desejos.length) : '');

/** Os sonhos da pessoa, em uma página. Um botão só, que abre o espaço para escrever ali mesmo. */
export function Sonhos() {
  const { eu, p, agir } = useLoja();
  const [texto, setTexto] = useState(() => lerRascunho<string>(p, 'sonho') ?? '');
  const [escrevendo, setEscrevendo] = useState(false);
  useRascunho<string>(texto.trim() ? texto : null, (v) => agir((x, em) => guardarRascunho(x, eu, 'sonho', v, em)));
  const lista = [...p.desejos].sort((a, b) => b.em - a.em);
  return (
    <Tela voltar ajuda titulo={SONHOS.titulo}>
      <T>{SONHOS.sobre}</T>
      {!escrevendo ? <Botao texto={texto.trim() ? SONHOS.continuar : SONHOS.criar} onPress={() => setEscrevendo(true)} /> : (
        <Bloco fundo={cor.solClaro}>
          <T tipo="sub">{SONHOS.pergunta}</T>
          <Campo rotulo={SONHOS.pergunta} valor={texto} mudar={setTexto} dica={SONHOS.dica} linhas={2} maximo={200} foco />
          {texto.trim() ? null : (
            <>
              <T tipo="pequeno">{SONHOS.comecos}</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {SONHOS.ideias.map((x) => (
                  <Toque key={x} accessibilityRole="button" accessibilityLabel={`Começar com ${x}`} onPress={() => setTexto(`${x} `)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, backgroundColor: cor.branco }}>
                    <T tipo="forte" style={{ fontSize: 15 }}>{x}…</T>
                  </Toque>
                ))}
              </View>
            </>
          )}
          <Botao texto="Guardar" desligado={!texto.trim()} onPress={() => {
            agir((x, em) => void x.pessoas[eu].desejos.push({ id: String(em), texto: A.limparTexto(x, eu, texto), em, situacao: 'aberto', doCasal: false }));
            setTexto('');
            setEscrevendo(false);
          }} />
          <Botao jeito="texto" texto="Agora não" onPress={() => setEscrevendo(false)} />
        </Bloco>
      )}
      {lista.length ? <View>{lista.map((d) => <Sonho key={d.id} d={d} />)}</View> : null}
    </Tela>
  );
}

const TOM_DO_SONHO: Record<Desejo['situacao'], string> = { aberto: cor.ceuClaro, caminho: cor.ceu, realizado: cor.sol, mudou: cor.cinza, passou: cor.cinza };

/** Uma linha por sonho. O que dá para mudar só aparece no toque. */
function Sonho({ d }: { d: Desejo }) {
  const { e, eu, par, agir } = useLoja();
  const [aberto, setAberto] = useState(false);
  const mudar = (f: (y: Desejo, em: number) => void) => agir((x, em) => f(x.pessoas[eu].desejos.find((y) => y.id === d.id)!, em));
  const estrela = (
    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: TOM_DO_SONHO[d.situacao], alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={24} height={24} viewBox="0 0 24 24">
        <Path d="M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.7-5 2.7 1.1-5.5L4 9.7 9.6 9z" fill={d.situacao === 'realizado' ? cor.tinta : 'none'} stroke={cor.tinta} strokeWidth={2} strokeLinejoin="round" />
      </Svg>
    </View>
  );
  return (
    <View>
      <Linha esquerda={estrela} titulo={d.texto} detalhe={`${SITUACAO[d.situacao]}, ${d.doCasal && e.casal.ativo ? SONHOS.osDois : SONHOS.soVoce}`} aberta={aberto} onPress={() => setAberto(!aberto)} />
      {aberto ? (
        <View style={{ gap: 12, paddingVertical: 14 }}>
          <T tipo="forte">{SONHOS.hoje}</T>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(Object.keys(SITUACAO) as Desejo['situacao'][]).map((s) => (
              <Pilula key={s} texto={SITUACAO[s]} marcada={d.situacao === s} onPress={() => mudar((y, em) => void Object.assign(y, { situacao: s, mudouEm: em }))} />
            ))}
          </View>
          {e.casal.ativo ? <Escolha quadrado marcado={d.doCasal} texto={SONHOS.dividir(e.pessoas[par].apelido || 'seu par')} onPress={() => mudar((y) => void (y.doCasal = !y.doCasal))} /> : null}
          <T tipo="pequeno">Escrito em {dataCurta(d.em)}</T>
          <Apagar tipo="sonho" id={d.id} nome={d.texto} />
        </View>
      ) : null}
    </View>
  );
}
