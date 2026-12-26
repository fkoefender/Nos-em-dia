import type { Casamento } from './casamento';
import type { Dia } from './inicioJuntos';
import type { MomentoRevisto } from './olhar';

export type Quem = 'A' | 'B';
export const outra = (q: Quem): Quem => (q === 'A' ? 'B' : 'A');

export type Cena = 0 | 1 | 2 | 3;
export type Resposta = {
  /** null quando a pessoa tocou em "Não sei" ou "Prefiro não responder". */
  cena: Cena | null;
  tipo: 'cena' | 'nao_sei' | 'prefiro_nao';
  /** Só durante a rodada. Somem quando ela termina, e fica apenas `ritmo`. */
  posicao?: number;
  ms?: number;
  versao: number;
};
/** Como a resposta foi tocada: em quanto tempo e em que lugar da lista. */
export type Ritmo = Pick<Resposta, 'ms' | 'posicao'>;
export type Rodada = {
  inicio: number;
  fim?: number;
  pulada?: boolean;
  respostas: Record<number, Resposta>;
  /** Cenas confirmadas na conversa separada ou corrigidas depois. A resposta original continua acima. */
  revistas: Record<number, Cena>;
  revisadoEm?: number;
  /** A pessoa trocou alguma resposta em Corrigir. */
  mudou?: true;
  /** Para que lado a maioria das respostas da revisão puxou. Decide quando o tema fica entre dois níveis. */
  lado?: 'perto' | 'longe';
  /** Quais das revistas vieram das perguntas de marcar. O texto delas está em `RETOMADA`, e não na pergunta original. */
  marcadas?: number[];
  /** Sinais de pressa ou repetição (0 a 2), sem tempo nem posição de cada resposta. */
  ritmo?: number;
  /** O mesmo sinal, nas perguntas de marcar da última vez. */
  ritmoNovas?: number;
};
export type GrupoPessoa = { rodadas: Rodada[]; versao: number };

export type Permissoes = { resultado: boolean; estatisticas: boolean; percurso: boolean; ia: boolean; intimidade: boolean; momentos: boolean };
/** Só o estado e a data. As respostas da checagem são usadas na hora e descartadas. */
export type Checagem = { em: number; risco: boolean };
export type Desejo = { id: string; texto: string; em: number; situacao: 'aberto' | 'caminho' | 'realizado' | 'mudou' | 'passou'; doCasal: boolean; /** Quando a pessoa mudou a situação pela última vez. */ mudouEm?: number };
/** Uma data que a pessoa guardou. `dia` é a primeira vez; `todoAno` repete no mesmo dia e mês. Fica só no aparelho até ela dividir. */
export type DataImportante = { id: string; nome: string; dia: Dia; todoAno: boolean; em: number; doCasal: boolean };
export type Guardado = { id: string; texto: string; em: number; escondido?: boolean; /** De onde veio: a conversa sobre um tema, ou a pergunta de algo bom da semana. Sem isto, foi escrito na própria página. */ de?: number | 'bom' };
export type Momento = { em: number; valor: 'sol' | 'nuvem' | 'pulou' | 'sem_resposta'; origem: 'notificacao' | 'widget' | 'app'; enviadoEm?: number; porque?: 'sorteio' | 'ia'; /** Momento da rotina em que o app perguntou. */ momento?: string; /** A pessoa pediu para perguntar de novo em 30 minutos. */ adiada?: boolean };
export type RespostaAviso = 'sol' | 'nuvem' | 'pulou' | 'adiar';
/** Um momento da rotina, com o nome e o horário que a pessoa deu. `hora` aceita meia hora: 7.5 = 7h30. */
export type MomentoRotina = { id: string; nome: string; hora: number };
/** Toque guardado pelo widget até o app abrir. */
export type ToqueDoWidget = { id: string; valor: 'sol' | 'nuvem'; em: number };
export type Lembrete = { id: string; texto: string; quando: number; origem: 'proprio' | 'par' | 'tarefa' | 'plano'; /** O aviso de uma data importante: a chave dela. */ data?: string; feito?: boolean; adiado?: boolean; gesto?: Gesto; semanal?: boolean; pedido?: string; /** Em pedido do par: ele autorizou pôr no calendário. Em combinado: a pessoa quis o horário no calendário dela. */ calendario?: boolean; /** Só em combinado: a pessoa não quis a notificação. */ semAviso?: boolean };
/** O que a pessoa escolhe para um combinado, só para si. `dia`: daqui a quantos dias. */
export type Lembrar = { avisar: boolean; calendario: boolean; dia: number; hora: number; semanal: boolean };
export type Gesto = 'perguntar' | 'ouvir' | 'junto' | 'agradecer';
/** Um passo da conversa separada, como a pessoa o deixou. */
export type Etapa = { texto: string; relato: string | null; sugerida: Cena | null; recado: string; falas?: { de: 'app' | 'pessoa'; texto: string; em?: number }[] };
/** `rodada`: fim da rodada de respostas a que a conversa se refere. */
export type CursoConversa = { rodada: number; modo: 'ia' | 'prontas'; conversa: string; passo: number; /** Só nas perguntas de marcar: as do tema, na ordem em que entram. */ fila?: number[]; /** Tempo e posição de cada uma. Somem quando as perguntas terminam. */ ritmo?: Record<number, Ritmo>; cenas: Record<number, Cena>; etapas: Record<number, Etapa>; escreveu: boolean };
/** O que a pessoa já escolheu em "Algo não parece certo?". Há um só por pessoa. `detalhe` e `quando` são a posição da opção; -1 é "outra coisa". */
export type CursoContestar = { em: number; passo: string; motivo?: string; g?: number; q?: number; detalhe?: number; quando?: number; texto: string; relato: string; falas: { minha: boolean; texto: string }[] };
export type Fala = { de: 'app' | 'pessoa'; texto: string; em: number };

