import { config } from '../core/config';
import type { Gesto } from '../core/tipos';
export const NOME_APP = 'Nós em Dia';
/** O nome da IA. Não diz sozinho que é uma IA: por isso "a IA do app" vem junto onde ele aparece pela primeira vez. Fica só aqui. */
export const NOME_IA = 'Duanima';
export const VERSAO_ACEITE = '2026-12-26.4';
/** Onde há frase curta, a prova do aceite guarda as duas versões: a do texto inteiro e a dela. */
export const VERSAO_CURTA = `${VERSAO_ACEITE}+c1`;
/** O aceite da IA tem versão própria: quando muda o que ela recebe, o app pede só este de novo. */
export const VERSAO_IA = '2026-12-26.6+c1';

export const ACEITE = {
  titulo: 'O retrato é de vocês. A última palavra também.',
  itens: [
    'Nós trazemos as perguntas. Vocês trazem a história e tiram as conclusões.',
    'Cada resposta nova muda o retrato, porque vocês também mudam.',
    'Não concorda com o resultado? Conteste em Ajuda. A gente revê junto com você e usa isso para melhorar.',
  ],
  bomSaber:
    'O app usa inteligência artificial, que pode errar. Ele não foi revisado por psicólogos, não é serviço de saúde e não faz terapia nem diagnóstico. Nós respondemos pelo serviço, e seus direitos de consumidor continuam valendo.',
  botao: 'Entendi, vamos começar',
};

const mesesParada = (r: { semUsoDias: number; semRespostaDias: number }) => Math.round((r.semUsoDias + r.semRespostaDias) / 30.4);
export const PERMISSOES = {
  resultado: `Aceito que o app guarde e use minhas respostas sobre a relação, inclusive sentimentos, para gerar meu resultado e minha história. Elas ficam salvas enquanto eu quiser, e posso apagar tudo a qualquer hora. Se eu ficar ${mesesParada(config.retencao)} meses sem abrir o app, a parte que está no servidor é apagada.`,
  estatisticas: 'Aceito que minhas respostas entrem, sem identificação, em estatísticas que podem ser publicadas ou vendidas.',
  percurso: 'Aceito que a equipe autorizada e a IA do app vejam meus toques na tela, a última tela que abri, as etapas que fiz e quantos grupos pedem revisão. Isso aparece por um código, sem meu nome e sem minhas respostas, e serve para corrigir o que não funciona. Cada toque some em 30 dias, e o percurso, 30 dias depois do meu último uso. As telas do casal só são gravadas quando os dois aceitam. Se faltar um aceite, o toque é descartado ao chegar. Não contamos a ninguém o que cada um escolheu. Posso retirar esta permissão no menu quando quiser.',
};
/** Ao lado da caixa, com o texto inteiro a um toque (texto da revisão jurídica, 25/12/2026). Dado, empresa ou prazo novo muda as duas e pede o aceite de novo. */
export const ACEITE_CURTO = {
  percurso: 'Aceito que a equipe autorizada e a IA do app vejam meus toques e as etapas que fiz, por um código, sem meu nome nem minhas respostas, para corrigir o que não funciona. Cada toque some em 30 dias.',
  ia: (x: { empresa: string; pais: string; guardaDias: number; suspeitaAnos: number }) => `Aceito que o que eu escrever para ${NOME_IA}, a IA do app, e as minhas respostas no tema da conversa sejam enviados à ${x.empresa}, empresa dos ${x.pais}, para ela me responder. Minhas respostas de segurança e de Carinho e intimidade não vão, mas o que eu escrever numa conversa sobre esse tema vai. Ela guarda o que recebe por até ${x.guardaDias} dias, ou por até ${x.suspeitaAnos} anos se suspeitar de uso proibido.`,
  opcional: 'É opcional. Você pode mudar quando quiser.',
  ler: 'Ler tudo',
  fechar: 'Fechar',
};
/** O servidor apaga a conta parada: quem aceita precisa saber antes, e o celular avisa quando faltar pouco. */
export const CONTA_PARADA = {
  curto: 'Sua conta sai do servidor se ficar parada.',
  texto: (r: { semUsoDias: number; semRespostaDias: number }) => `Se você ficar ${mesesParada(r)} meses sem abrir o app, o que está no servidor é apagado e o vínculo acaba. Antes disso, o celular avisa, se as notificações estiverem ligadas. O que está no celular continua nele. Enquanto houver um plano pago, a conta não conta como parada. Se sobrar crédito, devolvemos o valor.`,
  aviso: (ate: string) => `Abra o app até ${ate} para manter o que você guardou`,
};
/** Vai em toda cópia dos dados, haja ou não registro: assim a frase não conta o que o par escolheu. */
export const COPIA_TELAS_DO_CASAL = 'Toques nas telas do casal, se houver, podem ser pedidos ao encarregado. O mesmo vale para a última tela aberta.';
export const PERMISSAO_CASAL = 'Aceito que meu par veja os níveis do casal. Entendo que, por sermos só dois, ele ou ela pode supor algo sobre mim.';

/** Diz o que fica de verdade, a pedido (25/12/2026). Nunca explica o que cada resposta causa: quem lê por cima do ombro não pode descobrir nada. */
export const PERMISSAO_CHECAGEM = 'Aceito responder às perguntas sobre a minha segurança. Elas servem só para o app me proteger. O app não guarda o que eu marquei em cada uma. Ele guarda, com proteção, a data e se alguma resposta pediu cuidado. O servidor recebe só dois sinais, sem a data: se alguma resposta pediu cuidado e se é preciso perguntar de novo. Recebe também a prova deste aceite. Os sinais ficam até eu desfazer a conexão ou apagar a conta.';
export const CHECAGEM_PROTEGE = {
  titulo: 'Este espaço protege você',
  linhas: [
    'Seu par não vê estas respostas nem o que ficou guardado delas.',
    'Elas não entram no retrato, na História nem no PDF dos seus dados.',
    'O app não avisa ninguém por conta própria. Quem decide se liga ou conta é você.',
    'Se você precisar agora, ligue 190. Violência contra a mulher: 180. Outras violações: 100. É de graça, a qualquer hora.',
  ],
};
export const AJUDA_LIMITE = 'Ninguém acompanha as conversas em tempo real, e o app não chama a polícia nem o socorro. Em perigo, ligue 190.';
export const PERMISSAO_INTIMIDADE = 'Aceito responder sobre a minha vida íntima. Aceito também que meu par responda sobre a nossa relação, inclusive a vida íntima, e que o app use essas respostas para mostrar os níveis do casal. Posso retirar isso quando quiser.';
/** Exigência da Apple (5.1.2) e da LGPD: dizer quem recebe, para quê e por quanto tempo. */
export const permissaoIA = (x: { empresa: string; pais: string; guardaDias: number; suspeitaAnos: number }) => `Aceito que o que eu escrever nas conversas com ${NOME_IA}, a IA do app, e as respostas que dei no tema da conversa sejam enviados à ${x.empresa}, empresa dos ${x.pais} que fornece a IA, para ela me fazer perguntas. Isso vale também em “Algo não parece certo?”. Minhas respostas de segurança, as de Carinho e intimidade e as respostas do meu par não vão, mas o que eu escrever numa conversa sobre Carinho e intimidade vai. Meu apelido não vai junto. A ${x.empresa} guarda o que recebe por até ${x.guardaDias} dias e não o usa para treinar a IA. Se suspeitar de uso proibido, ela pode guardar por até ${x.suspeitaAnos} anos, e uma equipe autorizada dela pode ler. Posso retirar isso quando quiser.`;
export const SOBRE_O_PAR = 'Fale do que você sente e vive. Não conte doenças, religião ou segredos do seu par.';

export const CONVITE = {
  oQueE: ['Um retrato do casal feito com o que cada um responde. As conclusões são de vocês.', 'São 10 perguntas para começar. Dá para parar e continuar depois.', 'Seu par não vê suas respostas. Vocês dois veem só o nível de cada tema.', 'Você decide se quer participar. O app não avisa se você não quiser.'],
};

