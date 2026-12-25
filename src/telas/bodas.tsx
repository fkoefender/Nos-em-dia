import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BODAS, CARTOES_DO_ANO, diaPorExtenso, MESES, porExtenso } from '../content/bodas';
import { suspenso } from '../core/casal';
import { BODAS_NAO as NAO, bodasDoPar, cartoesAbertos, CARTOES, conectados, diaEMes, DIAS_DO_MES, diasDosCartoes, lerDiaEMes, tentativasHoje, type Casamento } from '../core/casamento';
import { config } from '../core/config';
import { semFesta } from '../core/descobertas';
import type { Estado, Pessoa, Quem } from '../core/tipos';
import { festejar } from '../nativo/vibrar';
import { Aviso, useFechados } from '../ui/aviso';
import { Bloco, Botao, T, Tela } from '../ui/base';
import { DesenhoDaBoda } from '../ui/desenhoBodas';
import { useLoja } from '../ui/loja';
import { Entra, useMovimento } from '../ui/prazer';
import { Confete } from '../ui/recompensa';
import { Roda } from '../ui/roda';
import { cor } from '../ui/tema';
import { Toque } from '../ui/toque';
import { Aneis } from './dias';
import { Fora } from './juntos';

const nomeDoPar = (e: Estado, par: Quem) => e.pessoas[par].apelido || 'seu par';
/** A chave de um aviso muda quando há algo novo, para o X fechar só o que a pessoa já viu. */
const novidade = (n: number) => `bodas-${n}`;

/** O dia e o mês em uma roda. O ano nunca é pedido. */
function Marcar({ aoGuardar }: { aoGuardar: () => void }) {
  const nav = useNavigation();
  const { eu, par, p, e, agora, agir, fazer } = useLoja();
  /** Responder desfaz a recusa de antes, e recusar encerra os avisos sem o par saber. */
  const recusar = (sim: boolean) => agir((x) => {
    const y = x.pessoas[eu];
    y.avisosFechados = [...(y.avisosFechados ?? []).filter((z) => z !== NAO), ...(sim ? [NAO] : [])].slice(-60);
  });
  const minha = e.casal.casamento?.partes[eu];
  const [[mes, dia], setQuando] = useState<[number, number]>(() => (minha && minha !== 'guardada' ? lerDiaEMes(minha) : e.casal.casamento?.naoBateu && p.casamentoMarcou ? lerDiaEMes(p.casamentoMarcou) : [new Date(agora).getMonth(), 15]));
  const dias = Array.from({ length: DIAS_DO_MES[mes] }, (_, i) => `${i + 1}`);
  const certo = Math.min(dia, dias.length);
  return (
    <Bloco>
      <T tipo="sub">{BODAS.pergunta}</T>
      <T>{BODAS.como}</T>
      {e.casal.casamento?.naoBateu && !minha && p.casamentoMarcou ? <T tipo="forte">{BODAS.marcouAntes(porExtenso(p.casamentoMarcou))}</T> : null}
      <Roda colunas={[
        { nome: 'Dia', itens: dias, i: certo - 1, mudar: (i) => setQuando([mes, i + 1]), largura: 1 },
        { nome: 'Mês', itens: MESES, i: mes, mudar: (i) => setQuando([i, dia]), volta: true, largura: 2 },
      ]} />
      <Botao texto={BODAS.guardar} onPress={() => { recusar(false); agir((x) => void (x.pessoas[eu].casamentoMarcou = diaEMes(mes, certo))); fazer('dizerCasamento', { dia: diaEMes(mes, certo) }); aoGuardar(); }} />
      {!minha && e.casal.casamento?.partes[par] ? <Botao texto={BODAS.recusar} onPress={() => { recusar(true); nav.goBack(); }} /> : null}
    </Bloco>
  );
}

/** Só na prévia: a notificação que chega ao par, e o toque nela. */
function NotificacaoDaPrevia() {
  const { e, par, agir } = useLoja();
  const nome = nomeDoPar(e, par);
  return (
    <View style={{ gap: 8, marginTop: 8 }}>
      <T tipo="pequeno">{BODAS.previa(nome)}</T>
      <Toque accessibilityRole="button" accessibilityLabel={BODAS.previaAbrir(nome)} onPress={() => agir((x) => void (x.ativa = par))} style={({ pressed }) => ({ borderRadius: 18, padding: 14, gap: 2, backgroundColor: cor.tinta, opacity: pressed ? 0.8 : 1 })}>
        <T tipo="pequeno" style={{ color: cor.linha }}>Nós em Dia</T>
        <T tipo="forte" style={{ color: cor.branco }}>{BODAS.notificacao}</T>
      </Toque>
    </View>
  );
}

