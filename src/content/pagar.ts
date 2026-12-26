import { config } from '../core/config';

const { partesDias, presenteDias } = config.assinatura.formas;
const desistir = config.assinatura.diasGratis;
/** O valor não se parte no fim da linha. */
const junto = (preco: string) => preco.replace(' ', '\u00a0');

/**
 * As formas de pagar. O total do casal vem sempre primeiro e maior; quanto dá para cada um é só um apoio.
 * No plano dividido, a tela e o convite dizem que uma parte está paga e quanto falta (decisão do produto, 25/12/2026). Nada aqui diz quem parou ou quem recusou.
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
    regras: 'Se o casal desfizer a conexão, o plano é cancelado, e cada um recebe de volta os dias que não usou. O plano dividido só pode ser trocado depois que terminar.',
    ano: 'Vale por um ano e não renova sozinho.',
    antesDoPar: (parte: string, dias: number) => `Você paga ${parte} hoje. O convite diz ao seu par que a sua parte está paga e quanto falta. Se a outra parte não for paga em ${dias} dias, o valor volta.`,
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
  /** Pagar nos dias grátis: o plano começa quando eles terminam, e isso é dito antes do botão. */
  noGratis: {
    comeca: (plano: string, paga: string, data: string) => `Você paga ${paga} hoje. O plano ${plano} começa em ${data}, quando os dias grátis terminarem. Até lá, tudo segue como no grátis.`,
    renova: (data: string) => `A próxima cobrança é em ${data}.`,
    vai: (data: string) => `Vai até ${data} e não renova sozinho.`,
    semData: (paga: string) => `Você paga ${paga} hoje. O plano começa quando os dias grátis terminarem. Eles contam do primeiro tema que vocês dois terminarem.`,
    semPar: (paga: string) => `Você paga ${paga} hoje. O plano só começa depois que seu par entrar e vocês usarem os dias grátis.`,
    desistir: (data: string) => `Você pode desistir até ${data} e receber tudo de volta.`,
    desistirAntes: 'Você pode desistir até o plano começar e receber tudo de volta.',
    pago: (plano: string, data: string | null) => (data ? `Plano ${plano} pago. Começa em ${data}.` : `Plano ${plano} pago. Começa quando os dias grátis terminarem.`),
    comecou: (plano: string) => `O plano ${plano} começou hoje`,
    ateLa: 'Até lá, tudo segue como no grátis.',
  },
  /** Mais um ano do mesmo plano, a partir do aviso do fim do anual. */
  renovar: {
    titulo: (plano: string) => `Mais um ano do ${plano}`,
    quando: (de: string, ate: string) => `O novo ano começa em ${de}, sem perder nenhum dia do atual, e vai até ${ate}.`,
    quer: (plano: string) => `Quer mais um ano do ${plano}?`,
    falta: (plano: string) => `Falta o pagamento de mais um ano do ${plano}.`,
    /** A conta do preço, linha por linha: de onde sai cada desconto. */
    conta: {
      mensal: '12 meses no mensal',
      ano: (menos: number) => `No anual, ${menos}% menos`,
      antes: (data: string) => `Renovando antes de ${data}, mais ${config.assinatura.descontoRenovar}% de desconto`,
      economia: (valor: string) => `Vocês economizam ${junto(valor)} em comparação com o mensal`,
      porMes: (valor: string) => `Dá ${junto(valor)} por mês, pago de uma vez.`,
      ouvir: (nome: string, valor: string, riscado: boolean) => `${nome}: ${riscado ? 'de ' : 'por '}${valor}`,
    },
    semResposta: 'Sem resposta, o plano termina e nada é cobrado.',
    semPagar: 'Sem o pagamento, o plano termina e nada é cobrado.',
    botao: (paga: string) => `Pagar ${paga}`,
    seguir: 'Ir para o pagamento',
    outro: 'Quero outro plano',
    /** Quem renova paga antes de o novo ano começar: o prazo conta do começo dele. */
    desistir: `Você pode desistir até ${desistir} dias depois que o novo ano começar e receber de volta o que pagou por ele.`,
    pronto: (ate: string) => `Pronto. Vocês têm o plano até ${ate}.`,
  },
  umaVez: 'Os dias grátis valem uma vez por casal. Se vocês desfizerem o vínculo e se conectarem de novo, a contagem continua da primeira data, e o tempo separados também conta. Com outra pessoa, os dias são novos.',
  regras: 'Cancelar, trocar e receber de volta',
  desistirCurto: `Você pode desistir em até ${desistir} dias e receber tudo de volta.`,
  previa: 'Na prévia, o pagamento é simulado e nada é cobrado.',
  desistir: `Desistiu em até ${desistir} dias? Devolvemos tudo. No presente, os ${desistir} dias contam da compra ou do aceite, o que vier por último.`,
} as const;

/** O que acontece com os temas de quem desce de plano. */
const soVer = 'Os temas que o novo plano não abre, e que vocês já responderam, ficam só para ver.';

