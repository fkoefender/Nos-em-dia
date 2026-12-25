import dados from './grupos.json';
import retomada from './retomada.json';

export type Pergunta = {
  id: number;
  versao: number;
  mede: 'sentimento' | 'pratica';
  seguranca: boolean;
  tela: string;
  /** Da mais distante (0) à mais próxima (3). A tela embaralha. */
  cenas: string[];
};
export type Grupo = {
  id: number;
  nome: string;
  /** Do que o tema trata, em uma frase. Só descreve: não diz o que é bom nem o que fazer. */
  sobre: string;
  /** Duas perguntas que a mesma pessoa responde de jeito parecido. Contrariar as duas é um dos sinais de resposta ao acaso. */
  par: number[];
  /** O mesmo momento pelos dois lados: [o que um sentiu ao receber, o que o outro fez]. Só entra na conta: nenhuma tela mostra. */
  espelhos: [recebe: number, fez: number][];
  opcional: boolean;
  perguntas: Pergunta[];
  revisao: { pergunta: number; texto: string }[];
  ideia: string;
};

/**
 * Para cada pergunta, outra sobre o mesmo ponto, vista de outro ângulo. As duas primeiras cenas puxam
 * para longe e as duas últimas, para perto: nenhuma fica no meio. As de segurança não têm retomada.
 */
export const RETOMADA = retomada as Record<string, { tela: string; cenas: string[] }>;
export const GRUPOS = dados as Grupo[];
const ESPELHOS = new Map(GRUPOS.flatMap((g) => g.espelhos.map(([recebe, fez]) => [fez, recebe] as const)));
/** A pergunta que fala do mesmo momento que esta, do lado de quem recebeu. */
export const quemRecebe = (fez: number): number | undefined => ESPELHOS.get(fez);
/** Toda lista de temas na tela segue a ordem alfabética. A ordem de `GRUPOS` é a dos números e serve para escolher o próximo tema. */
export const porNome = (a: { nome: string }, b: { nome: string }) => a.nome.localeCompare(b.nome, 'pt-BR');
export const TEMAS = [...GRUPOS].sort(porNome);
export const grupo = (id: number): Grupo => GRUPOS[id - 1];
export const pergunta = (id: number): Pergunta => GRUPOS[Math.floor((id - 1) / 10)].perguntas[(id - 1) % 10];