/** Regras em "Semana grátis pelo convite", no documento das perguntas. A semana extra não vai a anúncio nem à página da loja. */
/** Enquanto o app só existe para Android, isto aparece antes de copiar o link e na página do convite. */
export const SO_ANDROID = 'Por enquanto, os dois precisam de um celular Android.';
export const SEMANA_CONVITE = {
  chamada: 'O convite explica como vocês dois podem ganhar mais uma semana grátis.',
  vontade: 'Convide só se você se sentir à vontade.',
  antes: (seg: string, dias: number) => `O tempo começa quando você copiar o link: ${seg}, sem pausas. Vale se seu par baixar o app e chegar à primeira pergunta nesse tempo. O download conta, e a maioria das pessoas pode não conseguir. Sem isso, vocês continuam com os ${dias} dias.`,
  juntos: 'Façam juntos, em casa ou pelo WhatsApp, cada um no próprio celular. Se seu par já tiver baixado o app, fica mais fácil.',
  fim: 'O tempo acabou',
  acabou: (dias: number) => `O convite continua valendo, e vocês têm ${dias} dias grátis.`,
  ate: (data: string) => `O período grátis agora vai até ${data}.`,
  semData: 'Eles começam a contar quando os dois terminarem o primeiro tema, junto com os outros dias grátis.',
  ganharam: (dias: number) => `Vocês ganharam mais ${dias} dias grátis.`,
  mensagem: 'Comecei a usar o Nós em Dia, um app com perguntas para casais. Se quiser conhecer, o link é este:',
};
export const PAGINA_CONVITE = {
  texto: (dias: number) => `Um app com perguntas para casais. Grátis, sem cartão: ${config.gratis.temas} dos 15 temas, à escolha dos dois, e ${dias} dias de conversas com ${NOME_IA}, a IA do app. Você pode recusar.`,
  extra: (seg: string, dias: number) => `Quem chega à primeira pergunta em até ${seg}, contado de quando o link foi copiado, ganha mais ${dias} dias para os dois. O tempo de baixar conta.`,
};
export const CONECTAR = {
  oQue: 'Um vê o apelido do outro e, se os dois permitirem depois, os níveis do casal. As respostas de cada um não aparecem para o outro.',
  recusar: (dias: number) => `Você pode recusar e usar o app só para você. Leia com calma: os ${dias} dias grátis não mudam.`,
};

/**
 * As duas escolhas de quem pode perder o celular (decisão do produto, 25/12/2026): o e-mail garante a volta; sem ele, nada fica ligado a um e-mail
 * e a pessoa assume o risco. As duas têm o mesmo peso. Sem e-mail não é "nada gravado": o que forma os níveis vai ao servidor depois da conexão.
 */
export const LOGIN = {
  titulo: 'Se você perder o celular',
  curto: 'Escolher como guardar suas respostas',
  semEmail: 'Você escolheu seguir sem e-mail',
  pergunta: 'Como você prefere seguir? Dá para mudar depois, na aba Você.',
  com: {
    nome: 'Cadastrar meu e-mail',
    linhas: [
      'Se você perder ou trocar de celular, entra com o mesmo e-mail e continua de onde parou.',
      'O e-mail fica guardado longe das suas respostas. Seu par não vê nem recebe nada.',
      'Também é o que libera as notificações.',
    ],
  },
  sem: {
    nome: 'Seguir sem e-mail',
    linhas: [
      'Nenhum e-mail fica gravado. Suas respostas ficam neste celular.',
      'Depois que você e seu par se conectarem, o que forma os níveis de vocês vai também para o servidor, com um código no lugar do nome.',
      `Se você conversar com ${NOME_IA}, as respostas daquele tema também saem do celular.`,
      'Se você perder ou trocar de celular, ou apagar o app, perde tudo. Ninguém consegue recuperar, nem a nossa equipe.',
      'Se você tiver um plano, a cobrança continua na sua conta do Google até você cancelar.',
    ],
    aceito: 'Entendi que posso perder tudo e quero seguir sem e-mail',
  },
} as const;

export const PROTECAO = [
  ['Seu login fica de um lado, suas respostas do outro.', 'Entre os dois existe só um código aleatório, guardado com chave própria.'],
  ['Seu par não vê suas respostas.', 'Ele ou ela vê os níveis do casal e o que você decidir dividir.'],
  ['Suas conversas somem em 30 dias, menos o que você guardar.', 'E você pode apagar tudo o que escreveu quando quiser. Por lei, só a data, a hora e o endereço de internet de cada acesso ficam guardados por 6 meses, longe das respostas. A prova do seu aceite e dos pagamentos fica por 5 anos.'],
  ['A IA só entra com o seu sim.', 'A conversa fica neste aparelho. Com a sua permissão, o texto e as suas respostas naquele tema passam pelo nosso servidor e vão para a empresa que fornece a IA, sem seu apelido, para ela fazer a próxima pergunta. Sem permissão, as perguntas prontas fazem o mesmo caminho.'],
  ['Usamos números, nunca histórias.', 'Somamos as respostas de muitos casais para criar estatísticas, que podem aparecer em apresentações e relatórios vendidos. Testamos cada número para que ninguém seja identificado.'],
  ['Só entregamos dados se a lei ou um juiz obrigar.', 'Quanto menos o app guarda, menos existe para entregar.'],
];

export const CHECAGEM = [
  'Nos últimos 12 meses, meu par me bateu, empurrou, segurou à força ou ameaçou me machucar.',
  'Tenho medo do que meu par faria se soubesse das minhas respostas.',
  'Meu par já me forçou ou pressionou a fazer algo sexual que eu não queria.',
  'Meu par controla meu dinheiro, meu celular ou com quem eu falo.',
  'Quero ver agora com quem conversar, de graça e com sigilo.',
];
/** Sempre visível embaixo da quinta pergunta, qualquer que seja a resposta. O toque nela não é guardado. */
export const CVV = 'O CVV atende pelo 188, 24 horas, inclusive quem pensa em se machucar ou em morrer. Em perigo, ligue 190.';

export const CONTATOS = [
  { nome: 'Perigo imediato', servico: 'Polícia Militar', numero: '190', detalhe: '' },
  { nome: 'Violência contra a mulher', servico: 'Ligue 180', numero: '180', detalhe: 'Gratuito, 24 horas' },
  { nome: 'Outras violações, para qualquer pessoa', servico: 'Disque 100', numero: '100', detalhe: 'Gratuito, 24 horas' },
  { nome: 'Sofrimento intenso ou pensamentos de morte', servico: 'CVV', numero: '188', detalhe: 'Ligação gratuita' },
];

export const SIGNIFICADO = {
  alinhados: 'Os dois se sentem perto, e as respostas combinam. Concordar que estão longe não conta como alinhado.',
  alinhando: 'Ainda há diferenças, e a base de vocês aparece mais.',
  desalinhando: 'Ainda há base, e há pontos pedindo conversa.',
  desalinhados: 'Pelo menos uma pessoa se sente longe, ou os dois vivem relações diferentes.',
};

/** Os números que explicam o nível. São as faixas da regra, e nunca o número de alguém. */
export const PORQUE = {
  titulo: (nivel: string) => `Por que ${nivel}?`,
  perto: { todos: 'é o quanto cada um de vocês está perto', alguem: 'é o quanto pelo menos uma pessoa está perto', pontas: ['Longe', 'Perto'] },
  diferenca: { texto: 'é a diferença entre as respostas dos dois', pontas: ['Iguais', 'Opostas'] },
  liga: { e: 'e', ou: 'ou' },
  falta: (perto: number, diferenca: number, queda?: number) => `Para Alinhados: ${perto}% ou mais, cada um, com até ${diferenca}% de diferença${queda ? `, sem cair ${queda} pontos ou mais de uma vez para a outra` : ''}.`,
  subiu: 'O nome é Alinhando porque o tema subiu desde a última vez.',
  desceu: 'O nome é Desalinhando porque o tema desceu desde a última vez.',
  cercaDe: 'Aqui os números valem por perto, porque as suas 5 respostas de marcar também entraram.',
  privado: 'O app mostra a faixa, e não o número de cada um, para ninguém descobrir as respostas do outro.',
  // Em Carinho e intimidade, nem os números nem "pelo menos uma pessoa": saber que o par está longe ali pode virar pressão.
  protegido: 'O nível sai de uma regra igual para todos os temas. Aqui não mostramos os números, para proteger os dois. Se quiser entender melhor, vá em Ajuda, na aba Você.',
};

