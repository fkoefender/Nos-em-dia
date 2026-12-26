import { config } from '../core/config';
import { TEMAS } from './grupos';

const { temas } = config.gratis;
const cada = temas / 2;
const TOTAL = Math.max(...config.assinatura.planos.map((p) => p.temas));
const doMeio = config.assinatura.planos.find((p) => p.temas > config.gratis.livres.length && p.temas < TOTAL)!;
const aMais = doMeio.temas - config.gratis.livres.length;
/** Onde um tema fechado abre: com qualquer plano ou só em alguns. */
const onde = (nomes: string[]) => (nomes.length === config.assinatura.planos.length ? 'com um plano' : `no ${nomes.join(' ou no ')}`);
const naoTroca = 'Depois que os dois escolherem, não dá para trocar.';
const quantos = (n: number) => `${n} ${n === 1 ? 'tema' : 'temas'}`;

/** O grátis e o plano que abre só parte dos temas: o resto é à escolha dos dois. `plano`: o nome dele, quando não é o grátis. Os temas fechados nunca falam das respostas, do par, de pressa nem de segurança. */
export const ESCOLHER = {
  nome: 'Escolher temas',
  titulo: (n: number, mais: boolean) => `Escolha ${mais ? 'mais ' : ''}${quantos(n)}`,
  como: (plano?: string) => (plano ? `No ${plano}, vocês têm ${config.gratis.livres.length} temas abertos e escolhem mais ${aMais}. Você escolhe ${aMais / 2}, seu par escolhe ${aMais / 2}, e os dois respondem aos mesmos. ${naoTroca}` : `Grátis, sem cartão: ${temas} dos ${TOTAL} temas. Você escolhe ${cada}, seu par escolhe ${cada}, e os dois respondem aos mesmos ${temas}. ${naoTroca}`),
  aparece: 'Os temas escolhidos aparecem para os dois quando os dois terminarem de escolher.',
  sozinho: `Sem o par, você já pode responder aos seus ${cada}. Ele escolhe os dele ao entrar.`,
  comPar: `Você já pode responder aos seus ${cada}, sem esperar seu par.`,
  trocar: 'Até lá, dá para trocar um tema que você ainda não começou.',
  igual: (nomes: string, plano?: string) => `Vocês dois escolheram ${nomes}. Comecem por aí e completem os ${plano ? aMais : temas} com outro tema.`,
  marcados: (n: number, de: number) => `${n} de ${de} marcados`,
  botao: (n: number) => (n === 1 ? 'Escolher este tema' : `Escolher estes ${n}`),
  fechados: 'Abrem com um plano',
  fechadosEm: (nomes: string[]) => `Abrem ${onde(nomes)}`,
  mudar: 'Trocar minha escolha',
  chamada: (n: number) => `Escolher ${quantos(n)}`,
  este: 'Escolher este tema',
  livre: 'Livre para escolher',
  doPar: (n: number) => `Falta seu par escolher ${n}`,
  doParComo: (n: number) => `Este tema é um dos livres. Falta seu par escolher ${n}. Se for este, ele abre para os dois.`,
  /** No Início, embaixo de "Os 15 temas". */
  noInicio: (n: number, total: number) => (n ? `No grátis, vocês fazem ${total}. Você ainda escolhe ${n}.` : `No grátis, vocês fazem ${total}. Os outros abrem com um plano.`),
  noPlano: (n: number, total: number, plano: string, nomes: string[], doPar = 0) => `No ${plano}, vocês têm ${total}. ${n ? `Você ainda escolhe ${n}.` : doPar ? `Falta seu par escolher ${doPar}.` : `Os outros abrem ${onde(nomes)}.`}`,
  emUmaLinha: (total: number, gratis: boolean) => `${gratis ? 'No grátis, são' : 'São'} ${total} temas, um por vez.`,
  retrato: (n: number, gratis: boolean) => `${gratis ? 'No grátis' : 'No plano de vocês'}, este retrato olha ${n} dos 15 temas, e não a relação inteira.`,
};
export const FECHADO = {
  curto: 'Abre com um plano',
  abre: (nomes: string[]) => `Abre ${onde(nomes)}`,
  soVer: 'Só para ver',
  intimidade: 'Este tema também precisa do aceite dos dois.',
  texto: 'Este tema abre com qualquer plano.',
  /** Um dos que não vêm no menor plano. `meio`: o casal ainda pode subir para o plano em que escolhe. */
  textoMaior: (meio: boolean) => (meio ? `No ${doMeio.nome}, vocês escolhem ${aMais} temas a mais, e este pode ser um deles. ` : `Vocês já escolheram os temas a mais do ${doMeio.nome}. `) + `No Completo, abrem os ${TOTAL}.`,
  ver: (nomes: string[]) => `O que vocês já têm neste tema continua aqui. Para responder de novo, ele abre ${onde(nomes)}.`,
  preco: (valor: string) => `A partir de ${valor} para os dois.`,
  botao: 'Ver os planos',
};
export const COMECO = {
  oferta: (dias: number) => `Grátis, sem cartão: ${temas} dos 15 temas, à escolha de vocês, e o retrato do casal quando quiserem nos ${dias} primeiros dias. Depois, vocês decidem se querem assinar.`,
};

const emLista = (l: string[]) => `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`;
/** Embaixo da grade dos planos: quem vai pagar vê quais temas leva, e não só quantos. */
export const QUAIS_TEMAS = [
  `Grátis: ${config.gratis.temas}, à escolha de vocês entre os ${config.gratis.livres.length} do Essencial.`,
  ...config.assinatura.planos.map((p) => {
    const { length } = config.gratis.livres;
    if (p.temas >= TOTAL) return `${p.nome}: os ${TOTAL}.`;
    return p.temas > length ? `${p.nome}: esses ${length} e mais ${p.temas - length}, à escolha de vocês.` : `${p.nome}: ${emLista(TEMAS.filter((g) => config.gratis.livres.includes(g.id)).map((g) => g.nome))}.`;
  }),
  `${TEMAS.filter((g) => g.opcional).map((g) => g.nome).join(' e ')} só abre com o aceite dos dois.`,
];
