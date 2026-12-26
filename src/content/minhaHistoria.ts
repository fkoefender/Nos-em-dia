/** História, lado Só meu: o caminho da própria pessoa. Nada aqui fala do par nem compara os dois. */
export const MINHA_HISTORIA = {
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
  mudou: {
    titulo: 'O que mudou nas suas respostas',
    resumo: (perto: number, longe: number) => [perto ? `${perto} ${perto === 1 ? 'resposta ficou' : 'respostas ficaram'} mais perto` : '', longe ? `${longe} mais longe` : ''].filter(Boolean).join(' e ') + '.',
    longe: 'Mais longe',
    perto: 'Mais perto',
    toque: 'Toque em um tema para ver o antes e o hoje.',
    leitura: (nome: string, perto: number, longe: number) => `${nome}: ${perto} mais perto, ${longe} mais longe`,
    vazio: 'Quando você responder a um tema de novo, o que mudou aparece aqui.',
  },
  sol: {
    titulo: 'Seu sol e nuvem, mês a mês',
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
