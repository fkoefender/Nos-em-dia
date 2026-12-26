import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { AceiteCurto } from '../ui/aceite';
import { ACEITE_CURTO, CONVERSA, CREDITOS, permissaoIA, USO } from '../content/textos';
import { FECHADO } from '../content/gratis';
import * as A from '../core/acoes';
import { nomePlano, planoDoCasal, planos, precisaAssinar, reais } from '../core/assinatura';
import { config } from '../core/config';
import { comprarCreditos, limiteDeUso, podeComprar, saldo, type Vez } from '../core/conversas';
import { semFesta } from '../core/descobertas';
import { usoDe, type QualUso, type Uso } from '../core/uso';
import { agendar } from '../nativo/avisos';
import { Bloco, Botao, Escolha, T, Tela } from '../ui/base';
import { useLoja } from '../ui/loja';
import { dataCurta, diaHora } from '../ui/tempo';
import { Regras } from '../ui/regras';
import { cor } from '../ui/tema';

/** A IA só entra com um sim próprio. Quem não quer segue com as perguntas prontas, sem perder nada. */
export function AceiteIA({ marcado, mudar }: { marcado: boolean; mudar: (v: boolean) => void }) {
  return <AceiteCurto marcado={marcado} curto={ACEITE_CURTO.ia(config.ia)} inteiro={permissaoIA(config.ia)} mudar={() => mudar(!marcado)} />;
}

/** Só aparece quando a pessoa tenta abrir outra conversa. Primeiro a hora que já é dela, depois o crédito. */
export function EsperaConversa({ vez, usar, sabe, prontas }: { vez: Exclude<Vez, { pode: true }>; usar: () => void; /** A IA recebe as respostas da pessoa nesta conversa. */ sabe?: boolean; /** Só em um tema a confirmar. */ prontas?: () => void }) {
  const nav = useNavigation();
  const { e, eu, p, agora, agir } = useLoja();
  const [recado, setRecado] = useState('');
  // Quem comprou créditos continua podendo usar, mesmo sem plano. Depois de um relato de medo ou de muita tristeza, nada é oferecido.
  const comCredito = saldo(p) && !semFesta(e, eu, agora) && !limiteDeUso(p, agora) ? <Botao jeito="contorno" texto={CREDITOS.usar(saldo(p))} onPress={usar} /> : null;
  if (vez.motivo === 'plano') {
    return (
      <>
        <T tipo="titulo">{CONVERSA.acabouGratis}</T>
        {sabe ? <T>{CONVERSA.sabe}</T> : null}
        {comCredito}
        {prontas ? <Botao jeito="contorno" texto="Responder às 5 perguntas" onPress={prontas} /> : null}
        <Botao jeito="contorno" texto="Ver os planos" onPress={() => nav.navigate('Planos')} />
        <Botao jeito="contorno" sigiloso texto="Preciso de ajuda agora" onPress={() => nav.navigate('Contatos')} />
      </>
    );
  }
  const barra = limiteDeUso(p, agora);
  const avisar = () => {
    const novo = agir((x, em) => {
      if (!x.pessoas[eu].lembretes.some((l) => l.quando === vez.quando)) A.criarLembrete(x, eu, 'Abrir minha próxima conversa', vez.quando);
      A.atualizarAgenda(x, eu, em);
      return x;
    });
    agendar(novo, eu).catch(() => {});
    setRecado(p.avisos.ligados ? `Combinado. O aviso chega ${diaHora(vez.quando)}.` : 'Ficou nos seus lembretes. Para o celular avisar, ligue as notificações em Você.');
  };
  return (
    <>
      <T tipo="titulo">Sua próxima conversa abre {diaHora(vez.quando)}.</T>
      <T>{CONVERSA.jaFazParte}</T>
      {recado ? <T tipo="forte">{recado}</T> : <Botao jeito="contorno" texto="Me avise" onPress={avisar} />}
      {/* Depois de um relato de medo ou de muita tristeza, nada é oferecido. */}
      {semFesta(e, eu, agora) ? null : barra ? (
        <T>O próximo crédito pode ser usado {diaHora(barra.quando)}.</T>
      ) : comCredito ?? <Botao jeito="contorno" texto={`Ver os créditos, a partir de ${reais(config.creditos.pacotes[0].preco)}`} onPress={() => nav.navigate('Creditos')} />}
      <Botao jeito="contorno" sigiloso texto="Preciso de ajuda agora" onPress={() => nav.navigate('Contatos')} />
      {prontas ? (
        <Bloco fundo={cor.ceuClaro}>
          <T>{CONVERSA.prontas}</T>
          <Botao jeito="contorno" texto="Responder às 5 perguntas" onPress={prontas} />
        </Bloco>
      ) : null}
    </>
  );
}

const DESENHO: Record<QualUso, string> = {
  separada: 'M4 5h16v11H11l-4 4v-4H4zM8 9h8M8 12h5',
  aTres: 'M3 5h11v8H8l-3 3v-3H3zM17 9h4v7h-2v3l-3-3h-5',
  retrato: 'M4 5h16v14H4zM8 15l3-4 3 3 2-2 2 3',
  jogo: 'M6 4h9v14H6zM15 7l4 1-3 12-8-2',
  temas: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
};

