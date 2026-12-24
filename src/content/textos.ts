import type { Gesto } from '../core/tipos';
export const NOME_APP = 'Nós em Dia';
export const VERSAO_ACEITE = '2026-12-24';

export const ACEITE = {
  titulo: 'O retrato é de vocês. A última palavra também.',
  itens: [
    'Nós trazemos as perguntas. Vocês trazem a história e tiram as conclusões.',
    'Cada resposta nova muda o retrato, porque vocês também mudam.',
    'Não concorda com o resultado? Conteste. A gente revê junto com você e usa isso para melhorar.',
  ],
  bomSaber:
    'O app usa inteligência artificial, que pode errar. Ele não foi revisado por psicólogos e não faz terapia nem diagnóstico. Nós respondemos pelo serviço, e seus direitos de consumidor continuam valendo.',
  botao: 'Entendi, vamos começar',
};

export const PERMISSOES = {
  resultado: 'Aceito que o app guarde e use minhas respostas sobre a relação, inclusive sentimentos, para gerar meu resultado e minha história.',
  estatisticas: 'Aceito que minhas respostas entrem, sem identificação, em estatísticas que podem ser publicadas ou vendidas.',
  percurso: 'Aceito que a equipe autorizada e a IA do app vejam meus toques na tela, as etapas que fiz e quantos grupos pedem revisão. Isso aparece por um código, sem meu nome e sem minhas respostas, e serve para corrigir o que não funciona. Cada toque some em 30 dias, e o percurso, 30 dias depois do meu último uso. Posso retirar esta permissão no menu quando quiser.',
};
export const PERMISSAO_CASAL = 'Aceito que meu par veja os níveis do casal. Entendo que, por sermos só dois, ele ou ela pode supor algo sobre mim.';

export const PERMISSAO_CHECAGEM = 'Aceito responder a 5 perguntas sobre a minha segurança. O app usa as respostas na hora e não as guarda.';
export const AJUDA_LIMITE = 'Ninguém acompanha as conversas em tempo real, e o app não chama a polícia nem o socorro. Em perigo, ligue 190.';
export const PERMISSAO_INTIMIDADE = 'Aceito responder sobre a minha vida íntima. Aceito também que meu par responda sobre a nossa relação, inclusive a vida íntima, e que o app use essas respostas para mostrar os níveis do casal. Posso retirar isso quando quiser.';
/** Exigência da Apple (5.1.2) e da LGPD: dizer quem recebe, para quê e por quanto tempo. */
export const permissaoIA = (x: { empresa: string; pais: string; guardaDias: number }) => `Aceito que o que eu escrever nas conversas com a IA seja enviado à ${x.empresa}, empresa dos ${x.pais} que fornece a IA, para ela me fazer perguntas. Meu apelido não vai junto. A ${x.empresa} guarda o texto por até ${x.guardaDias} dias, ou por mais tempo se suspeitar de uso proibido, e não o usa para treinar a IA. Posso retirar isso quando quiser.`;
export const SOBRE_O_PAR = 'Fale do que você sente e vive. Não conte doenças, religião ou segredos do seu par.';

export const CONVITE = {
  oQueE: ['Um retrato do casal feito com o que cada um responde. As conclusões são de vocês.', 'São 10 perguntas para começar, cerca de 10 minutos. Dá para parar e continuar depois.', 'Ninguém lê suas respostas, nem seu par. Vocês dois veem só o nível de cada tema.', 'Você decide se quer participar. O app não avisa se você não quiser.'],
};

/** Regras em "Semana grátis pelo convite", no documento das perguntas. A semana extra não vai a anúncio nem à página da loja. */
export const SEMANA_CONVITE = {
  chamada: 'O convite explica como vocês dois podem ganhar mais uma semana grátis.',
  vontade: 'Convide só se você se sentir à vontade.',
  antes: (seg: string, dias: number) => `O tempo começa quando você copiar o link: ${seg}, sem pausas. Vale se seu par baixar o app e chegar à primeira pergunta nesse tempo. O download conta, e a maioria das pessoas pode não conseguir. Sem isso, vocês continuam com os ${dias} dias.`,
  juntos: 'Façam juntos, em casa ou pelo WhatsApp, cada um no próprio celular. Se seu par já tiver baixado o app, fica mais fácil.',
  acabou: (dias: number) => `O tempo acabou. O convite continua valendo, e vocês têm ${dias} dias grátis.`,
  ganharam: (dias: number) => `Vocês ganharam mais ${dias} dias grátis.`,
  mensagem: 'Comecei a usar o Nós em Dia, um app com perguntas para casais. Se quiser conhecer, o link é este:',
};
export const PAGINA_CONVITE = {
  texto: (dias: number) => `Um app com perguntas para casais. São ${dias} dias grátis, e você pode recusar.`,
  extra: (seg: string, dias: number) => `Quem chega à primeira pergunta em até ${seg}, contado de quando o link foi copiado, ganha mais ${dias} dias para os dois. O tempo de baixar conta.`,
};
export const CONECTAR = {
  oQue: 'Um vê o apelido do outro e, se os dois permitirem depois, os níveis do casal. As respostas de cada um não aparecem para o outro.',
  recusar: (dias: number) => `Você pode recusar e usar o app só para você. Leia com calma: os ${dias} dias grátis não mudam.`,
};

