import type { PlanoId } from './tipos';

/**
 * Todos os números que podem mudar sem publicar uma nova versão do app.
 * No lançamento, o servidor envia uma cópia destes valores e `aplicarConfig` a usa por cima dos padrões.
 */
export const CONFIG_PADRAO = {
  previa: process.env.EXPO_PUBLIC_PREVIA !== 'nao',
  /** Endereço do servidor. Vazio na prévia: as duas pessoas vivem no mesmo aparelho e nada sai dele. */
  servidor: process.env.EXPO_PUBLIC_SERVIDOR ?? '',
  /** De quanto em quanto tempo o app pergunta por novidades enquanto está aberto, em segundos. */
  sincronizar: { segundos: 45, esperando: 6 },
  cortes: { baixo: 40, alto: 65, distanciaAlinhados: 30, distanciaDesalinhados: 45 },
  margem: { repeticoes: 200, chanceVizinha: 0.3, minimoClaro: 0.8 },
  minimoEmComum: 7,
  /** Por quantos dias, desde a entrada da pessoa, um exemplo aparece embaixo das perguntas. */
  exemploDias: 21,
  /** Perguntas novas de marcar para destravar um tema. Precisa ser ímpar, para não haver empate. */
  retomada: { perguntas: 5 },
  avisoSentirPraticar: 25,
  quedaTendencia: 15,
  /** Quanto o alinhamento precisa subir ou cair, dentro do nível do meio, para a bolinha mudar de lado. Uma única resposta vizinha já move uns 6 pontos. */
  rumoPontos: 15,
  /** Dias sem atualizar um tema. Acima de cada número, o quadro dele muda de cor na tela inicial. */
  temaAtualizado: { amarelo: 7, laranja: 9, vermelho: 12 },
  /** Chance de um tema Alinhado vir com festa e surpresa. Abaixo de 1 de propósito: assim, não ter festa não diz nada sobre a pessoa. */
  chanceDeSurpresa: 0.75,
  /** Até quando uma mudança ainda aparece em "O que mudou" se nada mais novo aconteceu. */
  mudouAteDias: 30,
  /** Até quando uma frase aparece em "Importante para nós". Depois, ela fica só na História. */
  fraseNoRelatorioDias: 30,
  validade: { segundosPorPergunta: 5, mesmaPosicao: 0.8, diferencaPar: 2 },
  convite: {
    dias: 7,
    letras: 6,
    /** Endereço da página do convite. Trocar pelo domínio do app no lançamento. */
    pagina: 'https://convite.example/',
    /**
     * Decisão do produto (24/12/2026): semana extra garantida se o par, já conectado, puser o nome e
     * chegar à primeira pergunta neste prazo, corrido e sem pausas, desde a primeira cópia do link.
     */
    semana: { ligada: true, segundos: 60, dias: 7 },
  },
  /** Prazo da resposta do agente a quem contesta o resultado. */
  conferenciaDias: 5,
  pedidoDias: 7,
  /** Por quantos dias um combinado aceito aparece no relatório. */
  combinadoDias: 14,
  /** O casal combina para a semana: depois destes dias, o relatório pergunta como está sendo. */
  combinadoComoFoiDias: 7,
  /** O gráfico do tempo, na História: quantas barras por tema, no máximo, e quanto dura a entrada delas. */
  colunasDoTempo: 12,
  /** Percentuais do relatório: abaixo destes mínimos, aparece só a contagem. */
  analise: { minimoTemas: 3, minimoRespostas: 10 },
  graficoDoTempoMs: 1600,
  /** Quanto tempo o passeio automático fica em cada bolinha do gráfico da História. */
  passeioMs: 1400,
  /** Quantas linhas cabem no gráfico do que mais aparece em "Reveja momentos". */
  momentosRevistos: { itens: 6 },
  /** Pergunta para abrir juntos e brincadeira da semana (o cartão). `semanasEmAberto`: até quando dá para completar o que só um fez. */
  juntos: {
    letras: 300, semanasEmAberto: 1, contagemMaxima: 40,
    /** Em que dias chega a pergunta, conforme quantas o plano dá por semana. 1 é segunda. Domingo fica sem. */
    diasDaPergunta: { 1: [1], 2: [1, 4], 4: [1, 2, 4, 5], 6: [1, 2, 3, 4, 5, 6] } as Record<number, number[]>,
    /** Das que só um respondeu, quantas de dias passados aparecem na página. */
    perguntasDeAntes: 2,
    /** Conversas guardadas que aparecem antes de "Ver as". */
    guardadasNaTela: 5,
    /** Notificações que a pessoa liga à parte. `dias`: 0 é domingo. No máximo uma por dia, dentro do limite diário dela. A pergunta segue os dias do plano e dá lugar à brincadeira. */
    avisos: { pergunta: { hora: 19 }, marcar: { dias: [3, 6], hora: 20 }, fechar: { dias: [0], hora: 18 } },
  },
  /** A retrospectiva aparece depois destes dias de casal no app, no plano indicado. */
  /** `telaMs`: quanto cada tela da retrospectiva fica antes de passar sozinha. `minimoDias`: vezes para dizer qual é o dia do casal. */
  retrospectiva: { diasMinimos: 90, plano: 'completo', telaMs: 5000, minimoDias: 8 },
  /** Dias juntos no Início. `passo`: de quantos em quantos dias a barra se completa. A cada vez que o app abre, ela espera `esperaMs`, sai do começo e anda um dia por vez até hoje. */
  diasJuntos: { passo: 7, msPorDia: 800, esperaMs: 500 },
  /** Tempo que a bolinha leva da última posição até a atual, a cada volta. */
  bolinhaMs: 1800,
  trio: { conviteHoras: 24, retomarDias: 7, pausaMinutos: 20 },
  seguranca: { respostasSemRisco: 2, diasEntre: 7 },
  /** Decisão do produto (24/12/2026): a pessoa escolhe de 2 a 4 por dia, com 3 sugerido. */
  /** `antes`: dias do aviso. `perto` e `longe`: até quantos dias uma data aparece na lista do Início. */
  datas: { maximo: 100, letras: 60, antes: 7, hora: 9, perto: 30, longe: 366 },
  lembretes: { semanasMarcadas: 4, calendarioMinutos: 30, /** Até quantos dias para a frente a roda de data vai. */ diasNaRoda: 90 },
  /** Lembrete de que há um retrato novo para abrir: a hora, quantas vezes e de quantos em quantos dias. */
  previsao: { hora: 12, vezes: 2, dias: 2 },
  /** Recém-casados: quantas vezes cada um pode dizer a data por dia, e quantos dias ela fica depois do último cartão ou sem a resposta do outro. */
  casamento: { guardarDias: 30 },
  avisos: {
    porDia: 3,
    minimoPorDia: 2,
    maximoPorDia: 4,
    /** Textos discretos. O primeiro é a sugestão. A pessoa também pode escrever o dela. */
    perguntas: ['Como está o tempo aí?', 'Sol ou nuvem?'],
    fraseMaximo: 40,
    /** No widget, um segundo toque dentro deste tempo corrige o primeiro. */
    widgetCorrigeSegundos: 60,
    /** Começos de palavra que entregariam o assunto ou um dado sensível na tela bloqueada, sem acento. */
    reveladoras: [
      'amad', 'amor', 'relac', 'casal', 'casament', 'casad', 'namor', 'marido', 'mulher', 'espos', 'parceir', 'conjuge', 'sentind', 'sentiment',
      'traic', 'traiu', 'divorc', 'separac', 'ciume', 'saude', 'doente', 'doenc', 'remedi', 'medic', 'terap', 'psico', 'psiqu', 'depress', 'ansied', 'ansios',
      'gravid', 'gravidez', 'abort', 'cancer', 'hospita', 'menstru', 'sexo', 'sexu', 'tesao', 'transar', 'camisinha', 'libido', 'nudes', 'intimid',
      'violen', 'agress', 'agredi', 'ameac', 'estupr', 'abuso', 'abusa', 'espanc', 'apanhou', 'suicid', 'droga',
    ],
    reveladorasInteiras: ['ama', 'amar', 'amo', 'sex', 'nude', 'hiv', 'aids', 'medo', 'briga', 'brigas', 'brigou', 'bateu', 'bater', 'morrer', 'matar'],
    horasEntre: 2,
    /** Por quanto tempo a pergunta de sol e nuvem fica no Início depois do horário. */
    janelaHoras: 3,
    /** Quanto o horário varia em volta do momento informado, em horas. */
    folga: 0.5,
    /** O botão de relógio adia a pergunta uma única vez. */
    adiarMinutos: 30,
    perguntasPorSemana: 3,
    semanasSorteio: 2,
    semRespostaPergunta: 3,
    /** Decisão do produto (25/12/2026): "Quer receber menos notificações?" aparece no máximo uma vez a cada 22 dias. */
    menosACadaDias: 22,
    semRespostaPausa: 7,
  },
  /** Horário sugerido de cada momento da rotina, até a pessoa mudar. */
  rotina: { acordar: 8, longe: 13, reencontro: 19, dormir: 22 },
  /** Quais momentos entram primeiro: com 2 por dia, os dois primeiros; com 3, os três primeiros. */
  ordemDaRotina: ['acordar', 'reencontro', 'dormir', 'longe'],
  mapa: { minimoRespostas: 3, minimoSemanas: 2 },
  /** Sol e nuvem por horário e dia. Uma frase só aparece com respostas bastantes dos dois lados e diferença grande entre eles. */
  quando: { dias: 90, minimoParaMostrar: 6, minimoPorLado: 6, minimoSemanas: 3, parte: 0.65, diferenca: 0.3, firmeza: 3, frases: 2 },
  /** A ordem em que o app sugere os temas a quem tem todos. */
  ordemDosTemas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  /** Com a trava ligada, depois de quantos segundos fora o app pede o desbloqueio de novo. */
  travaSegundos: 30,
  /** Decisão do produto (25/12/2026): sem plano, o casal faz 4 temas. Cada um escolhe metade, entre os livres. Os livres são uma sugestão, fácil de trocar aqui. */
  /** `livres`: os que o Grátis oferece para escolher, e que os planos já abrem de saída. Temas por plano: decisão do produto (26/12/2026). */
  gratis: { temas: 4, livres: [1, 2, 3, 5, 8, 10, 11, 13] },
  /** Decisão do produto (24/12/2026): 7 dias grátis, que vão a 14 com a semana do convite. Contam do primeiro tema que os dois terminam (25/12/2026). */
  assinatura: {
    /** Na prévia a compra é simulada. Sem `previa`, assinar fica desligado até existirem os produtos nas lojas. */
    ligada: true,
    diasGratis: 7,
    /** Valores e quantidades por casal; `separadas` vale para cada pessoa. */
    planos: [
      { id: 'essencial', nome: 'Essencial', mes: 19.9, ano: 190.9, temas: 8, separadas: 2, aTres: 2, relatoriosExtras: 0, historicoDias: 15, jogo: 8, jogoPorMes: 1, perguntas: 2, combinam: false },
      { id: 'juntos', nome: 'Juntos', mes: 34.9, ano: 334.9, temas: 12, separadas: 4, aTres: 4, relatoriosExtras: 4, historicoDias: 30, jogo: 10, jogoPorMes: 2, perguntas: 4, combinam: true },
      { id: 'completo', nome: 'Completo', mes: 69.9, ano: 670.9, temas: 15, separadas: 8, aTres: 8, relatoriosExtras: 8, historicoDias: null, jogo: 12, jogoPorMes: 4, perguntas: 6, combinam: true },
    ] as { id: PlanoId; nome: string; mes: number; ano: number; /** Além dos livres, os dois escolhem o que falta para este total. */ temas: number; separadas: number; aTres: number; relatoriosExtras: number; /** `null`: tudo, desde o começo. */ historicoDias: number | null; /** Rodadas de "Quem de nós dois?" que abrem na hora. */ jogo: number; /** E as novas de cada mês de plano (decisão do produto, 25/12/2026). */ jogoPorMes: number; /** "Para puxar conversa", por semana. */ perguntas: number; /** O gráfico "O que vocês mais combinam". */ combinam: boolean }[],
    /** Sem plano: o gráfico no período grátis e depois dele, as rodadas do jogo, as perguntas por semana e o gráfico dos combinados. */
    historicoGratisDias: 60,
    historicoDepoisDias: 10,
    semPlano: { jogo: 3, perguntas: 1, combinam: false },
    intervaloHoras: 5,
    /** Quantos dias as duas partes têm para chegar, e quantos o presente espera o aceite, antes de o valor voltar. */
    formas: { partesDias: 3, presenteDias: 7 },
    /** Dias antes do fim do plano anual. Ele não renova sozinho. */
    avisosAnual: [30, 7],
    /** Quem paga mais um ano do mesmo plano antes de o atual vencer tem este desconto, em % (decisão do produto, 26/12/2026). */
    descontoRenovar: 5,
    /** Resultado fora do ar por mais do que isto: os dias parados voltam para o plano. */
    paradoDias: 7,
    /** Por quantos dias o Início ainda diz que o plano terminou. */
    avisoDoFimDias: 14,
  },
  /** Aprovado em 24/12/2026. Vale só para conversa com IA; perguntas prontas, segurança e contestação nunca têm limite. */
  conversas: {
    falasMaximo: 20,
    /** Se a pessoa sai antes disto, a conversa não conta no total. */
    contaAposFalas: 10,
    /** Conversa aberta e deixada de lado termina sozinha depois deste tempo. */
    abertaHoras: 24,
    /** Perguntas da IA sobre cada uma das 3 revisões, antes de voltar às cenas. */
    porRevisao: 4,
    gratis: { separadas: 2, aTres: 2, aCadaDias: 7 },
  },
  /** Endereços públicos, pedidos pelo Google Play. Vazios até as páginas estarem no ar. */
  links: { privacidade: '', apagar: '' },
  /** Quem fornece a IA. O nome aparece no pedido de permissão. */
  ia: { empresa: 'Anthropic', pais: 'Estados Unidos', guardaDias: 30, suspeitaAnos: 2 },
  creditos: {
    pacotes: [{ quantidade: 1, preco: 4.9 }, { quantidade: 5, preco: 19.9 }],
    /** Uso em 24 horas, em 7 dias e em 30 dias; compra em 30 dias. */
    porDia: 1,
    porSemana: 3,
    porMes: 10,
    compraPorMes: 10,
    devolverDias: 7,
  },
  /**
   * Espaço de outras empresas, desligado até haver anunciante. Venda direta, sem rastreador:
   * o mesmo anúncio para todos, sem olhar respostas, nível ou uso. Só aparece na tela inicial.
   */
  anuncio: { ligado: false, empresa: '', texto: '', link: '' },
  /** Dias do plano do período grátis e limites dos avisos dele. */
  plano: { segundoTema: 3, fraseBoa: 5, relatorio: 8, terceiroTema: 10, balancoAntesDoFim: 1, hora: 18, /** Hora em que o relatório da semana entra sozinho, aos domingos. */ domingoHora: 18, semRespostaPara: 2 },
  /**
   * Cópia completa dos dados, por e-mail. `porEmail` só é ligado quando o envio estiver contratado e testado:
   * até lá, quem não está na prévia só pode salvar no próprio celular, sem promessa de prazo.
   */
  copia: { porEmail: false, senhaDias: 7, minutos: 60, codigoMinutos: 10, tentativas: 5, pedidosPorDia: 5, repetirMinutos: 5, apagaHoras: 24, guardaAnos: 5 },
  /** De quanto em quanto tempo a chave da conta é trocada. */
  chaveDias: 30,
  /** Depois de quantos dias algo pela metade conta como parado, só nos totais da equipe. */
  painel: { paradoDias: 3 },
  retencao: { conversaDias: 30, horarioMomentoDias: 90, diaMomentoDias: 365, rascunhoDias: 30, percursoDias: 30, ritmoAbertoDias: 30, lembreteDias: 30, acessoDias: 183, denunciaDias: 183, aceiteAnos: 5, semUsoDias: 365, semRespostaDias: 90 },
};

export type Config = typeof CONFIG_PADRAO;
type Parcial<T> = { [K in keyof T]?: T[K] extends object ? Parcial<T[K]> : T[K] };

export let config: Config = CONFIG_PADRAO;

export function mesclarConfig(base: Config, mudancas: Parcial<Config>): Config {
  const saida: any = structuredCloneSimples(base);
  const copiar = (alvo: any, fonte: any) => {
    for (const chave of Object.keys(fonte ?? {})) {
      if (!(chave in alvo) || typeof fonte[chave] !== typeof alvo[chave]) continue;
      if (Array.isArray(alvo[chave])) {
        if (Array.isArray(fonte[chave]) && fonte[chave].length) alvo[chave] = fonte[chave];
      } else if (typeof alvo[chave] === 'object') copiar(alvo[chave], fonte[chave]);
      else alvo[chave] = fonte[chave];
    }
  };
  copiar(saida, mudancas);
  return saida;
}

export function aplicarConfig(mudancas: Parcial<Config>) {
  config = mesclarConfig(CONFIG_PADRAO, mudancas);
}

export function structuredCloneSimples<T>(valor: T): T {
  return JSON.parse(JSON.stringify(valor));
}
