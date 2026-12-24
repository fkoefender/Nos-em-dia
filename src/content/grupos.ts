import dados from './grupos.json';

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
  par: number[];
  opcional: boolean;
  perguntas: Pergunta[];
  revisao: { pergunta: number; texto: string }[];
  ideia: string;
};

export const GRUPOS = dados as Grupo[];
export const grupo = (id: number): Grupo => GRUPOS[id - 1];
export const pergunta = (id: number): Pergunta => GRUPOS[Math.floor((id - 1) / 10)].perguntas[(id - 1) % 10];