function Album({ c }: { c: Casamento }) {
  const { e, eu, p, agora, agir } = useLoja();
  const mover = useMovimento();
  const abertos = cartoesAbertos(c, agora);
  const dias = diasDosCartoes(c);
  const [vendo, setVendo] = useState(abertos - 1);
  const nova = novidade(abertos);
  const [festa] = useState(() => !p.avisosFechados?.includes(nova) && !semFesta(e, eu, agora));
  // Abrir a página já conta como ter visto o cartão do mês.
  useEffect(() => {
    if (festa && mover) festejar();
    agir((x) => { const y = x.pessoas[eu]; if (!y.avisosFechados?.includes(nova)) y.avisosFechados = [...(y.avisosFechados ?? []), nova].slice(-60); });
  }, [nova]);
  const cartao = CARTOES_DO_ANO[vendo];
  return (
    <>
      <View style={{ backgroundColor: cor.sol, borderRadius: 28, padding: 22, gap: 8, alignItems: 'center' }}>
        <Confete vez={festa ? 1 : 0} />
        <Aneis largura={104} />
        <T tipo="titulo" style={{ textAlign: 'center' }}>{BODAS.bateu}</T>
        <T style={{ textAlign: 'center' }}>{BODAS.bateuEm(porExtenso(c.data!))}</T>
      </View>
      <View>
        <T tipo="sub">{BODAS.abertos(abertos)}</T>
        {abertos < CARTOES ? <T>{BODAS.proximo(diaPorExtenso(dias[abertos]))}</T> : null}
      </View>
      {cartao ? (
        <Entra key={vendo} de="dentro" ms={360}>
          <View accessible accessibilityLiveRegion="polite" style={{ backgroundColor: cor.branco, borderRadius: 22, borderWidth: 2, borderStyle: 'dashed', borderColor: cor.coral, padding: 18, gap: 6, alignItems: 'center' }}>
            <DesenhoDaBoda i={vendo} t={92} />
            <T tipo="pequeno">{BODAS.meses(vendo + 1)}</T>
            <T tipo="titulo" style={{ textAlign: 'center' }}>{cartao.nome}</T>
            <T tipo="forte" style={{ textAlign: 'center', marginTop: 6 }}>{BODAS.ideia}</T>
            <T style={{ textAlign: 'center' }}>{cartao.ideia}</T>
            <T tipo="pequeno" style={{ textAlign: 'center' }}>{BODAS.livre}</T>
          </View>
        </Entra>
      ) : null}
      {abertos > 1 ? <T tipo="pequeno">{BODAS.toque}</T> : null}
      {[0, 3, 6, 9].map((l) => (
        <View key={l} style={{ flexDirection: 'row', gap: 10 }}>
          {[l, l + 1, l + 2].map((i) => {
            const aberto = i < abertos;
            const base = { flex: 1, minHeight: 104, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 8, borderWidth: 2 } as const;
            return aberto ? (
              <Toque key={i} accessibilityRole="button" accessibilityLabel={BODAS.cartao(i + 1, CARTOES_DO_ANO[i].nome)} accessibilityState={{ selected: vendo === i }} onPress={() => setVendo(i)} style={({ pressed }) => ({ ...base, backgroundColor: i % 2 ? cor.ceuClaro : cor.solClaro, borderColor: vendo === i ? cor.tinta : 'transparent', opacity: pressed ? 0.7 : 1 })}>
                <DesenhoDaBoda i={i} />
                <T tipo="forte" style={{ fontSize: 14, lineHeight: 18 }}>{BODAS.meses(i + 1)}</T>
              </Toque>
            ) : (
              <View key={i} accessible accessibilityLabel={BODAS.fechado(i + 1, diaPorExtenso(dias[i]))} style={{ ...base, borderStyle: 'dashed', borderColor: cor.linha, backgroundColor: cor.cinza }}>
                <T tipo="titulo" style={{ color: cor.texto2 }}>?</T>
                <T tipo="pequeno">{BODAS.meses(i + 1)}</T>
              </View>
            );
          })}
        </View>
      ))}
    </>
  );
}

