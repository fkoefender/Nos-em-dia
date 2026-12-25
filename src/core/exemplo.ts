import { PERGUNTAS_JUNTOS } from '../content/juntos';
import { idDe, marcaDeAberto, vezDe } from './juntos';
import { DIA } from './seguranca';
import type { Estado } from './tipos';

const RESPOSTAS: [string, string, string][] = [
  ['Que lugar da infância você queria mostrar ao seu par?', 'O quintal da minha avó, com o pé de jabuticaba.', 'A praça onde eu aprendi a andar de bicicleta.'],
  ['Se vocês abrissem uma lojinha, o que ela venderia?', 'Pão de queijo e plantas.', 'Discos usados e café.'],
  ['Que coisa pequena deixa o seu dia melhor?', 'Quando tem café pronto.', 'Uma mensagem no meio da tarde.'],
];

/** Só para a prévia: uma pergunta pronta para abrir, duas já abertas, o cartão da semana passada pronto e o desta semana começado. Tudo inventado. */
export function juntosDeExemplo(e: Estado, agora: number) {
  const [vez, semana] = [vezDe('pergunta', agora), vezDe('cartao', agora)];
  e.casal.juntos = RESPOSTAS.map(([texto, a, b], i) => ({
    id: idDe('pergunta', vez - i), tipo: 'pergunta' as const, vez: vez - i, tema: PERGUNTAS_JUNTOS.indexOf(texto),
    partes: { A: { em: agora - i * 3.5 * DIA - 3_600_000, texto: a }, B: { em: agora - i * 3.5 * DIA - 1_800_000, texto: b } },
  }));
  e.casal.juntos.push({ id: idDe('cartao', semana - 1), tipo: 'cartao', vez: semana - 1, tema: 0, partes: { A: { em: agora - 2 * DIA, n: 11 }, B: { em: agora - DIA, n: 8 } } });
  for (const p of [e.pessoas.A, e.pessoas.B]) p.juntosAbertos = e.casal.juntos.slice(1, 3).map(marcaDeAberto);
  e.pessoas.A.contagens = { [semana]: 5 };
}