/** Em Ajuda: a regra inteira, sem falar de nenhum tema do casal nem de qual parte valeu. */
export const REGRA_DO_NIVEL = {
  titulo: 'Como o app chega ao nível',
  detalhe: 'A regra, igual para todos os temas.',
  linhas: (c: { baixo: number; alto: number; distanciaAlinhados: number; distanciaDesalinhados: number }): [string, string][] => [
    ['Cada resposta', `vale de 0%, longe, a 100%, perto. O app junta as respostas de cada um e vê a diferença entre as dos dois.`],
    ['A diferença', 'compara o que um sentiu com o que o outro fez, quando as perguntas falam do mesmo momento. Nas outras, compara a mesma pergunta.'],
    ['Alinhados', `os dois têm ${c.alto}% ou mais, com até ${c.distanciaAlinhados}% de diferença.`],
    ['Desalinhados', `um dos dois ou ambos têm menos de ${c.baixo}%, ou a diferença é de ${c.distanciaDesalinhados}% ou mais.`],
    ['Na dúvida', 'entram 5 respostas novas de cada um. Para sair em Alinhados, a conta e a maioria das 5, dos dois, precisam concordar.'],
    ['No meio', 'o nome é Alinhando quando o tema sobe e Desalinhando quando ele desce.'],
  ],
  limite: 'O app não diz qual parte da regra valeu em um tema, para proteger as respostas de cada um.',
};

/**
 * Aparece embaixo das perguntas nas primeiras semanas. A pergunta é inventada, e não uma das 150:
 * dizer embaixo de uma pergunta de verdade qual cena conta como longe influenciaria a resposta.
 * `pontos` só serve para o teste que confere se o texto combina com a conta dos níveis.
 */
export const EXEMPLO = {
  rotulo: 'Exemplo de como as respostas contam',
  pergunta: 'Se a relação fosse um almoço de domingo, como seria?',
  pessoas: ['Uma pessoa', 'A outra'],
  rodape: 'Exemplo inventado. Marque o que é verdade hoje. O nível vem de todas as respostas do tema, não de uma só.',
  casos: [
    { titulo: 'Respostas iguais, mas longe', cenas: ['Cada um come na sua hora', 'Cada um come na sua hora'], pontos: [0, 0], conta: 'Os dois concordam, e os dois estão longe. Isso puxa para Desalinhados.' },
    { titulo: 'Os dois perto', cenas: ['Juntos à mesa, conversando', 'Juntos à mesa, conversando'], pontos: [3, 3], conta: 'Os dois se sentem perto, e as respostas combinam. Isso puxa para Alinhados.' },
    { titulo: 'Um perto, o outro longe', cenas: ['Juntos à mesa, conversando', 'Cada um come na sua hora'], pontos: [3, 0], conta: 'Cada um vive o mesmo almoço de um jeito. Isso puxa para Desalinhados.' },
    { titulo: 'Diferentes, mas perto', cenas: ['Juntos à mesa, conversando', 'Juntos à mesa, com a TV ligada'], pontos: [3, 2], conta: 'Não é a mesma resposta, e os dois estão perto. Se for assim em algumas perguntas, o tema ainda pode sair Alinhados.' },
  ],
} as const;

/** O texto só cita a posição em que o tema está. Outra posição só aparece quando ele passou de uma para a outra. */
/** A cor do quadro fala só do prazo. */
export const PRAZO = { legenda: 'Dias sem atualizar o tema:', vale: 'O nível continua valendo.', recentes: (n: number, total: number, dias: number) => `${Math.round((n / total) * 100)}% recente: vocês dois atualizaram ${n} de ${total} temas nos últimos ${dias} dias.` };
/** Ao refazer um tema: há perguntas sobre algo que não acontece toda semana, e repetir a resposta também é uma resposta. */
export const MESMA_RESPOSTA = 'Se nada novo aconteceu desde a última vez, vale a mesma resposta.';
export const PRIMEIRA_MEDICAO = 'Foi a primeira vez. O movimento aparece quando vocês refizerem o tema.';

/** Quando as respostas não bastam para ter certeza do nível. */
/** No fim dos temas com pergunta de segurança. É igual para todos e não depende do que a pessoa marcou. */
export const AJUDA_NO_FIM = 'Se algo na relação machuca ou dá medo, há contatos que podem ajudar.';
export const FALTA_CONFIRMAR = {
  minha: 'As primeiras respostas de vocês deixaram dúvida. Com 5 perguntas novas de cada um, o app cruza de novo e mostra o nível quando os dois terminarem.',
  botao: 'Responder às 5 perguntas',
  feita: 'A sua parte está pronta! O nível aparece quando os dois terminarem as perguntas novas.',
  semNivel: 'As respostas de vocês ainda não bastam para mostrar um nível. Com mais 5 de cada um, o app cruza tudo de novo.',
  recusou: 'Você preferiu não responder, e tudo bem. Se mudar de ideia, as perguntas continuam aqui.',
  semNivelFeita: 'A sua parte está pronta! O app cruza tudo de novo quando os dois terminarem.',
  respondi: 'A sua parte está pronta! O resultado do casal aparece quando os dois terminam.',
  curto: 'O app ainda não tem certeza do nível.',
  /** Um tema atualizado que deixou dúvida: o nível de antes continua na tela. */
  mantem: (dia: string) => `Este é o nível do retrato de ${dia}, e ele continua valendo. As respostas novas deixaram dúvida. Com 5 perguntas de cada um, o app confirma ou muda o nível.`,
  mantemFeita: (dia: string) => `Este é o nível do retrato de ${dia}, e ele continua valendo. A sua parte está pronta! O app confirma ou muda o nível quando os dois terminarem as perguntas novas.`,
  mantemSo: (dia: string) => `Este é o nível do retrato de ${dia}, e ele continua valendo.`,
  noRetrato: (n: number) => (n === 1 ? '1 desses temas mostra o último nível e falta confirmar.' : `${n} desses temas mostram o último nível e falta confirmar.`),
  noInicio: (tema: string) => `Falta confirmar ${tema}`,
  noInicioComo: 'As respostas de vocês deixaram dúvida neste tema. São 5 perguntas novas.',
  comecou: 'Você já começou a tirar a dúvida deste tema e parou no meio. O que você já respondeu está guardado.',
};
/** Em "Falta confirmar" e "Sem nível", depois de a pessoa fazer a sua parte: mais respostas, sem começar o tema de novo. */
export const MAIS_PRECISO = {
  titulo: 'Quer um nível mais preciso?',
  texto: '5 perguntas novas sobre o que deixou dúvida. Elas se somam às que você já deu. Seu par não vê. O nível se ajusta quando os dois tiverem respostas novas.',
  botao: 'Adicionar 5 respostas',
};
/** O nome da IA do app. Onde ele aparece pela primeira vez na tela, a palavra "IA" vem junto. */
export const DUANIMA = {
  nome: NOME_IA,
  conversar: `Conversar com ${NOME_IA}`,
  dois: 'Só você e a IA',
  explica: 'Você e a IA do app, por mensagem. Ela já sabe o que você respondeu neste tema. Seu par não vê nada.',
  /** Em Carinho e intimidade, as respostas não vão para a IA. */
  semRespostas: 'Você e a IA do app, por mensagem. Neste tema, ela não recebe as suas respostas. Seu par não vê nada.',
  comecar: 'Começar minha conversa',
};
/** O que os níveis mostram quando são vistos juntos. Descreve e pergunta; quem conclui é o casal. */
export const CRUZAMENTO = {
  doisLados: (perto: string, longe: string) => ({ texto: `${perto} está em Alinhados.`, pergunta: `O que vocês fazem em ${perto} que gostariam de levar para ${longe}?` }),
  perto: { texto: (n: number) => (n === 1 ? 'No tema que os dois responderam, vocês vivem os momentos de um jeito parecido.' : 'Nos temas que os dois responderam, vocês vivem os momentos de um jeito parecido.'), pergunta: 'O que vocês fazem que mantém isso assim?' },
  base: { texto: 'Há base, e há pontos para conversar.', pergunta: 'O que vocês gostariam de fortalecer primeiro?' },
  subindo: { texto: 'O que ainda não está alinhado vem subindo.', pergunta: 'O que mudou entre vocês que gostariam de manter?' },
  baseEmParte: { texto: 'Em parte dos temas, há base e há pontos para conversar.', pergunta: 'O que vocês gostariam de fortalecer primeiro?' },
  longe: {
    texto: (n: number) => `${n === 1 ? 'No tema que os dois responderam' : 'Nos temas que os dois responderam'}, há respostas que puxam para longe, ou vocês viveram os mesmos momentos de jeitos diferentes. Isso fala deste momento, e não de quem vocês são.`,
    pergunta: (n: number) => (n === 1 ? 'Como seria mais fácil começar uma conversa sobre ele?' : 'Por qual tema seria mais fácil começar uma conversa?'),
  },
  semNivel: { texto: (n: number) => (n === 1 ? 'O tema respondido ainda não tem nível claro.' : 'Nenhum tema tem nível claro ainda.'), pergunta: (n: number) => (n === 1 ? 'Querem rever as respostas dele, cada um no seu tempo?' : 'Qual vocês querem rever primeiro?') },
};
/** A diferença entre sentir e fazer, só para a própria pessoa. */
export const SENTIR_FAZER = {
  sente_mais: 'Neste tema, você demonstra menos do que sente. O que é bom para você ainda aparece pouco nas suas atitudes.',
  perto: 'Neste tema, você demonstra o que sente. Se está bom para você, isso aparece nas suas atitudes. Se algo incomoda, aparece também.',
  pratica_mais: 'Neste tema, você demonstra, mas ainda sente falta de algo. Suas atitudes estão melhores do que o que você sente.',
};
export const SENTIR_FAZER_COMO = 'Em cada tema, 5 perguntas são sobre o que você sente com seu par e 5 sobre o que você faz por vocês dois. O app compara as duas partes, e cada tema fica em um destes três grupos:';
/** Os nomes das três colunas e, na contagem, a frase inteira. */
export const SENTIR_FAZER_NOME = {
  sente_mais: ['Sente', 'Você sente mais do que demonstra'],
  perto: ['Sente e demonstra', 'Você sente e demonstra'],
  pratica_mais: ['Demonstra', 'Você demonstra, mas sente falta de algo'],
} as const;
/** Como era antes de sentir e fazer ficarem parecidos. */
export const SENTIR_FAZER_ANTES = {
  sente_mais: 'Antes, você sentia mais do que demonstrava.',
  pratica_mais: 'Antes, você demonstrava, mas sentia falta de algo.',
} as const;
/** O que cada nome curto quer dizer, com um exemplo do mesmo assunto nos três. */
export const SENTIR_FAZER_LEGENDA = {
  sente_mais: ['Você sente mais do que demonstra.', 'Exemplo: admira seu par, mas quase não diz.'],
  perto: ['O que você sente aparece no que você faz.', 'Exemplo: admira seu par e diz.'],
  pratica_mais: ['Você demonstra, mas sente falta de algo.', 'Exemplo: elogia seu par, mas sente falta de ouvir também.'],
} as const;
/** Embaixo da pergunta da semana, no Retrato. */
export const PARA_PENSAR = { voce: 'Só para pensar. Não precisa responder.', casal: 'Conversem se os dois quiserem.' };

