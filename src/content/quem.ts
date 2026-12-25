import NOVAS from './rodadas.json';
/**
 * "Quem de nós dois?": rodadas de cinco cartas. Só coisas leves, de rir junto.
 * Nada de cobrança, dinheiro, ciúme, corpo, bebida, vida íntima ou de quem trabalha mais.
 */
type Rodada = { nome: string; cartas: readonly string[] };
const PRIMEIRAS: Rodada[] = [
  { nome: 'Em casa', cartas: ['canta no chuveiro?', 'esquece onde deixou a chave?', 'conversa com as plantas ou com os bichos?', 'acha tudo na geladeira?', 'dança sem música?'] },
  { nome: 'Na cozinha', cartas: ['inventa receita?', 'prova a comida antes de ficar pronta?', 'escolhe o sabor da pizza?', 'põe mais tempero?', 'guarda o último pedaço para o outro?'] },
  { nome: 'Na estrada', cartas: ['cuida da música?', 'acha o caminho sem mapa?', 'leva lanche para a viagem?', 'tira mais fotos?', 'dorme no caminho?'] },
  { nome: 'No sofá', cartas: ['escolhe o filme?', 'dorme antes do fim?', 'se emociona no final?', 'descobre o mistério primeiro?', 'comenta todas as cenas?'] },
  { nome: 'Na infância', cartas: ['subia em árvore?', 'aprontava mais?', 'tinha o brinquedo mais estranho?', 'queria ser artista?', 'trocava a aula pelo recreio?'] },
  { nome: 'Na festa', cartas: ['chega primeiro na pista?', 'faz amizade na fila?', 'puxa o parabéns?', 'leva bolo para casa?', 'conta a melhor piada?'] },
  { nome: 'Num filme', cartas: ['salvaria o dia por acaso?', 'tropeçaria na frente da câmera?', 'faria a cena de dança?', 'esqueceria a fala?', 'teria o melhor figurino?'] },
  { nome: 'No dia de folga', cartas: ['acorda cedo mesmo assim?', 'inventa o passeio?', 'fica de pijama até tarde?', 'lembra do guarda-chuva?', 'puxa uma soneca?'] },
  { nome: 'No mercado', cartas: ['segue a lista?', 'escolhe a fruta mais bonita?', 'para na parte dos doces?', 'sabe onde fica tudo?', 'escolhe a fila que anda mais devagar?'] },
  { nome: 'Numa ilha deserta', cartas: ['faria a fogueira?', 'daria nome para o coqueiro?', 'construiria a cabana?', 'faria amizade com um papagaio?', 'acharia o melhor lugar para ver o pôr do sol?'] },
  { nome: 'Na hora do jogo', cartas: ['lê as regras?', 'comemora mais alto?', 'inventa uma regra nova?', 'pede revanche?', 'ganha no par ou ímpar?'] },
  { nome: 'Nas palavras', cartas: ['inventa mais apelidos?', 'dá bom-dia primeiro?', 'ri da própria piada?', 'conta a mesma história duas vezes?', 'canta a letra errada?'] },
];
/** As 12 primeiras e mais 48, na ordem em que abrem: um ano de rodadas, revisadas pela jurídica. */
export const RODADAS: Rodada[] = [...PRIMEIRAS, ...NOVAS];

export const QUEM = {
  nome: 'Quem de nós dois?',
  serve: 'Um jogo de cartas leves: cada um marca quem é, no seu celular, e as respostas abrem juntas.',
  como: 'São cinco cartas por rodada. Em cada uma, toque em quem tem mais a ver. Depois que os dois jogarem, vocês veem onde marcaram igual.',
  naoConta: 'É só para se divertir: não existe resposta certa, e nada aqui muda o nível de vocês.',
  pergunta: 'Quem de nós dois…',
  osDois: 'Os dois',
  rodada: (n: number, nome: string) => `Rodada ${n}: ${nome}`,
  carta: (i: number, total: number) => `Carta ${i} de ${total}`,
  jogar: 'Jogar',
  continuar: 'Continuar a rodada',
  proxima: 'Jogar a próxima rodada',
  anterior: 'Carta anterior',
  espera: (nome: string) => `Sua rodada está guardada. As respostas abrem quando ${nome} jogar também.`,
  refazer: 'Jogar esta rodada de novo',
  prontas: 'As respostas de vocês dois estão prontas.',
  abrir: 'Abrir as respostas',
  jaJogou: (nome: string) => `${nome} já jogou. Falta você.`,
  noInicio: (n: number, nome: string) => `Rodada ${n}: ${nome}`,
  guardada: 'Sua rodada está guardada',
  igual: 'Igual!',
  marcou: (nome: string, quem: string) => `${nome} marcou ${quem === 'Os dois' ? 'os dois' : quem}`,
  resultado: (n: number, total: number) => `Vocês marcaram igual em ${n} de ${total}`,
  /** Uma frase por faixa, sempre boa: marcar diferente rende assunto, e não é erro. */
  frase: (n: number, total: number) =>
    n === total ? 'Todas iguais! Vocês se conhecem mesmo nessa.' : n * 2 > total ? 'Quase tudo igual. E no resto, como cada um viu?' : n ? 'Cada um viu de um jeito. Contem o porquê, que rende risada.' : 'Nenhuma igual! Essa rodada pede uma boa conversa.',
  acabaram: 'Vocês já jogaram as rodadas abertas',
  outroPlano: 'Ainda vão abrir',
  ritmo: (n: number) => `No plano de vocês, ${n === 1 ? 'abre 1 rodada nova' : `abrem ${n} rodadas novas`} por mês.`,
  maisUmas: (n: number) => `E mais ${n}.`,
  mais: (abertas: number, total: number) => `São ${total} rodadas, e ${abertas} estão abertas para vocês. As já jogadas ficam sempre aqui.`,
  /** Quantas cada plano abre, do menor ao maior. */
  planos: (l: { nome: string; jogo: number; jogoPorMes: number }[]) => l.map((x) => `${x.nome}: ${x.jogo} na hora, mais ${x.jogoPorMes} por mês`).join('\n'),
  anteriores: 'Rodadas que vocês já abriram',
  total: (n: number, total: number) => `Somando as rodadas, vocês marcaram igual em ${n} de ${total} cartas (${Math.round((n / total) * 100)}%).`,
};
