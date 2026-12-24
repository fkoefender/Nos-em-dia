/**
 * Todos os números que podem mudar sem publicar uma nova versão do app.
 * No lançamento, o servidor envia uma cópia destes valores e `aplicarConfig` a usa por cima dos padrões.
 */
export const CONFIG_PADRAO = {
  previa: true,
  cortes: { baixo: 40, alto: 65, distanciaAlinhados: 30, distanciaDesalinhados: 45 },
  margem: { repeticoes: 200, chanceVizinha: 0.3, minimoClaro: 0.8 },
  minimoEmComum: 7,
  avisoSentirPraticar: 25,
  quedaTendencia: 15,
  diasValeAtualizar: 30,
  validade: { segundosPorPergunta: 5, mesmaPosicao: 0.8, diferencaPar: 2 },
  convite: { dias: 7, letras: 6 },
  /** Prazo da resposta do agente a quem contesta o resultado. */
  conferenciaDias: 5,
  pedidoDias: 7,
  /** Por quantos dias um combinado aceito aparece no relatório. */
  combinadoDias: 14,
  trio: { conviteHoras: 24, retomarDias: 7, pausaMinutos: 20 },
  seguranca: { respostasSemRisco: 2, diasEntre: 7 },
  avisos: {
    porDia: 2,
    horasEntre: 4,
    perguntasPorSemana: 3,
    inicio: 9,
    fim: 21,
    semanasSorteio: 2,
    semRespostaReduz: 3,
    semRespostaPausa: 7,
  },
  mapa: { minimoRespostas: 3, minimoSemanas: 2 },
  /** Decisão do produto (24/12/2026): a cobrança começa no segundo relatório, aos 14 dias. */
  assinatura: { ligada: false, diasGratis: 14 },
  /**
   * Espaço de outras empresas, desligado até haver anunciante. Venda direta, sem rastreador:
   * o mesmo anúncio para todos, sem olhar respostas, nível ou uso. Só aparece na tela inicial.
   */
  anuncio: { ligado: false, empresa: '', texto: '', link: '' },
  /** Dias do plano do período grátis e limites dos avisos dele. */
  plano: { segundoTema: 3, fraseBoa: 5, terceiroTema: 10, nossos14: 13, hora: 18, semRespostaPara: 2 },
  retencao: { conversaDias: 30, horarioMomentoDias: 90, percursoDias: 30 },
};

export type Config = typeof CONFIG_PADRAO;
type Parcial<T> = { [K in keyof T]?: T[K] extends object ? Parcial<T[K]> : T[K] };

export let config: Config = CONFIG_PADRAO;

export function mesclarConfig(base: Config, mudancas: Parcial<Config>): Config {
  const saida: any = structuredCloneSimples(base);
  const copiar = (alvo: any, fonte: any) => {
    for (const chave of Object.keys(fonte ?? {})) {
      if (!(chave in alvo) || typeof fonte[chave] !== typeof alvo[chave]) continue;
      if (typeof alvo[chave] === 'object') copiar(alvo[chave], fonte[chave]);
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
