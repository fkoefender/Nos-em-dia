import type { DataEspecial, Formato, Pedaco } from '../core/inicioJuntos';

const milhar = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const UNIDADE: Record<Pedaco[1], readonly [string, string]> = { dias: ['dia', 'dias'], meses: ['mês', 'meses'], horas: ['hora', 'horas'], minutos: ['minuto', 'minutos'], segundos: ['segundo', 'segundos'] };
const unidade = (n: number, f: Formato) => UNIDADE[f][n > 1 ? 1 : 0];
const quantos = ([n, f]: Pedaco) => `${milhar(n)} ${UNIDADE[f][n === 1 ? 0 : 1]}`;
/** O que se conta dentro de cada formato, para dizer quanto falta para o próximo número. */
const DENTRO: Record<Formato, Formato> = { dias: 'dias', meses: 'dias', horas: 'minutos', minutos: 'minutos' };
const emLista = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l.join(''));

/** Os dias que o casal tem junto. Só conta o tempo: nunca fala de nível, de uso do app nem de quanto falta para melhorar. */
export const DIAS = {
  nome: 'Dias juntos',
  serve: 'Há quanto tempo vocês estão juntos, as próximas datas e um widget para a tela inicial.',
  formatos: { dias: 'Dias', meses: 'Meses', horas: 'Horas', minutos: 'Minutos' } satisfies Record<Formato, string>,
  verEm: 'Ver em',
  /** Para o leitor de tela, no botão que troca o formato. */
  trocar: (f: Formato, proximo: Formato) => `Mostrando em ${UNIDADE[f][1]}. Trocar para ${UNIDADE[proximo][1]}`,
  /** Antes de completar o primeiro: “1º mês”, “1ª hora”. */
  numero: (n: number, f: Formato = 'dias') => (n ? milhar(n) : f === 'dias' ? 'Hoje' : f === 'horas' ? '1ª' : '1º'),
  unidade,
  juntos: 'juntos',
  primeiro: 'é o primeiro',
  embaixo: (n: number, f: Formato = 'dias') => (n || f !== 'dias' ? `${unidade(n, f)} juntos` : 'é o primeiro dia'),
  /** O que já passou do número cheio. Os segundos aparecem mesmo no zero, para a linha não piscar a cada minuto. */
  eMais: (l: Pedaco[]) => {
    const t = emLista(l.filter(([n, f]) => n || f === 'segundos').map(quantos));
    return t && `e mais ${t}`;
  },
  desde: (data: string) => `Desde ${data}`,
  quando: 'Desde que dia vocês estão juntos?',
  como: 'Vale do jeito que vocês contam: o namoro, o casamento ou outro começo. É opcional, e o número aparece quando os dois confirmarem a data.',
  dica: 'dia/mês/ano',
  invalida: 'Escreva dia, mês e ano, como 14/03/2021. A data não pode ser depois de hoje.',
  guardar: 'Guardar a data',
  espera: (data: string) => `Você marcou ${data}. O número aparece aqui quando os dois confirmarem.`,
  outra: 'Marcar outra data',
  desistir: 'Desistir desta data',
  confirme: (nome: string, data: string) => `${nome} marcou ${data}. É essa a data de vocês?`,
  sim: 'Sim, é essa',
  nao: 'É outra data',
  mudar: 'Mudar a data',
  tirar: 'Tirar a data',
  tirarMesmo: 'Tirar para os dois',
  tirarAviso: 'O número some para os dois, aqui e no widget. Dá para marcar de novo quando quiserem.',
  datas: 'As próximas datas',
  data: (x: DataEspecial) => (x.tipo === 'anos' ? `${x.n} ${x.n === 1 ? 'ano' : 'anos'} juntos` : `${milhar(x.n)} dias juntos`),
  faltam: (n: number) => (n > 1 ? `faltam ${n} dias` : n ? 'é amanhã' : 'é hoje'),
  /** Para o leitor de tela: o que a barra do Início mostra. */
  proxima: (faltam: number, alvo: number, f: Formato = 'dias') => `${faltam > 1 ? 'Faltam' : 'Falta'} ${quantos([Math.max(1, faltam), DENTRO[f]])} para ${f === 'dias' ? milhar(alvo) : quantos([alvo, f])}`,
  hoje: (x: DataEspecial) => `Hoje: ${DIAS.data(x)}`,
  resumo: (n: number, f: Formato = 'dias') => `${DIAS.numero(n, f)} ${DIAS.embaixo(n, f)}`,
  resumoConfirmar: 'Falta você confirmar a data',
  marcar: 'Marque a data de vocês',
  resumoMarcada: 'A data está marcada, à espera dos dois',
  widget: {
    titulo: 'Na tela inicial do celular',
    explica: 'Um segundo widget, separado do sol e nuvem. Mostra só o número: sem nomes, sem nível e sem tema. Cada um escolhe se quer no próprio celular.',
    botao: 'Pôr na tela inicial',
    como: 'Segure o dedo na tela inicial, toque em Widgets, procure Nós em Dia e escolha “Dias juntos”.',
    previa: 'Na prévia, é só o desenho. No app instalado, um botão leva ele para a tela inicial.',
    semData: 'O número abaixo é um exemplo. A conta de vocês começa quando a data estiver confirmada.',
    /** Só para quem escolheu horas ou minutos: o widget não se atualiza a cada minuto. */
    soNoApp: 'Horas e minutos ficam só no app. Aqui, os dias.',
  },
};
