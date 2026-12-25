import { config } from '../core/config';

/** Quem chegou pelo convite. Diz o que vem antes da primeira pergunta e não apressa: o par não é usado como motivo. */
export const CHEGADA = {
  titulo: (par: string) => (par ? `Você entrou pelo convite de ${par}` : 'Você entrou pelo convite'),
  texto: 'Antes da primeira pergunta, são estes passos. Dá para parar em qualquer um e voltar depois.',
  passos: [
    ['Permissões e seu apelido', 'Só a primeira permissão é necessária.'],
    ['Cinco perguntas só suas', 'Seu par não vê as respostas.'],
    ['O que o app tem', 'Você marca o que quer usar.'],
    [`Seus ${config.gratis.temas / 2} temas`, `No grátis, cada um escolhe ${config.gratis.temas / 2}, e os dois respondem aos mesmos ${config.gratis.temas}.`],
  ],
  botao: 'Continuar',
} as const;

/** Quem espera. Mostra em que passo a conexão está, sem dizer nada que o par fez sozinho além de entrar, e sem pedir para cobrar. */
export const ESPERANDO = {
  titulo: 'Link copiado',
  textoCopiado: 'Agora é com seu par, no tempo dele ou dela. Quando ele ou ela tocar em Conectar, você vê aqui.',
  titulo2: (par: string) => `Falta pouco para o retrato de você e ${par}`,
  textoConectado: 'A sua parte da conexão está pronta. O retrato do casal abre quando os dois permitirem os níveis.',
  passos: ['Você copiou o link', 'Seu par toca em Conectar', 'Você confirma que é seu par', 'Os dois permitem os níveis do casal'],
  enquanto: 'Enquanto isso, o app já é seu',
  responder: 'Responder ao meu próximo tema',
  escolher: 'Escolher meus temas',
  escrever: 'Escrever só para mim',
  inicio: 'Ir para o Início',
  deNovo: 'O link não chegou?',
  mudar: 'Mudar meu apelido ou a mensagem',
} as const;
