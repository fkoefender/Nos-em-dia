import { PERGUNTAS_JUNTOS } from '../content/juntos';
import { diaDe } from './inicioJuntos';
import { idDe, marcaDeAberto, vezDe } from './juntos';
import { DIA } from './seguranca';
import type { Estado } from './tipos';

const RESPOSTAS: [string, string, string][] = [
  ['Que lugar da infância você queria mostrar ao seu par?', 'O quintal da minha avó, com o pé de jabuticaba.', 'A praça onde eu aprendi a andar de bicicleta.'],
  ['Se vocês abrissem uma lojinha, o que ela venderia?', 'Pão de queijo e plantas.', 'Discos usados e café.'],
  ['Que coisa pequena deixa o seu dia melhor?', 'Quando tem café pronto.', 'Uma mensagem no meio da tarde.'],
];
/** As de semanas atrás, já abertas: há quantos dias foi cada uma. */
const DE_ANTES: [number, string, string, string][] = [
  [9, 'O que seu par faz que sempre faz você rir?', 'Quando imita a voz do porteiro.', 'Dança enquanto escova os dentes.'],
  [12, 'Que passeio de graça vocês podiam fazer?', 'Ver o pôr do sol no parque.', 'Andar na orla no domingo cedo.'],
  [14, 'Que foto vocês ainda precisam tirar?', 'Uma na frente da nossa primeira casa.', 'Nós dois com a sua avó.'],
  [17, 'Que comida tem gosto de casa para você?', 'Bolo de fubá.', 'O feijão do meu pai.'],
  [21, 'O que seu par explica bem?', 'Como funciona qualquer jogo.', 'Receita, sem olhar no papel.'],
  [24, 'Qual foi o dia mais engraçado de vocês?', 'O da chuva no camping.', 'O do bolo que caiu no elevador.'],
  [27, 'Que hora do dia combina mais com vocês dois?', 'Domingo de manhã.', 'Depois do jantar.'],
];

/** Só para a prévia: uma pergunta pronta para abrir, as outras já abertas, o cartão da semana passada pronto e o desta semana começado. Tudo inventado. */
export function juntosDeExemplo(e: Estado, agora: number) {
  const semana = vezDe(e, 'cartao', agora);
  // A de agora e as dos dias anteriores, conforme o plano do casal.
  const vezes = Array.from({ length: 15 }, (_, d) => vezDe(e, 'pergunta', agora - d * DIA)).filter((v, i, l) => l.indexOf(v) === i);
  e.casal.juntos = RESPOSTAS.map(([texto, a, b], i) => ({
    id: idDe('pergunta', vezes[i]), tipo: 'pergunta' as const, vez: vezes[i], tema: PERGUNTAS_JUNTOS.indexOf(texto),
    partes: { A: { em: agora - i * 3.5 * DIA - 3_600_000, texto: a }, B: { em: agora - i * 3.5 * DIA - 1_800_000, texto: b } },
  }));
  for (const [dias, texto, a, b] of DE_ANTES) {
    const em = agora - dias * DIA;
    const vez = vezDe(e, 'pergunta', em);
    if (e.casal.juntos.some((x) => x.vez === vez)) continue;
    e.casal.juntos.push({ id: idDe('pergunta', vez), tipo: 'pergunta', vez, tema: PERGUNTAS_JUNTOS.indexOf(texto), partes: { A: { em: em - 3_600_000, texto: a }, B: { em, texto: b } } });
  }
  const abertas = e.casal.juntos.slice(1);
  e.casal.juntos.push({ id: idDe('cartao', semana - 1), tipo: 'cartao', vez: semana - 1, tema: 0, partes: { A: { em: agora - 2 * DIA, n: 11 }, B: { em: agora - DIA, n: 8 } } });
  // No jogo: a primeira rodada pronta para abrir, e a segunda já jogada pelo par, para dar para ver as duas.
  e.casal.juntos.push({ id: idDe('jogo', 1), tipo: 'jogo', vez: 1, tema: 0, partes: { A: { em: agora - DIA, cartas: [0, 1, 0, 2, 1] }, B: { em: agora - DIA / 2, cartas: [0, 1, 1, 2, 1] } } });
  e.casal.juntos.push({ id: idDe('jogo', 2), tipo: 'jogo', vez: 2, tema: 1, partes: { B: { em: agora - DIA / 2, cartas: [1, 2, 0, 1, 2] } } });
  for (const p of [e.pessoas.A, e.pessoas.B]) p.juntosAbertos = abertas.map(marcaDeAberto);
  e.pessoas.A.contagens = { [semana]: 5 };
  e.casal.inicioJuntos = diaDe(agora - 1284 * DIA);
}