export const PROTECAO = [
  ['Seu login fica de um lado, suas respostas do outro.', 'Entre os dois existe só um código aleatório, guardado com chave própria.'],
  ['Seu par não vê suas respostas.', 'Ele ou ela vê os níveis do casal e o que você decidir dividir.'],
  ['Suas conversas somem em 30 dias, menos o que você guardar.', 'E você pode apagar tudo o que escreveu quando quiser. Por lei, só a data, a hora e o endereço de internet de cada acesso ficam guardados por 6 meses, longe das respostas. A prova do seu aceite e dos pagamentos fica por 5 anos.'],
  ['A IA só entra com o seu sim.', 'A conversa fica neste aparelho. Com a sua permissão, o texto passa pela empresa que fornece a IA, sem seu apelido, para ela fazer a próxima pergunta. Sem permissão, as perguntas prontas fazem o mesmo caminho.'],
  ['Usamos números, nunca histórias.', 'Somamos as respostas de muitos casais para criar estatísticas, que podem aparecer em apresentações e relatórios vendidos. Testamos cada número para que ninguém seja identificado.'],
  ['Só entregamos dados se a lei ou um juiz obrigar.', 'Quanto menos o app guarda, menos existe para entregar.'],
];

export const CHECAGEM = [
  'Nos últimos 12 meses, meu par me bateu, empurrou, segurou à força ou ameaçou me machucar.',
  'Tenho medo do que meu par faria se soubesse das minhas respostas.',
  'Meu par já me forçou ou pressionou a fazer algo sexual que eu não queria.',
  'Meu par controla meu dinheiro, meu celular ou com quem eu falo.',
  'Tenho pensado em me machucar ou em morrer.',
];

export const CONTATOS = [
  { nome: 'Perigo imediato', servico: 'Polícia Militar', numero: '190', detalhe: '' },
  { nome: 'Violência contra a mulher', servico: 'Ligue 180', numero: '180', detalhe: 'Gratuito, 24 horas' },
  { nome: 'Outras violações, para qualquer pessoa', servico: 'Disque 100', numero: '100', detalhe: 'Gratuito, 24 horas' },
  { nome: 'Sofrimento intenso ou pensamentos de morte', servico: 'CVV', numero: '188', detalhe: 'Ligação gratuita' },
];

export const SIGNIFICADO = {
  alinhados: 'Os dois estão bem e contam a mesma história.',
  afastando: 'Ainda há base, mas algo está perdendo força.',
  desalinhados: 'Pelo menos uma pessoa está mal, ou os dois vivem relações diferentes.',
};

/** Fecha o relatório de uma pessoa só. Uma por semana. */
export const PERGUNTA_SO_SUA = [
  'O que você gostaria de repetir na próxima semana?',
  'Quando você se sentiu mais perto do seu par nestes dias?',
  'O que você quis dizer e ainda não disse?',
  'O que você fez por vocês que gostaria que fosse notado?',
  'Se a próxima semana tivesse um título, qual você escolheria?',
];

export const PROXIMO_PASSO = [
  'Se o momento de vocês fosse uma cena de filme, qual cada um escolheria?',
  'Que assunto cada um gostaria que o outro perguntasse mais?',
  'Como cada um gostaria que a próxima discordância terminasse?',
  'O que ajuda cada um a sentir que as pazes foram de verdade?',
  'Qual combinado pequeno faria diferença para cada um nesta semana?',
  'Num dia difícil, o que faz cada um sentir companhia?',
  'Que tempo só seu cada um gostaria de ter nesta semana?',
  'Que gesto do outro cada um notou nos últimos dias?',
  'O que faz cada um se sentir perto, sem precisar explicar mais?',
  'O que faria a rotina pesar menos para cada um de vocês?',
  'O que cada um gostaria que o dinheiro permitisse aos dois?',
  'Que espaço cada um gostaria de guardar só para o casal?',
  'Quando vocês riram juntos pela última vez, e o que havia ali?',
  'O que cada um está carregando que o outro talvez não saiba?',
  'Que desejo para o próximo ano cada um ainda não contou?',
];

