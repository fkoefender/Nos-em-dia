import { config } from '../core/config';
import type { ItemId } from '../core/tipos';
import { DATAS } from './datas';
import { DIAS } from './dias';
import { COMBINADOS, JUNTOS, OLHAR, RETRO } from './juntos';
import { MINHA_HISTORIA } from './minhaHistoria';
import { QUEM } from './quem';
import { NOME_IA, SO_ANDROID, SOL_E_NUVEM, SONHOS } from './textos';

/** `como`: o que é e como funciona. `ajuste`: aparece quando a pessoa marca, com o que dá para ajustar. `onde`: o lugar no app. */
export type Item = { nome: string; como: string; ajuste: string; onde: string };

/**
 * Tudo o que o app tem, para ler uma vez e marcar o que interessa.
 * Ajuda, segurança, contestação e os dados da pessoa não entram aqui: são de todos, e não se escolhem nem dependem de plano.
 */
const UM_TEMPO = `Início, em “${JUNTOS.titulo}”`;
export const ITENS: Record<ItemId, Item> = {
  temas: {
    nome: 'Temas do casal',
    como: 'São 15 assuntos, com 10 perguntas cada um. Quantos abrem depende do plano. Os dois respondem, cada um no seu celular, e aparece o nível do casal, de Desalinhados a Alinhados.',
    ajuste: `Você escolhe por quais temas começar. No Grátis, são ${config.gratis.temas}: você escolhe ${config.gratis.temas / 2}, e seu par escolhe ${config.gratis.temas / 2}. Se o nível não aparecer, dá para responder a mais 5 perguntas.`,
    onde: 'Início, em “Os 15 temas”',
  },
  retrato: {
    nome: 'Retrato do casal',
    como: 'Junta os temas de vocês em uma página: o que está bom e onde cada tema está hoje.',
    ajuste: 'Há um lado do casal, que os dois veem, e um lado só seu.',
    onde: 'Aba Retrato',
  },
  conversa: {
    nome: `Conversar com ${NOME_IA}`,
    como: `${NOME_IA} é a IA do app. Ela já sabe o que você respondeu no tema e pergunta a partir disso. Seu par não vê nada.`,
    ajuste: 'O app pede a sua permissão antes da primeira conversa. Em Carinho e intimidade, ela não recebe as suas respostas.',
    onde: 'Página de cada tema',
  },
  trio: {
    nome: 'Conversar a três',
    como: `Você, seu par e ${NOME_IA}, a IA do app, na mesma conversa. Só começa quando os dois aceitam.`,
    ajuste: 'Um convida, o outro aceita ou não, e cada um pode parar quando quiser.',
    onde: 'Página de cada tema',
  },
  combinados: {
    nome: COMBINADOS.nome,
    como: 'Escreva o que você quer fazer com seu par. A resposta pode ser sim, não ou outra ideia. Com o sim, vira um combinado.',
    ajuste: 'Em cada combinado, você marca o seu dia e a hora e escolhe se quer a notificação do app ou o calendário do celular. Seu par escolhe à parte.',
    onde: UM_TEMPO,
  },
  jogo: { nome: QUEM.nome, como: QUEM.serve, ajuste: QUEM.naoConta, onde: UM_TEMPO },
  pergunta: { nome: JUNTOS.pergunta.nome, como: JUNTOS.pergunta.serve, ajuste: 'Pular uma não tem problema. Se quiser, o app avisa quando chegar uma:', onde: UM_TEMPO },
  cartao: { nome: JUNTOS.cartao.nome, como: JUNTOS.cartao.serve, ajuste: 'Você marca na hora ou no fim do dia. Se quiser, o app pergunta:', onde: UM_TEMPO },
  dias: { nome: DIAS.nome, como: DIAS.serve, ajuste: 'Você põe a data na página, seu par confirma, e o número aparece para os dois.', onde: UM_TEMPO },
  importantes: { nome: DATAS.nome, como: DATAS.serve, ajuste: 'Você traz as datas do calendário do celular ou escreve na página. Em cada uma, escolhe se quer um aviso e se quer mostrar ao seu par.', onde: UM_TEMPO },
  olhar: { nome: OLHAR.nome, como: OLHAR.serve, ajuste: 'Você escreve quando quiser, e só você lê.', onde: UM_TEMPO },
  sol: { nome: 'Sol e nuvem', como: 'Perto dos horários que você escolher, o app pergunta como está entre vocês, e você responde com um toque. Só você vê.', ajuste: '', onde: 'Início, perto dos seus horários, e em “Ver minha semana”' },
  frases: { nome: SOL_E_NUVEM.partes.escritos[0], como: 'Um espaço para guardar uma frase sobre vocês: algo bom da semana ou o que você quiser lembrar. Só você vê.', ajuste: 'Escreva quando quiser. Dá para apagar cada frase depois.', onde: 'Aba Retrato, em “Só meu”, na linha “Sol, nuvem e escritos”' },
  sonhos: { nome: SONHOS.titulo, como: SONHOS.sobre, ajuste: 'Em cada sonho, você escolhe se quer mostrar ao seu par.', onde: UM_TEMPO },
  lembretes: {
    nome: 'Meus lembretes',
    como: 'Separe um momento para o seu par, com dia e hora. Só você vê.',
    ajuste: 'Em cada lembrete, você escolhe a notificação do app ou o calendário do celular.',
    onde: 'Aba Você',
  },
  preenchi: { nome: MINHA_HISTORIA.numeros.titulo, como: 'Junta o que você já fez no app, o que mudou nas suas respostas e um calendário dos seus dias. Só você vê.', ajuste: 'Toque em um número ou em um dia para abrir.', onde: 'Aba História, em “Só meu”' },
  historia: {
    nome: 'História de vocês',
    como: 'Um gráfico mostra como cada tema andou, um calendário mostra o que vocês fizeram em cada dia, e embaixo fica o que vocês escolheram dividir.',
    ajuste: 'O gráfico começa a andar quando vocês respondem de novo a um tema.',
    onde: 'Aba História',
  },
  datas: { nome: 'O que mudou desde uma data', como: 'Toque em um dia do gráfico da História e veja o que mudou nos temas desde então.', ajuste: 'Dá para passar de uma data para a outra pelas setas.', onde: 'Aba História, no gráfico' },
  combinam: { nome: COMBINADOS.grafico.titulo, como: 'Um gráfico que junta os combinados de vocês por assunto, em barras.', ajuste: 'Se o app juntar algo errado, você tira da barra.', onde: 'Aba História' },
  retro: { nome: RETRO.titulo, como: `Depois de ${Math.round(config.retrospectiva.diasMinimos / 30)} meses, telas curtas com o que vocês fizeram juntos por aqui.`, ajuste: 'Só o último cartão pode ser compartilhado, e ele não leva tema, nível nem nome.', onde: 'Aba História' },
};

