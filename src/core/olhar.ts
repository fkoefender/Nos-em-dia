import { config } from './config';

/**
 * O que mais aparece nos momentos que a pessoa escreveu em "Reveja momentos". A leitura é por palavras, no próprio aparelho: nada sai dele e nenhuma IA lê.
 * Só diz o que está no texto. Não diz quem fez, por que, nem o que isso significa.
 */
export type TipoDeMomento = 'bom' | 'ruim';
export type MomentoRevisto = {
  id: string;
  em: number;
  textos: string[];
  /** Sem tipo, é um texto de quando a página só falava de discussões. */
  tipo?: TipoDeMomento;
  /** O que a pessoa disse que o app leu errado neste texto. */
  fora?: string[];
};
export type Sinal = { id: string; nome: string; tipo: TipoDeMomento; palavras: RegExp };

export const tipoDe = (m: MomentoRevisto): TipoDeMomento => m.tipo ?? 'ruim';

/** As palavras chegam sem acento e em minúsculas. */
export const SINAIS: Sinal[] = [
  { id: 'gritos', nome: 'Gritos', tipo: 'ruim', palavras: /\b(grit\w*|berr(o|os|ou|ei|ar|ando|amos|aram)|(voz|tom) (mais )?alt[oa]|fal(ou|ei|amos|aram|ava|avam|ar|ando) (muito |mais )?alto|(levant|alter|aument)\w* (a voz|o tom))\b/ },
  { id: 'silencio', nome: 'Silêncio', tipo: 'ruim', palavras: /\b(silencio|calad[oa]s?|cal(ou|ei|amos|aram)|sem (se )?falar|(parou|paramos|parei|pararam) de (se )?falar|vir(ou|ei) as costas|deu um gelo|nao (me |nos |se )?(respondeu|respondi|falou mais|falamos mais))\b/ },
  { id: 'ouvir', nome: 'Não ouvir', tipo: 'ruim', palavras: /\b(interromp\w*|nao (me |se |nos |te |lhe )?(ouv\w*|escut\w*)|sem (me |se |nos )?(ouvir|escutar)|ninguem (me |se )?(ouv\w*|escut\w*)|nao deix(ou|ei|a) (eu |ele |ela )?(falar|terminar))\b/ },
  { id: 'travar', nome: 'Travar', tipo: 'ruim', palavras: /\b(trav(o|a|ei|ou|ado|ada|ando|ar)|paralis\w*|congel(o|ei|ou|ado|ada)|sem reacao|nao consegu(i|ia|e|iu) (falar|responder|reagir))\b/ },
  { id: 'ofensa', nome: 'Ofensa ou ironia', tipo: 'ruim', palavras: /\b(ofen(sa|sas|deu|di|der|did[oa])|xing\w*|ironi\w*|deboch\w*|sarcas\w*|humilh\w*)\b/ },
  { id: 'cansaco', nome: 'Cansaço', tipo: 'ruim', palavras: /\b(cansa(d[oa]s?|co)|exaust[oa]s?|estress\w*|com sono)\b/ },
  { id: 'pressa', nome: 'Pressa', tipo: 'ruim', palavras: /\b(pressa|correria|atrasad[oa]s?|em cima da hora)\b/ },
  { id: 'gente', nome: 'Outras pessoas por perto', tipo: 'ruim', palavras: /\b(na frente (d[aeo]s?) \w+|em publico|perto d[aeo]s? (criancas|filhos|amigos|familia|vizinhos))\b/ },
  { id: 'celular', nome: 'Celular', tipo: 'ruim', palavras: /\b(celular(es)?|whats\w*|no telefone)\b/ },
  { id: 'dinheiro', nome: 'Dinheiro', tipo: 'ruim', palavras: /\b(dinheiro|gast(o|os|ou|ei|ar|amos)|boletos?|dividas?|cartao de credito)\b/ },
  { id: 'casa', nome: 'Tarefas da casa', tipo: 'ruim', palavras: /\b(louca|limpeza|faxina|lixo|arrumar a casa|tarefas?|roupa suja)\b/ },
  { id: 'choro', nome: 'Choro', tipo: 'ruim', palavras: /\bchor(o|ei|ou|ar|ando|amos|aram)\b/ },
  { id: 'risada', nome: 'Risada', tipo: 'bom', palavras: /\b(ri|riu|rimos|riram|rindo|rir|risos?|risadas?|gargalh\w*|engracad[oa]s?)\b/ },
  { id: 'carinho', nome: 'Carinho', tipo: 'bom', palavras: /\b(abrac\w*|beij\w*|carinho\w*|cafune|maos? dadas?)\b/ },
  { id: 'conversa', nome: 'Conversa', tipo: 'bom', palavras: /\b(convers\w*|papo)\b/ },
  { id: 'escuta', nome: 'Ser ouvido', tipo: 'bom', palavras: /\b(me (ouviu|ouvia|escutou|escutava|entendeu|entendia))\b/ },
  { id: 'passeio', nome: 'Passeio ou viagem', tipo: 'bom', palavras: /\b(passe(io|ios|amos|ar|ando)|viag(em|ens)|viaj\w*|praia|parque|praca|cinema|show|trilha)\b/ },
  { id: 'comida', nome: 'Comer juntos', tipo: 'bom', palavras: /\b(jant\w*|almoc\w*|cafe|cozinh\w*|comida|comemos|pizza|restaurante|churrasco|bolo)\b/ },
  { id: 'surpresa', nome: 'Surpresa', tipo: 'bom', palavras: /\b(surpres\w*|presentes?|bilhetes?|flor(es)?)\b/ },
  { id: 'ajuda', nome: 'Ajuda', tipo: 'bom', palavras: /\b(ajud\w*|apoi(o|ou|ei|ar|amos)|cuid(ou|ei|ar|amos|ando))\b/ },
  { id: 'familia', nome: 'Família', tipo: 'bom', palavras: /\b(famili\w*|filh[oa]s?|crianca\w*|meus? pais?|minha mae)\b/ },
  { id: 'calma', nome: 'Calma', tipo: 'bom', palavras: /\b(calm[oa]s?|tranquil\w*|sem pressa|descans\w*|em paz)\b/ },
];

