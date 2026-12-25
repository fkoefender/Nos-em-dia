import { config } from '../core/config';
import { NOME_IA } from './textos';

const { temas } = config.gratis;
const cada = temas / 2;
const quantos = (n: number) => `${n} ${n === 1 ? 'tema' : 'temas'}`;

/** O grátis: poucos temas, à escolha dos dois. Os temas fechados nunca falam das respostas, do par, de pressa nem de segurança. */
export const ESCOLHER = {
  nome: 'Escolher temas',
  titulo: (n: number, mais: boolean) => `Escolha ${mais ? 'mais ' : ''}${quantos(n)}`,
  como: `Grátis, sem cartão: ${temas} dos 15 temas. Você escolhe ${cada}, seu par escolhe ${cada}, e os dois respondem aos mesmos ${temas}.`,
  aparece: 'Os temas escolhidos aparecem para os dois quando os dois terminarem de escolher.',
  sozinho: `Sem o par, você já pode responder aos seus ${cada}. Ele escolhe os dele ao entrar.`,
  trocar: 'Até lá, dá para trocar um tema que você ainda não começou.',
  igual: (nomes: string) => `Vocês dois escolheram ${nomes}. Comecem por aí e completem os ${temas} com outro tema.`,
  marcados: (n: number, de: number) => `${n} de ${de} marcados`,
  botao: (n: number) => (n === 1 ? 'Escolher este tema' : `Escolher estes ${n}`),
  fechados: 'Abrem com um plano',
  mudar: 'Trocar minha escolha',
  chamada: (n: number) => `Escolher ${quantos(n)}`,
  este: 'Escolher este tema',
  livre: 'Livre para escolher',
  doPar: (n: number) => `Falta seu par escolher ${n}`,
  doParComo: (n: number) => `Este tema é um dos livres. Falta seu par escolher ${n}. Se for este, ele abre para os dois.`,
  /** No Início, embaixo de "Os 15 temas". */
  noInicio: (n: number, total: number) => (n ? `No grátis, vocês fazem ${total}. Você ainda escolhe ${n}.` : `No grátis, vocês fazem ${total}. Os outros abrem com um plano.`),
  emUmaLinha: `No grátis, são ${temas} temas, um por vez.`,
  retrato: (n: number) => `No grátis, este retrato olha ${n} dos 15 temas, e não a relação inteira.`,
};
export const FECHADO = {
  curto: 'Abre com um plano',
  soVer: 'Só para ver',
  intimidade: 'Abre com um plano e com o aceite dos dois.',
  texto: 'Este tema abre com um plano.',
  ver: 'O que vocês já têm neste tema continua aqui. Para responder de novo, ele abre com um plano.',
  preco: (valor: string) => `A partir de ${valor} para os dois.`,
  botao: 'Ver os planos',
};
export const COMECO = {
  oferta: (dias: number) => `Grátis, sem cartão: ${temas} dos 15 temas, à escolha de vocês, e ${dias} dias de conversas com ${NOME_IA}, a IA do app. Depois, vocês decidem se querem assinar.`,
};
