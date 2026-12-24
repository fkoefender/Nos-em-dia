import type { Quem, Trio } from './tipos';
import { outra } from './tipos';

export type Passo = { vez: Quem; tipo: 'falar' | 'espelhar' | 'confirmar' | 'comum' | 'combinado'; pergunta: string };

/** Roteiro da conversa a três: uma vez de cada, espelho, ponto em comum e combinado. */
export function roteiro(t: Trio, nomes: Record<Quem, string>, tema: string): Passo[] {
  const x = t.convidou;
  const y = outra(x);
  const vez = (q: Quem, o: Quem): Passo[] => [
    { vez: q, tipo: 'falar', pergunta: `${nomes[q]}, o que você vive em ${tema} e o que gostaria que fosse diferente? ${nomes[o]} só escuta por enquanto.` },
    { vez: o, tipo: 'espelhar', pergunta: `${nomes[o]}, antes de responder, o que você entendeu do que acabou de ler?` },
    { vez: q, tipo: 'confirmar', pergunta: `${nomes[q]}, é isso? O que faltou ou ficou diferente?` },
  ];
  return [
    ...vez(x, y),
    ...vez(y, x),
    { vez: x, tipo: 'comum', pergunta: `${nomes[x]}, o que você ouviu de parecido com o que sente?` },
    { vez: y, tipo: 'comum', pergunta: `${nomes[y]}, e você, o que ouviu de parecido com o que sente?` },
    { vez: x, tipo: 'combinado', pergunta: 'Querem combinar algo para os próximos 7 dias? Quem quiser faz um pedido, com as próprias palavras.' },
  ];
}
