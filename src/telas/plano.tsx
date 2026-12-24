import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as A from '../core/acoes';
import { rodadaPronta } from '../core/casal';
import { inicioDoDia } from '../core/momentos';
import { NOME_PASSO, escolherPasso, marcarEtapa, planoGratis, type EtapaPlano, type Passo } from '../core/plano';
import { GRUPOS } from '../content/grupos';
import { agendar } from '../nativo/avisos';
import { Bloco, Botao, Campo, Escolha, T, Tela } from '../ui/base';
import { Celebracao, Desenho, Entra } from '../ui/prazer';
import { combinados, contar } from '../core/descobertas';
import { useLoja } from '../ui/loja';
import { dataCurta, diaHora } from '../ui/tempo';
import { cor } from '../ui/tema';

const MOTIVO: Record<EtapaPlano, [string, string, string]> = {
  tema2: ['Um tema novo, escolhido por você', '10 perguntas, cerca de 10 minutos.', 'Responder'],
  bom: ['O que foi bom nesta semana?', 'Uma frase basta.', 'Escrever'],
  relatorio: ['O relatório da semana está pronto', 'Veja o que mudou e conversem, se quiserem.', 'Abrir o relatório'],
  tema3: ['Mais um tema e a situação dos pedidos', '10 perguntas, cerca de 10 minutos.', 'Responder'],
  balanco: ['Nossos primeiros dias', 'O que vocês fizeram juntos até aqui.', 'Ver'],
};

/** Cartão da tela inicial: um motivo de volta por vez, com a data final sempre à vista. */
export function CartaoPlano() {
  const { e, eu, agora } = useLoja();
  const nav = useNavigation();
  const p = planoGratis(e, eu, agora);
  if (!p) return null;
  const m = p.atual && MOTIVO[p.atual];
  const abrir = () => {
    if (p.atual === 'relatorio') nav.navigate('Casa', { aba: 'relatorio' });
    else if (p.atual === 'bom') nav.navigate('Bom');
    else if (p.atual === 'balanco') nav.navigate('Balanco');
    else {
      const g = GRUPOS.find((x) => !x.opcional && !rodadaPronta(e.pessoas[eu].grupos[x.id]));
      if (g) nav.navigate('Perguntas', { g: g.id });
    }
  };
  return (
    <Bloco fundo={cor.solClaro}>
      <T tipo="pequeno">Dia {p.dia} de {p.total} grátis. Vai até {dataCurta(p.ate)}, sem cartão e sem cobrança automática.</T>
      {m ? (
        <>
          <T tipo="sub">{m[0]}</T>
          <T>{m[1]}</T>
          <Botao texto={m[2]} onPress={abrir} />
        </>
      ) : null}
    </Bloco>
  );
}

export function Bom() {
  const nav = useNavigation();
  const { e, eu, agir } = useLoja();
  const [texto, setTexto] = useState('');
  const [levar, setLevar] = useState(false);
  const guardar = () => {
    const s = agir((x, em) => {
      const lido = A.conferirTexto(x, eu, texto);
      x.pessoas[eu].guardados.push({ id: String(em), texto: A.limparTexto(x, eu, texto), em });
      if (levar && !lido.violencia && !lido.vida) A.podeLevar(x, eu, texto, 1, em);
      marcarEtapa(x, eu, 'bom');
      return lido;
    });
    if (s.vida) nav.navigate('Contatos');
    else if (s.violencia) nav.navigate('Checagem', {});
    else nav.navigate('Proximo');
  };
  return (
    <Tela voltar rodape={<Botao texto="Guardar" desligado={!texto.trim()} onPress={guardar} />}>
      <T tipo="titulo">O que foi bom nesta semana?</T>
      <Campo rotulo="Algo bom desta semana" valor={texto} mudar={setTexto} dica="Uma frase sua" maximo={200} />
      {e.casal.ativo ? <Escolha quadrado marcado={levar} texto="Pode levar: mostrar esta frase ao meu par no relatório" onPress={() => setLevar(!levar)} /> : null}
      <T tipo="pequeno">Sem essa marca, só você vê.</T>
    </Tela>
  );
}

