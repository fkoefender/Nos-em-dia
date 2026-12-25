import { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { CALENDARIO, LEMBRAR, TITULO_LEMBRETE } from '../content/textos';
import * as A from '../core/acoes';
import type { Lembrar } from '../core/tipos';
import { pedirPermissao } from '../nativo/avisos';
import { porNoCalendario, temCalendario } from '../nativo/calendario';
import { Bloco, Botao, Escolha, T } from './base';
import { useLoja } from './loja';
import { dataCurta, diaHora } from './tempo';
import { cor } from './tema';
import { Toque } from './toque';

const SEM_LEMBRAR: Lembrar = { avisar: false, calendario: false, dia: 1, hora: 18, semanal: false };

export function Opcao({ marcado, t, f, caixa, cima, igual }: { marcado: boolean; t: string; f: () => void; caixa?: boolean; /** Uma linha pequena em cima, como o dia da semana. */ cima?: string; /** Divide a fileira em partes iguais, em vez de ter a largura do texto. */ igual?: boolean }) {
  return (
    <Toque accessibilityRole={caixa ? 'checkbox' : 'radio'} aria-checked={marcado} accessibilityLabel={cima && `${cima}, ${t}`} onPress={f} style={{ minHeight: cima ? 54 : 44, justifyContent: 'center', borderRadius: cima ? 16 : 22, borderWidth: 1.5, borderColor: marcado ? cor.tinta : cor.linha, backgroundColor: marcado ? cor.solClaro : cor.branco, ...(igual ? { flex: 1, alignItems: 'center' } : { paddingHorizontal: 14 }) }}>
      {cima ? <T tipo="pequeno" style={{ fontSize: 12.5, lineHeight: 17, color: marcado ? cor.tinta : cor.texto2 }}>{cima}</T> : null}
      <T tipo="forte" style={{ fontSize: 15, lineHeight: 21 }}>{t}</T>
    </Toque>
  );
}

const DIAS_PARA_ESCOLHER = [[1, 2, 3, 4], [5, 6, 7]];
/** Cada fileira ocupa a largura toda, em partes iguais. */
export function DiaEHora({ dia, hora, mudar }: { dia: number; hora: number; mudar: (dia: number, hora: number) => void }) {
  const { agora } = useLoja();
  return (
    <>
      <View style={{ gap: 6 }}>
        {DIAS_PARA_ESCOLHER.map((fila) => (
          <View key={fila[0]} style={{ flexDirection: 'row', gap: 6 }}>
            {fila.map((d) => {
              const [semana, data] = diaHora(A.quandoLembrar({ dia: d, hora }, agora)).split(' às')[0].split(', ');
              return <Opcao key={d} igual marcado={dia === d} cima={d === 1 ? 'Amanhã' : semana} t={data} f={() => mudar(d, hora)} />;
            })}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[8, 12, 18, 20].map((h) => <Opcao key={h} igual marcado={hora === h} t={`${h}h`} f={() => mudar(dia, h)} />)}
      </View>
    </>
  );
}

/** Notificação e calendário de um combinado que já vale. */
function OpcoesDeLembrar({ v, mudar }: { v: Lembrar; mudar: (v: Lembrar) => void }) {
  const nav = useNavigation();
  const { p } = useLoja();
  return (
    <View style={{ gap: 10, borderRadius: 20, padding: 14, backgroundColor: cor.ceuClaro }}>
      <T tipo="forte">{LEMBRAR.titulo}</T>
      <Escolha quadrado marcado={v.avisar} texto={LEMBRAR.avisar} onPress={() => mudar({ ...v, avisar: !v.avisar })} />
      {temCalendario ? <Escolha quadrado marcado={v.calendario} texto={LEMBRAR.calendario} onPress={() => mudar({ ...v, calendario: !v.calendario })} /> : null}
      {v.avisar || v.calendario ? (
        <>
          <DiaEHora dia={v.dia} hora={v.hora} mudar={(dia, hora) => mudar({ ...v, dia, hora })} />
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
  if (v) {
    return (
      <>
        <OpcoesDeLembrar v={v} mudar={setV} />
        {l || v.avisar || v.calendario || !fechar ? <Botao texto="Guardar" desligado={!l && !v.avisar && !v.calendario} onPress={() => { void guardar(id, v).then(setRecado); setV(null); }} /> : null}
        {fechar && !l ? <Botao jeito="contorno" texto="Agora não" onPress={fechar} /> : <Botao jeito="texto" texto="Voltar" onPress={() => setV(null)} />}
      </>
    );
  }
  const ate = A.combinadoAte(e, id);
  const abrir = () => {
    setRecado('');
    const d = l && new Date(l.quando);
    const dias = d ? [1, 2, 3, 4, 5, 6, 7].find((n) => new Date(A.quandoLembrar({ dia: n, hora: 0 }, agora)).toDateString() === d.toDateString()) : undefined;
    setV(l && d ? { avisar: !l.semAviso, calendario: !!l.calendario, dia: dias ?? 1, hora: d.getHours(), semanal: !!l.semanal } : { ...SEM_LEMBRAR, avisar: true });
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
