import { NOME_IA } from './textos';

/** "Gerar PDF dos seus dados", na aba Você. O nome e o lugar foram escolhidos por quem criou o app. */
export const DADOS = {
  nome: 'Gerar PDF dos seus dados',
  arquivo: 'meus-dados.pdf',
  curto: 'Um arquivo com o que você guardou',
  serve: 'Um arquivo para você guardar onde quiser, com o que é seu no app. É grátis, em qualquer plano.',
  entra: ['Suas respostas em cada tema, com a data', 'Seus sonhos, frases, lembretes e momentos escritos', 'Seu sol e nuvem', 'O que vocês dois já veem: níveis e combinados'],
  tituloEntra: 'O que entra',
  tituloFora: 'O que não entra',
  par: 'Nada que seu par respondeu ou escreveu para você entra no arquivo.',
  fora: `Respostas de segurança e de Carinho e intimidade não entram aqui, nem as conversas com ${NOME_IA} e as contestações. Você pode pedir a cópia completa em Ajuda.`,
  /** Em Meus dados, onde as conversas aparecem. */
  foraDaTela: 'Respostas de segurança e de Carinho e intimidade não aparecem aqui. Você pode pedir a cópia completa em Ajuda.',
  aviso: 'Depois de salvo, o arquivo sai da proteção do app. Quem abrir lê tudo. Se alguém mexe no seu celular ou nas suas contas, pense antes onde guardar.',
  gerar: 'Gerar PDF',
  pronto: 'O PDF está pronto.',
  falhou: 'Não deu para gerar o PDF agora. Tente de novo.',
  naoSalvou: 'O arquivo não foi salvo.',
  semSenha: 'Para gerar o PDF, desbloqueie o celular.',
  desbloquear: 'Gerar o PDF dos seus dados',
  titulo: 'Seus dados no Nós em Dia',
  rodape: 'Este é um registro do que você marcou no app. Não é laudo nem avaliação psicológica.',
  vazio: 'Você ainda não guardou nada.',
  /** Em Ajuda. */
  copia: {
    titulo: 'Cópia completa dos seus dados',
    detalhe: 'Tudo o que o app guarda sobre você, inclusive o que não entra no PDF.',
    como: 'O pedido é grátis, e a resposta chega em até 15 dias.',
    semContato: 'Nesta versão de teste, o contato para pedir ainda não foi definido.',
  },
};
