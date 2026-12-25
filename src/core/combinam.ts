import { config } from './config';
import { combinados } from './descobertas';
import { apareceEm, type Sinal } from './olhar';
import type { Estado, Pessoa } from './tipos';

/**
 * O que os dois mais combinam. Junta os combinados aceitos por palavras de sentido parecido, no próprio aparelho, no jeito de "O que mais aparece".
 * Conta o que foi combinado, e nunca o que foi feito: o "Feito" é só de quem marcou. Não diz quem pediu nem liga combinado a mudança de nível.
 */
export const ASSUNTOS: Omit<Sinal, 'tipo'>[] = [
  { id: 'telas', nome: 'Ficar longe das telas', palavras: /\b((sem|longe d[aeo]s?|deslig\w*|guard\w*|larg\w*)( (o|a|os|as|usar|mexer no|olhar o))? (telas?|celular(es)?|telefones?|tv|televisao|computador(es)?))\b/ },
  { id: 'conversa', nome: 'Conversar', palavras: /\b(convers\w*|papo|falar (sobre|d[aeo]s?)|contar (como foi|um para o outro))\b/ },
  { id: 'comida', nome: 'Comer juntos', palavras: /\b(jant\w*|almoc\w*|cafe|cozinh\w*|comida|comer|lanch\w*|pizza|restaurante|churrasco|sorvete)\b/ },
  { id: 'passeio', nome: 'Passear', palavras: /\b(passe(io|ios|ar)|viag(em|ens)|viaj\w*|praia|parque|praca|cinema|show|trilha|sair (juntos|so nos dois|a dois))\b/ },
  { id: 'corpo', nome: 'Se mexer', palavras: /\b(caminh(ar|ada|adas)|corr(er|ida)|academia|trein\w*|pedal\w*|bicicleta|danc\w*|nadar)\b/ },
  { id: 'filme', nome: 'Filme, série ou jogo', palavras: /\b(filmes?|series?|jog(o|os|ar)|videogame|musicas?)\b/ },
  { id: 'casa', nome: 'Cuidar da casa', palavras: /\b(louca|limp(ar|eza)|faxina|lixo|arrumar|mercado|compras|roupas?|tarefas?)\b/ },
  { id: 'contas', nome: 'Olhar as contas', palavras: /\b(contas|dinheiro|gastos?|boletos?|orcamento|cartao de credito|poupar|guardar dinheiro)\b/ },
  { id: 'gente', nome: 'Família e amigos', palavras: /\b(famili\w*|filh[oa]s?|criancas?|amig[oa]s?|sogr[oa]s?|visitar)\b/ },
  { id: 'carinho', nome: 'Carinho', palavras: /\b(abrac\w*|beij\w*|cafune|maos? dadas?|elogi\w*|bilhetes?)\b/ },
  { id: 'descanso', nome: 'Descansar', palavras: /\b(descans\w*|sem pressa|(?<!antes de )dormir|soneca|acordar mais tarde)\b/ },
];

export type Combinam = { id: string; nome: string; n: number; vezes: { id: string; em: number; texto: string }[] };
const chave = (pedido: string, assunto: string) => `${pedido}:${assunto}`;

/** Em quantos combinados cada assunto aparece, do que mais aparece para o que menos aparece. Vazio antes do mínimo. */
export function oQueCombinam(e: Estado, p: Pessoa): { total: number; itens: Combinam[]; outros: number } {
  const l = combinados(e).map((x) => ({ id: x.id, em: x.em, texto: x.proposta ?? x.texto }));
  if (l.length < config.analise.minimoTemas) return { total: l.length, itens: [], outros: 0 };
  const todos = ASSUNTOS.map((a) => {
    const vezes = l.filter((x) => !p.foraDosCombinados?.includes(chave(x.id, a.id)) && apareceEm(x.texto, a)).sort((x, y) => y.em - x.em);
    return { id: a.id, nome: a.nome, n: vezes.length, vezes };
  }).filter((x) => x.n).sort((x, y) => y.n - x.n || y.vezes[0].em - x.vezes[0].em);
  const itens = todos.slice(0, config.momentosRevistos.itens);
  return { total: l.length, itens, outros: l.filter((x) => !itens.some((i) => i.vezes.some((v) => v.id === x.id))).length };
}

/** O que a pessoa disse que o app leu errado. Vale só para ela, e o combinado continua inteiro. */
export function combinadoNaoEIsso(p: Pessoa, pedido: string, assunto: string) {
  const k = chave(pedido, assunto);
  if (!p.foraDosCombinados?.includes(k)) (p.foraDosCombinados ??= []).push(k);
}