export type PlanoId = 'essencial' | 'juntos' | 'completo';
export type Ciclo = 'mes' | 'ano';
/** `depois`: o plano menor que começa quando o mês já pago terminar. */
export type Assinatura = { plano: PlanoId; ciclo: Ciclo; em: number; /** O que foi pago pelo ano que começa em `em`, quando houve desconto. Sem isto, vale o preço cheio. */ paga?: number; /** O primeiro dia de plano, quando houve troca ou renovação sem parar: é dele que contam as rodadas novas do jogo. */ desde?: number; /** Paga nos dias grátis: começa quando eles terminam. */ espera?: true; depois?: { plano: PlanoId; em: number }; resposta?: 'mais_um_ano' | 'nao'; avisoVisto?: number; /** Dias a mais: o que sobrou do plano anterior, na troca para o anual, e o tempo em que o resultado ficou fora do ar. */ mais?: number };

/** Conta das conversas com IA. Sem tema, sem texto e sem motivo do fim: `app` cobre falha e segurança. */
export type Conversa = { id: string; em: number; falas: number; fim?: number; por?: 'app' | 'pessoa' | 'completa'; /** Quem usou um crédito para abrir. */ credito?: Quem };
export type Creditos = { compras: { id: string; em: number; quantidade: number; restam: number }[]; usos: { em: number; compra: string; conversa?: string }[] };

/** `em`: quando o código foi pedido. A hora de prazo conta de `confirmada`. */
export type Copia = { em: number; contato: string; situacao: 'codigo' | 'enviando' | 'enviada' | 'falhou'; erros?: number; confirmada?: number; enviada?: number; reservados?: true; senha?: string };

