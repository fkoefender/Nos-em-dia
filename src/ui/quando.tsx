import { useState } from 'react';
import { View } from 'react-native';
import { mudarPermissao } from '../core/acoes';
import { PERMISSAO_MOMENTOS, QUANDO } from '../content/textos';
import { config } from '../core/config';
import { quandoAparecem, type Conta } from '../core/momentos';
import { Bloco, Botao, Escolha, Nuvem, Sol, T } from './base';
import { useLoja } from './loja';
import { Regras } from './regras';
import { cor } from './tema';

const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const ler = (nome: string, c: Conta) => `${nome}: ${c.sol + c.nuvem ? `${c.sol} sol, ${c.nuvem} nuvem` : QUANDO.semMarca}`;

/** Uma faixa dividida entre sol e nuvem, com a contagem embaixo. */
function Faixa({ c, nome }: { c: Conta; nome: string }) {
  const n = c.sol + c.nuvem;
  return (
    <View accessible accessibilityLabel={ler(nome, c)} style={{ flex: 1, gap: 2 }}>
      <View style={{ flexDirection: 'row', gap: 2, height: 16 }}>
        {c.sol ? <View style={{ flex: c.sol, backgroundColor: cor.sol, borderRadius: 4 }} /> : null}
        {c.nuvem ? <View style={{ flex: c.nuvem, backgroundColor: cor.ceu, borderRadius: 4 }} /> : null}
        {n ? null : <View style={{ flex: 1, backgroundColor: cor.cinza, borderRadius: 4 }} />}
      </View>
      <T tipo="pequeno">{n ? `${c.sol} sol, ${c.nuvem} nuvem` : QUANDO.semMarca}</T>
    </View>
  );
}

/** Sol e nuvem cruzados com o horário e o dia da semana. Só a própria pessoa vê. */
export function QuandoAparecem() {
  const { p, eu, agora, agir } = useLoja();
  const [aceita, setAceita] = useState(false);
  const q = quandoAparecem(p, agora);
  const alto = Math.max(1, ...q.dias.map((d) => d.sol + d.nuvem));
  const px = (n: number) => (n / alto) * 72;
  if (!p.permissoes.momentos) return null;
  return (
    <View style={{ gap: 12 }}>
      <T tipo="titulo">{QUANDO.titulo}</T>
      {!p.horarios ? (
        <Bloco>
          <T>{QUANDO.aceitar}</T>
          <Escolha quadrado marcado={aceita} texto={PERMISSAO_MOMENTOS} onPress={() => setAceita(!aceita)} />
          <Botao texto="Aceitar e ver" desligado={!aceita} onPress={() => agir((x, em) => mudarPermissao(x, eu, 'momentos', true, em))} />
        </Bloco>
      ) : q.mostra ? (
        <>
          <T tipo="pequeno">{QUANDO.sobre(config.quando.dias)}</T>
          {q.destaques.map((d) => {
            const f = QUANDO.frase(d);
            return (
              <Bloco key={f.titulo} fundo={d.valor === 'sol' ? cor.solClaro : cor.ceuClaro}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  {d.valor === 'sol' ? <Sol t={32} /> : <Nuvem t={32} />}
                  <T tipo="sub" style={{ flex: 1 }}>{f.titulo}</T>
                </View>
                <T>{f.conta}</T>
                <T tipo="forte">{QUANDO.pergunta[d.valor][d.onde.hora ? 'hora' : 'dia']}</T>
              </Bloco>
            );
          })}
          {q.destaques.length ? null : <T>{QUANDO.nada}</T>}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {QUANDO.colunas.map((x) => <T key={x} tipo="forte" style={{ flex: 1 }}>{x}</T>)}
          </View>
          {q.linhas.map((l) => (
            <View key={l.momento.id} style={{ gap: 4 }}>
              <T tipo="pequeno">{l.momento.nome}</T>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Faixa nome={`${l.momento.nome}, ${QUANDO.colunas[0].toLowerCase()}`} c={l.semana} />
                <Faixa nome={`${l.momento.nome}, ${QUANDO.colunas[1].toLowerCase()}`} c={l.fimDeSemana} />
              </View>
            </View>
          ))}
          <T tipo="forte" style={{ marginTop: 4 }}>{QUANDO.porDia}</T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {q.dias.map((d, i) => (
              <View key={DIAS[i]} accessible accessibilityLabel={ler(DIAS[i], d)} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <View style={{ height: 76, width: '100%', maxWidth: 28, justifyContent: 'flex-end', gap: 2 }}>
                  {d.nuvem ? <View style={{ height: px(d.nuvem), backgroundColor: cor.ceu, borderRadius: 4 }} /> : null}
                  {d.sol ? <View style={{ height: px(d.sol), backgroundColor: cor.sol, borderRadius: 4 }} /> : null}
                </View>
                <T tipo="pequeno">{DIAS[i].slice(0, 3)}</T>
              </View>
            ))}
          </View>
          <Regras o="solHorarios" de={QUANDO.titulo} />
        </>
      ) : <T>{QUANDO.cedo}</T>}
    </View>
  );
}
