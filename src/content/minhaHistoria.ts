import type { Preenchido } from '../core/tipos';

/** História, lado Só meu: o caminho da própria pessoa. Nada aqui fala do par nem compara os dois. */
export const MINHA_HISTORIA = {
  vazio: 'Quando você responder ou escrever algo, sua história começa aqui.',
  numeros: {
    titulo: 'Sua história em números',
    desde: (data: string) => `Desde ${data}`,
    respostas: (temas: number) => `respostas em ${temas} ${temas === 1 ? 'tema' : 'temas'}`,
    escritos: ['escrito', 'escritos'],
    sonhos: ['sonho', 'sonhos'],
    perguntas: ['conversa', 'conversas'],
    momentos: ['momento revisto', 'momentos revistos'],
    brincadeira: ['brincadeira', 'brincadeiras'],
    jogo: ['rodada do jogo', 'rodadas do jogo'],
  },
  continuar: {
    titulo: 'Dá para continuar',
    sobre: 'Você começou e parou no meio. Continue se quiser.',
    itens: { temas: 'Temas', combinados: 'Combinados', lembretes: 'Meus lembretes', sonhos: 'Sonhos e desejos', sol_nuvem: 'Sol e nuvem', escritos: 'Meus escritos', momentos: 'Reveja momentos', perguntas: 'Para puxar conversa', brincadeira: 'Brincadeira da semana', jogo: 'Quem de nós dois?' } satisfies Record<Preenchido, string>,
  },
  mudou: {
    titulo: 'O que mudou nas suas respostas',
    resumo: (perto: number, longe: number) => {
      const um = perto || longe;
      return `${um} ${um === 1 ? 'resposta ficou' : 'respostas ficaram'} mais ${perto ? 'perto' : 'longe'}${perto && longe ? ` e ${longe} mais longe` : ''}.`;
    },
    longe: 'Mais longe',
    perto: 'Mais perto',
    toque: 'Toque em um tema para ver o antes e o hoje.',
    leitura: (nome: string, perto: number, longe: number) => `${nome}: ${perto} mais perto, ${longe} mais longe`,
    semConta: 'Ver o que mudou',
    vazio: 'Quando você responder a um tema de novo, o que mudou aparece aqui.',
  },
  sol: {
    titulo: 'Seu sol e nuvem, mês a mês',
    sobre: 'O número é a parte do sol.',
    ver: 'Ver semana, horários e ano',
  },
  dias: {
    titulo: 'Seus dias por aqui',
    como: 'Toque em um dia para rever o que você fez ou escreveu.',
    tipos: { temas: 'Tema respondido', frases: 'Escrito', sonhos: 'Sonho', conversa: 'Conversa com a IA', olhar: 'Momento revisto', pergunta: 'Para puxar conversa', cartao: 'Brincadeira da semana', jogo: 'Quem de nós dois?' },
    novas: '5 perguntas novas',
    realizado: 'Sonho realizado',
  },
  lembranca: {
    titulo: (data: string) => `Você escreveu em ${data}`,
    esconder: 'Não mostrar mais esta',
  },
} as const;