export type Pessoa = {
  apelido: string;
  /** A ordem das perguntas da semana no Retrato. Fica só no aparelho. */
  ordemPerguntas?: number[];
  /** O pedido da cópia completa por e-mail. Fica só no aparelho, com a senha do arquivo. */
  copia?: Copia;
  /** Tocou em Sair: o app fica coberto e sem avisos até entrar de novo. */
  saiu?: number;
  entrou: boolean;
  permissoes: Permissoes;
  logada: boolean;
  grupos: Record<number, GrupoPessoa>;
  checagens: Checagem[];
  checagemPendente: boolean;
  desejos: Desejo[];
  datas?: DataImportante[];
  /** Datas comemorativas que a pessoa não quer ver. */
  datasFora?: string[];
  guardados: Guardado[];
  momentos: Momento[];
  /** Aceitou o texto que inclui mostrar sol e nuvem por horário e dia. Quem aceitou só o texto antigo precisa aceitar este. */
  horarios?: boolean;
  /** Quando passou pela caixa de configuração do começo, tenha guardado ou não. */
  configurou?: number;
  /** O que ela marcou na lista da configuração. Só põe antes, para ela, o que marcou: fica no aparelho, o par não vê, e nada some por isso. */
  quero?: ItemId[];
  /** Aceitou o texto que inclui o quadro do ano. */
  quadroDoAno?: boolean;
  /** Aceitou o texto que inclui mostrar as marcas ao lado do que escreveu no mesmo dia. */
  diaNoEscrito?: boolean;
  /** O resultado de cada dia que já passou do prazo da hora. A chave é o dia, AAAA-MM-DD. */
  ano?: Record<string, DiaDoAno>;
  /** Se o retrato de cada tema parece com o casal. Fica no aparelho e não muda o nível. */
  parece?: Record<number, { em: number; valor: 'muito' | 'pouco' | 'nada' }>;
  /** A surpresa aberta em cada tema Alinhado, e de qual medição. Fica no aparelho. */
  surpresas?: Record<number, { em: number; i: number }>;
  /** A ideia aberta em cada tema que desceu, e de qual resultado. Fica no aparelho. */
  passinhos?: Record<number, { em: number; i: number }>;
  /** O que a pessoa escreveu em "Reveja momentos". Fica no aparelho. */
  olhares?: MomentoRevisto[];
  /** O que a pessoa tirou de "O que vocês mais combinam", como `pedido:assunto`. Fica no aparelho. */
  foraDosCombinados?: string[];
  /** Quantas vezes a pessoa tocou no cartão de cada semana, até fechar a parte dela. */
  contagens?: Record<number, number>;
  /** O que os dois responderam e esta pessoa já abriu. */
  juntosAbertos?: string[];
  /** Textos deixados pela metade, por tela. */
  rascunhos?: Record<string, { em: number; valor: unknown }>;
  lembretes: Lembrete[];
  /** Notificações já marcadas no aparelho e ainda sem resposta. */
  agenda: { em: number; tipo: 'momento' | 'pergunta' | 'plano' | 'junto' | 'previsao' | 'uniao'; /** O tema do retrato novo. */ g?: number; porque: 'sorteio' | 'ia'; momento?: string; /** Qual aviso de "Um tempo para vocês", e de que semana. */ junto?: AvisoJunto; vez?: number; /** Horário do primeiro envio, quando a pergunta foi adiada. */ adiadaDe?: number }[];
  /** `conferido`: última vez que a pessoa disse, no app, se quer receber menos ou continuar. */
  avisos: { /** Lembrete de retrato novo. Vem ligado com as notificações. */ previsao?: boolean; /** Avisos de "Um tempo para vocês", que a pessoa liga à parte. */ juntos?: Junto['tipo'][]; ligados: boolean; desde?: number; porDia: number; rotina: MomentoRotina[]; conferido?: number; /** Quando o app perguntou pela última vez se a pessoa quer receber menos. */ perguntouMenos?: number; /** Texto da notificação: da lista ou escrito pela pessoa. Fica no aparelho e nunca vai para IA, servidor ou estatística. */ pergunta?: string };
  /** Próximo passo que a própria pessoa escolheu no fim da sessão. */
  plano?: { feitas: string[]; temasNoInicio: number; semResposta: number };
  /** Conversas separadas com IA. Só a própria pessoa vê a conta. */
  uso?: Conversa[];
  /** Primeiro dia no app, para a história. */
  desde?: number;
  creditos?: Creditos;
  /** Os temas do grátis que esta pessoa escolheu, e quando. */
  escolhidos?: { temas: number[]; em: number };
  /** Os temas a mais, no plano que abre só parte deles. */
  escolhidosNoPlano?: { temas: number[]; em: number };
  /** Avisos do Início que a pessoa já fechou. Ficam no aparelho. */
  avisosFechados?: string[];
  /** O último dia em que a pessoa viu a barra de Dias juntos, AAAA-MM-DD: é de onde ela sai na próxima vez. Fica no aparelho. */
  diasVistos?: string;
  /** Já respondeu ao primeiro ano, nesta conta. Só diz isso, nunca a data nem se foi igual à do par. */
  uniaoRespondida?: true;
  /** Falso quando a pessoa não quer o próprio sol e nuvem no Início. */
  solNoInicio?: boolean;
  /** De quem pagou. O par usa o mesmo plano. */
  assinatura?: Assinatura;
  /** Hora da primeira cópia do link do convite. Só quem copiou vê. Não recomeça. */
  minuto?: { em: number; cumprido?: boolean };
  /** Dias grátis ganhos pelo convite, uma vez por pessoa. Nunca são retirados. */
  semanaExtra?: { dias: number; vista?: boolean };
  /** Já usou os dias grátis em um vínculo que acabou: a semana do convite não é oferecida nem anunciada de novo. */
  gratisAntes?: true;
  /** Quem aceitou com o minuto correndo confirma depois desta hora se mantém o uso das respostas. */
  conferirUso?: number;
  /** Falso quando a pessoa desliga movimento e vibração. */
  efeitos?: boolean;
  /** Pede o desbloqueio do celular para abrir o app, e esconde o app nas fotos da tela e na lista de abertos. Ficam só no aparelho e nascem desligados. */
  trava?: boolean;
  esconde?: boolean;
  /** Quando a pessoa escolheu seguir sem e-mail, já avisada de que pode perder tudo. */
  semEmail?: number;
  /** Textos de descoberta já mostrados, por ocasião. */
  vistos?: Partial<Record<string, number[]>>;
  /** Data do último retrato que esta pessoa abriu, por tema. */
  abertos?: Record<number, number>;
  /** Data do primeiro relatório que esta pessoa abriu, para saber quando ela abre outro. Fica no aparelho. */
  primeiroRelatorio?: number;
  selos?: string[];
  /** Contestações em aberto e a visão da pessoa ao lado do resultado. Só ela vê. */
  conferencias?: { grupo: number; texto: string; em: number }[];
  visoes?: Record<number, { texto: string; em: number }>;
  conversas: Record<number, { em: number; falas: Fala[]; curso?: CursoConversa }>;
  contestando?: CursoContestar;
};

