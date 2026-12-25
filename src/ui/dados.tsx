import { useState } from 'react';
import { View } from 'react-native';
import { DADOS } from '../content/dados';
import type { Dados } from '../core/meusDados';
import { ESCOLHAS_DO_JOGO, type Bloco as Quadro } from '../core/pdf';
import { Bloco, Circulos, Linha, Nuvem, Sol, T } from './base';
import { cor } from './tema';

const TOM = { sol: cor.solClaro, ceu: cor.ceuClaro, branco: cor.cinza };
const lado = { flexDirection: 'row', alignItems: 'center', gap: 10 } as const;

function Desenho({ b }: { b: Quadro }) {
  switch (b.tipo) {
    case 'secao': return <T tipo="sub">{b.texto}</T>;
    case 'tema': return (
      <View style={{ ...lado, flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 10, rowGap: 0, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: cor.ceuClaro, marginTop: 8 }}>
        <T tipo="sub">{b.nome}</T>
        <T tipo="pequeno">{b.data}</T>
      </View>
    );
    case 'niveis': return b.itens.map((x) => (
      <Bloco key={x.nome}>
        <View style={lado}>
          <Circulos visao={x.passo ? { situacao: 'nivel', passo: x.passo } : { situacao: 'comecar' }} largura={52} />
          <View style={{ flex: 1 }}>
            <T tipo="forte">{x.nome}</T>
            <T tipo="pequeno">{[x.nivel, x.data].filter(Boolean).join(', ')}</T>
            {x.parece ? <T tipo="pequeno">{x.parece}</T> : null}
          </View>
        </View>
      </Bloco>
    ));
    case 'perguntas': return b.itens.map((x, i) => (
      <Bloco key={i}>
        {x.data ? <T tipo="pequeno">{x.data}</T> : null}
        <T tipo="forte">{x.pergunta}</T>
        <Resposta t={x.resposta} />
        {x.mudou ? <T tipo="pequeno">{x.mudou.rotulo}</T> : null}
        {x.mudou?.pergunta ? <T tipo="forte">{x.mudou.pergunta}</T> : null}
        {x.mudou ? <Resposta t={x.mudou.resposta} fundo={cor.solClaro} /> : null}
      </Bloco>
    ));
    case 'cartoes': return b.itens.map((x, i) => (
      <Bloco key={i} fundo={TOM[x.tom ?? 'branco']}>
        {x.alto ? <T tipo="pequeno">{x.alto}</T> : null}
        <T>{x.texto}</T>
        {x.baixo ? <T tipo="forte">{x.baixo}</T> : null}
      </Bloco>
    ));
    case 'jogo': return (
      <Bloco>
        <T tipo="forte">{b.nome}</T>
        <T tipo="pequeno">{b.data}</T>
        {b.cartas.map((c) => <T key={c.texto}>{c.texto} <T tipo="forte">{ESCOLHAS_DO_JOGO[c.escolha]}</T></T>)}
      </Bloco>
    );
    case 'solENuvem': return (
      <Bloco fundo={cor.cinza}>
        {([['Sol', b.sol, Sol], ['Nuvem', b.nuvem, Nuvem]] as const).map(([nome, n, D]) => (
          <View key={nome} style={lado}><D t={34} /><T><T tipo="forte">{Math.round((n / (b.sol + b.nuvem)) * 100)}% </T>{nome}, {n} {n === 1 ? 'marca' : 'marcas'}</T></View>
        ))}
      </Bloco>
    );
    case 'meses': return b.itens.map((m) => (
      <Bloco key={m.nome}>
        <T tipo="forte">{m.nome}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {[...'DSTQQSS'].map((s, i) => <T key={`s${i}`} tipo="pequeno" style={{ width: `${100 / 7}%`, textAlign: 'center' }}>{s}</T>)}
          {Array.from({ length: m.comeca }, (_, i) => <View key={`v${i}`} style={{ width: `${100 / 7}%` }} />)}
          {m.dias.map((d, i) => (
            <View key={i} accessible accessibilityLabel={`${i + 1}${d.valor ? `, ${d.valor === 'empate' ? 'sol e nuvem' : d.valor}` : ''}`} style={{ width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 2 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: d.valor ? (d.valor === 'nuvem' ? cor.ceu : cor.sol) : undefined }}>
                {d.valor === 'empate' ? <View style={{ position: 'absolute', right: 0, top: 0, width: 16, height: 32, backgroundColor: cor.ceu }} /> : null}
                <T tipo="pequeno" style={{ color: d.valor ? cor.tinta : cor.texto2 }}>{i + 1}</T>
              </View>
            </View>
          ))}
        </View>
      </Bloco>
    ));
    case 'horas': return (
      <Bloco>
        {b.itens.map((d) => (
          <View key={d.dia} style={{ ...lado, flexWrap: 'wrap', rowGap: 2 }}>
            <T tipo="forte" style={{ width: 62 }}>{d.dia}</T>
            {d.marcas.map((m, i) => <View key={i} accessible accessibilityLabel={`${m.valor === 'sol' ? 'Sol' : 'Nuvem'}, ${m.hora}`} style={{ ...lado, gap: 4 }}>{m.valor === 'sol' ? <Sol t={22} /> : <Nuvem t={22} />}<T tipo="pequeno">{m.hora}</T></View>)}
          </View>
        ))}
      </Bloco>
    );
  }
}
const Resposta = ({ t, fundo = cor.ceuClaro }: { t: string; fundo?: string }) => <View style={{ borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: fundo }}><T>{t}</T></View>;

/** Os dados da própria pessoa, um assunto por linha. Tocar abre os quadros dele ali mesmo. */
export function QuadrosDosDados({ secoes }: { secoes: Dados['secoes'] }) {
  const [aberta, setAberta] = useState<string | null>(null);
  if (!secoes.length) return <T>{DADOS.vazio}</T>;
  return (
    <View>
      {secoes.map((s) => (
        <View key={s.nome} style={{ gap: 10 }}>
          <Linha sigiloso titulo={s.nome} aberta={aberta === s.nome} onPress={() => setAberta(aberta === s.nome ? null : s.nome)} />
          {aberta === s.nome ? s.blocos.map((b, i) => <Desenho key={i} b={b} />) : null}
        </View>
      ))}
    </View>
  );
}
