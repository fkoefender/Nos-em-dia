import { config } from '../core/config';
import { COMBINADOS, OLHAR } from './juntos';
import { SENTIR_FAZER_NOME } from './textos';

/**
 * "Regras", embaixo de cada gráfico: como o número ou o desenho é calculado, com os números de config.ts.
 * É sempre a regra geral, igual para todos: nunca o número do casal, o de cada um, nem qual parte valeu em um tema.
 * Em Carinho e intimidade só entra `caminho`, que não tem número.
 */
const c = config.cortes;
const a = config.analise;
const pc = (x: number) => `${Math.round(x * 100)}%`;
const arredonda = 'Os percentuais são arredondados, e a soma pode dar 99% ou 101%.';
const [sente, meio, faz] = [SENTIR_FAZER_NOME.sente_mais[0], SENTIR_FAZER_NOME.perto[0], SENTIR_FAZER_NOME.pratica_mais[0]];

export const REGRAS = {
  nivel: [
    'Cada resposta vale de 0%, longe, a 100%, perto. A média das respostas de uma pessoa diz o quanto ela está perto.',
    'A diferença compara o que um sentiu com o que o outro fez, quando as perguntas falam do mesmo momento. Nas outras, compara a mesma pergunta. No fim, vale a média.',
    `Alinhados: os dois com ${c.alto}% ou mais e até ${c.distanciaAlinhados}% de diferença. Desalinhados: um dos dois ou ambos com menos de ${c.baixo}%, ou ${c.distanciaDesalinhados}% ou mais de diferença. Entre os dois fica o meio do caminho.`,
    'Às vezes, o resultado fica bem no limite entre dois níveis. Aí aparece Falta confirmar, com mais 5 perguntas para cada um. O app nunca muda o que vocês responderam.',
    `São precisas pelo menos ${config.minimoEmComum} perguntas respondidas pelos dois. As perguntas de segurança não entram na conta.`,
    'O app não diz qual parte da regra valeu, para proteger os dois. O nível não quer dizer que alguém está errado.',
  ],
  caminho: [
    'A posição é o nível do último retrato do tema, que sai quando os dois terminam as perguntas.',
    'A bolinha parte do último nível diferente e vai até o de agora. Se o nível não mudou, ela só balança.',
    'No meio do caminho, o nome é Alinhando quando o tema vem subindo e Desalinhando quando vem descendo. No primeiro retrato, vale o lado mais próximo.',
  ],
  contagem: [
    'Cada tema com nível conta 1, e todos pesam igual. O percentual é a quantidade de temas naquele nível dividida pelo total de temas com nível.',
    `Com menos de ${a.minimoTemas} temas, aparece só a quantidade. ${arredonda}`,
    'Quando há comparação com uma data, entram só os temas que tinham nível nas duas.',
  ],
  recentes: [`É a quantidade de temas com um retrato dos últimos ${config.temaAtualizado.amarelo} dias dividida pelo total de temas com nível. Vale a data do último retrato de cada tema.`],
  area: ['Cada pedaço é um tema, na cor do nível de hoje. Pedaço vazio é tema sem nível.', 'O percentual é a quantidade de temas em Alinhados dividida pelos temas com nível daquela área.'],
  refez: [
    'Compara os dois últimos retratos de cada tema. Rever respostas do mesmo retrato não conta.',
    `Mais perto ou Mais longe: o tema mudou de nível ou, no mesmo nível, andou ${config.rumoPontos} pontos ou mais em 100. Menos que isso é Igual.`,
  ],
  tempo: [
    'A altura tem quatro degraus, um para cada nível. Ela não é uma nota.',
    'Cada coluna junta alguns dias e mostra o nível no fim deles. Sem retrato novo, vale o último.',
    'Antes do primeiro retrato, a linha fica vazia. Quantos dias aparecem depende do plano.',
  ],
  dias: [
    'Cada desenho é um tipo de coisa que vocês fizeram naquele dia. Se houver mais de dois tipos, aparece quantos faltam.',
    'Nos dias com retrato, a conta é a quantidade de temas em Alinhados entre os que já tinham nível até ali.',
  ],
  juntos: [
    'A conta começa na data que os dois confirmaram. Cada dia do calendário vale 1.',
    'Cada mês se completa no mesmo dia do começo. Nos meses sem esse dia, vale o último.',
    'Horas e minutos contam da meia-noite do primeiro dia, porque o app só sabe a data.',
    `No Início, a barra vai de ${config.diasJuntos.passo} em ${config.diasJuntos.passo} dias. Em meses, horas e minutos, ela vai até o próximo número.`,
  ],
  historia: ['Compara o primeiro nível de cada tema no período com os seguintes. Um tema conta uma vez só, mesmo que tenha mudado mais de uma. O percentual é a parte dos temas que mudou.'],
  sentir: [
    'Cada tema tem 5 perguntas sobre o que você sente e 5 sobre o que você faz. Cada parte vira uma média, de 0% a 100%.',
    `Se uma média passar a outra em ${config.avisoSentirPraticar} pontos ou mais, o tema fica em ${sente} ou em ${faz}. Se não, fica em ${meio}.`,
    'São precisas pelo menos 3 respostas de cada parte. As perguntas de segurança não entram.',
  ],
  sentirPista: ['Quanto maior a diferença entre as duas médias, mais longe do meio fica a bolinha.'],
  sentirContagem: [`O percentual é a quantidade de temas em cada grupo dividida pelos temas que você já respondeu. Todos pesam igual. Com menos de ${a.minimoTemas} temas, aparece só a quantidade.`],
  sentirArea: [`Cada pedaço é um tema, na cor do grupo de hoje. O percentual é a quantidade de temas em ${meio} dividida pelos temas que você já respondeu naquela área.`],
  sol: [
    'O percentual é a quantidade de marcas de sol, ou de nuvem, dividida por todas as marcas do período.',
    'Pulou e sem resposta não contam.',
    `Depois de ${config.retencao.horarioMomentoDias} dias, o app guarda só se o dia teve mais sol ou mais nuvem, sem os horários. Esse dia passa a valer 1 marca.`,
    'O coração acompanha a parte do sol.',
  ],
  solSemana: ['Cada linha é um horário do seu dia. Se houver mais de uma marca no mesmo horário, aparece a última.'],
  solMes: ['Cada dia mostra o que teve mais marcas, sol ou nuvem. O percentual é a parte desse lado nas marcas do dia. Se der empate, aparecem os dois.'],
  solAno: ['Cada quadradinho é um dia e tem a cor do que teve mais marcas. Se der empate, ele fica dividido. Pulou e sem resposta não contam.'],
  solHorarios: [
    `Conta as suas marcas de sol e de nuvem dos últimos ${config.quando.dias} dias, separadas por horário e por dia.`,
    `Um horário ou dia só ganha destaque se tiver pelo menos ${config.quando.minimoPorLado} marcas, em ${config.quando.minimoSemanas} semanas ou mais, com ${Math.round(config.quando.parte * 100)}% ou mais do mesmo lado e bem diferente dos outros.`,
  ],
  combinados: [
    `Conta só o que os dois aceitaram nos últimos ${config.retencao.lembreteDias} dias. Cada combinado vale ${config.combinadoDias} dias e depois passa para os que terminaram.`,
    'Cada coração fica na semana em que vocês combinaram. Nas barras, a parte cheia é a quantidade dividida pelo total ao lado.',
  ],
  conversas: [
    `Conta as conversas dos últimos ${config.retencao.lembreteDias} dias: os dois responderam, e você já abriu. Cada coração fica na semana em que a segunda resposta chegou.`,
    'O assunto vem da pergunta. O app não lê o que vocês escreveram para fazer este gráfico.',
  ],
  /** O que o app faz com as palavras já está escrito em COMBINADOS.grafico.como e em OLHAR.grafico.como, que entram aqui. */
  combinam: ['A barra é a quantidade de combinados com aquele assunto dividida pelo total de combinados.', COMBINADOS.grafico.como],
  momentos: ['A barra é a quantidade de textos em que o assunto aparece dividida pelo total de textos daquele tipo. Bons e ruins são contados separados.', `“${OLHAR.grafico.outros}” junta os textos em que o app não achou nenhum assunto que conhece.`, OLHAR.grafico.como],
  uso: [
    `A barra tem um pedaço para cada unidade do plano, e cada uma usada pinta um pedaço.`,
  ],
  desenho: ['Cada risco é uma marca daquela pessoa na semana. O tamanho do risco varia só no desenho e não quer dizer nada.', 'O desenho dos dois aparece quando os dois fecham a semana.'],
  retro: [
    `Conta o que os dois fizeram ou dividiram: retratos, combinados, frases e o que abriram juntos. O tema é o que mais subiu de nível do primeiro retrato até hoje.`,
    `O dia da semana só aparece com pelo menos ${config.retrospectiva.minimoDias} registros e sem empate. Os dias juntos contam da data que os dois confirmaram.`,
    'O palpite é só uma brincadeira: não fica guardado e não muda nada.',
  ],
  meusNumeros: ['Conta o que você terminou ou guardou desde que começou a usar o app. O que você apagou sai da conta.'],
  mudouTema: [
    'Compara a sua última resposta com a anterior, na mesma pergunta. Cada quadradinho é uma resposta que mudou.',
    'Uma opção mais próxima conta em Mais perto, e uma mais distante, em Mais longe. As perguntas de segurança ficam fora, e Carinho e intimidade aparece sem conta.',
  ],
  solMeses: ['Cada coluna é um mês inteiro, dividida entre a parte do sol e a da nuvem. O número é a parte do sol.', `Depois de ${config.retencao.horarioMomentoDias} dias, cada dia passa a valer 1 marca, com o que mais teve nele.`],
  meusDias: ['Cada desenho é um tipo de coisa que você fez naquele dia. Se houver mais de dois tipos, aparece quantos faltam.'],
  resumo: [
    'Os números são os mesmos do Retrato e da História. Lá, cada gráfico tem as suas regras.',
    'O tema que mais se aproximou é o que mais subiu de nível desde o retrato anterior. No seu lado, o mais perto é o tema em que as suas respostas sobre o que você sente ficaram mais próximas.',
    'O palpite é só uma brincadeira: não fica guardado e não muda nada.',
  ],
} as const satisfies Record<string, readonly string[]>;
export type Regra = keyof typeof REGRAS;