export type Nivel = 'alinhados' | 'afastando' | 'desalinhados';
/** O nível como o casal lê. O do meio, `afastando`, só existe no cálculo: na tela ele é sempre Alinhando ou Desalinhando. */
export type Passo = Exclude<Nivel, 'afastando'> | 'alinhando' | 'desalinhando';
export type Publicado = {
  nivel: Nivel | null;
  estado: 'nivel' | 'a_confirmar' | 'pode_mudar' | 'sem_nivel';
  palpavel: boolean;
  em: number;
  base: Record<Quem, number>;
  /** Quantas rodadas cada pessoa tinha quando este nível saiu. */
  rodadas: Record<Quem, number>;
  /** As rodadas do último nível que entrou no histórico. */
  marco?: Record<Quem, number>;
  /** O alinhamento na última medição que entrou no histórico, para saber se subiu ou caiu. Uso interno, como as notas. */
  alinhamento?: number;
  /** Uso interno do cálculo. Nunca sai para a tela; veja `visaoDoCasal`. */
  notas: Record<Quem, number>;
};

export type Pedido = {
  id: string;
  de: Quem;
  texto: string;
  em: number;
  situacao: 'enviado' | 'aceito' | 'recusado' | 'outra_proposta';
  proposta?: string;
  tipo: 'tarefa' | 'lembrete';
  quando?: number;
  calendario?: boolean;
  /** Só quem marcou vê. Não avisa quem pediu e não entra em relatório nem em contagem do casal. */
  feitaEm?: number;
  obrigado?: { texto: string; em: number; visto?: boolean };
};
export type DiaDoAno = 'sol' | 'nuvem' | 'empate';
/**
 * Algo que os dois fazem separados e abrem juntos. A parte de cada um só chega ao outro quando as duas existem:
 * antes disso, o servidor diz apenas que ela existe. `vez` conta as perguntas ou as semanas desde 1970.
 */
