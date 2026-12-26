import { COMEMORATIVAS, DATAS, type Comemorativa } from '../content/datas';
import { suspenso } from './casal';
import { config } from './config';
import { diaDe, proximasDatas, type Dia } from './inicioJuntos';
import { outra, type DataImportante, type Estado, type Quem } from './tipos';

const UM_DIA = 86_400_000;
const numero = (dia: string) => Date.parse(`${dia}T00:00:00Z`) / UM_DIA;
const doNumero = (n: number) => new Date(n * UM_DIA).toISOString().slice(0, 10) as Dia;
const montar = (ano: number, mes: number, d: number) => `${ano}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}` as Dia;
/** Um dia que existe, no passado ou no futuro. */
export const diaQueExiste = (dia: unknown): dia is Dia => typeof dia === 'string' && /^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(dia) && Number.isFinite(numero(dia)) && doNumero(numero(dia)) === dia;

/** O mesmo dia e mês em outro ano. 29 de fevereiro vira 28 nos anos sem ele. */
const noAno = (dia: Dia, ano: number): Dia => {
  const x = `${ano}${dia.slice(4)}`;
  return diaQueExiste(x) ? x : montar(ano, 2, 28);
};
/** A próxima vez que a data acontece. `null`: não se repete e já passou. */
export function proximaVez(d: Pick<DataImportante, 'dia' | 'todoAno'>, agora: number): Dia | null {
  const hoje = diaDe(agora);
  if (d.dia >= hoje) return d.dia;
  if (!d.todoAno) return null;
  const ano = Number(hoje.slice(0, 4));
  const deste = noAno(d.dia, ano);
  return deste >= hoje ? deste : noAno(d.dia, ano + 1);
}

/** "14/03" ou "14/03/2027". Sem o ano, vale a próxima vez. O que não se repete precisa ser de hoje em diante. */
export function lerData(texto: string, todoAno: boolean, agora: number): Dia | null {
  const d = texto.replace(/\D/g, '');
  if (d.length !== 4 && d.length !== 8) return null;
  const [dia, mes] = [Number(d.slice(0, 2)), Number(d.slice(2, 4))];
  // Sem o ano, 29 de fevereiro também existe: a conta parte de um ano que tem esse dia.
  const x = montar(d.length === 8 ? Number(d.slice(4)) : 2024, mes, dia);
  if (!diaQueExiste(x)) return null;
  if (d.length === 4) {
    const vez = proximaVez({ dia: x, todoAno: true }, agora)!;
    // Guardar 28 no lugar de 29 faria a data perder o dia certo nos anos bissextos.
    return todoAno && vez.slice(5) !== x.slice(5) ? x : vez;
  }
  return todoAno || x >= diaDe(agora) ? x : null;
}

/** Domingo de Páscoa pelo calendário gregoriano (algoritmo anônimo, de Meeus). */
export function pascoa(ano: number): Dia {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return montar(ano, Math.floor(n / 31), (n % 31) + 1);
}
const segundoDomingo = (ano: number, mes: number) => montar(ano, mes, 8 + ((7 - new Date(Date.UTC(ano, mes - 1, 8)).getUTCDay()) % 7));
/** As datas comemorativas do Brasil que fazem sentido para um casal. */
const QUANDO: Record<Comemorativa, (ano: number) => Dia> = {
  anoNovo: (a) => montar(a, 1, 1),
  beijo: (a) => montar(a, 4, 13),
  pascoa,
  maes: (a) => segundoDomingo(a, 5),
  namorados: (a) => montar(a, 6, 12),
  pais: (a) => segundoDomingo(a, 8),
  natal: (a) => montar(a, 12, 25),
};
const TODAS = Object.keys(COMEMORATIVAS) as Comemorativa[];
export function proximaComemorativa(c: Comemorativa, agora: number): Dia {
  const hoje = diaDe(agora);
  const ano = Number(hoje.slice(0, 4));
  return QUANDO[c](ano) >= hoje ? QUANDO[c](ano) : QUANDO[c](ano + 1);
}

/** `chave`: igual enquanto a data for a mesma. É por ela que o aviso encontra a data. */
export type NaAgenda = { chave: string; nome: string; dia: Dia; faltam: number; tipo: 'casal' | 'comemorativa' | 'minha' | 'dele'; minha?: DataImportante };
/** Tudo o que vem pela frente, do mais perto ao mais longe. O que é do casal some enquanto ele está fora do ar. */
export function agendaDeDatas(e: Estado, q: Quem, agora: number): NaAgenda[] {
  const p = e.pessoas[q];
  const hoje = numero(diaDe(agora));
  const junto = e.casal.ativo && !suspenso(e);
  const l: Omit<NaAgenda, 'faltam'>[] = [];
  if (junto && e.casal.inicioJuntos) for (const x of proximasDatas(e.casal.inicioJuntos, agora)) l.push({ chave: `casal-${x.tipo}`, nome: DATAS[x.tipo](x.n), dia: x.dia, tipo: 'casal' });
  for (const c of TODAS) if (!p.datasFora?.includes(c)) l.push({ chave: c, nome: COMEMORATIVAS[c], dia: proximaComemorativa(c, agora), tipo: 'comemorativa' });
  const por = (lista: DataImportante[] | undefined, tipo: 'minha' | 'dele') => {
    for (const d of lista ?? []) {
      const dia = proximaVez(d, agora);
      if (dia) l.push({ chave: d.id, nome: d.nome, dia, tipo, ...(tipo === 'minha' ? { minha: d } : {}) });
    }
  };
  por(p.datas, 'minha');
  if (junto) por(e.pessoas[outra(q)].datas?.filter((d) => d.doCasal), 'dele');
  return l.map((x) => ({ ...x, faltam: numero(x.dia) - hoje })).sort((a, b) => a.faltam - b.faltam);
}
/** Na lista do Início, só o que é do casal ou que alguém escolheu guardar. Uma data comemorativa entra quando está perto. */
export const maisPerto = (e: Estado, q: Quem, agora: number) => agendaDeDatas(e, q, agora).find((x) => x.faltam <= (x.tipo === 'comemorativa' ? config.datas.perto : config.datas.longe));