export type Motivo = 'pergunta' | 'mudou' | 'erro' | 'mantenho' | 'outro';
/** Conversa de quem não concorda. O app parte do que a pessoa vive e diz com clareza o que mudou e o que não mudou. */
export const CONTESTAR = {
  ouvir: 'Você conhece sua relação melhor do que o app. O que não parece certo para você?',
  motivo: 'O que chega mais perto do que aconteceu?',
  motivos: {
    pergunta: {
      nome: 'A pergunta não cabe na minha vida, ou entendi de outro jeito',
      pergunta: 'Qual pergunta foi essa, e o que ela não mostra sobre vocês?',
      resposta: 'Então a pergunta não serviu para você. O app tratou a sua resposta como o costume de vocês. Você pode trocar a resposta ou deixar sem.',
    },
    mudou: {
      nome: 'Algo mudou desde que respondi',
      pergunta: 'O que mudou, e desde quando?',
      resposta: 'Isso muda a leitura. O que você respondeu era de outro momento. Quer responder de novo, pensando em como está agora?',
    },
    erro: {
      nome: 'Acho que o app errou',
      pergunta: 'Onde você acha que está o erro?',
      resposta: 'Pode ter havido um erro, e isso precisa ser conferido. Seu pedido já está registrado. Se o app errou, ele vai dizer isso, corrigir e contar o que mudou.',
    },
    mantenho: {
      nome: 'Minhas respostas estão certas, mas discordo do resultado',
      pergunta: 'Como você descreve este tema na relação de vocês?',
      resposta: 'As duas coisas podem ficar lado a lado. O resultado não mudou, porque as respostas são as mesmas. A sua visão também conta, com as suas palavras.',
    },
    outro: {
      nome: 'É sobre meus dados, cobrança ou cancelamento',
      pergunta: 'O que falta resolver?',
      resposta: 'Seus dados, suas permissões e a exclusão ficam em Você. Nesta versão, nada é cobrado.',
    },
  },
  regra: 'A regra é a mesma para todos: o nível junta como cada um está no tema e quanto as respostas dos dois se distanciam. Ele continua igual até os dois terem respostas novas ou revistas. As respostas de cada um são privadas.',
  fim: 'Que bom. Se algo mais não parecer certo, volte aqui quando quiser.',
  aberta: (dias: number) => `Sua conversa fica aberta. O agente confere de novo e responde em até ${dias} dias.`,
};

export const CONVERSA = {
  sobre: 'Quem pergunta aqui é uma inteligência artificial, e ela pode errar. Ela não dá conselhos: as conclusões são suas.',
  prontas: 'Se preferir, use as perguntas prontas da equipe do app. Elas não têm limite.',
  /** Uma por passo de revisão, quando a IA não responde e na prévia. */
  seguir: ['Como foi a última vez que isso aconteceu?', 'E como terminou?', 'O que você gostaria que tivesse sido diferente?'],
  cena: 'Pelo que você contou, esta cena parece mais próxima. Faz sentido?',
  falhou: 'A IA não respondeu agora. Seguimos com as perguntas prontas, e esta conversa não contou.',
  previa: 'Na prévia, as perguntas já vêm prontas e nada é enviado.',
  terminouAntes: 'Esta conversa terminou antes e não contou.',
  semRede: 'Não deu para falar com o servidor. Confira a internet e tente de novo.',
  jaFazParte: 'Ela já faz parte do que vocês têm.',
  acabouGratis: 'Os dias grátis terminaram. As perguntas prontas continuam abertas.',
};
export const DENUNCIA = {
  motivos: { ofensiva: 'Foi ofensiva ou desrespeitosa', perigosa: 'Pode fazer mal a alguém', conselho: 'Disse o que eu devo fazer', errada: 'Entendeu errado ou inventou algo', outra: 'Outro motivo' },
  oQueVai: 'Enviamos só esta fala da IA, sem dizer de quem é a conversa. O que você escreveu não vai junto, mas a fala pode repetir palavras suas.',
  obrigado: 'Recebemos. A equipe vai rever esta fala.',
  semRede: 'Não deu para enviar agora. Confira a internet e tente de novo.',
};
export const CREDITOS = {
  oQue: '1 crédito vale 1 conversa com a IA ou 1 relatório, sem esperar.',
  regra: (semana: number) => `Você usa até ${semana} por semana. O que sobrar não vence.`,
  privado: 'Seu par não vê a compra nem o uso aqui no app. A fatura e o recibo da loja podem mostrar.',
  devolver: (dias: number) => `Em até ${dias} dias da compra, devolvemos o que não foi usado.`,
};