/**
 * Troca de plano, a pedido (25/12/2026): subir vale na hora e cobra a diferença dos dias que faltam; descer não devolve nada e espera o fim do que já foi pago.
 * O direito de desistir da compra inteira em 7 dias fica sempre ao lado, para ninguém confundir os dois.
 * Com a loja, os valores da tela são os dela.
 */
export const TROCA = {
  botao: 'Trocar de plano',
  fechar: 'Não trocar agora',
  escolha: 'Escolha o novo plano na lista abaixo. Nada muda antes de você confirmar.',
  este: 'É o plano de vocês hoje.',
  proporcional: (de: string, para: string, paga: string) => `Você já tem o ${de}. Para ir ao ${para}, pague ${paga} agora: é a diferença só dos dias que faltam.`,
  /** No anual, a loja não cobra só a diferença: cobra o preço inteiro, e o que sobrou vira tempo. */
  inteiro: (de: string, para: string, paga: string) => `Você já tem o ${de}. Para ir ao ${para}, a loja cobra ${paga} agora. O que sobrou do ${de} vira dias a mais.`,
  renova: (para: string, preco: string, data: string) => `O ${para} começa na hora e renova por ${preco} em ${data}.`,
  vale: (para: string, data: string) => `O ${para} começa na hora, vale até ${data} e não renova sozinho.`,
  depois: (de: string, para: string, preco: string, data: string) => `O ${de} continua até ${data}, porque já está pago. Depois começa o ${para}, por ${preco}. Descer de plano não gera devolução. ${soVer}`,
  espera: (data: string) => `No plano anual, não dá para descer no meio. Quando ele terminar, em ${data}, vocês escolhem outro. ${soVer}`,
  desistir: { proporcional: `Você pode desistir da troca em até ${desistir} dias e receber a diferença de volta.`, inteiro: `Você pode desistir da troca em até ${desistir} dias e receber de volta o que pagou nela.` },
  subir: (paga: string) => `Trocar e pagar ${paga}`,
  descer: (data: string) => `Trocar em ${data}`,
  marcada: (para: string, data: string) => `Em ${data}, o plano de vocês passa a ser o ${para}.`,
  manter: (de: string) => `Ficar no ${de}`,
  feita: (para: string) => `Pronto. Vocês já têm o plano ${para}.`,
  soQuemAssinou: 'Quem assinou pode trocar de plano no próprio celular.',
  dividido: 'Para trocar um plano dividido, esperem ele terminar e escolham outro. No mensal, uma das partes pode parar antes.',
  regra: 'Troca de plano: quem sobe usa o plano maior na hora. No mensal, paga só a diferença dos dias que faltam. No anual, a loja cobra o preço inteiro, e o que sobrou vira dias a mais. Quem desce fica no plano atual até o fim do tempo já pago, sem devolução da diferença.',
} as const;

/** O que cada um vê do plano dividido. O texto é o mesmo para os dois; só muda o que a própria pessoa já pagou. */
export const DIVIDIDO = {
  espera: (parte: string) => `Se quiser dividir o plano, a sua parte é ${parte}`,
  esperaPar: (nome: string, parte: string) => `Falta a parte de ${nome}: ${parte}`,
  outraPaga: (nome: string) => `A parte de ${nome} já está paga. Você escolhe se quer dividir.`,
  noConvite: 'O convite já diz que a sua parte está paga e quanto falta.',
  abriu: (plano: string) => `O plano ${plano} está aberto para vocês dois`,
  abriuComo: 'As duas partes estão pagas.',
  /** Vai na mensagem do convite, junto com o link. Diz onde se paga, para ninguém confundir com golpe. */
  mensagem: (ciclo: 'mes' | 'ano', plano: string, parte: string, total: string, data: string) => `Já paguei a minha parte do plano ${plano}, ${parte}. ${ciclo === 'mes' ? `O total é ${total} por mês para nós dois e renova todo mês. Se você quiser dividir, a sua parte é ${parte} por mês.` : `O total é ${total} por um ano para nós dois e não renova sozinho. Se você quiser dividir, a sua parte é ${parte}.`} Você não precisa pagar para entrar: começamos grátis. O pagamento é só dentro do app, pela Google Play: nunca por Pix, por link ou por mensagem. Se você não quiser, tudo bem: o que eu paguei volta para mim depois de ${data}.`,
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
  sim: 'Parar a minha parte',
  nao: 'Continuar com o plano',
} as const;