/** Uma barra por item, com um pedaço para cada unidade do plano. */
function BarraDeUso({ u }: { u: Uso }) {
  const [nome, deQuem] = USO.nomes[u.qual];
  const cada = USO.cada[u.cada];
  // Sem nada no grátis, não há o que contar: a linha diz só como abre.
  const estado = !u.total ? FECHADO.curto : !u.acabou ? '' : u.cada === 'sempre' ? USO.completo : u.volta ? USO.volta(dataCurta(u.volta)) : USO.semVolta;
  return (
    <View accessible style={{ backgroundColor: u.acabou ? cor.solClaro : cor.branco, borderWidth: 1, borderColor: cor.linha, borderRadius: 20, padding: 16, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: cor.ceuClaro, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={26} height={26} viewBox="0 0 24 24"><Path d={DESENHO[u.qual]} stroke={cor.tinta} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
        </View>
        <View style={{ flex: 1 }}>
          <T tipo="forte">{nome}</T>
          <T tipo="pequeno">{deQuem}</T>
        </View>
        {u.total ? <T tipo="titulo">{USO.de(u.usou, u.total)}</T> : null}
      </View>
      {u.total ? (
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {Array.from({ length: u.total }, (_, i) => <View key={i} style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: i < u.usou ? (u.acabou ? cor.coral : cor.ceu) : cor.linha }} />)}
        </View>
      ) : null}
      {estado || cada ? <T tipo="pequeno">{[u.total > 0 && cada && cada[0].toUpperCase() + cada.slice(1), estado].filter(Boolean).join('. ')}</T> : null}
    </View>
  );
}

/** Uso: o que já foi usado, o que volta sozinho e, só para o que acabou, o que dá para fazer. */
export function Creditos() {
  const nav = useNavigation();
  const { e, eu, p, agora, agir } = useLoja();
  const [qual, setQual] = useState<number | null>(null);
  const [comprou, setComprou] = useState(false);
  const tem = saldo(p);
  const pacote = config.creditos.pacotes.find((x) => x.quantidade === qual);
  const nome = (n: number) => `${n} ${n === 1 ? 'crédito' : 'créditos'}`;
  const usos = usoDe(e, eu, agora);
  const atual = planoDoCasal(e, agora);
  // Depois de um relato de medo ou de muita tristeza, nada é oferecido.
  const calma = semFesta(e, eu, agora);
  // Sem plano, o retrato e a conversa ficam fechados: o app não vende crédito para o que não abre.
  const semPlano = precisaAssinar(e, agora);
  const vende = !calma && !semPlano;
  const acabaram = calma ? [] : usos.filter((u) => u.acabou && u.plano);
  return (
    <Tela voltar titulo={USO.titulo}>
      <T tipo="grande">{atual ? USO.plano(nomePlano(atual.plano)) : USO.gratis}</T>
      {usos.map((u) => <BarraDeUso key={u.qual} u={u} />)}
      <Regras o="uso" de={USO.titulo} />

      {acabaram.length ? (
        <Bloco fundo={cor.sol}>
          <T tipo="titulo">{USO.sugestao}</T>
          {acabaram.map((u) => {
            const x = planos().find((y) => y.id === u.plano)!;
            const n = { separada: x.separadas, aTres: x.aTres, retrato: x.relatoriosExtras, jogo: x.jogo, temas: x.temas }[u.qual];
            return (
              <View key={u.qual} style={{ gap: 2 }}>
                <T tipo="forte">{USO.nomes[u.qual][0]}</T>
                <T>{USO.noPlano[u.qual](x.nome, n, x.jogoPorMes)}</T>
              </View>
            );
          })}
          <Botao texto={USO.verPlano(nomePlano(acabaram[0].plano!))} onPress={() => nav.navigate('Planos')} />
          {vende && acabaram.some((u) => u.qual === 'separada' || u.qual === 'aTres' || u.qual === 'retrato') ? <T>{USO.comCredito}</T> : null}
        </Bloco>
      ) : null}

      {!vende && !tem ? null : (
        <Bloco fundo={cor.ceuClaro}>
          <View accessible style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
            <T tipo="grande">{String(tem)}</T>
            <T tipo="sub" style={{ flex: 1 }}>{USO.saldo(tem)}</T>
          </View>
          <T>{semPlano ? CREDITOS.semPlano : CREDITOS.oQue} {CREDITOS.regra(config.creditos.porSemana)}</T>
          {!vende ? <T tipo="pequeno">{CREDITOS.devolver(config.creditos.devolverDias)}</T> : (
            <>
              {config.creditos.pacotes.map((x) => (
                <Escolha key={x.quantidade} marcado={qual === x.quantidade} texto={`${nome(x.quantidade)}, ${reais(x.preco)}`} onPress={() => { setQual(x.quantidade); setComprou(false); }} />
              ))}
              {pacote && !podeComprar(p, pacote.quantidade, agora) ? <T tipo="forte">Cada pessoa compra até {config.creditos.compraPorMes} créditos em 30 dias. Este pacote passa disso agora.</T> : null}
              {pacote ? (
                <Botao
                  jeito="contorno"
                  texto={`Comprar ${nome(pacote.quantidade)} por ${reais(pacote.preco)}`}
                  desligado={!config.previa || !podeComprar(p, pacote.quantidade, agora)}
                  onPress={() => { setComprou(agir((x, em) => comprarCreditos(x.pessoas[eu], pacote.quantidade, A.novoId(), em))); setQual(null); }}
                />
              ) : null}
              {comprou ? <T tipo="forte">Pronto. Você tem {nome(tem)}.</T> : null}
              <T tipo="pequeno">{config.previa ? 'Na prévia, a compra é simulada e nada é cobrado.' : 'A compra ainda não está aberta nesta versão.'} {CREDITOS.devolver(config.creditos.devolverDias)}</T>
            </>
          )}
        </Bloco>
      )}
      <T tipo="pequeno">{USO.privado} A fatura e o recibo da loja podem mostrar a compra.</T>
    </Tela>
  );
}