export function Bodas() {
  const { e, eu, par, agora, fazer } = useLoja();
  const [mudando, setMudando] = useState(false);
  const [apagando, setApagando] = useState(false);
  if (!conectados(e.casal) || suspenso(e)) return <Fora titulo={BODAS.nome} />;
  if (e.casal.casou) return <Tela voltar ajuda titulo={BODAS.nome}><View style={{ alignItems: 'center' }}><Aneis largura={92} /></View><T tipo="titulo" style={{ textAlign: 'center' }}>{BODAS.jaFoi}</T></Tela>;
  const c = e.casal.casamento;
  const minha = c?.partes[eu];
  const acabou = tentativasHoje(c, eu, agora) >= config.casamento.tentativasPorDia;
  const nome = nomeDoPar(e, par);
  return (
    <Tela voltar ajuda titulo={BODAS.nome}>
      {c?.data ? <Album c={c} /> : (
        <>
          <Bloco fundo={cor.ceuClaro} style={{ gap: 10 }}>
            <View style={{ alignSelf: 'center' }}><Aneis largura={92} /></View>
            <T tipo="sub">{c?.naoBateu && !minha ? BODAS.naoBateu : c?.partes[par] && !minha ? BODAS.falta : BODAS.linha}</T>
            <T>{c?.naoBateu && !minha ? BODAS.naoBateuComo : c?.partes[par] && !minha ? BODAS.faltaComo(nome) : BODAS.presente}</T>
          </Bloco>
          {minha && !mudando ? (
            <Bloco fundo={cor.solClaro}>
              <T tipo="forte">{BODAS.espera}</T>
              {minha === 'guardada' ? null : <T>{BODAS.marcou(porExtenso(minha))}</T>}
              {acabou ? null : <Botao jeito="contorno" texto={BODAS.mudar} onPress={() => setMudando(true)} />}
              {config.previa ? <NotificacaoDaPrevia /> : null}
            </Bloco>
          ) : acabou ? <Bloco><T>{BODAS.amanha}</T></Bloco> : <Marcar aoGuardar={() => setMudando(false)} />}
        </>
      )}
      {/* Antes de bater, a página não conta qual é a surpresa. */}
      {c?.data ? <T tipo="pequeno">{BODAS.regras}</T> : null}
      <T tipo="pequeno">{c?.data ? BODAS.some : BODAS.antes}</T>
      {c?.data || minha ? (
        apagando ? (
          <Bloco fundo={cor.solClaro}>
            <T>{BODAS.apagarAviso}</T>
            <Botao texto={BODAS.apagarMesmo} onPress={() => { fazer('tirarCasamento'); setApagando(false); }} />
            <Botao jeito="texto" texto="Voltar" onPress={() => setApagando(false)} />
          </Bloco>
        ) : <Botao jeito="texto" texto={BODAS.apagar} onPress={() => setApagando(true)} />
      ) : null}
    </Tela>
  );
}

/** O que o Início mostra agora, se houver algo: a pergunta, a vez de responder, as datas que não bateram ou um cartão novo. */
function oQueAvisar(e: Estado, eu: Quem, par: Quem, p: Pessoa, agora: number): { chave: string; titulo: string; texto: string; botao: string } | undefined {
  const c = e.casal.casamento;
  if (c?.data) {
    const n = cartoesAbertos(c, agora);
    return n ? { chave: novidade(n), titulo: BODAS.novo(n), texto: CARTOES_DO_ANO[n - 1].nome, botao: BODAS.ver } : undefined;
  }
  if (e.casal.casou || c?.partes[eu]) return undefined;
  if (p.avisosFechados?.includes(NAO)) return undefined;
  if (c?.naoBateu) return { chave: `bodas-x${c.ate}`, titulo: BODAS.naoBateu, texto: BODAS.naoBateuComo, botao: BODAS.tentar };
  if (c?.partes[par]) return { chave: bodasDoPar(c), titulo: BODAS.falta, texto: BODAS.faltaComo(nomeDoPar(e, par)), botao: BODAS.contar };
  return p.avisosFechados?.some((x) => x.startsWith('bodas-')) ? undefined : { chave: NAO, titulo: BODAS.chamada, texto: BODAS.presente, botao: BODAS.sim };
}
/** Há algo do primeiro ano para mostrar agora? */
export function temAvisoDasBodas(e: Estado, eu: Quem, agora: number) {
  if (!conectados(e.casal) || suspenso(e) || semFesta(e, eu, agora)) return false;
  const p = e.pessoas[eu];
  const x = oQueAvisar(e, eu, eu === 'A' ? 'B' : 'A', p, agora);
  return !!x && !p.avisosFechados?.includes(x.chave);
}
export function AvisoDasBodas() {
  const nav = useNavigation();
  const { e, eu, par, p, agora } = useLoja();
  const { fechar } = useFechados();
  const x = temAvisoDasBodas(e, eu, agora) && oQueAvisar(e, eu, par, p, agora);
  if (!x) return null;
  return (
    <Aviso fundo={cor.ceuClaro} titulo={x.titulo} fechar={() => fechar(x.chave)}>
      <T>{x.texto}</T>
      <Botao texto={x.botao} onPress={() => nav.navigate('Bodas')} />
      {x.chave === NAO ? <Botao jeito="texto" texto={BODAS.nao} onPress={() => fechar(NAO)} /> : null}
    </Aviso>
  );
}
