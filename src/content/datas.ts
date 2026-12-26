/** As datas que importam para o casal. Nunca cobra presente, comemoração nem lembrança, e não fala de nível. */
export const DATAS = {
  nome: 'Datas importantes',
  serve: 'Aniversários, datas comemorativas e as que você trouxer do calendário do celular. Só você vê as suas, até escolher dividir.',
  proximas: 'As próximas',
  todas: (n: number) => `Ver todas as ${n}`,
  menos: 'Ver só as próximas',
  faltam: (n: number) => (n > 1 ? `faltam ${n} dias` : n ? 'é amanhã' : 'é hoje'),
  resumo: (nome: string, n: number) => `${nome}: ${n > 1 ? `faltam ${n} dias` : n ? 'é amanhã' : 'é hoje'}`,
  origem: { casal: 'De vocês dois', comemorativa: 'Data comemorativa', soVoce: 'Só você vê', osDois: 'Os dois veem', dele: (nome: string) => `Dividida por ${nome || 'seu par'}` },
  anos: (n: number) => `${n} ${n === 1 ? 'ano' : 'anos'} juntos`,
  dias: (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} dias juntos`,

  nova: 'Adicionar uma data',
  qual: 'Que data é essa?',
  dicaNome: 'Por exemplo: aniversário da minha sogra',
  quando: 'Quando é?',
  dicaDia: 'dia/mês ou dia/mês/ano',
  todoAno: 'Repete todo ano',
  invalida: 'Escreva dia e mês, como 14/03. Se a data não se repete, ela precisa ser de hoje em diante.',
  cheio: (n: number) => `Dá para guardar até ${n} datas. Apague uma para pôr outra.`,
  guardar: 'Guardar a data',

  trazer: 'Trazer do meu calendário',
  antes: 'O app procura aniversários e outras datas que se repetem todo ano, nos próximos 12 meses. O celular vai pedir a sua permissão para ler o calendário.',
  fica: 'A lista aparece só para você, e o app guarda só o nome e o dia das que você marcar. O resto do calendário não é guardado nem enviado. O app só lê quando você toca aqui e não muda nada nele.',
  procurar: 'Procurar no calendário',
  previa: 'Na prévia, o calendário é de exemplo.',
  achou: (n: number) => (n === 1 ? 'O app achou 1 data. Quer trazer?' : `O app achou ${n} datas. Marque as que quer trazer.`),
  marcarTodas: 'Marcar todas',
  trazerMarcadas: (n: number) => (n ? `Trazer ${n === 1 ? '1 data' : `${n} datas`}` : 'Trazer as marcadas'),
  nada: 'O app não achou datas novas no calendário deste celular. Dá para adicionar à mão.',
  negou: 'O celular não liberou o calendário. Dá para adicionar à mão ou liberar nos ajustes do aparelho.',
  falhou: 'Não deu para ler o calendário. Tente de novo.',
  trouxe: (n: number) => (n === 1 ? '1 data entrou. Só você vê.' : `${n} datas entraram. Só você vê.`),

  avisarAntes: 'Avisar 7 dias antes, às 9h',
  avisarNoDia: 'Avisar no dia, às 9h',
  avisoDiscreto: (titulo: string) => `A notificação diz só “${titulo}”, sem mostrar a data. Vale para a próxima vez.`,
  dividir: (nome: string) => `Mostrar para ${nome || 'seu par'}`,
  esconder: 'Não mostrar esta data',
  mostrarDeNovo: 'Mostrar de novo as que escondi',
} as const;

export const COMEMORATIVAS = {
  anoNovo: 'Ano-Novo',
  beijo: 'Dia do Beijo',
  pascoa: 'Páscoa',
  maes: 'Dia das Mães',
  namorados: 'Dia dos Namorados',
  pais: 'Dia dos Pais',
  natal: 'Natal',
} as const;
export type Comemorativa = keyof typeof COMEMORATIVAS;
