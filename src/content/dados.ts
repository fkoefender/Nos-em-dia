import { NOME_IA } from './textos';

/** "Gerar PDF dos seus dados", na aba Você. O nome e o lugar foram escolhidos por quem criou o app. */
export const DADOS = {
  nome: 'Gerar PDF dos seus dados',
  arquivo: 'meus-dados.pdf',
  curto: 'Um arquivo com o que você guardou',
  serve: 'Um arquivo com os quadros do app, para você guardar onde quiser. É grátis, em qualquer plano.',
  /** O nome diz quantos dias aparecem, para ninguém achar que o arquivo traz tudo. */
  ultimos: (dias: number | null, curto = false) => (dias === null ? 'Desde o começo' : curto ? 'Desde o seu primeiro dia' : `Últimos ${dias} dias`),
  /** `curto`: a pessoa usa o app há menos dias do que o PDF pode mostrar. */
  titulo: (dias: number | null, curto = false) => (dias === null || curto ? 'Seus dados desde o começo' : `Seus últimos ${dias} dias`),
  noPlano: (dias: number | null, plano: string | undefined) => `${plano ? `No plano ${plano}, o PDF` : 'O PDF'} mostra ${dias === null ? 'desde o começo' : `até ${dias} dias`}. O plano não apaga nada: o que é seu continua em Meus dados, na aba Você.`,
  semNada: 'Nada nestes dias',
  quadros: { respostas: 'Suas respostas', escritos: 'Seus escritos', solENuvem: 'Sol e nuvem', casal: 'Níveis e combinados' },
  conta: { temas: (n: number) => `${n} ${n === 1 ? 'tema' : 'temas'}`, escritos: (n: number) => `${n} ${n === 1 ? 'texto' : 'textos'}`, marcas: (n: number) => `${n} ${n === 1 ? 'marca' : 'marcas'}`, casal: (n: number) => `Os níveis de hoje${n ? ` e ${n} ${n === 1 ? 'combinado' : 'combinados'}` : ''}` },
  /** No alto do PDF, embaixo de cada número. */
  numeros: { temas: (n: number) => (n === 1 ? 'tema respondido' : 'temas respondidos'), escritos: (n: number) => (n === 1 ? 'texto seu' : 'textos seus'), marcas: (n: number) => (n === 1 ? 'marca de sol e nuvem' : 'marcas de sol e nuvem'), combinados: (n: number) => (n === 1 ? 'combinado' : 'combinados') },
  tituloFora: 'Fica fora do arquivo',
  fora: `O que seu par respondeu ou escreveu para você, respostas de segurança e de Carinho e intimidade, conversas com ${NOME_IA} e contestações.`,
  pedir: 'A cópia completa dos seus dados, sem limite de dias, é grátis. Para pedir, abra Ajuda no app.',
  querCopia: 'Quero a cópia completa, grátis',
  /** Em Meus dados, onde as conversas aparecem. */
  foraDaTela: 'Respostas de segurança e de Carinho e intimidade não aparecem aqui. Você pode pedir a cópia completa em Ajuda.',
  aviso: 'Depois de salvo, o arquivo sai da proteção do app. Quem abrir lê tudo. Se alguém mexe no seu celular ou nas suas contas, pense antes onde guardar.',
  gerar: 'Gerar PDF',
  pronto: 'O PDF está pronto.',
  falhou: 'Não deu para gerar o PDF agora. Tente de novo.',
  naoSalvou: 'O arquivo não foi salvo.',
  semSenha: 'Para gerar o PDF, desbloqueie o celular.',
  desbloquear: 'Gerar o PDF dos seus dados',
  rodape: 'Este é um registro do que você marcou no app. Não é laudo nem avaliação psicológica.',
  vazio: 'Você ainda não guardou nada.',
  /** Em Ajuda. */
  copia: {
    titulo: 'Cópia completa dos seus dados',
    detalhe: 'Tudo o que o app guarda sobre você, sem limite de dias, inclusive o que não entra no PDF.',
    como: (dias: number) => `O pedido é grátis em qualquer plano, e a cópia chega por e-mail em até ${dias} dias.`,
    campo: 'E-mail para receber a cópia',
    dica: 'nome@exemplo.com',
    cuidado: 'Use um e-mail que só você abre: a cópia traz tudo. Ele serve só para este pedido.',
    pedir: 'Pedir minha cópia',
    pedido: (em: string, ate: string, contato: string) => `Você pediu em ${em}. A cópia chega até ${ate}, em ${contato}.`,
    cancelar: 'Cancelar o pedido',
    previa: 'Na prévia, o pedido fica só neste aparelho e nada é enviado.',
  },
};
