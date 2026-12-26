export type Linhas<T> = { rows: T[] };
export type Consulta = { query<T = Record<string, unknown>>(sql: string, valores?: unknown[]): Promise<Linhas<T>> };
export type Banco = Consulta & { transacao<T>(f: (c: Consulta) => Promise<T>): Promise<T> };

/**
 * O registro de uso (`percursos`) tem um código só dele, sem data de gravação, conta ou casal ao lado.
 * Três cantos separados: quem entra (`contas`), o que foi respondido (`casais`, só por código aleatório)
 * e os registros que a lei manda guardar (`acessos` e `aceites`). A ligação entre os dois primeiros é cifrada com chave própria.
 */
export const TABELAS = `
create table if not exists contas (
  id uuid primary key,
  chave text not null unique,
  chave_nova text unique,
  ligacao text not null,
  prova text not null,
  criada bigint not null,
  uso bigint not null
);
create table if not exists casais (
  codigo text primary key,
  dados text not null,
  mudou bigint not null
);
create table if not exists percursos (
  codigo text primary key,
  dados jsonb not null
);
create table if not exists convites (
  codigo text primary key,
  ligacao text not null,
  ate bigint not null
);
create table if not exists aceites (
  prova text not null,
  texto text not null,
  aceito boolean not null,
  versao text not null,
  em bigint not null,
  primary key (prova, texto, em)
);
create table if not exists acessos (
  conta uuid not null,
  em bigint not null,
  ip text not null,
  porta integer
);
create index if not exists acessos_em on acessos (em);
create table if not exists copias (
  conta uuid primary key,
  em bigint not null,
  contato text not null,
  codigo text,
  erros int not null default 0,
  confirmada bigint,
  arquivo text,
  tentar bigint,
  situacao text not null default 'codigo'
);
create table if not exists copias_codigos (
  quem text not null,
  em bigint not null
);
create table if not exists copias_feitas (
  prova text not null,
  pedida bigint not null,
  enviada bigint
);
create table if not exists conferencias (
  codigo text primary key,
  dono text not null,
  pedido text not null,
  dados text not null,
  em bigint not null,
  ate bigint not null,
  respondida bigint,
  unique (dono, pedido)
);
create table if not exists conferencias_feitas (
  codigo text primary key,
  prova text not null,
  pedida bigint not null,
  respondida bigint
);
create table if not exists leituras (
  codigo text not null,
  quem text not null,
  em bigint not null
);
create table if not exists marcas_apagadas (
  marca text primary key,
  em bigint not null
);
create table if not exists totais (
  dia date not null,
  nome text not null,
  n double precision not null default 0,
  primary key (dia, nome)
);
create table if not exists servidor (
  nome text primary key,
  valor text not null
);
create table if not exists quedas (
  de bigint not null,
  ate bigint not null
);
`;

/** Só soma. Não há como voltar de um total para uma pessoa. */
export async function somar(b: Consulta, agora: number, nome: string, n = 1) {
  await b.query('insert into totais (dia, nome, n) values ($1, $2, $3) on conflict (dia, nome) do update set n = totais.n + excluded.n', [diaDe(agora), nome, n]);
}
/** Dia no horário de Brasília. */
export const diaDe = (agora: number) => new Date(agora - 3 * 3_600_000).toISOString().slice(0, 10);
