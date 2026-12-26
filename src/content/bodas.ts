import type { DiaEMes } from '../core/casamento';
import type { Dia } from '../core/inicioJuntos';

export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dizer = (mes: number, dia: number) => `${dia === 1 ? '1º' : dia} de ${MESES[mes]}`;
export const porExtenso = (x: DiaEMes) => dizer(Number(x.slice(0, 2)) - 1, Number(x.slice(3)));
export const diaPorExtenso = (d: Dia) => porExtenso(d.slice(5) as DiaEMes);

/**
 * Um cartão por mês, com o nome que o povo dá às bodas e uma ideia leve para os dois.
 * O nono fica só com o número: o nome popular dele é "maternidade", e isso pode doer em alguém.
 * Nenhuma ideia pede para ceder, agradecer ou fazer as pazes.
 */
export const CARTOES_DO_ANO: { nome: string; ideia: string }[] = [
  { nome: 'Bodas de beijinho', ideia: 'Cada um conta qual foi a parte mais gostosa deste primeiro mês.' },
  { nome: 'Bodas de sorvete', ideia: 'Inventem um sabor de sorvete com o nome de vocês. O que vai nele?' },
  { nome: 'Bodas de algodão-doce', ideia: 'Cada um lembra uma coisa doce que o outro já fez, sem ser no dia da festa.' },
  { nome: 'Bodas de pipoca', ideia: 'Noite de pipoca: um escolhe o filme, o outro escolhe o lugar no sofá.' },
  { nome: 'Bodas de chocolate', ideia: 'Escondam um chocolate um para o outro achar pela casa.' },
  { nome: 'Bodas de plumas', ideia: 'Meio ano! Cada um conta um sonho leve para os próximos seis meses.' },
  { nome: 'Bodas de purpurina', ideia: 'Escolham a música que é a cara de vocês e dancem na cozinha.' },
  { nome: 'Bodas de pompom', ideia: 'Torcida a dois: cada um diz uma coisa que o outro faz muito bem.' },
  { nome: 'Nove meses', ideia: 'Mandem um para o outro a foto de vocês dois de que mais gostam.' },
  { nome: 'Bodas de pintinho', ideia: 'Façam um ninho na sala, com travesseiros, coberta e nenhum celular.' },
  { nome: 'Bodas de chiclete', ideia: 'Que música de vocês gruda na cabeça? Cantem juntos, até desafinar.' },
  { nome: 'Bodas de papel', ideia: 'Um ano! Escrevam um bilhete para lerem juntos no ano que vem.' },
];

const meses = (n: number) => (n === 12 ? '1 ano' : n === 1 ? '1 mês' : `${n} meses`);
export const BODAS = {
  nome: 'O primeiro ano de vocês',
  chamada: 'Vocês se casaram ou foram morar juntos há menos de um ano?',
  presente: 'A surpresa vale em qualquer plano, inclusive no Grátis.',
  sim: 'Sim, contar a data',
  nao: 'Não é o nosso caso',
  falta: 'Falta a sua data',
  faltaComo: (nome: string) => `${nome} já contou o dia da união de vocês. A surpresa vale em qualquer plano, inclusive no Grátis.`,
  contar: 'Contar a minha data',
  linha: 'Para quem se casou ou foi morar junto há menos de um ano.',
  pergunta: 'Em que dia vocês se uniram?',
  como: 'Vale o casamento ou o dia em que começaram a morar juntos. Não pedimos o ano. A surpresa abre assim que ambos preencherem a mesma data. Cada um responde uma vez só.',
  guardar: 'Guardar a minha data',
  certeza: (data: string) => `Você marcou ${data}`,
  certezaComo: 'É uma chance só, e depois não dá para mudar. Está certo?',
  certezaSim: 'Sim, guardar',
  certezaNao: 'Voltar',
  /** Quem respondeu nunca fica sabendo se o par recusou. */
  espera: 'Sua data está guardada. Quando os dois responderem, aparece aqui.',
  recusar: 'Prefiro não responder',
  /** Discreta: não diz do que se trata a quem estiver perto. */
  notificacao: 'Você tem uma pergunta para responder',
  previa: (nome: string) => `Na prévia, é assim que chega ao celular de ${nome}:`,
  previaAbrir: (nome: string) => `Tocar nela, como ${nome}`,
  marcou: (data: string) => `Você marcou ${data}.`,
  jaFoi: 'Vocês já abriram os 12 cartões do primeiro ano.',
  /** Igual para os dois, sem dizer quem errou nem o que o outro marcou. */
  naoBateu: 'As datas não foram iguais, então a surpresa não abriu.',
  /** O casal que já respondeu, ou que ficou sem as duas datas. Nunca diz por quê. */
  fim: 'Esta surpresa não está mais disponível.',
  bateu: 'As datas bateram!',
  bateuEm: (data: string) => `Vocês dois disseram ${data}.`,
  abertos: (n: number) => (n === 0 ? 'O primeiro cartão abre quando fizer 1 mês.' : n === 12 ? 'Os 12 cartões estão abertos.' : `${n} de 12 ${n === 1 ? 'cartão aberto' : 'cartões abertos'}`),
  proximo: (data: string) => `O próximo abre em ${data}.`,
  toque: 'Toque em um cartão aberto para ver a ideia.',
  cartao: (n: number, nome: string) => `${meses(n)}. ${nome}`,
  fechado: (n: number, data: string) => `Fechado. ${meses(n)}, abre em ${data}`,
  meses,
  ideia: 'Uma ideia para os dois',
  livre: 'É só uma ideia. Façam se der vontade.',
  regras: 'Os cartões valem em qualquer plano, até no Grátis. Quem já passou de alguns meses recebe esses cartões de uma vez. Quem se uniu no dia 29, 30 ou 31 recebe no último dia dos meses mais curtos.',
  antes: 'Enquanto as datas não forem iguais, seu par não vê a sua. Se a outra pessoa não responder em 30 dias, a data sai do app, e a surpresa não volta. Para apagar antes, vá em Você, Meus dados.',
  some: 'A data e os cartões saem do app 30 dias depois do último cartão, se um de vocês apagar a data em Você, Meus dados, ou se o vínculo acabar.',
  apagar: 'Apagar a data do primeiro ano',
  apagarAviso: 'Se você apagar a data do primeiro ano, a surpresa acaba para os dois e não volta. O app não diz quem apagou.',
  apagarMesmo: 'Apagar para os dois',
  novo: (n: number) => `${meses(n)} de vocês: abriu um cartão novo`,
  ver: 'Ver o cartão',
  jaRespondeu: 'Você já respondeu a esta pergunta. A data não está mais guardada.',
  guardada: (data: string) => `Dia da união: ${data}. O ano não é pedido.`,
};