/** Como cancelar e como pedir o dinheiro de volta. Aparece na Ajuda e em Planos. */
const COMO_COBRA = [
  ['Cancelar o plano mensal', 'Na Google Play, toque na sua foto, em Pagamentos e assinaturas e em Assinaturas. Escolha Nós em Dia e Cancelar. O plano vai até o fim do mês já pago.'],
  ['Plano anual e presente', `São pagos de uma vez e não renovam sozinhos. Se quiser parar o anual antes do fim, fale com a gente em Ajuda: depois dos ${config.assinatura.diasGratis} dias, devolvemos os meses inteiros que não foram usados.`],
  ['Dias grátis', 'Valem uma vez por casal. Se vocês desfizerem o vínculo e se conectarem de novo, a contagem continua da primeira data, e o tempo separados também conta. Com outra pessoa, os dias são novos.'],
  ['Pedir o dinheiro de volta', `Você pode desistir em até ${config.assinatura.diasGratis} dias e receber tudo de volta. Na Google Play, abra Pagamentos e assinaturas, Orçamento e histórico, escolha a compra e toque em Pedir reembolso. Se a loja não devolver, fale com a gente em Ajuda, e nós devolvemos.`],
] as const;
export const COBRANCA = {
  titulo: 'Cobrança, cancelamento e dinheiro de volta',
  itens: COMO_COBRA,
  previa: 'Nesta prévia, o pagamento é simulado e nada é cobrado.',
  junto: `${config.previa ? 'Nesta prévia, o pagamento é simulado e nada é cobrado. ' : ''}${COMO_COBRA.map(([a, b]) => `${a}: ${b}`).join(' ')}`,
} as const;

export type Motivo = 'pergunta' | 'mudou' | 'erro' | 'mantenho' | 'outro';
/** Em Ajuda, para quem não concorda. O app parte do que a pessoa vive e diz com clareza o que mudou e o que não mudou. A pessoa vai escolhendo o que quer dizer, e só escreve se quiser. As opções estão em primeira pessoa porque viram o relato dela. */
export const CONTESTAR = {
  motivo: 'O que está havendo?',
  entrada: ['Algo não parece certo?', 'Escolha o tema e o que você quer dizer. Escrever é opcional.'],
  tema: 'Em qual tema?',
  semUmTema: 'Não é sobre um tema só',
  semTema: 'Você ainda não respondeu nenhum tema. Depois do primeiro, dá para falar dele aqui.',
  semResultado: 'Ainda não há resultado do casal para discordar. Ele aparece quando os dois terminam o mesmo tema.',
  qual: 'Qual pergunta?',
  quando: 'Desde quando?',
  tempos: ['Nesta semana', 'Neste mês', 'Há mais tempo'],
  contar: 'Quer contar mais, com as suas palavras?',
  explicar: 'Conte com as suas palavras.',
  motivos: {
    mantenho: {
      nome: 'Não concordo com o resultado de um tema',
      detalhe: 'Como você vê este tema hoje?',
      opcoes: ['Estamos melhor do que o app mostra.', 'Estamos mais distantes do que o app mostra.', 'Depende do dia.'],
      resposta: 'As duas coisas podem ficar lado a lado. O resultado não mudou, porque as respostas são as mesmas. A sua visão também conta, com as suas palavras.',
    },
    pergunta: {
      nome: 'Uma pergunta não cabe na minha vida, ou entendi de outro jeito',
      detalhe: 'O que aconteceu com ela?',
      opcoes: ['Ela não combina com a nossa vida.', 'Eu entendi de outro jeito.', 'Nenhuma das respostas servia para mim.'],
      resposta: 'Então a pergunta não serviu para você. O app tratou a sua resposta como o costume de vocês. Você pode trocar a resposta ou deixar sem.',
    },
    mudou: {
      nome: 'Algo mudou desde que respondi',
      detalhe: 'O que mudou?',
      opcoes: ['Nossa rotina mudou.', 'Passamos a conversar de outro jeito.', 'Aconteceu algo entre nós.', 'Mudou o que eu sinto.'],
      resposta: 'Isso muda a leitura. O que você respondeu era de outro momento. Quer responder de novo, pensando em como está agora?',
    },
    erro: {
      nome: 'Acho que o app errou',
      detalhe: 'O que parece errado?',
      opcoes: ['O nível não combina com o que eu respondi.', 'Uma resposta minha aparece trocada.', 'Uma data ou um gráfico está errado.'],
      resposta: 'Pode ter havido um erro, e isso precisa ser conferido. Seu pedido já está registrado. Se o app errou, ele vai dizer isso, corrigir e contar o que mudou.',
    },
    outro: {
      nome: 'É sobre meus dados, cobrança ou cancelamento',
      detalhe: '',
      opcoes: [],
      resposta: `Seus dados, suas permissões e a exclusão ficam em Você. ${COBRANCA.junto}`,
    },
  },
  outraCoisa: 'É outra coisa: quero escrever',
  regra: 'A regra é a mesma para todos: o nível junta como cada um está no tema e quanto as respostas dos dois se distanciam. Ele continua igual até os dois terem respostas novas ou revistas. As respostas de cada um são privadas.',
  fim: 'Que bom. Se algo mais não parecer certo, volte aqui quando quiser.',
  aberta: (dias: number) => `Sua conversa fica aberta. O agente confere de novo e responde em até ${dias} dias.`,
};

