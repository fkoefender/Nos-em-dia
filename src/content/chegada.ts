import { config } from '../core/config';

/** Quem chegou pelo convite. Diz o que vem antes da primeira pergunta e não apressa: o par não é usado como motivo. */
export const CHEGADA = {
  titulo: (par: string) => (par ? `Você entrou pelo convite de ${par}` : 'Você entrou pelo convite'),
  texto: 'Este é o caminho até os temas de vocês. Dá para parar e voltar depois.',
  passos: [
    ['Permissões e seu apelido', 'Só a primeira permissão é necessária.'],
    ['O que o app tem', 'Você marca o que quer usar.'],
    [`Seus ${config.gratis.temas / 2} temas`, `No grátis, cada um escolhe ${config.gratis.temas / 2}, e os dois respondem aos mesmos ${config.gratis.temas}.`],
  ],
  botao: 'Continuar',
} as const;

/** Quem espera. Mostra em que passo a conexão está, sem dizer nada que o par fez sozinho além de entrar, e sem pedir para cobrar. */
export const ESPERANDO = {
  titulo: 'Link copiado',
  textoCopiado: 'Cole na conversa com seu par. Quando a conexão acontecer, ela aparece aqui.',
  titulo2: (par: string) => `Falta pouco para o retrato de você e ${par}`,
  textoConectado: 'A sua parte da conexão está pronta. O retrato do casal abre quando os dois permitirem os níveis.',
  passos: ['Você copiou o link', 'Seu par toca em Conectar', 'Você confirma que é seu par', 'Os dois permitem os níveis do casal'],
  /** Quem entrou pelo convite não copiou link nenhum. */
  passosDeQuemEntrou: ['Você recebeu o convite', 'Você tocou em Conectar', 'Seu par confirmou que é você', 'Os dois permitem os níveis do casal'],
  enquanto: 'Enquanto isso, o app já é seu',
  responder: 'Responder ao meu próximo tema',
  escolher: 'Escolher meus temas',
  inicio: 'Ir para o Início',
  deNovo: 'O link não chegou?',
  mudar: 'Mudar meu apelido ou a mensagem',
} as const;

/** Recusar uma conexão ou um convite. Pergunta uma vez, diz se há algo pago e para onde o valor vai, sem pedir motivo e sem insistir. */
export const RECUSA = {
  /** Quem convidou não reconhece quem entrou. */
  certeza: (nome: string) => `Tem certeza de que ${nome} não é seu par?`,
  muda: (nome: string) => `A conexão não acontece, e este convite deixa de valer. ${nome} fica sabendo só que a conexão não foi feita.`,
  dele: (nome: string) => `${nome} já pagou por um plano para os dois. Se não for seu par, o plano continua com ${nome}.`,
  sim: 'Não é meu par',
  voltar: 'Voltar',
  feita: (nome: string) => `A conexão com ${nome} não foi feita`,
  feitaComo: 'Nada do casal apareceu para essa pessoa. Para chamar a pessoa certa, crie outro convite.',
  continua: { presente: 'O presente continua com você.', parte: 'A sua parte do plano continua guardada.' },
  outro: 'Criar outro convite',
  /** Quem foi recusado. Não diz o motivo. */
  saida: 'A conexão não foi feita',
  saidaComo: 'Quem convidou não confirmou a conexão. Suas respostas não apareceram para ninguém, e tudo o que é só seu continua aqui.',
  saidaEngano: 'Se foi engano, peça outro convite.',
  soParaMim: 'Continuar só para mim',
  tenhoOutro: 'Tenho outro convite',
  /** Quem recebeu o convite. */
  botao: 'Recusar o convite',
  pergunta: 'Tem certeza de que quer recusar?',
  recusar: 'Você pode usar o app só para você. Se mudar de ideia, abra o mesmo convite enquanto ele valer.',
  semAviso: 'O app não avisa quem convidou.',
  pago: {
    presente: (nome: string) => `${nome} já pagou por uma assinatura de presente para vocês dois. Se ela não for aceita, o valor volta para ${nome}.`,
    parte: (nome: string) => `${nome} já pagou a sua própria parte de um plano para vocês dois. Se a outra parte não for paga, o valor volta para ${nome}.`,
  },
  quem: 'Quem convidou você',
  recusado: 'Convite recusado',
  inicio: 'Ir para o Início',
} as const;