export function guardarDatas(e: Estado, q: Quem, novas: Pick<DataImportante, 'nome' | 'dia' | 'todoAno'>[], agora: number): number {
  const p = e.pessoas[q];
  const cabem = novas.filter((x) => x.nome.trim() && diaQueExiste(x.dia)).slice(0, Math.max(0, config.datas.maximo - (p.datas?.length ?? 0)));
  p.datas = [...(p.datas ?? []), ...cabem.map((x, i) => ({ id: `d-${agora}-${i}`, nome: x.nome.trim().slice(0, config.datas.letras), dia: x.dia, todoAno: x.todoAno, em: agora, doCasal: false }))];
  return cabem.length;
}
export function apagarData(e: Estado, q: Quem, id: string) {
  const p = e.pessoas[q];
  p.datas = p.datas?.filter((x) => x.id !== id);
  p.lembretes = p.lembretes.filter((l) => l.data !== id);
}
export function esconderComemorativa(e: Estado, q: Quem, c: string) {
  const p = e.pessoas[q];
  if (TODAS.includes(c as Comemorativa) && !p.datasFora?.includes(c)) p.datasFora = [...(p.datasFora ?? []), c];
  p.lembretes = p.lembretes.filter((l) => l.data !== c);
}

/** Sete dias antes ou, se já passou, no próprio dia. `null`: não há mais tempo de avisar. */
export function quandoAvisar(x: Pick<NaAgenda, 'dia'>, agora: number): { em: number; antes: boolean } | null {
  const [a, m, d] = x.dia.split('-').map(Number);
  const as = (menos: number) => new Date(a, m - 1, d - menos, config.datas.hora).getTime();
  const antes = as(config.datas.antes);
  return antes > agora ? { em: antes, antes: true } : as(0) > agora ? { em: as(0), antes: false } : null;
}
export const avisoDaData = (e: Estado, q: Quem, chave: string, agora: number) => e.pessoas[q].lembretes.find((l) => l.data === chave && l.quando > agora && !l.feito);
/** Liga ou desliga o aviso da próxima vez. É um lembrete da própria pessoa, igual aos outros. */
export function alternarAviso(e: Estado, q: Quem, x: Pick<NaAgenda, 'chave' | 'nome' | 'dia'>, agora: number): boolean {
  const p = e.pessoas[q];
  const tinha = !!avisoDaData(e, q, x.chave, agora);
  p.lembretes = p.lembretes.filter((l) => l.data !== x.chave);
  const quando = quandoAvisar(x, agora);
  if (tinha || !quando) return false;
  const [, m, d] = x.dia.split('-');
  p.lembretes.push({ id: `data-${agora}`, texto: `${x.nome}, ${d}/${m}`, quando: quando.em, origem: 'proprio', data: x.chave });
  return true;
}

// ---------- O calendário do celular ----------

/** O pouco que sai do calendário: nome, dia e se repete todo ano. */
export type DoCalendario = { nome: string; dia: Dia; todoAno: boolean };
const liso = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const TODO_ANO = /\b(aniversario|niver|birthday|bodas|nascimento)/;
const IMPORTA = /\b(aniversario|niver|birthday|bodas|nascimento|casamento|noivado|namoro|namorados|formatura|batizado)/;
/** Só o que parece data para lembrar: aniversário e afins, ou o que se repete todo ano. Reunião, consulta e o resto nem aparecem. */
export function escolherDoCalendario(e: Estado, q: Quem, eventos: DoCalendario[]): DoCalendario[] {
  const chave = (nome: string, dia: string) => `${liso(nome)}|${dia.slice(5)}`;
  const ja = new Set((e.pessoas[q].datas ?? []).map((d) => chave(d.nome, d.dia)));
  const prontas = new Set(Object.values(COMEMORATIVAS).map(liso));
  const l: DoCalendario[] = [];
  for (const x of [...eventos].sort((a, b) => a.dia.localeCompare(b.dia))) {
    const nome = x.nome.trim().slice(0, config.datas.letras);
    const t = liso(nome);
    if (!t || !diaQueExiste(x.dia) || prontas.has(t) || !(x.todoAno || IMPORTA.test(t)) || ja.has(chave(nome, x.dia))) continue;
    ja.add(chave(nome, x.dia));
    l.push({ nome, dia: x.dia, todoAno: x.todoAno || TODO_ANO.test(t) });
  }
  return l;
}
