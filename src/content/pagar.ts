import { config } from '../core/config';

const { partesDias, presenteDias } = config.assinatura.formas;
const desistir = config.assinatura.diasGratis;

/**
 * As formas de pagar. O total do casal vem sempre primeiro e maior; quanto dá para cada um é só um apoio.
 * Nada aqui diz quem falta pagar, quem parou ou quem recusou, nem convida a cobrar o par.
 */
export const PAGAR = {
  total: (preco: string) => `${preco} para\u00a0os\u00a0dois`,
  cada: (parte: string) => `Dá ${parte} para cada um, se vocês dividirem.`,
  pergunta: 'Como vocês querem pagar?',
  sobre: (plano: string, total: string) => `Plano ${plano}, ${total} para os dois. O que vem no plano é igual nas três formas.`,
  tudo: {
    nome: 'Um paga tudo',
    mes: (total: string) => `Você paga ${total}, e os dois usam. Renova todo mês, até você cancelar nos ajustes da loja.`,
    ano: (total: string) => `Você paga ${total}, de uma vez, e os dois usam. Não renova sozinho.`,
    botao: (total: string) => `Assinar por ${total}`,
  },
  parte: {
    nome: 'Cada um paga a sua parte',
    como: (parte: string) => `São duas cobranças, uma para cada um, de ${parte}. O plano só abre quando as duas estiverem pagas. Se isso não acontecer em ${partesDias} dias, o valor volta.`,
    mes: 'Renova todo mês nas duas contas. Se uma das partes parar, o plano vai até o fim do mês já pago, para os dois, e o app cancela a outra cobrança e avisa.',
    ano: 'Vale por um ano e não renova sozinho.',
    sozinho: 'Esta forma abre quando vocês dois estiverem conectados.',
    botao: (parte: string) => `Pagar a minha parte, ${parte}`,
  },
  presente: {
    nome: 'Assinatura de presente',
    dar: 'Dar uma assinatura de presente',
    como: (valor: string, tempo: string) => `Você paga ${valor} uma vez, por ${tempo} para os dois. Não renova sozinha.`,
    par: `Seu par escolhe se aceita. Quem recebe não paga nada nem informa cartão. Se o presente não for ativado em ${presenteDias} dias, devolvemos o valor.`,
    comeca: 'O tempo começa depois do aceite e do fim dos dias grátis.',
    depois: (data: string) => `Vocês já têm um plano até ${data}. O presente começa depois dele.`,
    botao: (valor: string) => `Dar de presente, ${valor}`,
    tempo: { mes: 'um mês', ano: 'um ano' },
  },
  previa: 'Na prévia, o pagamento é simulado e nada é cobrado.',
  desistir: `Desistiu em até ${desistir} dias? Devolvemos tudo. No presente, os ${desistir} dias contam da compra ou do aceite, o que vier por último.`,
} as const;

/** O que cada um vê do plano dividido. O texto é o mesmo para os dois; só muda o que a própria pessoa já pagou. */
export const DIVIDIDO = {
  espera: 'O plano dividido ainda não abriu',
  ate: (data: string) => `Ele abre quando as duas partes estiverem pagas. Se isso não acontecer até ${data}, o valor volta.`,
  minhaPaga: 'A sua parte está paga.',
  pagar: (parte: string) => `Pagar a minha parte, ${parte}`,
  desistir: 'Desistir e receber de volta',
  voltou: 'O plano dividido não abriu',
  devolvido: 'Devolvemos o que foi pago.',
  acaba: (data: string) => `O plano de vocês vai até ${data}`,
  semCobranca: 'Depois dessa data, ninguém é cobrado. Vocês podem escolher outro plano quando quiserem.',
  valendo: 'Pago em duas partes. Renova todo mês, até uma das partes parar.',
  parar: 'Parar a minha parte',
  confirmar: (data: string) => `O plano vai até ${data} para os dois, e a outra cobrança também para. Seu par é avisado da data.`,
  sim: 'Parar mesmo assim',
  nao: 'Continuar com o plano',
} as const;

export const PRESENTE = {
  chegou: 'Você recebeu uma assinatura de presente',
  oQue: (plano: string, tempo: string) => `Plano ${plano} por ${tempo}, para vocês dois. Você não paga nada nem informa cartão, e nada renova sozinho.`,
  livre: (data: string) => `Você decide, com calma, até ${data}. Aceitar não muda nenhuma permissão sua.`,
  aceitar: 'Aceitar o presente',
  recusar: 'Não quero',
  enviado: 'Seu presente foi enviado',
  espera: (data: string) => `Seu par pode aceitar até ${data}. Se o presente não for ativado, devolvemos o valor.`,
  convidar: 'Convidar seu par',
  naoAtivado: 'O presente não foi ativado. Devolvemos o valor.',
  vai: (plano: string, tempo: string) => `Vocês têm o plano ${plano} de presente, por ${tempo}`,
  comeca: (data: string) => `Começa em ${data}, depois do que vocês já têm.`,
  semData: 'Começa depois dos dias grátis, que contam do primeiro retrato do casal.',
  valendo: (data: string) => `Foi um presente. Vai até ${data} e não renova sozinho.`,
  acaba: (data: string) => `A assinatura de presente vai até ${data}`,
  semCobranca: 'Depois dessa data, nada é cobrado.',
  /** Frase fixa que vai no convite quando já existe um presente. */
  noConvite: 'Com o convite vai uma assinatura de presente. Você escolhe se aceita e não paga nada.',
  chamada: 'Convidar com uma assinatura de presente',
} as const;