export const GRUPOS_DE_ITENS: { titulo: string; itens: ItemId[] }[] = [
  { titulo: 'Para vocês se entenderem', itens: ['temas', 'retrato', 'conversa', 'trio'] },
  { titulo: JUNTOS.titulo, itens: ['combinados', 'jogo', 'pergunta', 'cartao', 'dias', 'importantes', 'sonhos', 'olhar'] },
  { titulo: 'Só seu', itens: ['sol', 'frases', 'lembretes', 'preenchi'] },
  { titulo: 'Para olhar para trás', itens: ['historia', 'datas', 'combinam', 'retro'] },
];

export const LISTA = {
  /** Em Meus dados. */
  titulo: 'O que você marcou que quer usar',
  quero: 'Quero usar',
  marcados: (n: number, total: number) => (n ? `Você marcou ${n} de ${total}` : 'Você ainda não marcou nada'),
  jaLigado: 'Você já ligou. Os horários e a permissão ficam na aba Você, em Notificações e widget.',
  mudar: 'Abrir Notificações e widget',
  onde: 'Onde fica:',
  /** Quando o item marcado aparece para esta pessoa. */
  quando: {
    ja: 'Já está no app.',
    par: 'Aparece quando seu par entrar.',
    tema: 'Aparece depois que você responder a um tema.',
    nivel: 'Aparece quando os dois responderem ao mesmo tema.',
    muda: 'Aparece quando um tema mudar de lugar no gráfico.',
    combinados: (n: number) => `Aparece a partir de ${n} combinados, quando o app reconhece o assunto.`,
    meses: (n: number) => `Aparece depois de ${n} meses de vocês no app.`,
    plano: (nomes: string[]) => (nomes.length === 1 ? `Aparece com o plano ${nomes[0]}.` : nomes.length === 2 ? `Aparece com os planos ${nomes.join(' e ')}.` : 'Aparece com um plano.'),
  },
  /** No Início, para quem marcou algo que precisa do par. */
  esperando: 'Quando seu par entrar',
};

/**
 * A grade conta o que vem em cada plano. Não recomenda nenhum, não apressa e nunca fala de segurança.
 * As frases que ficam embaixo do nome de um item não têm verbo nem gênero: servem para "Combinados" e para "Retrato do casal".
 */
export const GRADE = {
  nome: 'O que vem em cada plano',
  titulo: 'Suas escolhas em cada plano',
  livre: (dias: number) => `O Grátis não tem prazo e não pede cartão. Nada é cobrado sozinho quando os ${dias} primeiros dias acabam.`,
  todos: 'Tudo o que você marcou já vem no Grátis.',
  vem: 'No Grátis',
  comeco: (dias: number) => `Só nos ${dias} primeiros dias do Grátis`,
  comecoComo: (dias: number) => `Os ${dias} dias contam do primeiro tema que os dois terminarem.`,
  fora: 'Só com um plano',
  nada: 'Você não marcou nada, e tudo bem.',
  sim: 'Vem no plano',
  nao: 'Não vem no plano',
  marcou: 'Você marcou',
  resto: 'Você não marcou',
  tudo: 'Tudo o que o app tem',
  /** Vem no Grátis, mas em número menor: o número vai junto do nome. */
  com: (nome: string, quanto: string) => `${nome} (${quanto})`,
  em: {
    sim: 'No Grátis e em todos os planos',
    menor: 'No Grátis e em todos os planos, em quantidades diferentes',
    comeco: (dias: number, nomes?: string[]) => `Nos ${dias} primeiros dias do Grátis e ${nomes ? `nos planos ${nomes.join(' e ')}` : 'em todos os planos'}`,
    plano: (nomes: string[]) => (nomes.length === 1 ? `Só no plano ${nomes[0]}` : `Só nos planos ${nomes.join(' e ')}`),
  },
  porMes: 'por mês',
  precos: 'Preço total para o casal: uma pessoa assina, e as duas usam. O plano mensal renova todo mês, até cancelar.',
  bomSaber: 'Bom saber',
  notas: [
    `Em “${ITENS.conversa.nome}”, os números são para cada pessoa. Em “${ITENS.trio.nome}”, são para o casal.`,
    `Entre duas conversas do mesmo tipo, há um intervalo de ${config.assinatura.intervaloHoras} horas.`,
    'Um dos 15 temas, Carinho e intimidade, só abre se os dois aceitarem.',
    'Também há plano anual, que não renova sozinho. Ele está em Planos e preços.',
    SO_ANDROID,
  ],
  tem: (nome: string) => `O plano de vocês é o ${nome}.`,
  seguir: 'Seguir no Grátis',
  ver: 'Ver os planos',
};