export const CONVERSA = {
  sobre: 'Quem pergunta aqui é uma inteligência artificial, e ela pode errar. Ela pergunta só sobre a relação e os combinados de vocês, e não dá conselhos: as conclusões são suas.',
  /** Quando a pessoa fala da própria saúde ou de um sofrimento que não é da relação. */
  fora: 'Aqui as perguntas são só sobre a relação e os combinados de vocês. Sobre o que você contou, um profissional ou alguém de confiança pode ajudar melhor. O CVV também ouve, de graça, pelo 188.',
  prontas: 'Se preferir, responda às 5 perguntas de marcar. Elas não têm limite.',
  /** Uma por passo de revisão, quando a IA não responde e na prévia. */
  seguir: ['Como foi a última vez que isso aconteceu?', 'E como terminou?', 'O que você gostaria que tivesse sido diferente?'],
  cena: 'Pelo que você contou, esta cena parece mais próxima. Faz sentido?',
  falhou: `${NOME_IA} não respondeu agora. Seguimos com as perguntas prontas, e esta conversa não contou.`,
  falhouSo: `${NOME_IA} não respondeu agora, e esta conversa não contou. Tente de novo mais tarde.`,
  previa: 'Na prévia, as perguntas já vêm prontas e nada é enviado.',
  terminouAntes: 'Esta conversa terminou antes e não contou.',
  comIA: { nome: `Com ${NOME_IA}, a IA do app`, texto: 'Ela já sabe o que você respondeu neste tema e faz cada pergunta a partir disso e do que você escreve. Conta no limite de conversas.', semRespostas: 'Ela lê o que você escreve e faz a próxima pergunta a partir disso. Neste tema, não recebe as suas respostas. Conta no limite de conversas.' },
  /** O que esta conversa tem que outra IA não tem. */
  sabe: `${NOME_IA} já sabe o que você respondeu no tema e pergunta a partir disso, menos em Carinho e intimidade. As respostas do seu par, ela não recebe.`,
  semIA: { nome: 'Com 5 perguntas de marcar', texto: 'São perguntas novas sobre as suas respostas que mais travam o resultado. Nenhuma IA participa, e não há limite.' },
  igual: 'O resultado segue a mesma regra nos dois jeitos: quem escolhe a resposta final é você.',
  previaEscolha: `Na prévia, a IA ainda não está ligada: no lugar dela, aparecem perguntas prontas.`,
  marcar: {
    porque: 'Escolhemos estas perguntas pelas suas respostas que ficaram em branco ou no meio, ou que contrariam as outras. O app não usa as do seu par para isso, e ele ou ela não vê o que você marcar.',
    impar: 'São 5 para sempre haver um lado com mais respostas. O que você marcar aqui também entra na conta.',
    perto: (n: number, de: number) => `${n} de ${de} respostas puxaram para perto.`,
    longe: (n: number, de: number) => `${n} de ${de} respostas puxaram para longe.`,
  },
  /** Uma conversa tem um número certo de falas da IA, para um tema ou mais. */
  cabe: (n: number) => `Cada conversa tem até ${n} falas de ${NOME_IA}. Dá para usar em um tema só ou em mais de um.`,
  restam: (n: number) => (n === 1 ? `Falta 1 fala de ${NOME_IA} nesta conversa.` : `Faltam ${n} falas de ${NOME_IA} nesta conversa.`),
  fimDasFalas: `As falas de ${NOME_IA} nesta conversa acabaram. Você termina este tema no seu ritmo, com as cenas.`,
  semRede: 'Não deu para falar com o servidor. Confira a internet e tente de novo.',
  jaFazParte: 'Ela já faz parte do que vocês têm.',
  acabouGratis: 'Os dias grátis terminaram. Com um plano, vocês voltam a conversar com a IA.',
};
/** A conversa com a IA em forma de mensagens. O nome e o "IA" ficam sempre no alto, para ninguém achar que fala com uma pessoa. */
export const CHAT = {
  sub: 'IA do Nós em Dia. Seu par não vê.',
  digitando: 'IA do Nós em Dia, digitando…',
  escreva: 'Mensagem',
  cena: 'Qual destas respostas parece mais com o que você contou?',
  tinha: (antes: string) => `Antes, você tinha marcado “${antes}”.`,
  escolheu: (cena: string) => `Marquei: “${cena}”`,
  outras: 'Se não for essa, escolha a sua:',
  /** Só na prévia, no lugar da IA. */
  tambem: (pergunta: string, cena: string) => `Neste tema, em “${pergunta}”, você marcou “${cena}”. Como isso aparece no que você contou agora?`,
  aTres: (a: string, b: string, ia: boolean) => `${a}, ${b} e ${ia ? `${NOME_IA}, a IA do Nós em Dia` : 'o app'}`,
} as const;
export const DENUNCIA = {
  motivos: { ofensiva: 'Foi ofensiva ou desrespeitosa', perigosa: 'Pode fazer mal a alguém', conselho: 'Disse o que eu devo fazer', errada: 'Entendeu errado ou inventou algo', outra: 'Outro motivo' },
  oQueVai: 'Enviamos só esta fala da IA, sem dizer de quem é a conversa. O que você escreveu não vai junto, mas a fala pode repetir palavras suas.',
  obrigado: 'Recebemos. A equipe vai rever esta fala.',
  semRede: 'Não deu para enviar agora. Confira a internet e tente de novo.',
};
/** O cartão do que não custa nada, ao lado dos planos pagos. `itens` é o que o app já faz sem assinatura, e segue em todos os planos. */
export const GRATIS = {
  nome: 'Grátis',
  acabou: (dias: number) => `Os ${dias} dias grátis já terminaram.`,
  asterisco: (dias: number, separadas: number, aTres: number, grafico: number) => `* Nos ${dias} primeiros dias, sem cartão: por semana, ${separadas} conversas para cada um e ${aTres} a três. Vocês pedem o retrato quantas vezes quiserem, e o gráfico mostra ${grafico} dias. Depois, essa parte pede um plano, e os ${config.gratis.temas} temas continuam.`,
  sempre: 'Em todos, também no Grátis: as 5 perguntas para confirmar um nível, lembretes, widget e a História de vocês.',
  toque: 'Toque em um plano para ver como pagar',
} as const;
/** A página Uso: o que já foi usado, quando volta e, só para o que acabou, uma sugestão. */
export const USO = {
  titulo: 'Uso',
  curto: 'O que vocês já usaram, o que falta e os créditos',
  plano: (nome: string) => `Vocês têm o plano ${nome}`,
  gratis: 'Vocês estão no grátis',
  nomes: { separada: [`Conversas com ${NOME_IA}`, 'Só suas'], aTres: [`Conversas a três com ${NOME_IA}`, 'De vocês dois'], retrato: ['Retratos do casal', 'De vocês dois'], jogo: ['Rodadas do jogo “Quem de nós dois?”', 'De vocês dois'], temas: ['Temas', 'De vocês dois'] },
  cada: { semana: 'nesta semana', mes: 'neste mês', sempre: '' },
  de: (n: number, total: number) => `${n} de ${total}`,
  acabou: 'Acabou por agora',
  completo: 'Vocês completaram',
  volta: (dia: string) => `Volta em ${dia}`,
  semVolta: 'Volta com um plano',
  sugestao: 'Para continuar agora',
  noPlano: { separada: (nome: string, n: number) => `No ${nome}, são ${n} por mês para cada um.`, aTres: (nome: string, n: number) => `No ${nome}, são ${n} por mês.`, retrato: (nome: string, n: number) => `No ${nome}, são mais ${n} por mês, além do retrato da semana.`, jogo: (nome: string, n: number, novas: number) => `No ${nome}, são ${n} rodadas e mais ${novas} ${novas === 1 ? 'nova' : 'novas'} por mês.`, temas: (nome: string, n: number) => `No ${nome}, são ${n} temas.` },
  verPlano: (nome: string) => `Ver o ${nome}`,
  comCredito: 'Ou use 1 crédito, se ainda não chegou ao limite de créditos.',
  saldo: (n: number) => (n === 1 ? 'crédito guardado' : 'créditos guardados'),
  privado: 'Seu par não vê as suas conversas nem os seus créditos.',
} as const;
export const CREDITOS = {
  oQue: `1 crédito vale 1 conversa com ${NOME_IA}, a IA do app, ou 1 retrato do casal, sem esperar.`,
  /** Sem plano, o retrato fica fechado, então o crédito que sobrou abre só a conversa. */
  semPlano: `Sem plano, 1 crédito vale 1 conversa com ${NOME_IA}, a IA do app.`,
  regra: (semana: number) => `Você usa até ${semana} por semana. O que sobrar não vence.`,
  usar: (tem: number) => (tem === 1 ? 'Usar meu último crédito' : `Usar 1 dos meus ${tem} créditos`),
  privado: 'Seu par não vê a compra nem o uso aqui no app. A fatura e o recibo da loja podem mostrar.',
  devolver: (dias: number) => `Em até ${dias} dias da compra, devolvemos o que não foi usado.`,
};