export type AvisoJunto = 'pergunta' | 'marcar' | 'fechar';
export type Junto = { id: string; tipo: 'pergunta' | 'cartao' | 'jogo'; vez: number; /** Posição na lista de textos. */ tema: number; partes: Partial<Record<Quem, ParteJunto>> };
/** `cartas`, só no jogo: quem a pessoa marcou em cada uma. 0 é A, 1 é B e 2 são os dois. */
export type ParteJunto = { em: number; texto?: string; n?: number; cartas?: number[] };
export type Frase = { id: string; de: Quem; texto: string; em: number; grupo: number };

export type FalaTrio = { quem: Quem | 'app'; texto: string; em: number };
export type Trio = {
  grupo: number;
  convidou: Quem;
  em: number;
  aceito: boolean;
  passo: number;
  falas: FalaTrio[];
  pausaAte?: number;
  fim?: number;
  /** Encerrada por sinal de violência: as duas pessoas veem a mesma tela com contatos. */
  contatos?: boolean;
  /** Quem convidou quis usar um crédito. */
  credito?: boolean;
  /** Conversa da conta do casal, quando a IA participa. */
  conversa?: string;
  /** Pergunta que a IA escreveu para o passo atual. Sem ela, vale a do roteiro. */
  pergunta?: { passo: number; texto: string };
};

export type Dividido = { plano: PlanoId; ciclo: Ciclo; em: number; pagou: Partial<Record<Quem, number>>; abriu?: number; ate?: number; /** Pago nos dias grátis: começa quando eles terminam. */ espera?: true; /** A primeira parte foi paga por quem convida, antes de o par chegar. */ noConvite?: true; mais?: number };
export type Casal = {
  ofertaAdiada?: boolean;
  conversasATres?: number;
  conversas?: Conversa[];
  relatoriosComCredito?: number[];
  /** Guardados sozinhos no domingo: valem como o relatório da semana. */
  relatoriosDeDomingo?: number[];
  /** Vem do servidor no lugar do motivo: pausa, segurança e espera são iguais para o app. */
  indisponivel?: boolean;
  convite?: { codigo: string; em: number; usado: boolean; de: Quem };
  /** O par tocou em Conectar; quem convidou confirmou que é a pessoa certa. */
  conectou: Record<Quem, boolean>;
  /** Permissão, dada à parte, para o par ver os níveis do casal. */
  confirmou: Record<Quem, boolean>;
  ativo: boolean;
  /** Dia em que os dois permitiram os níveis. */
  desde?: number;
  desfeito: boolean;
  /** Quem entrou por um convite e não foi confirmado. Só essa pessoa vê, e o motivo não é dito. */
  recusado?: { quem: Quem; em: number };
  /** O vínculo acabou com um plano pago. */
  cancelou?: boolean;
  /**
   * O primeiro ano acontece uma vez só. `cartoes`: os 12 já passaram. `diferentes`: as datas não foram iguais.
   * `fim`: não abre mais, sem dizer por quê (a data venceu, foi apagada ou um dos dois já tinha respondido antes).
   */
  uniao?: 'cartoes' | 'diferentes' | 'fim';
  pausas: Quem[];
  niveis: Record<number, Publicado>;
  /** `versao`: soma das versões das perguntas, para só comparar medições das mesmas perguntas. */
  historico: { grupo: number; nivel: Nivel; em: number; versao?: number; /** Mesma medição da linha anterior: só houve respostas revistas, e não os dois refazendo o tema. */ revisao?: boolean; /** O alinhamento subiu (1) ou caiu (-1) desde a medição anterior, mesmo sem trocar de nível. */ rumo?: 1 | -1; /** Sem medição anterior para comparar, o lado do meio de que o tema está mais perto. */ lado?: 1 | -1 }[];
  pedidos: Pedido[];
  /** Quem aceitou a opção de marcar lembretes para o outro. Só funciona com os dois. */
  marcarParaOutro: Quem[];
  frases: Frase[];
  juntos: Junto[];
  trio?: Trio;
  relatorios: number[];
  /** Quando os dois terminaram o primeiro tema. É daqui que contam os dias grátis, e apagar respostas não muda isto. */
  comecou?: number;
  /** Quando estes dois já tinham começado os dias grátis, antes de desfazer o vínculo. Eles valem uma vez por casal. */
  comecouAntes?: number;
  /** O dia em que os dois começaram, como AAAA-MM-DD. Só existe com o sim dos dois. */
  inicioJuntos?: Dia;
  inicioProposto?: { dia: Dia; de: Quem; em: number };
  /** O primeiro ano dos recém-casados. Só dia e mês. */
  casamento?: Casamento;
  /** Cada um paga a sua parte. `pagou` do par só chega depois que o plano abre. `ate`: uma parte parou, e o plano termina para os dois. */
  dividido?: Dividido;
  /** Assinatura de presente. `voltou`: não foi ativada, sem dizer por quê. */
  presente?: { de: Quem; plano: PlanoId; ciclo: Ciclo; em: number; aceito?: number; voltou?: boolean; depoisDe?: number; mais?: number };
  /** Desde quando o resultado está fora do ar. Nunca sai do servidor. */
  paradoDesde?: number;
  /** Os dias que voltaram para o plano depois de uma parada, sem o motivo. */
  somou?: { dias: number; em: number };
  /** Quem assina não vê anúncio de outras empresas. */
  assinante?: boolean;
};