export function Balanco() {
  const nav = useNavigation();
  const { e, eu, agora, agir } = useLoja();
  const p = planoGratis(e, eu, agora);
  const casa = () => nav.navigate('Casa');
  if (!p) return <Tela voltar={casa}><T>Esta página abre durante os dias grátis.</T></Tela>;
  const juntos = GRUPOS.filter((g) => !g.opcional && e.casal.niveis[g.id]).length;
  const feitas = combinados(e);
  return (
    <Celebracao
      o="balanco"
      dados={{ total: String(p.total), temas: contar(juntos, 'tema', 'temas'), combinados: contar(feitas.length, 'combinado', 'combinados'), dias: p.dia > 1 ? String(p.dia - 1) : undefined }}
      arte={<Entra de="dentro" ms={1200}><Desenho feitas={10} t={150} /></Entra>}
      seguir={() => { agir((x) => marcarEtapa(x, eu, 'balanco')); nav.navigate('Proximo'); }}
    >
      <Entra espera={700}><Bloco fundo={cor.branco}><T tipo="titulo">{juntos} {juntos === 1 ? 'tema respondido' : 'temas respondidos'} pelos dois</T></Bloco></Entra>
      <Entra espera={900}><Bloco fundo={cor.branco}>
        <T tipo="titulo">{feitas.length} {feitas.length === 1 ? 'combinado' : 'combinados'} de vocês</T>
        {feitas.map((x) => <T key={x.id}>{x.proposta ?? x.texto}</T>)}
      </Bloco></Entra>
      {e.casal.frases.length ? <Entra espera={1100}><Bloco fundo={cor.branco}>
        <T tipo="sub">Frases que vocês dividiram</T>
        {e.casal.frases.map((f) => <T key={f.id}>“{f.texto}” ({e.pessoas[f.de].apelido})</T>)}
      </Bloco></Entra> : null}
      <Bloco fundo={cor.branco}>
        <T>O período grátis vai até {dataCurta(p.ate)}. Depois disso, vocês veem o preço e decidem se querem assinar. O que já foi salvo continua visível.</T>
      </Bloco>
    </Celebracao>
  );
}

/** Fim de cada sessão: a pessoa escolhe o que fazer depois e se quer ser lembrada. */
export function Proximo() {
  const nav = useNavigation();
  const { e, eu, p, agora, agir } = useLoja();
  const [passo, setPasso] = useState<Passo>('tema');
  const [dias, setDias] = useState<number | null>(null);
  const emDias = (n: number) => {
    const d = new Date(inicioDoDia(agora));
    d.setDate(d.getDate() + n);
    return d.setHours(19, 0, 0, 0);
  };
  const opcoes: Passo[] = ['tema', 'separada', ...(e.casal.relatorios.length ? (['relatorio'] as Passo[]) : [])];
  const guardar = () => {
    const novo = agir((x, em) => {
      escolherPasso(x, eu, passo, dias === null ? null : emDias(dias));
      A.atualizarAgenda(x, eu, em);
      return x;
    });
    agendar(novo, eu).catch(() => {});
    nav.navigate('Casa');
  };
  return (
    <Tela rodape={<><Botao texto="Pronto por hoje" onPress={guardar} /><Botao jeito="texto" texto="Decidir depois" onPress={() => nav.navigate('Casa')} /></>}>
      <T tipo="titulo">Qual é o próximo passo?</T>
      {opcoes.map((x) => <Escolha key={x} marcado={passo === x} texto={NOME_PASSO[x]} onPress={() => setPasso(x)} />)}
      <T tipo="sub" style={{ marginTop: 8 }}>Quer separar um horário?</T>
      <Escolha marcado={dias === null} texto="Não, eu volto quando quiser" onPress={() => setDias(null)} />
      {p.logada && p.avisos.ligados ? (
        [1, 2, 4].map((n) => <Escolha key={n} marcado={dias === n} texto={diaHora(emDias(n))} onPress={() => setDias(n)} />)
      ) : (
        <View style={{ gap: 8 }}>
          <T tipo="pequeno">Para receber o aviso, ligue as notificações. Na tela do celular aparece só “Você separou este momento”.</T>
          <Botao jeito="contorno" texto="Ligar notificações" onPress={() => nav.navigate('Momentos')} />
        </View>
      )}
    </Tela>
  );
}

