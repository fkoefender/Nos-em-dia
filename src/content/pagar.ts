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
    comeca: 'O que vem no plano abre assim que seu par aceitar. O tempo pago só começa a contar depois dos dias grátis.',
    depois: (data: string) => `Vocês já têm um plano até ${data}. O presente começa depois dele.`,
    botao: (valor: string) => `Dar de presente, ${valor}`,
    tempo: { mes: 'um mês', ano: 'um ano' },
  },
  previa: 'Na prévia, o pagamento é simulado e nada é cobrado.',
  desistir: `Desistiu em até ${desistir} dias? Devolvemos tudo. No presente, os ${desistir} dias contam da compra ou do aceite, o que vier por último.`,
} as const;

/**
 * Troca de plano, a pedido (25/12/2026): subir em até 7 dias só completa o valor; descer não devolve nada e espera o fim do que já foi pago.
 * O direito de desistir da compra inteira em 7 dias fica sempre ao lado, para ninguém confundir os dois.
 * Com a loja, os valores da tela são os dela.
 */
export const TROCA = {
  botao: 'Trocar de plano',
  fechar: 'Não trocar agora',
  escolha: 'Escolha o novo plano na lista abaixo. Nada muda antes de você confirmar.',
  este: 'É o plano de vocês hoje.',
  completa: (de: string, para: string, paga: string) => `Você já tem o ${de}. Para ir ao ${para}, complete ${paga} agora.`,
  proporcional: (de: string, para: string, paga: string) => `Você já tem o ${de}. Para ir ao ${para}, pague ${paga} agora: é a diferença só dos dias que faltam.`,
  renova: (para: string, preco: string, data: string) => `O ${para} começa na hora e renova por ${preco} em ${data}.`,
  vale: (para: string, data: string) => `O ${para} começa na hora, vale até ${data} e não renova sozinho.`,
  depois: (de: string, para: string, preco: string, data: string) => `O ${de} continua até ${data}, porque já está pago. Depois começa o ${para}, por ${preco}. Descer de plano não gera devolução.`,
  espera: (data: string) => `No plano anual, não dá para descer no meio. Quando ele terminar, em ${data}, vocês escolhem outro.`,
  desistir: `Você ainda está nos primeiros ${desistir} dias: pode desistir da compra, receber tudo de volta e assinar o plano menor.`,
  subir: (paga: string) => `Trocar e pagar ${paga}`,
  descer: (data: string) => `Trocar em ${data}`,
  marcada: (para: string, data: string) => `Em ${data}, o plano de vocês passa a ser o ${para}.`,
  manter: (de: string) => `Ficar no ${de}`,
  feita: (para: string) => `Pronto. Vocês já têm o plano ${para}.`,
  soQuemAssinou: 'Quem assinou pode trocar de plano no próprio celular.',
  dividido: 'Para trocar um plano dividido, esperem ele terminar e escolham outro. No mensal, uma das partes pode parar antes.',
  regra: `Troca de plano: em até ${config.assinatura.trocaDias} dias da assinatura, quem sobe só completa o valor. Quem desce fica no plano atual até o fim do tempo já pago, sem devolução da diferença.`,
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
  valendo: (data: string | null) => (data ? `Foi um presente. Vai até ${data} e não renova sozinho.` : 'Foi um presente e não renova sozinho. O tempo dele só começa a contar depois dos dias grátis, que contam do primeiro tema que os dois terminarem.'),
  /** No Início, assim que o presente é aceito. */
  abriu: (plano: string) => `O plano ${plano} já está aberto para vocês dois`,
  acaba: (data: string) => `A assinatura de presente vai até ${data}`,
  semCobranca: 'Depois dessa data, nada é cobrado.',
  /** Frase fixa que vai no convite quando já existe um presente. */
  noConvite: 'Com o convite vai uma assinatura de presente. Você escolhe se aceita e não paga nada.',
  chamada: 'Convidar com uma assinatura de presente',
} as const;