export type EtapaContada =
  | 'entrada' | 'primeira_resposta' | 'tema_1' | 'login' | 'convite' | 'par_tema_1' | 'relatorio_1' | 'outro_dia' | 'relatorio_2' | 'plano_decidido' | 'mes_2'
  | 'dia_1' | 'dia_3' | 'dia_7' | 'dia_14' | 'dia_30';
/** Cada coisa do app na lista da configuração inicial. */
export type ItemId = 'temas' | 'retrato' | 'conversa' | 'trio' | 'combinados' | 'jogo' | 'pergunta' | 'cartao' | 'dias' | 'importantes' | 'sol' | 'olhar' | 'sonhos' | 'lembretes' | 'frases' | 'preenchi' | 'historia' | 'datas' | 'combinam' | 'retro';
/** O que a pessoa preenche no app, para os números dela e para o contador. */
export type Preenchido = 'temas' | 'combinados' | 'sonhos' | 'escritos' | 'sol_nuvem' | 'momentos' | 'perguntas' | 'brincadeira' | 'jogo' | 'lembretes';
export type AcaoContada = `${Preenchido}:${'comecou' | 'terminou' | 'de_novo' | 'parou' | 'mudou' | 'apagou' | 'pediu' | 'desistiu' | 'sem_resposta' | 'horario' | 'calendario' | 'feito' | 'sem_marca'}` | 'combinados:teve_pedido' | 'combinados:ficou' | 'par_ligado';
export type EventoUso = { etapa: string; evento: string; semana: number };
export type TipoToque = 'botao' | 'escolha' | 'link' | 'voltar' | 'aba';
export type RegistroToque = { tela: string; tipo: TipoToque; ordem: number; segundos: number; semana: number; versao: string };
/** Uma tela, trocada a cada tela aberta. Sem histórico e sem hora. */
export type UltimaTela = { tela: string; semana: number; versao: string };
export type Percurso = {
  codigo: string;
  eventos: EventoUso[];
  toques: RegistroToque[];
  ultima?: UltimaTela;
  /** Só entre um envio e outro: a última tela da própria pessoa, para quando a do casal for descartada ao chegar. */
  ultimaMinha?: UltimaTela;
  /** Só no aparelho, sem par: semana que o servidor ainda precisa apagar, e se isso já foi pedido. */
  apagar?: number;
  apagouSemana?: true;
  /** Eventos que só contam uma vez por pessoa. */
  marcos?: string[];
};
export type Estado = {
  v: 1;
  ativa: Quem;
  relogio: number;
  pessoas: Record<Quem, Pessoa>;
  casal: Casal;
  /** Percurso, com código próprio e fora das respostas. */
  percurso: Record<Quem, Percurso>;
  /** Contador anônimo de etapas, em chave própria do aparelho. Não é enviado a ninguém. */
  contador?: Record<Quem, Partial<Record<EtapaContada | AcaoContada, 1>>>;
  /** Prova dos aceites, sem apelido nem resposta. Fica por 5 anos, mesmo depois da exclusão. */
  aceites: { codigo: string; texto: string; aceito: boolean; versao: string; em: number }[];
  /** Sinais para o agente de qualidade: só pergunta e motivo. */
  qualidade: { pergunta: number; motivo: string }[];
};