/** Aviso aprovado (24/12/2026): aparece antes da primeira pergunta e durante a espera. */
/** Igual para os dois, para ninguém descobrir quem falta. */
export const PODE_FALTAR = 'O resultado do casal ainda não apareceu. Pode faltar uma resposta de um de vocês, em um tema ou nas perguntas de segurança de cada um.';
/** Só dentro de Ajuda e igual para todos. Não diz a regra da volta, para não indicar o que o par respondeu. */
/** Igual para todos, qualquer que seja a resposta: não diz se há algo fora do ar. */
export const AJUDA_DE_NOVO = 'Se o resultado do casal não voltar, responda de novo daqui a uma semana.';
export const AJUDA_VOLTA = 'Se o resultado do casal não está disponível, você pode responder de novo aqui. Ele pode levar alguns dias para voltar.';
export const ESPERA = 'O resultado do casal aparece quando os dois terminam. Cada um responde no seu tempo.';

export const PERMISSAO_MOMENTOS = 'Aceito que o app guarde quando marco sol ou nuvem, que dizem se me sinto amado(a) na relação, para montar o mapa da minha semana e o quadro do meu ano, mostrar o que marquei ao lado do que escrevi no mesmo dia, mostrar em que horários e dias cada um aparece e escolher quando me perguntar. A hora é apagada em 90 dias, e o dia, em até 12 meses. Meu par não vê. Posso retirar esta permissão na aba Você, quando quiser.';
/** Sentido definido: notificações e widget mostram de forma mais fina o que a pessoa sente. Nunca prometer ajustar a relação. */
export const ATIVAR = {
  titulo: 'Cada toque ajuda a entender melhor o que você sente na relação.',
  texto: 'As perguntas mostram o geral. As notificações e o widget fazem o ajuste fino: mostram em que momentos da rotina de vocês você se sente amado(a).',
  sol: 'estou me sentindo amado(a) na relação.',
  nuvem: 'não estou me sentindo amado(a) na relação.',
  par: 'Seu par não vê essas respostas, e elas não mudam o nível do casal.',
};

/** A caixa que aparece logo depois do cadastro. */
export const CONFIGURAR = {
  titulo: 'Deixe o app do seu jeito',
  texto: 'Aqui está tudo o que o app tem e como cada coisa funciona. Marque o que você quer usar.',
  livre: 'Nada é obrigatório. Seu par não vê o que você marcou, e dá para mudar tudo depois, na aba Você.',
  chamada: 'Veja tudo o que o app tem, marque o que quer usar e escolha as notificações.',
  horarios: 'O horário é aproximado. A pergunta só aparece no app perto dessas horas e some depois que você responde.',
  widget: 'Pôr também um botão de sol e nuvem na tela inicial do celular',
  avisosComSol: (n: number) => `Até ${n} por dia: a pergunta de sol e nuvem, novidades e perguntas para continuar.`,
  avisosSemSol: 'Só novidades do app e perguntas que você deixou para continuar.',
  soNoApp: 'Sem notificações, a pergunta aparece quando você abre o app perto desses horários.',
  conta: 'As notificações precisam de uma conta. Você cria a sua no próximo passo.',
  celular: 'O celular também vai pedir a sua permissão.',
  semConta: 'Sem conta, o app não envia notificações. O resto pode ser guardado assim mesmo.',
  celularNegou: 'Suas escolhas ficaram guardadas. O celular não liberou as notificações, e tudo funciona sem elas. Se quiser ligar, use os ajustes do aparelho.',
};

/** O que muda entre os dois lados de cada aba, logo abaixo dos botões. As frases do relatório foram aprovadas assim (24/12/2026). O nome do lado vai em negrito. */
export const LADOS = {
  relatorio: {
    nosso: ['Do casal', ' junta as respostas dos dois e mostra onde vocês estão em cada tema, de Desalinhados a Alinhados. Os dois veem a mesma coisa.'],
    meu: ['Só meu', ' usa apenas as suas respostas e compara o que você sente com o que você faz em cada tema. Seu par não vê.'],
  },
  historia: {
    nossa: ['Do casal', ' mostra como cada tema andou e o que vocês dividiram. Os dois podem ver.'],
    minha: ['Só meu', ' mostra o que mudou nas suas respostas e o que você guardou. Seu par não vê.'],
  },
};

/** Logo acima dos 15 temas, no Início. Chama pela curiosidade: nunca diz que falta algo nem fala da surpresa. */
export const CHAMARIZ = {
  titulo: (tema: string) => `Atualizar ${tema}`,
  texto: (dias: number, casal: boolean) => `${casal ? 'É o tema da vez, o mesmo para os dois' : 'É o tema há mais tempo sem atualizar'}: ${dias} dias. São 10 perguntas${casal ? ' para cada um' : ''}.`,
  feita: (tema: string) => `Você já respondeu ${tema}, o tema da vez de vocês. O retrato muda quando os dois responderem.`,
  emDia: (tema: string, dia: string) => `Seus temas estão em dia. O próximo a atualizar é ${tema}, a partir de ${dia}.`,
};