const limpar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** "Não gritou" e "sem gritos" não contam como grito. As expressões que já trazem o "não" são lidas inteiras. */
const NEGA = /\b(nao|sem|nem|nunca|ninguem|nenhum|nenhuma)( \w+)?( \w+)?\s*$/;

export function apareceEm(frase: string, s: Pick<Sinal, 'palavras'>) {
  const limpa = limpar(frase);
  return [...limpa.matchAll(new RegExp(s.palavras, 'g'))].some((m) => /^(nao|sem|ninguem)\b/.test(m[0]) || !NEGA.test(limpa.slice(0, m.index)));
}
/** As frases em que o sinal aparece. A última resposta fica de fora: ela conta o que a pessoa quer lembrar, e não o que aconteceu. */
const frases = (m: MomentoRevisto, s: Sinal) =>
  m.textos.slice(0, 2).flatMap((t) => t.split(/(?<=[.!?;])\s+|\n+/).map((x) => x.trim()).filter((x) => x && apareceEm(x, s)));

export type Aparece = { id: string; nome: string; n: number; vezes: { id: string; em: number; frases: string[] }[] };

/** Em quantos momentos de um tipo cada coisa aparece, da que mais aparece para a que menos aparece. */
export function oQueAparece(l: MomentoRevisto[], tipo: TipoDeMomento): { total: number; itens: Aparece[] } {
  const meus = l.filter((m) => tipoDe(m) === tipo);
  const itens = SINAIS.filter((s) => s.tipo === tipo).map((s) => {
    const vezes = meus.filter((m) => !m.fora?.includes(s.id)).map((m) => ({ id: m.id, em: m.em, frases: frases(m, s) })).filter((x) => x.frases.length);
    return { id: s.id, nome: s.nome, n: vezes.length, vezes };
  }).filter((x) => x.n).sort((a, b) => b.n - a.n);
  return { total: meus.length, itens: itens.slice(0, config.momentosRevistos.itens) };
}

/** A pessoa tira do gráfico o que o app leu errado naquele texto. O texto continua guardado. */
export function naoFoiIsso(l: MomentoRevisto[], id: string, sinal: string) {
  const m = l.find((x) => x.id === id);
  if (m && !m.fora?.includes(sinal)) (m.fora ??= []).push(sinal);
}