export const PRESENTE = {
  chegou: (nome: string) => `${nome} deu a vocês uma assinatura de presente`,
  oQue: (plano: string, tempo: string) => `Plano ${plano} por ${tempo}, para vocês dois. Você não paga nada nem informa cartão, e nada renova sozinho.`,
  livre: (data: string) => `Você decide, com calma, até ${data}. Aceitar não muda nenhuma permissão sua.`,
  aceitar: 'Aceitar o presente',
  recusar: 'Não quero',
  certeza: 'Tem certeza de que não quer o presente?',
  jaPagou: (nome: string) => `${nome} já pagou por ele. Se você recusar, o valor volta para ${nome}.`,
  simRecusar: 'Recusar o presente',
  voltar: 'Voltar',
  /** O app nunca adivinha quem é o par: é quem entra pelo convite e recebe o sim de quem convidou. */
  comConectado: (nome: string) => `Seu presente está com ${nome}`,
  esperaConectado: (nome: string, data: string) => `${nome} pode aceitar até ${data}. Se o presente não for ativado, devolvemos o valor.`,
  semPar: 'Presente pago. Falta convidar seu par',
  semParConvidou: 'Presente pago. Falta seu par entrar',
  semParConfirmar: (nome: string) => `${nome} entrou. Falta você confirmar`,
  semParConexao: (nome: string) => `Presente pago. Falta terminar a conexão com ${nome}`,
  esperaSemPar: (data: string) => `Se o presente não for ativado até ${data}, devolvemos o valor.`,
  verConvite: 'Ver o convite',
  confirmar: 'Ver quem entrou',
  conexao: 'Ver a conexão',
  cancelar: 'Desistir e receber de volta',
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

/** Para quem vai o presente ou a outra parte, dito antes de pagar e enquanto se espera. */
export const PARA_QUEM = {
  /** Na primeira vez, o par ainda não está no app: o que foi pago vai junto com o convite. */
  mandar: { presente: 'Agora mande o presente', parte: 'Agora convide para dividir' },
  mandarComo: 'Escolha a conversa do seu par e cole o convite. Quem entrar por ele aparece aqui, e você confirma se é a pessoa certa.',
  copiar: { presente: 'Copiar o convite com o presente', parte: 'Copiar o convite' },
  foi: { presente: 'O presente vai com o convite', parte: 'O convite diz quanto falta' },
  caminho: {
    presente: ['Presente pago', 'Você copiou o convite', 'Seu par entra por ele', 'Você confirma que é seu par', 'Seu par escolhe se aceita'],
    parte: ['Sua parte está paga', 'Você copiou o convite', 'Seu par entra por ele', 'Você confirma que é seu par', 'Seu par escolhe se quer dividir'],
  },
  seFor: {
    presente: (nome: string) => `Se for, o presente chega a ${nome}. Se não for, ele continua com você, para mandar à pessoa certa.`,
    parte: (nome: string) => `Se for, ${nome} pode pagar a outra parte. Se não for, a sua parte continua guardada para a pessoa certa.`,
  },
  titulo: { presente: 'Para quem vai o presente', parte: 'Quem paga a outra parte' },
  voce: 'Você',
  falta: 'Seu par',
  conectado: (nome: string) => `Você e ${nome} já estão conectados no app. Só ${nome} recebe.`,
  conectadoParte: (nome: string) => `Você e ${nome} já estão conectados no app. Só ${nome} pode pagar a outra parte.`,
  passos: {
    presente: [
      ['Você manda o convite', 'O link vai pela conversa que você escolher, só para o seu par.'],
      ['Seu par entra por ele', 'Cada convite serve para uma pessoa.'],
      ['Você confirma quem entrou', 'O app mostra o apelido e pergunta: “É seu par?”'],
      ['Só então o presente chega', 'Seu par escolhe se aceita.'],
    ],
    parte: [
      ['Você manda o convite', 'O link vai pela conversa que você escolher, só para o seu par.'],
      ['Seu par entra por ele', 'Cada convite serve para uma pessoa.'],
      ['Você confirma quem entrou', 'O app mostra o apelido e pergunta: “É seu par?”'],
      ['Só então a outra parte aparece', 'Seu par escolhe se quer dividir.'],
    ],
  },
} as const;

/** O cartão de quem convida. É opcional: sem plano, os dois começam no grátis. Quem chega pelo convite não vê. */
export const PLANO_NO_CONVITE = {
  titulo: 'Convide com um plano para os dois',
  texto: 'Um plano só vale para vocês dois. É opcional: sem ele, vocês começam grátis.',
  presente: ['Dar de presente', 'Você paga, e seu par só aceita.'],
  dividir: ['Dividir com meu par', 'Você paga a sua parte, e o convite mostra quanto falta.'],
} as const;

/** O plano terminou. É o mesmo aviso para os dois. */
export const FIM = {
  /** O resultado ficou fora do ar por mais de 7 dias, por qualquer motivo, que nunca é dito. */
  somamos: (dias: number) => `Somamos ${dias} dias ao plano de vocês`,
  somamosComo: 'É o tempo em que o resultado do casal não apareceu.',
  vai: (plano: string, data: string) => `O plano ${plano} de vocês vai até ${data}`,
  como: 'Ele não renova sozinho, e nada é cobrado depois.',
  acabou: (plano: string, data: string) => `O plano ${plano} terminou em ${data}`,
  fica: 'Tudo o que vocês salvaram continua aqui. No grátis, alguns temas ficam só para ver.',
  /** Os primeiros dias acabaram, e ninguém assinou. */
  gratis: (dias: number, data: string) => `Os ${dias} dias grátis terminaram em ${data}`,
  gratisFica: `Os ${config.gratis.temas} temas de vocês, os combinados e a história continuam grátis. Para tirar de novo o retrato do casal, vocês escolhem um plano. Nada é cobrado sem isso.`,
} as const;
