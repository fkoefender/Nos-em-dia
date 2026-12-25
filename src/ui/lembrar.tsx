import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { CALENDARIO, LEMBRAR, TITULO_LEMBRETE } from '../content/textos';
import * as A from '../core/acoes';
import { config } from '../core/config';
import type { Lembrar } from '../core/tipos';
import { pedirPermissao } from '../nativo/avisos';
import { porNoCalendario, temCalendario } from '../nativo/calendario';
import { Bloco, Botao, Escolha, T } from './base';
import { useLoja } from './loja';
import { Roda } from './roda';
import { dataCurta, diaDaSemana, diaHora } from './tempo';
import { cor } from './tema';
import { Toque } from './toque';

const SEM_LEMBRAR: Lembrar = { avisar: false, calendario: false, dia: 1, hora: 18, semanal: false };

export function Opcao({ marcado, t, f, caixa }: { marcado: boolean; t: string; f: () => void; caixa?: boolean }) {
  return (
    <Toque accessibilityRole={caixa ? 'checkbox' : 'radio'} aria-checked={marcado} onPress={f} style={{ minHeight: 44, justifyContent: 'center', borderRadius: 22, borderWidth: 1.5, borderColor: marcado ? cor.tinta : cor.linha, backgroundColor: marcado ? cor.solClaro : cor.branco, paddingHorizontal: 14 }}>
      <T tipo="forte" style={{ fontSize: 15, lineHeight: 21 }}>{t}</T>
    </Toque>
  );
}

const PASSO = 5;
const HORAS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'));
const MINUTOS = Array.from({ length: 60 / PASSO }, (_, m) => String(m * PASSO).padStart(2, '0'));
/**
 * Dia, hora e minuto em uma roda, como no celular. A roda volta sozinha para um horário que ainda não passou.
 * `hora` vai de 0 a 23,99: 18.5 é 18h30. `ate`: o último instante que vale, como o fim do combinado.
 */
export function DiaEHora({ dia, hora, ate, mudar }: { dia: number; hora: number; ate?: number; mudar: (dia: number, hora: number) => void }) {
  const { agora } = useLoja();
  const h = Math.floor(hora);
  const m = Math.floor(((hora - h) * 60) / PASSO + 0.01);
  const quando = A.quandoLembrar({ dia, hora }, agora);
  const [cedo, tarde] = [quando <= agora, ate !== undefined && quando > ate];
  useEffect(() => {
    if (!cedo && !tarde) return;
    const certo = new Date(cedo ? agora + PASSO * 60_000 : ate!);
    certo.setMinutes(Math.floor(certo.getMinutes() / PASSO) * PASSO, 0, 0);
    mudar(A.diaDe(certo.getTime(), agora), certo.getHours() + certo.getMinutes() / 60);
  }, [cedo, tarde]);
  const ultimo = ate === undefined ? config.lembretes.diasNaRoda : Math.max(0, A.diaDe(ate, agora));
  const dias = Array.from({ length: ultimo + 1 }, (_, d) => (d ? diaDaSemana(A.quandoLembrar({ dia: d, hora: 12 }, agora)) : 'Hoje'));
  return (
    <Roda colunas={[
      { nome: 'Dia', itens: dias, i: Math.min(dia, ultimo), mudar: (d) => mudar(d, hora), largura: 2.4 },
      { nome: 'Hora', itens: HORAS, i: h, mudar: (x) => mudar(dia, x + m * (PASSO / 60)), volta: true, largura: 1 },
      { nome: 'Minuto', itens: MINUTOS, i: m, mudar: (x) => mudar(dia, h + x * (PASSO / 60)), volta: true, largura: 1 },
    ]} />
  );
}

/** Notificação e calendário de um combinado que já vale. */
function OpcoesDeLembrar({ v, ate, mudar }: { v: Lembrar; ate?: number; mudar: (v: Lembrar) => void }) {
  const nav = useNavigation();
  const { p } = useLoja();
  return (
    <View style={{ gap: 10, borderRadius: 20, padding: 14, backgroundColor: cor.ceuClaro }}>
      <T tipo="forte">{LEMBRAR.titulo}</T>
      <Escolha quadrado marcado={v.avisar} texto={LEMBRAR.avisar} onPress={() => mudar({ ...v, avisar: !v.avisar })} />
      {temCalendario ? <Escolha quadrado marcado={v.calendario} texto={LEMBRAR.calendario} onPress={() => mudar({ ...v, calendario: !v.calendario })} /> : null}
      {v.avisar || v.calendario ? (
        <>
          <DiaEHora dia={v.dia} hora={v.hora} ate={ate} mudar={(dia, hora) => mudar({ ...v, dia, hora })} />
          <Escolha quadrado marcado={v.semanal} texto={LEMBRAR.semanal} onPress={() => mudar({ ...v, semanal: !v.semanal })} />
          {v.avisar ? <T tipo="pequeno">{LEMBRAR.discreta(TITULO_LEMBRETE)}{p.logada && !p.avisos.ligados ? ` ${LEMBRAR.liga}` : ''}</T> : null}
          {v.avisar && !p.logada ? (
            <>
              <T tipo="pequeno">{LEMBRAR.conta}</T>
              <Botao jeito="contorno" texto="Criar minha conta" onPress={() => nav.navigate('Login', { volta: true })} />
            </>
          ) : null}
          {v.calendario ? <T tipo="pequeno">{LEMBRAR.abre} {LEMBRAR.aviso}{v.semanal ? ` ${CALENDARIO.semanal}` : ''}</T> : null}
        </>
      ) : null}
      <T tipo="pequeno">{LEMBRAR.so}</T>
    </View>
  );
}

