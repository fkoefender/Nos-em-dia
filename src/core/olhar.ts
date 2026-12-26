import { config } from './config';

/**
 * O que mais aparece nos momentos que a pessoa escreveu em "Reveja momentos". A leitura é por palavras, no próprio aparelho: nada sai dele.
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
  { id: 'risada', nome: 'Risada e diversão', tipo: 'bom', palavras: /\b(ri|riu|rimos|riram|rindo|rir|risos?|risadas?|gargalh\w*|engracad[oa]s?|divert\w*|diversao|brinc(amos|ou|ando|ar|adeiras?)|piadas?)\b/ },
  { id: 'carinho', nome: 'Carinho', tipo: 'bom', palavras: /\b(abrac\w*|beij\w*|carinho\w*|cafune|chameg\w*|colo|maos? dadas?|te amo|me ama(va)?|amo voce)\b/ },
  { id: 'conversa', nome: 'Conversa', tipo: 'bom', palavras: /\b(convers\w*|papo|desabaf\w*|fal(amos|ando) (de|sobre|muito|bastante|por horas))\b/ },
  { id: 'escuta', nome: 'Ser ouvido', tipo: 'bom', palavras: /\b(me (ouviu|ouvia|escutou|escutava|entendeu|entendia|compreendeu))\b/ },
  { id: 'paciencia', nome: 'Paciência', tipo: 'bom', palavras: /\b(pacienc\w*|compreensiv[oa]s?)\b/ },
  { id: 'elogio', nome: 'Elogio', tipo: 'bom', palavras: /\b(elogi\w*|parabens|orgulhos[oa]s?|(tem|tenho|teve|tive|sentiu|senti|sente|sinto) orgulho)\b/ },
  { id: 'sos', nome: 'Só vocês dois', tipo: 'bom', palavras: /\b(a sos|a dois|sozinhos|so (nos|os|voces|eles) dois|so a gente|juntinhos)\b/ },
  { id: 'passeio', nome: 'Passeio ou viagem', tipo: 'bom', palavras: /\b(passe(io|ios|ou|ei|amos|ar|ando|aram)|viag(em|ens)|viaj\w*|praias?|parques?|pracas?|cinema|teatro|museu|shows?|trilhas?|cachoeira|piscina|por do sol|pedal\w*|bicicleta|caminh(ada|adas|amos|ar|ando|ou|ei)|saimos)\b/ },
  { id: 'comida', nome: 'Comer juntos', tipo: 'bom', palavras: /\b(jant\w*|almoc\w*|cafe|cozinh\w*|comida|com(er|emos|eu)|lanch\w*|pizza|restaurante|churrasco|bolo|sorvete|padaria|hamburguer)\b/ },
  { id: 'filme', nome: 'Filme, série ou jogo', tipo: 'bom', palavras: /\b(filmes?|series?|jog(o|os|ar|ou|uei|amos|ando)|videogame)\b/ },
  { id: 'musica', nome: 'Música ou dança', tipo: 'bom', palavras: /\b(musicas?|danc\w*|cant(ou|ei|amos|ar|ando|aram)|violao|karaoke)\b/ },
  { id: 'surpresa', nome: 'Surpresa', tipo: 'bom', palavras: /\b(surpres\w*|presentes?|bilhetes?|flor(es)?|cartinhas?|buque|mimos?)\b/ },
  { id: 'festa', nome: 'Festa ou data especial', tipo: 'bom', palavras: /\b(festas?|festej\w*|aniversarios?|comemor\w*|natal|reveillon|ano novo|formatura)\b/ },
  { id: 'ajuda', nome: 'Ajuda e apoio', tipo: 'bom', palavras: /\b(ajud\w*|apoi(o|ou|ei|ar|amos|ando)|cuid(ou|ei|ar|amos|ando)|(ficou|esteve) (do|ao) meu lado|ficou comigo|me (buscou|levou|esperou))\b/ },
  { id: 'familia', nome: 'Família', tipo: 'bom', palavras: /\b(famili\w*|filh[oa]s?|crianca\w*|meus? pais?|minha mae|(o|nosso|nossa|meu|minha) bebe|sobrinh[oa]s?|irma(o|os|s)?|sogr[oa]s?|(meu|minha) avo)\b/ },
  { id: 'amigos', nome: 'Amigos', tipo: 'bom', palavras: /\b((com|entre|nossos|nossas|dos|das|uns|os|as) (\w+ )?amig[oa]s|galera)\b/ },
  { id: 'conquista', nome: 'Conquista', tipo: 'bom', palavras: /\b(conquist\w*|deu certo|promovid[oa]|emprego novo|casa nova|passou n[oa] (prova|vestibular|concurso))\b/ },
  { id: 'futuro', nome: 'Planos para o futuro', tipo: 'bom', palavras: /\b(planej\w*|(fizemos|fazer|fazendo) planos|nosso futuro)\b/ },
  { id: 'calma', nome: 'Calma', tipo: 'bom', palavras: /\b(calm[oa]s?|tranquil\w*|sem pressa|descans\w*|em paz|relax\w*|sossego|cochil\w*|dormimos)\b/ },
];

const limpar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** "Não gritou" e "sem gritos" não contam como grito. As expressões que já trazem o "não" são lidas inteiras, e "nunca rimos tanto" conta como risada. */
const NEGA = /\b(nao|sem|nem|nunca|ninguem|nenhum|nenhuma)( \w+)?( \w+)?\s*$/;
const TANTO = /^( \w+){0,2} (tant[oa]s?|assim)\b/;