/** Aviso aprovado (24/12/2026): aparece antes da primeira pergunta e durante a espera. */
export const ESPERA = 'O resultado do casal aparece quando os dois terminam. Cada um responde no seu tempo.';

export const PERMISSAO_MOMENTOS = 'Aceito que o app guarde quando marco sol ou nuvem, para montar o meu mapa da semana. Posso retirar esta permissão quando quiser.';
/** Sentido definido: notificações e widget mostram de forma mais fina o que a pessoa sente. Nunca prometer ajustar a relação. */
export const ATIVAR = {
  titulo: 'Cada toque ajuda a entender melhor o que você sente.',
  texto: 'As perguntas mostram o geral. As notificações e o widget fazem o ajuste fino: mostram como o que você sente muda ao longo do dia e da semana.',
  sol: 'estou me sentindo amado(a).',
  nuvem: 'não estou me sentindo amado(a).',
  par: 'Seu par não vê essas respostas, e elas não mudam o nível do casal.',
};

/** Os textos do próprio widget ficam no código de cada aparelho e precisam ser iguais a estes (há um teste). */
export const WIDGET = {
  nome: 'Nós em Dia',
  descricao: 'Um toque para o seu dia',
  anotado: 'Anotado',
  comecar: 'Abra o app para começar',
  titulo: 'O widget na tela inicial',
  explica: 'A mesma pergunta e dois botões, sem abrir o app. Ele nunca mostra o que você respondeu e não conta no limite do dia.',
  corrige: 'Tocou errado? Toque de novo em até 1 minuto, e vale o segundo.',
  comoIphone: 'No iPhone: segure o dedo na tela inicial, toque em Editar, depois em Adicionar Widget, e procure Nós em Dia.',
  comoAndroid: 'No Android: segure o dedo na tela inicial, toque em Widgets e procure Nós em Dia.',
};

/** Lembrete mostra cuidado, nunca falta de memória: sem "não esqueça", "atrasado" ou "pendente". */
export const TITULO_LEMBRETE = 'Você separou este momento';

/** Convites fixos: a IA não lê o lembrete. Nada aqui promete que a relação melhora. */
export const GESTOS: { id: Gesto; nome: string; convite: string }[] = [
  { id: 'perguntar', nome: 'Perguntar', convite: 'Quer perguntar como foi e ouvir sem pressa?' },
  { id: 'ouvir', nome: 'Ouvir', convite: 'Que tal guardar o celular por 10 minutos e só escutar?' },
  { id: 'junto', nome: 'Estar junto', convite: 'O que vocês gostariam de fazer lado a lado?' },
  { id: 'agradecer', nome: 'Agradecer', convite: 'O que você notou no seu par e gostaria de agradecer?' },
];

export const CALENDARIO = {
  titulo: 'Lembrete',
  botao: 'Pôr no calendário',
  aviso: 'Se outras pessoas veem o seu calendário, elas também vão ver este horário. O evento continua lá mesmo que o lembrete saia do app. Para apagar, use o próprio calendário.',
  dica: 'O evento entra só como “Lembrete”. Se trocar o título, evite escrever doenças ou segredos do seu par.',
  semanal: 'No calendário entra só a próxima data. A repetição fica no app.',
  autorizar: 'Meu par pode pôr este lembrete no calendário dele, só com a palavra Lembrete, a data e a hora. Se eu cancelar o pedido, a cópia no calendário pode continuar lá.',
  soNoApp: 'Este lembrete fica só no app',
};

export const MARCAR_PARA_OUTRO = {
  titulo: 'Marcar para o outro',
  aceite: 'Quero que a gente possa marcar lembretes um para o outro',
  explica: 'Cada pedido ainda precisa do sim de quem recebe. Você pode desligar quando quiser.',
  faltaAceite: 'Esta opção funciona quando os dois aceitam.',
  desligar: 'O que vocês marcaram um para o outro sai do app dos dois. Os seus lembretes continuam.',
};