/** Guarda a escolha, liga as notificações se for preciso e abre o calendário. */
function useGuardarLembrar() {
  const { eu, p, agir } = useLoja();
  return async (id: string, v: Lembrar): Promise<string> => {
    const quando = agir((x, em) => {
      A.lembrarDoCombinado(x, eu, id, v, em);
      return A.quandoLembrar(v, em);
    });
    let recado = '';
    if (v.avisar && p.logada && !p.avisos.ligados) {
      if (await pedirPermissao().catch(() => false)) agir((x, em) => A.guardarRotina(x, eu, x.pessoas[eu].avisos.porDia, x.pessoas[eu].avisos.rotina, true, em));
      else recado = LEMBRAR.negou;
    }
    if (v.calendario) recado = [recado, await porNoCalendario(quando)].filter(Boolean).join(' ');
    return recado;
  };
}

/** O horário que a pessoa separou para um combinado que já vale, para ver, mudar ou tirar. `fechar`: no aviso do Início, as opções já vêm abertas. */
export function MeuHorario({ id, fechar }: { id: string; fechar?: () => void }) {
  const { e, eu, p, agora } = useLoja();
  const guardar = useGuardarLembrar();
  const l = A.lembretesVisiveis(e, eu).find((x) => x.pedido === id && x.origem === 'tarefa' && !x.feito);
  const [v, setV] = useState<Lembrar | null>(fechar && !l ? SEM_LEMBRAR : null);
  const [recado, setRecado] = useState('');
  const ate = A.combinadoAte(e, id);
  if (v) {
    return (
      <>
        <OpcoesDeLembrar v={v} ate={ate} mudar={setV} />
        {l || v.avisar || v.calendario || !fechar ? <Botao texto="Guardar" desligado={!l && !v.avisar && !v.calendario} onPress={() => { void guardar(id, v).then(setRecado); setV(null); }} /> : null}
        {fechar && !l ? <Botao jeito="contorno" texto="Agora não" onPress={fechar} /> : <Botao jeito="texto" texto="Voltar" onPress={() => setV(null)} />}
      </>
    );
  }
  const abrir = () => {
    setRecado('');
    const em = l && (l.semanal && l.quando <= agora ? A.semanasAdiante(l.quando, agora) : l.quando);
    const d = em && new Date(em);
    setV(l && d ? { avisar: !l.semAviso, calendario: !!l.calendario, dia: Math.max(0, A.diaDe(em, agora)), hora: d.getHours() + d.getMinutes() / 60, semanal: !!l.semanal } : { ...SEM_LEMBRAR, avisar: true });
  };
  return (
    <>
      {l ? (
        <Bloco fundo={cor.ceuClaro}>
          <T><T tipo="forte">Seu horário: </T>{diaHora(l.quando)}{l.semanal && ate ? `, toda semana até ${dataCurta(ate)}` : ''}.</T>
          <T tipo="pequeno">{l.semAviso ? 'Sem notificação.' : p.logada && p.avisos.ligados ? 'Com notificação.' : 'As notificações do app estão desligadas neste celular.'} Só você vê.</T>
          {l.calendario && temCalendario ? <Botao jeito="contorno" texto={CALENDARIO.botao} onPress={() => void porNoCalendario(l.quando).then(setRecado)} /> : null}
          <Botao jeito="texto" texto="Mudar ou tirar o horário" onPress={abrir} />
        </Bloco>
      ) : <Botao jeito="contorno" texto={LEMBRAR.botao} onPress={abrir} />}
      {recado ? <T tipo="pequeno">{recado}</T> : null}
      {fechar ? <Botao jeito="contorno" texto="Fechar" onPress={fechar} /> : null}
    </>
  );
}
