import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { DESCOBERTAS } from '../content/descobertas';
import { GRUPOS } from '../content/grupos';
import { ESPERA } from '../content/textos';
import * as A from '../core/acoes';
import { precisaAssinar } from '../core/assinatura';
import { diasGratis, NAO_DISPONIVEL, NAO_DISPONIVEL_EXPLICA, NOME_NIVEL, rodadaAberta, rodadaPronta, suspenso, visaoDoGrupo } from '../core/casal';
import { limiteDeUso, podeRelatorio, saldo } from '../core/conversas';
import { contar, semFesta } from '../core/descobertas';
import { planoGratis } from '../core/plano';
import { fotoDoCasal, montarRelatorio, montarRelatorioMeu } from '../core/relatorio';
import { Bloco, Botao, Circulos, Escolha, Linha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { Descoberta } from '../ui/prazer';
import type { Rotas } from '../ui/rotas';
import { dataCurta } from '../ui/tempo';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';
import { AntesHoje, Apagar, Mudou, SolENuvem } from './historia';

const maiuscula = (t: string) => t[0].toUpperCase() + t.slice(1);
const Secao = ({ t }: { t: string }) => <T tipo="sub" style={{ marginTop: 10 }}>{t}</T>;

/** Relatório é a foto de agora; o caminho inteiro fica em História. */
export function Relatorio() {
  const { e, agora } = useLoja();
  const temNosso = !!montarRelatorio(e, agora)?.niveis.length;
  const [lado, setLado] = useState<'nosso' | 'meu'>(temNosso ? 'nosso' : 'meu');
  return (
    <Tela>
      <T tipo="grande">Relatório</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {(['nosso', 'meu'] as const).map((x) => (
          <View key={x} style={{ flex: 1 }}>
            <Escolha marcado={lado === x} texto={x === 'nosso' ? 'Do casal' : 'Só meu'} onPress={() => setLado(x)} />
          </View>
        ))}
      </View>
      {lado === 'nosso' ? <DoCasal /> : <SoMeu />}
    </Tela>
  );
}

function SoMeu() {
  const nav = useNavigation();
  const { e, eu, p, agora } = useLoja();
  const r = montarRelatorioMeu(e, eu, agora);
  if (!r) {
    const aberta = !!rodadaAberta(p.grupos[1]);
    return (
      <>
        <T tipo="titulo">Seu relatório começa com o primeiro tema</T>
        <T>São 10 perguntas. Depois delas, aqui aparece o que você escolheu, o que mudou nas suas respostas e o que você guardou na semana.</T>
        <Botao texto={aberta ? 'Continuar o primeiro tema' : 'Responder ao primeiro tema'} onPress={() => nav.navigate('Perguntas', { g: 1 })} />
      </>
    );
  }
  return (
    <>
      <T>Últimos 7 dias, até {dataCurta(agora)}. Só você vê. Ele repete o que você escolheu, e a conclusão é sua.</T>
      <Bloco fundo={cor.ceuClaro}>
        <T tipo="titulo">{r.respondidos} de {r.total} temas</T>
        <T>{r.respondidos === 1 ? 'Você já respondeu o primeiro.' : 'É o que você já respondeu até aqui.'}</T>
      </Bloco>
      <Secao t="O que você escolheu" />
      {r.temas.map((x) => (
        <Bloco key={x.grupo}>
          <T tipo="sub">{x.nome}</T>
          <T tipo="pequeno">Respondido em {dataCurta(x.em)}</T>
          {x.escolhas.map((c) => (
            <View key={c.pergunta}>
              <T tipo="pequeno">{c.pergunta}</T>
              <T tipo="forte">{c.cena}</T>
            </View>
          ))}
          <Botao jeito="texto" texto="Ver todas" leitura={`Ver todas as respostas de ${x.nome}`} onPress={() => nav.navigate('Respostas', { g: x.grupo })} />
        </Bloco>
      ))}
      <Secao t="O que mudou nas suas respostas" />
      {r.mudou.length ? null : <T>Quando você responder um tema de novo, a diferença aparece aqui.</T>}
      {r.mudou.map((m) => <AntesHoje key={m.pergunta} m={m} />)}
      {p.permissoes.momentos ? (
        <>
          <Secao t="Sua semana" />
          {r.semana ? <SolENuvem {...r.semana} /> : <T>Nenhum sol ou nuvem marcado nestes 7 dias.</T>}
        </>
      ) : null}
      {r.combinados ? (
        <>
          <Secao t="Combinados com você" />
          <T>Você marcou {r.combinados.feitos} de {r.combinados.total} como {r.combinados.total === 1 ? 'feito' : 'feitos'}. Só você vê esta conta.</T>
        </>
      ) : null}
      <Secao t="O que você guardou na semana" />
      {r.guardados.length ? r.guardados.map((x) => <T key={x.em + x.texto}>“{x.texto}” ({dataCurta(x.em)})</T>) : <T>Nada por enquanto. Nas conversas, toque em Guardar para manter um trecho.</T>}
      <Bloco fundo={cor.sol} style={{ marginTop: 10 }}>
        <T tipo="forte">Uma pergunta só para você</T>
        <T tipo="titulo">{r.pergunta}</T>
      </Bloco>
    </>
  );
}

function DoCasal() {
  const nav = useNavigation();
  const { e, eu, par, agora, fazer } = useLoja();
  const r = montarRelatorio(e, agora);
  const minhaVez = (id: string) => e.casal.pedidos.find((x) => x.id === id)!;
  if (!r || !r.niveis.length) {
    const fora = e.casal.ativo && suspenso(e);
    const proximo = GRUPOS.find((g) => !g.opcional && !rodadaPronta(e.pessoas[eu].grupos[g.id]));
    return (
      <>
        <Circulos visao={{ situacao: 'comecar' }} largura={220} />
        <T tipo="titulo">{fora ? NAO_DISPONIVEL : 'O relatório do casal chega com o primeiro nível'}</T>
        <T>{fora ? NAO_DISPONIVEL_EXPLICA : 'Ele traz como estão os temas, o que mudou, o que merece atenção, o que vocês combinaram e uma pergunta para conversarem. O primeiro é grátis.'}</T>
        {fora ? null : A.faltaNaConexao(e, eu) ? (
          <Botao texto="Ver o que falta" onPress={() => nav.navigate('Convite')} />
        ) : !e.casal.ativo && !e.casal.conectou[eu] ? (
          <Botao texto="Convidar meu par" onPress={() => nav.navigate('Convite')} />
        ) : proximo?.id === 1 ? (
          <Botao texto="Responder ao primeiro tema" onPress={() => nav.navigate('Perguntas', { g: 1 })} />
        ) : (
          <T>{ESPERA}</T>
        )}
      </>
    );
  }
  if (precisaAssinar(e, agora)) {
    return (
      <>
        <T tipo="titulo">O que mudou desde o primeiro relatório</T>
        {r.niveis.map((n) => (
          <View key={n.grupo}>
            <T tipo="forte">{n.nome}</T>
            <T>{maiuscula(n.frase)}</T>
          </View>
        ))}
        {e.casal.ofertaAdiada ? (
          <Botao jeito="contorno" texto="Gerar outro relatório" onPress={() => nav.navigate('Planos')} />
        ) : (
          <Bloco fundo={cor.solClaro}>
            <T tipo="sub">Querem continuar com os relatórios e as conversas?</T>
            <T>Os primeiros {diasGratis(e)} dias foram grátis. Nada é cobrado sem você escolher assinar.</T>
            <Botao texto="Ver os planos" onPress={() => nav.navigate('Planos')} />
            <Botao jeito="contorno" texto="Agora não" onPress={() => fazer('adiarOferta')} />
          </Bloco>
        )}
        <T tipo="pequeno">O que já foi salvo continua visível, com ou sem assinatura.</T>
      </>
    );
  }
  return (
    <>
      <T>{dataCurta(agora - 6 * 86_400_000)} a {dataCurta(agora)}, com os últimos dados que vocês salvaram.</T>
      <Descoberta
        o="relatorio"
        dados={{
          combinados: contar(r.tarefas.length, 'combinado', 'combinados'),
          temaNovo: r.niveis.find((n) => n.nivel && n.em && agora - n.em < 7 * 86_400_000)?.nome,
          frase: r.importantes.at(-1)?.texto,
        }}
      />
      {r.andouBem.length ? <Secao t="O que andou bem" /> : null}
      {r.andouBem.map((t) => (
        <T key={t}>{t}.</T>
      ))}
      <Secao t="Como estamos" />
      {r.niveis.map((n) => (
        <Toque key={n.grupo} accessibilityRole="button" onPress={() => nav.navigate('Grupo', { g: n.grupo })} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Circulos visao={visaoDoGrupo(e, n.grupo, agora)} largura={76} />
          <View style={{ flex: 1 }}>
            <T tipo="forte">{n.nome}</T>
            <T tipo="pequeno">{n.nivel ? NOME_NIVEL[n.nivel] : n.frase}{n.em ? `, dados de ${dataCurta(n.em)}` : ''}{n.valeAtualizar ? '. Vale atualizar' : ''}</T>
          </View>
        </Toque>
      ))}
      <Secao t="O que mudou" />
      {r.desde === undefined ? <T>Este é o primeiro. Guarde o relatório de hoje, e o próximo mostra a diferença.</T> : r.mudou.length ? null : <T>Os temas estão como no relatório de {dataCurta(r.desde)}.</T>}
      {r.mudou.map((x) => <Mudou key={x.grupo} x={x} />)}
      {r.atencao.length ? <Secao t="O que merece atenção" /> : null}
      {r.atencao.length ? (
        <View>
          {r.atencao.map((x) => <Linha key={x.grupo} titulo={x.nome} detalhe={x.porque} onPress={() => nav.navigate('Grupo', { g: x.grupo })} />)}
        </View>
      ) : null}
      <Secao t="Combinados" />
      {r.tarefas.length ? null : <T>Nenhum pedido aceito ainda. Os combinados nascem de um pedido de vocês.</T>}
      {r.tarefas.map((t) => {
        const x = minhaVez(t.id);
        const minha = x.de === par;
        return (
          <Bloco key={t.id}>
            <T tipo="forte">{t.texto}</T>
            <T tipo="pequeno">{minha ? `Pedido de ${t.de}, com você` : `Seu pedido, com ${e.pessoas[par].apelido}`}. Criado em {dataCurta(t.em)}, vale até {dataCurta(t.ate)}.</T>
            {minha ? (
              <>
                <Escolha quadrado marcado={!!x.feitaEm} texto="Feito" onPress={() => fazer('marcarTarefa', { id: t.id })} />
                <T tipo="pequeno">Só você vê esta marca.</T>
              </>
            ) : x.obrigado ? (
              <T>Você enviou: “{x.obrigado.texto}”</T>
            ) : (
              <Agradecer id={t.id} />
            )}
            <Botao jeito="texto" texto="Marcar um momento para mim" onPress={() => nav.navigate('Lembretes', { texto: t.texto })} />
            <Apagar tipo="combinado" id={t.id} nome={t.texto} />
          </Bloco>
        );
      })}
      <Secao t="Importante para nós" />
      {r.importantes.length ? null : <T>Só entra aqui o que cada um liberou com Pode levar.</T>}
      {r.importantes.map((f) => (
        <View key={f.id}>
          <T>“{f.texto}”</T>
          <T tipo="pequeno">{f.de}, sobre {f.tema}, {dataCurta(f.em)}</T>
        </View>
      ))}
      <Bloco fundo={cor.sol} style={{ marginTop: 10 }}>
        <T tipo="forte">Próximo passo</T>
        <T tipo="titulo">{r.proximoPasso}</T>
      </Bloco>
      <GuardarRelatorio />
      <T tipo="pequeno">
        {planoGratis(e, eu, agora) ? 'O próximo relatório da semana chega 7 dias depois do primeiro.' : 'Um relatório novo chega aos domingos, às 18h.'}
      </T>
      {e.casal.relatorios.length ? (
        <>
          <Secao t="Relatórios guardados" />
          <View>
            {e.casal.relatorios.slice(-3).reverse().map((em) => <Linha key={em} titulo={dataCurta(em)} detalhe="Como vocês estavam nesse dia" onPress={() => nav.navigate('Guardado', { em })} />)}
          </View>
        </>
      ) : null}
    </>
  );
}

/** Um relatório de outro dia, com o que valia naquele momento. */
export function Guardado() {
  const { em } = useRoute<RouteProp<Rotas, 'Guardado'>>().params;
  const { e } = useLoja();
  const f = fotoDoCasal(e, em);
  if (!f) return <Tela voltar titulo="Relatório guardado"><T tipo="titulo">{NAO_DISPONIVEL}</T><T>{NAO_DISPONIVEL_EXPLICA}</T></Tela>;
  return (
    <Tela voltar titulo="Relatório guardado">
      <T tipo="grande">{dataCurta(f.em)}</T>
      <T>Como vocês estavam nesse dia. O que alguém apagou depois não aparece.</T>
      <Secao t="Como estavam os temas" />
      {f.niveis.length ? null : <T>Nenhum tema tinha nível ainda.</T>}
      {f.niveis.map((n) => (
        <View key={n.grupo} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Circulos visao={{ situacao: 'nivel', nivel: n.nivel }} largura={76} />
          <View style={{ flex: 1 }}>
            <T tipo="forte">{n.nome}</T>
            <T tipo="pequeno">{NOME_NIVEL[n.nivel]}</T>
          </View>
        </View>
      ))}
      <Secao t="Combinados daquela época" />
      {f.combinados.length ? f.combinados.map((t) => <T key={t}>{t}</T>) : <T>Nenhum.</T>}
      <Secao t="Importante para nós" />
      {f.frases.length ? f.frases.map((x) => <T key={x.texto}>“{x.texto}” ({x.de})</T>) : <T>Nenhuma frase tinha sido trazida.</T>}
    </Tela>
  );
}

function GuardarRelatorio() {
  const nav = useNavigation();
  const { e, eu, p, agora, fazer } = useLoja();
  const vez = podeRelatorio(e, agora);
  const guardar = (credito: boolean) => { fazer('relatorio', { credito }); nav.navigate('Proximo'); };
  if (vez.pode) return <Botao texto="Guardar relatório de hoje" onPress={() => guardar(false)} />;
  if (vez.motivo === 'plano') return <Botao jeito="contorno" texto="Ver os planos" onPress={() => nav.navigate('Planos')} />;
  const temCredito = !semFesta(e, eu, agora) && saldo(p) > 0 && !limiteDeUso(p, agora);
  return (
    <Bloco fundo={cor.ceuClaro}>
      <T tipo="sub">O próximo relatório para guardar abre em {dataCurta(vez.quando)}</T>
      <T>Ele já faz parte do plano. Os números acima continuam se atualizando.</T>
      {temCredito ? <Botao jeito="contorno" texto="Usar 1 crédito agora" onPress={() => guardar(true)} /> : null}
    </Bloco>
  );
}

function Agradecer({ id }: { id: string }) {
  const { fazer } = useLoja();
  const [abrir, setAbrir] = useState(false);
  const [palavra, setPalavra] = useState('Obrigado');
  if (!abrir) return <Botao jeito="texto" style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} texto="Agradecer" onPress={() => setAbrir(true)} />;
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {['Obrigado', 'Obrigada'].map((x) => (
          <View key={x} style={{ flex: 1 }}>
            <Escolha marcado={palavra === x} texto={x} onPress={() => setPalavra(x)} />
          </View>
        ))}
      </View>
      <T tipo="pequeno">Toque em uma frase para enviar.</T>
      {DESCOBERTAS.agradecer.map((t) => {
        const texto = t.replace('{obrigado}', palavra);
        return <Botao key={t} jeito="contorno" texto={texto} onPress={() => fazer('agradecer', { id, texto })} />;
      })}
    </>
  );
}