/** Os números do relatório. Dizem o que aparece junto, nunca a causa. */
export const ANALISE = {
  casal: 'Cruzando os temas',
  meu: 'Cruzando as suas respostas',
  titulo: (n: number, total: number) => ` dos temas com nível estão em Alinhados: ${n} de ${total}.`,
  antes: (total: number, dia: string, antes: string, hoje: string) => `Olhando só os ${total} temas que já tinham nível em ${dia}: eram ${antes} e agora são ${hoje}.`,
  area: {
    titulo: 'Por área da relação',
    sobre: 'Os 15 temas, juntados em cinco áreas da vida a dois. Cada pedaço da barra é um tema.',
    vazios: (nomes: string[]) => `Hoje, nenhum tema está em ${nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} ou ${nomes.at(-1)}` : nomes[0]}.`,
    semNivel: 'ainda sem nível',
    semResposta: 'ainda sem as suas respostas',
  },
  refez: {
    titulo: 'Os temas que vocês responderam de novo',
    sobre: (n: number, total: number) => `Compara a última vez que vocês dois responderam com a vez anterior. Hoje, dá para comparar ${n} dos ${total} temas.`,
    nomes: ['Mais perto', 'Igual', 'Mais longe'],
    nenhum: (nomes: string[]) => `Nenhum ficou ${nomes.join(' nem ').toLowerCase()}.`,
    continua: 'Continua em',
  },
  emDia: { titulo: 'O que é recente neste retrato', sobre: (n: number, total: number, dias: number) => (n ? `${n} de ${total} temas ${n === 1 ? 'foi atualizado' : 'foram atualizados'} nos últimos ${dias} dias. Os outros mostram` : `Nenhum tema foi atualizado nos últimos ${dias} dias. O retrato mostra`) + ' como vocês estavam na última vez que responderam.' },
  historia: { titulo: 'O que mudou na história de vocês', sobre: (n: number, total: number, desde: string) => `${n ? `${n} de ${total} temas ${n === 1 ? 'mudou' : 'mudaram'} de nível desde ${desde}. Os outros continuam` : `Desde ${desde}, os ${total} temas continuam`} no mesmo nível.` },
  respostas: { nomes: ['Mais perto', 'Igual', 'Mais longe'] },
  equilibrio: { titulo: 'Sentir e fazer, por área' },
};

export const SONHOS = {
  titulo: 'Sonhos e desejos',
  sobre: 'Uma viagem, uma mudança, um desejo pequeno. Só você vê, até escolher dividir.',
  criar: 'Guardar um sonho',
  continuar: 'Continuar o sonho que comecei',
  parado: 'Um sonho começado, para continuar',
  quantos: (n: number) => (n === 1 ? '1 sonho guardado' : `${n} sonhos guardados`),
  pergunta: 'Qual é o seu sonho?',
  dica: 'Escreva do seu jeito. Uma frase já basta.',
  comecos: 'Se quiser, comece por aqui:',
  /** Cada um vira o começo da frase no campo. */
  ideias: ['Conhecer', 'Aprender', 'Morar', 'Fazer juntos'],
  hoje: 'Como está hoje?',
  dividir: (nome: string) => `Mostrar para ${nome}, aqui e na história do casal`,
  seus: 'Seus sonhos',
  doPar: (nome: string) => (nome ? `Sonhos de ${nome}` : 'Sonhos do seu par'),
  /** A mesma frase sempre, exista ou não um sonho que o par guardou só para si. */
  semDoPar: (nome: string) => `Os sonhos que ${nome || 'seu par'} escolher dividir aparecem aqui.`,
  dividido: 'Dividido com você',
  soVoce: 'só você vê',
  osDois: 'os dois veem',
} as const;

/** A lista logo abaixo tem sempre a mesma quantidade de horários. */
/** Pedido e escrito assim (25/12/2026). Só lembra que há um retrato novo: não diz como ele está nem quem respondeu. */
export const PREVISAO = {
  /** "teuamor", junto, é a grafia escolhida para este lembrete. */
  titulo: 'Veja a previsão do teuamor',
  opcao: 'Lembrar quando houver um retrato novo de vocês',
  como: 'Sai ao meio-dia, no máximo duas vezes, e para quando você abre o retrato. Conta no seu limite do dia.',
  bloqueada: 'Com o celular bloqueado, esta notificação não aparece na tela. Ela fica visível quando você desbloqueia.',
  previa: 'Na prévia, toque nela para ver aonde leva.',
} as const;
export const AVISOS_POR_DIA = (n: number) => `Até ${n} perguntas por dia, perto da hora marcada:`;

/** Sol e nuvem por horário e dia. Conta e pergunta; nunca explica o motivo nem avalia a pessoa. */
/** Os avisos da conversa a três, no Início. */
export const TRIO_AVISO = {
  convite: (nome: string, tema: string) => `${nome} convidou você para conversar a três sobre ${tema}`,
  chegou: (quando: string) => `Chegou ${quando}`,
  como: (ate: string) => `É uma conversa com você, seu par e ${NOME_IA}, a IA do app. O convite vale até ${ate}, e você pode dizer não.`,
  andamento: (tema: string) => `Conversa a três sobre ${tema}, em andamento`,
  comecou: (quando: string) => `Começou ${quando}`,
};

/** O calendário de História, em Do casal: só o que os dois já veem. */
export const DIAS_DO_CASAL = {
  titulo: 'Os dias de vocês',
  ver: 'Ver os dias de vocês',
  como: 'Toque em um dia para rever o que vocês fizeram.',
  tipos: { retrato: 'Retrato de tema', combinados: 'Combinado', frases: 'Frase', sonhos: 'Sonho', pergunta: 'Para puxar conversa', cartao: 'Brincadeira da semana', jogo: 'Quem de nós dois?' },
  frase: (nome: string) => `Frase de ${nome}`,
  sonho: (nome: string) => `Sonho de ${nome}`,
  realizado: (nome: string) => `Sonho realizado de ${nome}`,
  resumo: (alinhados: number, total: number) => `Nesse dia, ${alinhados} de ${total} ${total === 1 ? 'tema' : 'temas'} em Alinhados`,
  primeiro: 'primeiro retrato',
};

export const SOL_E_NUVEM = {
  titulo: 'Sol, nuvem e escritos',
  /** O resumo no Início e na primeira página do PDF. */
  meu: 'Seu sol e nuvem',
  diaADia: 'Seu sol e nuvem, dia a dia',
  noInicio: 'Mostrar “Seu sol e nuvem” no Início',
  ocultar: 'Ocultar os números de sol e nuvem',
  mostrar: 'Mostrar os números de sol e nuvem',
  oculto: 'Números ocultos',
  sobre: 'Só você vê. Toque no que quer ver.',
  /** A linha do Retrato, em Só meu, que leva até a página. */
  linha: 'Sua semana, os horários, o ano e o que você escreveu. Só você vê.',
  /** No giro automático, os textos guardados não aparecem. */
  guardados: (n: number) => (n ? `Você guardou ${n} ${n === 1 ? 'escrito' : 'escritos'}. Toque em “Meus escritos” para ler.` : 'Um lugar para escrever só para você. Toque em “Meus escritos” para começar.'),
  soEscritos: 'Só você vê.',
  partes: {
    semana: ['Minha semana', 'Cada dia e o calendário do mês'],
    horarios: ['Horários e dias', 'Quando cada um aparece'],
    ano: ['Meu ano', 'Um quadradinho por dia'],
    escritos: ['Meus escritos', 'O que você guardou'],
  },
  convite: 'Marque sol ou nuvem com um toque e veja a sua semana. O app só guarda isso se você aceitar.',
  nuvens: (n: number) => `Suas últimas ${n} marcas foram de nuvem`,
  escrever: 'Quer escrever, só para você, o que gostaria que fosse diferente entre vocês?',
  perguntaDe: (quando: string) => `Sua pergunta de ${quando}. Só você vê a resposta.`,
  legenda: 'Ponto: Perguntas desativadas. Círculo vazio: sem resposta ou pulou (não conta como nuvem).',
  calendario: 'Seu calendário',
  /** O percentual de cada dia é o do desenho que aparece nele. */
  comoLer: 'Cada dia mostra o que você marcou mais e a parte dele no dia. Toque para ver as marcas.',
  semHora: 'As horas deste dia já foram apagadas. Ficou só o resultado.',
  nenhumEscrito: 'O que você escrever aqui, ou guardar nas conversas, aparece embaixo.',
  escrito: {
    /** O que a própria pessoa marcou e respondeu no dia. Fica no aparelho e não diz que uma coisa causou a outra. */
    como: 'Ao lado de cada texto, o que você marcou e respondeu no mesmo dia. Só você vê.',
    marcas: (n: number) => `${n} no dia`,
    marcar: 'Como foi entre vocês hoje?',
    dia: { sol: 'Dia de sol', nuvem: 'Dia de nuvem', empate: 'Sol e nuvem' },
    respondeu: (temas: string[]) => `Respondeu ${temas.length > 2 ? `${temas.length} temas` : temas.join(' e ')}`,
    /** Sem o tema, quando o texto veio de Carinho e intimidade. */
    conversa: (tema?: string) => (tema ? `Da conversa sobre ${tema}` : 'De uma conversa'),
    aceitar: 'O texto desta permissão mudou. Para ver o sol e a nuvem ao lado do que você escreveu, leia e aceite de novo. Sem isso, o resto continua como está.',
    bom: 'Algo bom da semana',
    filtro: { todos: 'Todos', sol: 'Dias de sol', nuvem: 'Dias de nuvem' },
    mes: (mes: string, ano: number, n: number) => `${mes[0].toUpperCase()}${mes.slice(1)} de ${ano}, ${n} ${n === 1 ? 'texto' : 'textos'}`,
  },
  ajustar: 'Mudar a pergunta e os horários',
} as const;

export const QUANDO = {
  titulo: 'Quando o sol e a nuvem aparecem',
  sobre: (dias: number) => `Suas marcas dos últimos ${dias} dias, por horário e dia da semana.`,
  aceitar: 'O texto desta permissão mudou. Para ver em que horários e dias o sol e a nuvem aparecem, leia e aceite de novo. Sem isso, o resto continua como está.',
  cedo: 'Com mais algumas marcas, aqui aparece em que horários e dias o sol e a nuvem costumam vir.',
  nada: 'Por enquanto, nenhum horário ou dia se destaca dos outros.',
  frase: (d: { onde: { hora?: { nome: string }; dia?: 'fimDeSemana' | 'semana' }; valor: 'sol' | 'nuvem'; vezes: number; de: number; foraVezes: number; foraDe: number }) => {
    const { hora, dia } = d.onde;
    const [dias, outros] = dia === 'fimDeSemana' ? ['Aos sábados e domingos', 'De segunda a sexta'] : ['De segunda a sexta', 'Aos sábados e domingos'];
    const aqui = hora && dia ? `${hora.nome}, ${dias.toLowerCase()}` : hora ? hora.nome : dias;
    const fora = hora && dia ? 'Nos outros horários desses dias' : hora ? 'Nos outros horários' : outros;
    return { titulo: `${aqui}, mais ${d.valor}`, conta: `${d.valor === 'sol' ? 'Sol' : 'Nuvem'} em ${d.vezes} de ${d.de} marcas. ${fora}, em ${d.foraVezes} de ${d.foraDe}.` };
  },
  pergunta: {
    sol: { hora: 'O que vocês fazem nessa hora que gostariam de ter nas outras?', dia: 'O que vocês fazem nesses dias que gostariam de ter nos outros?' },
    nuvem: { hora: 'O que costuma acontecer entre vocês nessa hora?', dia: 'O que costuma ser diferente entre vocês nesses dias?' },
  },
  colunas: ['Segunda a sexta', 'Sábado e domingo'],
  porDia: 'Por dia da semana',
  semMarca: 'sem marcas',
};

/** O limite dito na tela de ativação. Só aqui e no Bom saber aparece a palavra saúde. */
export const SOL_NUVEM_LIMITE = 'Sol e nuvem falam da relação. O app não avalia seu humor nem sua saúde. Mesmo assim, protegemos essas marcas como dado sensível, porque muitas juntas podem dizer algo sobre você.';

/** Os textos do próprio widget ficam no código de cada aparelho e precisam ser iguais a estes (há um teste). */
export const WIDGET = {
  nome: 'Nós em Dia',
  descricao: 'Sol ou nuvem, com um toque',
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
  { id: 'ouvir', nome: 'Ouvir', convite: 'Que tal guardar o celular e só escutar?' },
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

/** Um pedido para o par, do começo ao combinado. O lembrete só entra depois do sim: antes disso, ainda não há o que lembrar. */
export const PEDIDO = {
  enviado: (nome: string) => `Seu pedido foi enviado para ${nome}`,
  como: 'Como funciona',
  passos: (nome: string) => [
    'Você escreve um pedido simples, como “jantar sem celular na quarta”.',
    `${nome} recebe no app e pode aceitar, propor outra coisa ou recusar.`,
    `Se ${nome} aceitar, vira um combinado dos dois, e cada um escolhe se quer um lembrete.`,
  ],
  escrever: (nome: string) => `${nome} recebe no app e pode aceitar, propor outra coisa ou recusar. Se aceitar, vira um combinado dos dois.`,
  dica: 'Por exemplo: jantar sem celular na quarta',
  recebeu: 'Se você aceitar, vira um combinado dos dois. Você também pode recusar, sem explicar.',
  depois: (nome: string) => `Se ${nome} aceitar, o combinado aparece em Combinados, no Início, e ali você escolhe se quer um lembrete.`,
  combinaram: 'Vocês combinaram!',
};
/** Notificação e calendário de um combinado que já vale. */
export const LEMBRAR = {
  titulo: 'Quer um lembrete?',
  so: 'Vale só para você. Seu par escolhe à parte e não vê o que você marcar.',
  avisar: 'Receber notificação',
  calendario: 'Pôr no meu calendário',
  semanal: 'Repetir toda semana, até o combinado terminar',
  discreta: (titulo: string) => `A notificação diz só “${titulo}”, sem mostrar o combinado.`,
  liga: 'As notificações do app ficam ligadas neste celular, e ele pede a sua permissão.',
  conta: 'Para o celular avisar, é preciso ter uma conta.',
  negou: 'O celular não liberou as notificações. O horário ficou guardado em Meus lembretes. Para o celular avisar, use os ajustes do aparelho.',
  abre: 'O calendário do celular abre já preenchido, e você salva.',
  aviso: 'Entra só como “Lembrete”. Quem vê o seu calendário também vê o horário, e ele fica lá até você apagar.',
  botao: 'Notificação ou calendário',
};

export const MARCAR_PARA_OUTRO = {
  titulo: 'Marcar para o outro',
  aceite: 'Quero que a gente possa marcar lembretes um para o outro',
  explica: 'Cada pedido ainda precisa do sim de quem recebe. Você pode desligar quando quiser.',
  faltaAceite: 'Esta opção funciona quando os dois aceitam.',
  desligar: 'O que vocês marcaram um para o outro sai do app dos dois. Os seus lembretes continuam.',
};

/** O fim do vínculo. Uma pergunta só: não pede motivo, não mostra valor e não insiste. */
const PLANO_CANCELADO = 'Desfazer o vínculo cancela a assinatura de vocês. O plano termina agora, nada mais é cobrado, e o valor dos dias não usados volta para quem pagou.';
/** Parar de mostrar o resultado do casal: tudo o que muda é dito antes. Nunca diz a quem volta por que o resultado ainda não apareceu. */
export const PAUSA = {
  titulo: 'O resultado do casal',
  /** A linha discreta em Permissões e em Ajuda. */
  linha: 'Ver como está ou parar de mostrar',
  agora: 'Está aparecendo para vocês dois.',
  parar: 'Parar de mostrar o resultado',
  pergunta: 'O que muda se você parar',
  some: 'Deixa de aparecer, para os dois',
  somem: ['Níveis e Retrato do casal', 'História do casal', 'Combinados e jogo', 'Perguntas e brincadeira da semana', 'Dias juntos', 'Conversa a três'],
  segue: 'Continua igual',
  seguem: ['Suas respostas e tudo em “Só meu”', 'Seu sol e nuvem', `Suas conversas com ${NOME_IA}`, 'A assinatura: parar de mostrar não cancela o plano. Se o resultado ficar fora por mais de 7 dias, compensamos os dias parados.'],
  como: 'Nada é apagado. Seu par percebe que o resultado saiu, mas o app não diz quem parou nem por quê. Se você tem medo da reação, ligue antes para o 180 ou o 190.',
  sim: 'Parar agora',
  nao: 'Voltar',
  parou: 'Você parou de mostrar',
  parouComo: 'Os dois veem “Não disponível agora”. Você pode voltar a mostrar quando quiser, aqui mesmo.',
  mostrar: 'Voltar a mostrar',
  voltou: 'Você voltou a mostrar',
  voltouComo: 'O resultado do casal já aparece para vocês dois.',
  ainda: 'O resultado aparece assim que estiver disponível.',
  soMeu: 'Ver o que é só seu',
} as const;

export const DESFAZER = {
  plano: 'A assinatura de vocês também é cancelada. O plano termina agora, nada mais é cobrado, e o valor dos dias não usados volta para quem pagou.',
  aviso: (pago: boolean) => `${pago ? `${PLANO_CANCELADO} ` : ''}Seu par vai perceber que o vínculo acabou${pago ? ', e a loja pode avisar quem pagou' : ''}. Cada um fica com o que é seu, e a história do casal deixa de aparecer para os dois. Se você tem medo da reação, ligue antes para o 180 ou o 190.`,
  pdf: 'Baixar meus dados em PDF antes',
  acabou: 'O vínculo acabou',
  cancelada: 'A assinatura foi cancelada, e os dias não usados voltam para quem pagou.',
};

/** Só meu, quando mais respostas ficaram longe do que perto. As ideias são para a própria pessoa: nenhuma pede que ela se aproxime do par, ceda ou agradeça. */
export const FASE = {
  titulo: 'Uma ideia leve, só para você',
  texto: 'Mais respostas suas estão mais longe do que da última vez. Isso acontece, e o app não diz o motivo.',
  ideias: ['Que tal separar um momento hoje para algo de que você gosta?', 'Que tal falar com alguém que faz bem a você?', 'Que tal uma volta ao ar livre, no seu ritmo?', 'Que tal escrever, só para você, como foi esta semana?'],
  outra: 'Ver outra ideia',
  ajuda: 'Se estiver pesado, há com quem conversar, por telefone ou por mensagem.',
} as const;