export function apareceEm(frase: string, s: Pick<Sinal, 'palavras'>) {
  const limpa = limpar(frase);
  return [...limpa.matchAll(new RegExp(s.palavras, 'g'))].some((m) => {
    const nega = NEGA.exec(limpa.slice(0, m.index));
    return !nega || /^(nao|sem|ninguem)\b/.test(m[0]) || (nega[1] === 'nunca' && TANTO.test(limpa.slice(m.index + m[0].length)));
  });
}
const separar = (t: string) => t.split(/(?<=[.!?;])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
/** As frases em que o sinal aparece. A última resposta fica de fora: ela conta o que a pessoa quer lembrar, e não o que aconteceu. */
const frases = (m: MomentoRevisto, s: Sinal) =>
  m.textos.slice(0, 2).flatMap(separar).filter((x) => apareceEm(x, s));

export type Aparece = { id: string; nome: string; n: number; vezes: { id: string; em: number; frases: string[] }[] };

/** Em quantos momentos de um tipo cada coisa aparece, da que mais aparece para a que menos aparece. `outros`: os que não entraram em nenhuma barra, para nenhum texto sumir da conta. */
export function oQueAparece(l: MomentoRevisto[], tipo: TipoDeMomento): { total: number; itens: Aparece[]; outros: Aparece['vezes'] } {
  const meus = l.filter((m) => tipoDe(m) === tipo);
  const todos = SINAIS.filter((s) => s.tipo === tipo).map((s) => {
    const vezes = meus.filter((m) => !m.fora?.includes(s.id)).map((m) => ({ id: m.id, em: m.em, frases: frases(m, s) })).filter((x) => x.frases.length);
    return { id: s.id, nome: s.nome, n: vezes.length, vezes };
  }).filter((x) => x.n).sort((a, b) => b.n - a.n);
  const itens = todos.slice(0, config.momentosRevistos.porLado);
  const outros = meus.filter((m) => !itens.some((i) => i.vezes.some((v) => v.id === m.id))).map((m) => ({ id: m.id, em: m.em, frases: separar(m.textos.find((t) => t.trim()) ?? '').slice(0, 1) }));
  return { total: meus.length, itens, outros };
}

/** A pessoa tira do gráfico o que o app leu errado naquele texto. O texto continua guardado. */
export function naoFoiIsso(l: MomentoRevisto[], id: string, sinal: string) {
  const m = l.find((x) => x.id === id);
  if (m && !m.fora?.includes(sinal)) (m.fora ??= []).push(sinal);
}
