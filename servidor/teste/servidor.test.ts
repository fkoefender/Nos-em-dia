import { randomBytes, randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as A from '../../src/core/acoes';
import { inicioDoGratis, nosDiasGratis, suspenso, visaoDoGrupo } from '../../src/core/casal';
import { saldo } from '../../src/core/conversas';
import { darPresente } from '../../src/core/pagar';
import { DIA } from '../../src/core/seguranca';
import type { Cena, Estado } from '../../src/core/tipos';
import { aplicarVisao, minhasParaEnviar } from '../../src/core/visao';
import { inicioDaSemana } from '../../src/core/momentos';
import { COPIA_TELAS_DO_CASAL } from '../../src/content/textos';
import { GRUPOS, grupo } from '../../src/content/grupos';
import { podeIrParaIA } from '../../src/core/paraIA';
import type { Banco } from '../src/banco';
import { criarCofre } from '../src/cofre';
import { criarHttp } from '../src/http';
import { conferirFala, conversar, lerPedidoIA, type IA } from '../src/ia';
import { criarServico, type Correio, trocarNomes, type Conta, type Servico } from '../src/servico';

let pg: PGlite;
let banco: Banco;
let agora = 0;
let s: Servico;
/** O que a IA de mentira responde, e tudo o que ela recebeu. */
let respostas: (Record<string, unknown> | Error | string)[] = [];
let recebido: string[] = [];
let cartas: Parameters<Correio>[0][] = [];
let correioCaiu = false;
const gasto = { chamadas: 1, entrada: 100, saida: 50, cache_lido: 0, cache_escrito: 0 };
const padrao = { risco: 'nenhum', fora: false, fala: 'O que aconteceu depois?', proximo: false, cena: null, motivo: null };
const ia: IA = async (x) => {
  recebido.push(JSON.stringify(x.mensagens));
  const r = respostas.shift() ?? {};
  if (r instanceof Error) throw r;
  return { texto: typeof r === 'string' ? r : JSON.stringify({ ...padrao, ...r }), gasto };
};
const chave = () => randomBytes(32).toString('base64');
const cofre = criarCofre({ respostas: chave(), ligacao: chave() });

beforeAll(async () => {
  pg = new PGlite();
  banco = { query: (q, v) => pg.query(q, v) as never, transacao: (f) => pg.transaction((t) => f({ query: (q, v) => t.query(q, v) as never })) as never };
  s = criarServico({ banco, cofre, ia, relogio: () => agora, correio: async (x) => { if (correioCaiu) throw new Error('fora'); cartas.push(x); } });
  await s.preparar();
});
beforeEach(async () => {
  for (const t of ['contas', 'casais', 'percursos', 'convites', 'aceites', 'acessos', 'totais', 'servidor', 'quedas', 'denuncias', 'copias', 'copias_codigos', 'copias_feitas']) await pg.query(`delete from ${t}`);
  agora = Date.UTC(2027, 0, 10, 15);
  respostas = [];
  recebido = [];
  cartas = [];
  correioCaiu = false;
});

/** Um celular de mentira: o mesmo estado do app, com o servidor do outro lado. */
class Celular {
  e: Estado = A.estadoInicial();
  conta!: Conta;
  static async novo() {
    const c = new Celular();
    c.conta = await s.reconhecer((await s.entrar()).chave);
    A.entrar(c.e, 'A', { estatisticas: false, percurso: false }, agora);
    return c;
  }
  get eu() { return this.e.pessoas[this.e.ativa]; }
  get par() { return this.e.pessoas[this.e.ativa === 'A' ? 'B' : 'A']; }
  async fazer(nome: string, args: Record<string, unknown> = {}, op: string = randomUUID()) {
    const r = await s.fazer(this.conta, [{ op, nome, args }]);
    aplicarVisao(this.e, r.visao);
    return r.resultados[op] as any;
  }
  async ver() { aplicarVisao(this.e, await s.ver(this.conta)); }
  responderTema(g: number, cenas: Cena[]) {
    A.abrirRodada(this.e, this.e.ativa, g, agora);
    grupo(g).perguntas.forEach((p, i) => A.responder(this.e, this.e.ativa, g, p.id, { cena: p.seguranca ? 3 : cenas[i % cenas.length], tipo: 'cena', posicao: i % 4, ms: 9000 }, agora));
    A.concluirRodada(this.e, this.e.ativa, g, agora);
  }
  minhas() { return this.fazer('minhas', minhasParaEnviar(this.eu) as never); }
}
const id = () => randomUUID();

async function conectados() {
  const [a, b] = [await Celular.novo(), await Celular.novo()];
  await a.fazer('apelido', { texto: 'Lua' });
  await b.fazer('apelido', { texto: 'Teo' });
  await a.fazer('convidar', { codigo: 'AAAAAA' });
  expect(await b.fazer('conectar', { codigo: a.e.casal.convite!.codigo })).toBe('ok');
  await a.ver();
  await a.fazer('confirmarConexao');
  return [a, b] as const;
}
async function casal(ativarIA = false) {
  const [a, b] = await conectados();
  await a.fazer('permitirNiveis');
  await b.fazer('permitirNiveis');
  await a.ver();
  for (const c of [a, b]) {
    A.salvarChecagem(c.e, c.e.ativa, [false, false, false, false, false], agora);
    if (ativarIA) await c.fazer('permitirIA', { valor: true });
  }
  return [a, b] as const;
}
const total = async (nome: string) => Number((await pg.query<{ n: number }>('select sum(n) n from totais where nome = $1', [nome])).rows[0].n ?? 0);
type Uso = { toques: { tela: string; ordem: number }[]; eventos: { etapa: string; evento: string }[]; ultima?: { tela: string } };
const usos = async () => (await pg.query<{ codigo: string; dados: Uso }>('select * from percursos')).rows;
const envio = (telas: string[], ultimas: string[] = [], eventos: [string, string][] = []) => {
  const semana = inicioDaSemana(agora);
  return {
    toques: telas.map((tela, i) => ({ tela, tipo: 'botao', ordem: i + 1, segundos: 3, semana, versao: '0.1.0' })),
    telas: ultimas.map((tela) => ({ tela, semana, versao: '0.1.0' })),
    eventos: eventos.map(([etapa, evento]) => ({ etapa, evento, semana })),
  };
};
const aceita = (c: Celular, aceito: boolean) => c.fazer('aceite', { texto: 'percurso', aceito, versao: 'x' });
const casais = async () => (await pg.query<{ dados: string; codigo: string }>('select * from casais')).rows;

describe('toques das telas do casal entre dois celulares', () => {
  const tudo = () => envio(['Voce', 'Relatorio', 'Perguntas'], ['Voce', 'Relatorio'], [['relatorio', 'primeiro'], ['grupos', 'fim']]);
  it('sem o aceite de um dos dois, descarta antes de gravar e responde igual', async () => {
    const [a, b] = await casal();
    await aceita(a, true);
    const manda = () => s.fazer(a.conta, [{ op: 'aaaaaa-' + randomUUID().slice(0, 8), nome: 'percurso', args: tudo() }]);
    const sem = await manda();
    const [so] = await usos();
    expect(so.dados.toques.map((x) => [x.tela, x.ordem])).toEqual([['Voce', 1], ['Perguntas', 2]]);
    expect(so.dados.eventos).toMatchObject([{ etapa: 'grupos' }]);
    expect(so.dados.ultima?.tela).toBe('Voce');
    expect(JSON.stringify([(await casais()).map((x) => cofre.abrir('respostas', x.dados, x.codigo)), await usos()])).not.toContain('Relatorio');
    await aceita(b, true);
    const com = await manda();
    expect((await usos())[0].dados.toques.map((x) => x.tela)).toContain('Relatorio');
    expect((await usos())[0].dados.ultima?.tela).toBe('Relatorio');
    expect(com).toEqual(sem);
  });
  it('quem não aceitou não tem nada gravado, nem do que é só seu', async () => {
    const [, b] = await casal();
    await b.fazer('percurso', envio(['Voce'], ['Voce']));
    expect(await usos()).toEqual([]);
  });
  it('a retirada apaga tudo de quem retirou e as telas do casal dos dois, sem avisar o par', async () => {
    const [a, b] = await casal();
    for (const c of [a, b]) await aceita(c, true);
    for (const c of [a, b]) await c.fazer('percurso', tudo());
    expect(await usos()).toHaveLength(2);
    const antes = await s.ver(a.conta);
    await aceita(b, false);
    const [x, ...resto] = await usos();
    expect(resto).toEqual([]);
    expect(x.dados.toques.map((t) => t.tela)).toEqual(['Voce', 'Perguntas']);
    expect(x.dados.eventos.map((t) => t.etapa)).toEqual(['grupos']);
    expect(x.dados.ultima?.tela).toBe('Perguntas');
    expect(await s.ver(a.conta)).toEqual(antes);
  });
  it('com o resultado fora do ar, a semana some dos dois e nada novo entra', async () => {
    const [a, b] = await casal();
    for (const c of [a, b]) await aceita(c, true);
    for (const c of [a, b]) await c.fazer('percurso', tudo());
    await b.fazer('pausar', { valor: true });
    expect(await usos()).toEqual([]);
    await a.fazer('percurso', envio(['Voce', 'Inicio'], ['Voce']));
    expect(await usos()).toEqual([]);
  });
  it('sem par, a semana sai do servidor quando o aparelho pede, e o pedido não fica guardado', async () => {
    const a = await Celular.novo();
    await aceita(a, true);
    await a.fazer('percurso', envio(['Voce', 'Perguntas'], ['Perguntas']));
    expect(await usos()).toHaveLength(1);
    await a.fazer('percurso', { toques: [], eventos: [], telas: [], apagar: inicioDaSemana(agora) });
    expect(await usos()).toEqual([]);
    const docs = (await casais()).map((x) => JSON.stringify(cofre.abrir('respostas', x.dados, x.codigo)));
    expect(docs.join()).not.toContain('apagar');
  });
  it('a cópia tem sempre a mesma frase, sem telas do casal nem falha na ordem', async () => {
    const [a, b] = await casal();
    const antes = await s.baixar(a.conta);
    await aceita(a, true);
    await aceita(b, true);
    await a.fazer('percurso', tudo());
    const depois = await s.baixar(a.conta);
    expect(antes.telasDoCasal).toBe(COPIA_TELAS_DO_CASAL);
    expect(depois.telasDoCasal).toBe(COPIA_TELAS_DO_CASAL);
    expect(depois.toques.map((x) => [x.tela, x.ordem])).toEqual([['Voce', 1], ['Perguntas', 2]]);
    expect(JSON.stringify(depois)).not.toContain('Relatorio');
  });
  it('repetir o envio não dobra, e o que não tem o formato certo não entra', async () => {
    const [a] = await casal();
    await aceita(a, true);
    const op = randomUUID();
    await a.fazer('percurso', envio(['Voce']), op);
    await a.fazer('percurso', envio(['Voce']), op);
    expect((await usos())[0].dados.toques).toHaveLength(1);
    const velho = envio(['Voce']);
    velho.toques[0].semana -= 60 * DIA;
    await a.fazer('percurso', velho);
    await a.fazer('percurso', envio(['Checagem', 'Contatos', 'meu nome'], ['Contatos'], [['checagem', 'risco']]));
    expect((await usos())[0].dados).toMatchObject({ toques: [{ tela: 'Voce' }], eventos: [] });
    expect((await usos())[0].dados.ultima).toBeUndefined();
  });
  it('some em 30 dias, com a conta e, nas telas do casal, com o vínculo', async () => {
    const [a, b] = await casal();
    for (const c of [a, b]) await aceita(c, true);
    for (const c of [a, b]) await c.fazer('percurso', tudo());
    await s.fazer(a.conta, [{ op: randomUUID(), nome: 'desfazer' }]);
    expect((await usos()).map((x) => x.dados.toques.map((t) => t.tela))).toEqual([['Voce', 'Perguntas'], ['Voce', 'Perguntas']]);
    await s.apagar(a.conta);
    expect(await usos()).toHaveLength(1);
    await b.fazer('percurso', envio(['Voce']));
    expect((await usos())[0].dados.toques).toHaveLength(3);
    agora += 31 * DIA;
    await s.limpar();
    expect(await usos()).toEqual([]);
  });
  it('o registro não diz de que conta nem de que casal é', async () => {
    const [a] = await casal();
    await aceita(a, true);
    await a.fazer('percurso', tudo());
    const [x] = await usos();
    expect(JSON.stringify([(await pg.query('select * from contas')).rows, await casais()])).not.toContain(x.codigo);
    expect(Object.keys(x)).toEqual(['codigo', 'dados']);
  });
});

describe('convite entre dois celulares', () => {
  it('conecta com o sim dos dois e cada aparelho sabe de que lado está', async () => {
    const [a, b] = await conectados();
    expect([a.e.ativa, b.e.ativa]).toEqual(['A', 'B']);
    expect(b.par.apelido).toBe('Lua');
    expect(a.par.apelido).toBe('Teo');
    expect(await casais()).toHaveLength(1);
    expect(a.e.casal.ativo).toBe(false);
  });
  it('serve uma vez, vence em 7 dias e não conecta a pessoa com ela mesma', async () => {
    const [a, b, c] = [await Celular.novo(), await Celular.novo(), await Celular.novo()];
    await a.fazer('convidar', { codigo: 'AAAAAA' });
    const codigo = a.e.casal.convite!.codigo;
    expect(codigo).toMatch(/^[A-Z]{6}$/);
    expect(await a.fazer('conectar', { codigo })).toBe('nao_vale');
    expect(await b.fazer('conectar', { codigo: codigo.toLowerCase() })).toBe('ok');
    expect(await c.fazer('conectar', { codigo })).toBe('nao_vale');
    await c.fazer('convidar', { codigo: 'AAAAAA' });
    agora += 8 * DIA;
    expect(await (await Celular.novo()).fazer('conectar', { codigo: c.e.casal.convite!.codigo })).toBe('nao_vale');
  });
  it('repetir o envio não repete o efeito', async () => {
    const [a, b] = [await Celular.novo(), await Celular.novo()];
    await a.fazer('convidar', { codigo: 'AAAAAA' });
    const op = id();
    const codigo = a.e.casal.convite!.codigo;
    expect(await b.fazer('conectar', { codigo }, op)).toBe('ok');
    expect(await b.fazer('conectar', { codigo }, op)).toBe('ok');
  });
  it('link novo cancela o anterior', async () => {
    const [a, b] = [await Celular.novo(), await Celular.novo()];
    await a.fazer('convidar', { codigo: 'AAAAAA' });
    const velho = a.e.casal.convite!.codigo;
    await a.fazer('convidar', { codigo: 'AAAAAA' });
    expect(await b.fazer('conectar', { codigo: velho })).toBe('nao_vale');
    expect(await b.fazer('conectar', { codigo: a.e.casal.convite!.codigo })).toBe('ok');
  });
  it('"não é meu par" separa os dois e nada do casal aparece', async () => {
    const [a, b] = [await Celular.novo(), await Celular.novo()];
    await a.fazer('apelido', { texto: 'Lua' });
    await a.fazer('convidar', { codigo: 'AAAAAA' });
    await b.fazer('conectar', { codigo: a.e.casal.convite!.codigo });
    await a.ver();
    await a.fazer('cancelarConvite');
    await b.ver();
    expect(b.e.casal.conectou).toEqual({ A: false, B: false });
    expect(b.par.apelido).toBe('');
    expect(b.e.casal.desfeito).toBe(false);
    expect(await casais()).toHaveLength(2);
  });
  it('quem foi recusado sabe só que a conexão não foi feita, e o que foi pago fica com quem pagou', async () => {
    const [a, b] = [await Celular.novo(), await Celular.novo()];
    await a.fazer('convidar', { codigo: 'AAAAAA' });
    const codigo = a.e.casal.convite!.codigo;
    expect(await b.fazer('pagoNoConvite', { codigo })).toBeNull();
    // O presente ainda não passa pelo servidor: entra direto nos dados de quem convidou.
    for (const x of await casais()) {
      const d = cofre.abrir<{ e: Estado }>('respostas', x.dados, x.codigo);
      if (!d.e.casal.convite) continue;
      darPresente(d.e, d.e.casal.convite.de, 'juntos', 'mes', agora);
      await pg.query('update casais set dados = $1 where codigo = $2', [cofre.fechar('respostas', d, x.codigo), x.codigo]);
    }
    expect(await b.fazer('pagoNoConvite', { codigo })).toBe('presente');
    expect(await b.fazer('pagoNoConvite', { codigo: 'ZZZZZZ' })).toBeNull();
    await b.fazer('conectar', { codigo });
    await a.ver();
    await a.fazer('cancelarConvite');
    await b.ver();
    expect(a.e.casal.presente).toMatchObject({ de: 'A', plano: 'juntos' });
    expect(a.e.casal.recusado).toBeUndefined();
    expect(b.e.casal.presente).toBeUndefined();
    expect(b.e.casal.recusado).toMatchObject({ quem: 'A' });
    expect([a.e.casal.cancelou, b.e.casal.cancelou]).toEqual([undefined, undefined]);
  });
  it('os dias grátis valem uma vez por casal, e outra pessoa é outro casal', async () => {
    const [a, b] = await casal();
    for (const x of [a, b]) { x.responderTema(1, [3]); await x.minhas(); }
    await a.ver();
    const comecou = inicioDoGratis(a.e);
    expect(comecou).toBe(agora);
    const conectar = async (de: Celular, para: Celular) => {
      await de.fazer('convidar', { codigo: 'AAAAAA' });
      expect(await para.fazer('conectar', { codigo: de.e.casal.convite!.codigo })).toBe('ok');
      await de.ver();
      await de.fazer('confirmarConexao');
      for (const x of [para, de]) await x.fazer('permitirNiveis');
      await para.ver();
    };
    await a.fazer('desfazer');
    await b.ver();
    expect(JSON.stringify([a.e, b.e])).not.toContain('comecouAntes');
    expect([a.eu.gratisAntes, b.eu.gratisAntes]).toEqual([true, true]);
    agora += 20 * DIA;
    // Desta vez quem convida é o outro: a marca é a mesma nos dois sentidos.
    await conectar(b, a);
    expect([inicioDoGratis(a.e), inicioDoGratis(b.e)]).toEqual([comecou, comecou]);
    expect(nosDiasGratis(a.e, agora)).toBe(false);
    await b.fazer('desfazer');
    const c = await Celular.novo();
    await c.fazer('apelido', { texto: 'Bia' });
    await a.ver();
    await conectar(a, c);
    expect(inicioDoGratis(a.e)).toBeNull();
  });
  it('quem apaga a conta não deixa a marca dos dias grátis com quem foi seu par', async () => {
    const usar = async () => {
      const [a, b] = await casal();
      for (const x of [a, b]) { x.responderTema(1, [3]); await x.minhas(); }
      await a.ver();
      const comecou = inicioDoGratis(a.e);
      await a.fazer('desfazer');
      await b.ver();
      return { a, b, comecou };
    };
    const datas = async (x: Celular) => (await s.baixar(x.conta)).diasGratis;
    const { a, b, comecou } = await usar();
    // A cópia dos dados traz só a data, sem a marca e sem dizer com quem.
    expect([await datas(a), await datas(b)]).toEqual([[{ desde: comecou }], [{ desde: comecou }]]);
    await s.apagar(a.conta);
    await s.limpar();
    expect(await datas(b)).toEqual([]);
    agora += 2 * DIA;
    await s.limpar();
    expect((await banco.query('select marca from marcas_apagadas')).rows).toEqual([]);
    // O casal que voltou a se conectar: a marca de antes sai na hora.
    const outro = await usar();
    await outro.a.fazer('convidar', { codigo: 'AAAAAA' });
    await outro.b.fazer('conectar', { codigo: outro.a.e.casal.convite!.codigo });
    await outro.a.ver();
    await outro.a.fazer('confirmarConexao');
    await s.apagar(outro.a.conta);
    expect(await datas(outro.b)).toEqual([]);
  });
  it('o minuto é medido no servidor e dá a semana aos dois', async () => {
    const [a, b] = [await Celular.novo(), await Celular.novo()];
    await a.fazer('convidar', { codigo: 'AAAAAA' });
    await a.fazer('copiarConvite');
    agora += 50_000;
    await b.fazer('conectar', { codigo: a.e.casal.convite!.codigo });
    await b.fazer('apelido', { texto: 'Teo' });
    await b.fazer('chegar');
    await a.ver();
    expect([a.eu.semanaExtra?.dias, b.eu.semanaExtra?.dias]).toEqual([7, 7]);
    expect(await total('convite:no_prazo')).toBe(1);
  });
  it('fora do prazo não ganha, a menos que a queda tenha sido nossa', async () => {
    const tentar = async (queda: boolean) => {
      const [a, b] = [await Celular.novo(), await Celular.novo()];
      await s.pulsar();
      await a.fazer('convidar', { codigo: 'AAAAAA' });
      await a.fazer('copiarConvite');
      agora += 90_000;
      if (queda) await s.pulsar();
      await b.fazer('conectar', { codigo: a.e.casal.convite!.codigo });
      await b.fazer('apelido', { texto: 'Teo' });
      await b.fazer('chegar');
      return b.eu.semanaExtra?.dias;
    };
    expect(await tentar(false)).toBeUndefined();
    await pg.query('delete from servidor');
    expect(await tentar(true)).toBe(7);
  });
});

describe('resultado do casal', () => {
  it('o servidor recusa respostas antes de os dois permitirem', async () => {
    const [a] = await conectados();
    a.responderTema(1, [3]);
    await a.minhas();
    const { dados, codigo } = (await casais())[0];
    expect(cofre.abrir<{ e: Estado }>('respostas', dados, codigo).e.pessoas.A.grupos).toEqual({});
  });
  it('calcula o nível e nenhum celular recebe resposta, nota ou checagem do outro', async () => {
    const [a, b] = await casal();
    a.responderTema(1, [3]);
    await a.minhas();
    expect(visaoDoGrupo(a.e, 1, agora).situacao).toBe('comecar');
    b.responderTema(1, [0]);
    await b.minhas();
    await a.ver();
    for (const c of [a, b]) {
      expect(visaoDoGrupo(c.e, 1, agora).nivel).toBe('desalinhados');
      const v = JSON.stringify(await s.ver(c.conta));
      for (const proibido of ['respostas', 'notas', 'checagens', 'checagemPendente', 'revistas', 'risco']) expect(v).not.toContain(`"${proibido}"`);
      expect(Object.keys(c.par.grupos)).toHaveLength(0);
    }
  });
  it('risco, pausa e checagem pendente chegam iguais ao par', async () => {
    const [a, b] = await casal();
    for (const c of [a, b]) { c.responderTema(1, [3]); await c.minhas(); }
    await b.fazer('pausar', { valor: true });
    const pausa = await s.ver(a.conta);
    await b.fazer('pausar', { valor: false });
    A.salvarChecagem(b.e, 'B', [true, false, false, false, false], agora);
    await b.minhas();
    const risco = await s.ver(a.conta);
    expect(risco).toEqual(pausa);
    aplicarVisao(a.e, risco);
    expect(suspenso(a.e)).toBe(true);
    expect(visaoDoGrupo(a.e, 1, agora).situacao).toBe('indisponivel');
  });
  it('não vai ao servidor o que é só do aparelho', async () => {
    const [a] = await casal();
    a.responderTema(1, [2]);
    a.eu.momentos.push({ em: agora, valor: 'nuvem', origem: 'app' });
    a.eu.avisos.pergunta = 'frase-secreta';
    a.eu.guardados.push({ id: 'x', texto: 'trecho-secreto', em: agora });
    a.eu.desejos.push({ id: 'd', texto: 'sonho-secreto', em: agora, situacao: 'aberto', doCasal: false });
    a.eu.conversas[1] = { em: agora, falas: [{ de: 'pessoa', texto: 'conversa-secreta', em: agora }] };
    const t = JSON.stringify(minhasParaEnviar(a.eu));
    for (const x of ['nuvem', 'secret', 'posicao', '"ms"']) expect(t).not.toContain(x);
  });
  it('das datas, só a dividida chega ao par, e a escolha dos temas do plano só depois dos dois', async () => {
    const [a, b] = await casal();
    a.eu.datas = [{ id: 'd1', nome: 'data-secreta', dia: '2027-03-14', todoAno: true, em: agora, doCasal: false }, { id: 'd2', nome: 'Aniversário da Bia', dia: '2027-02-01', todoAno: true, em: agora, doCasal: true }];
    a.eu.escolhidosNoPlano = { temas: [4, 6, 1], em: agora };
    expect(JSON.stringify(minhasParaEnviar(a.eu))).not.toContain('secreta');
    await a.minhas();
    await b.ver();
    expect(b.par.datas?.map((d) => d.nome)).toEqual(['Aniversário da Bia']);
    expect(b.par.escolhidosNoPlano).toBeUndefined();
    b.eu.escolhidosNoPlano = { temas: [7, 12], em: agora + 1 };
    await b.minhas();
    // O 1 já vem aberto no plano: não vale como escolha.
    expect(b.par.escolhidosNoPlano?.temas).toEqual([4, 6]);
    expect(await a.fazer('minhas', { ...minhasParaEnviar(a.eu), datas: [{ id: 'x', nome: 'x', dia: '2027-02-31', todoAno: true, em: agora, doCasal: true }] } as never)).toEqual({ invalido: 'minhas' });
    await a.fazer('desfazer');
    await b.ver();
    expect(b.par.datas ?? []).toEqual([]);
  });
  it('"Feito" não aparece para quem pediu', async () => {
    const [a, b] = await casal();
    const p = id();
    await a.fazer('pedir', { id: p, texto: 'Louça na terça', tipo: 'tarefa' });
    await b.fazer('responderPedido', { id: p, r: 'aceito' });
    await b.fazer('marcarTarefa', { id: p });
    await a.ver();
    expect(b.e.casal.pedidos[0].feitaEm).toBe(agora);
    expect(a.e.casal.pedidos[0]).not.toHaveProperty('feitaEm');
  });
  it('um lembrete aceito chega ao celular certo', async () => {
    const [a, b] = await casal();
    await a.fazer('marcarParaOutro', { valor: true });
    await b.fazer('marcarParaOutro', { valor: true });
    const p = id();
    await a.fazer('pedir', { id: p, texto: 'Ligar para o banco', tipo: 'lembrete', quando: agora + DIA });
    await b.fazer('responderPedido', { id: p, r: 'aceito' });
    expect(b.eu.lembretes.map((l) => l.texto)).toEqual(['Ligar para o banco']);
    await a.ver();
    expect(a.eu.lembretes).toHaveLength(0);
  });
});

describe('separar, apagar e baixar', () => {
  it('desfazer apaga o que era dos dois e cada um volta sozinho', async () => {
    const [a, b] = await casal();
    for (const c of [a, b]) { c.responderTema(1, [3]); await c.minhas(); }
    await a.fazer('desfazer');
    await b.ver();
    for (const c of [a, b]) {
      expect(c.e.casal.ativo).toBe(false);
      expect(c.e.casal.desfeito).toBe(true);
      expect(Object.keys(c.eu.grupos)).toEqual(['1']); // continuam no aparelho
    }
    const docs = (await casais()).map((x) => JSON.stringify(cofre.abrir('respostas', x.dados, x.codigo)));
    expect(docs).toHaveLength(2);
    expect(docs.some((x) => x.includes('"cena"'))).toBe(false);
  });
  it('apagar a conta tira a pessoa e deixa só a prova do aceite, sem ligação', async () => {
    const [a, b] = await casal();
    const quem = a.conta.id;
    await s.registrarAcesso(a.conta, '203.0.113.9', 1);
    await s.apagar(a.conta);
    await expect(s.ver(a.conta)).rejects.toMatchObject({ motivo: 'sem_conta' });
    expect((await pg.query('select * from contas where id = $1', [quem])).rows).toHaveLength(0);
    expect((await pg.query('select * from aceites where prova = $1', [a.conta.prova])).rows.length).toBeGreaterThan(0);
    await b.ver();
    expect(b.par.apelido).toBe('');
  });
  it('baixar traz o que a pessoa deu e nunca diz o que há do par', async () => {
    const [a, b] = await casal();
    a.responderTema(1, [3]);
    await a.minhas();
    b.responderTema(1, [0]);
    await b.fazer('podeLevar', { id: id(), texto: 'frase do par', g: 1 });
    await b.minhas();
    const x = JSON.stringify(await s.baixar(a.conta));
    expect(x).toContain('"cena":3');
    expect(x).not.toContain('"cena":0');
    expect(x).not.toContain('frase do par');
  });
  it('o banco sozinho não diz quem respondeu o quê', async () => {
    const [a] = await casal();
    await a.fazer('apelido', { texto: 'Apelidao' });
    const tudo = JSON.stringify([(await pg.query('select * from contas')).rows, await casais(), (await pg.query('select * from convites')).rows]);
    expect(tudo).not.toContain('Apelidao');
    const { codigo } = (await casais())[0];
    expect(JSON.stringify((await pg.query('select * from contas')).rows)).not.toContain(codigo);
  });
  it('a limpeza apaga na data, mesmo sem ninguém abrir o app', async () => {
    const [a] = await casal(true);
    await s.registrarAcesso(a.conta, '203.0.113.9', 1);
    await a.fazer('trioConvidar', { g: 1 });
    agora += 31 * DIA;
    await s.limpar();
    const x = (await casais())[0];
    expect(cofre.abrir<{ e: Estado }>('respostas', x.dados, x.codigo).e.casal.trio).toBeUndefined();
    expect((await pg.query('select * from acessos')).rows).toHaveLength(1);
    agora += 160 * DIA;
    await s.limpar();
    expect((await pg.query('select * from acessos')).rows).toHaveLength(0);
    agora += 400 * DIA;
    await s.limpar();
    expect((await pg.query('select * from contas')).rows).toHaveLength(0);
    expect(await casais()).toHaveLength(0);
  });
  it('com um plano pago, a conta não conta como parada, e depois dele ainda há o tempo do aviso', async () => {
    await casal();
    const [x] = await casais();
    const d = cofre.abrir<{ e: Estado }>('respostas', x.dados, x.codigo);
    d.e.casal.comecou = agora - 30 * DIA;
    d.e.pessoas.A.assinatura = { plano: 'juntos', ciclo: 'ano', em: agora, mais: 200 };
    await pg.query('update casais set dados = $1 where codigo = $2', [cofre.fechar('respostas', d, x.codigo), x.codigo]);
    const contas = async () => (await pg.query('select * from contas')).rows.length;
    agora += 560 * DIA;
    await s.limpar();
    expect(await contas()).toBe(2);
    // O plano acabou: a conta não some no dia seguinte.
    agora += 10 * DIA;
    await s.limpar();
    expect(await contas()).toBe(2);
    agora += 90 * DIA;
    await s.limpar();
    expect(await contas()).toBe(0);
  });
});

describe('limite e créditos no servidor', () => {
  it('conta por pessoa, respeita 5 horas e o par não vê a conta', async () => {
    const [a, b] = await casal(true);
    const c1 = id();
    expect(await a.fazer('comecarConversa', { id: c1 })).toBe('ok');
    await a.fazer('encerrarConversa', { id: c1, por: 'completa' });
    expect(await a.fazer('comecarConversa', { id: id() })).toBe('espera');
    expect(await b.fazer('comecarConversa', { id: id() })).toBe('ok');
    expect(JSON.stringify(await s.ver(b.conta))).not.toContain(c1);
    agora += 5 * 3_600_000;
    expect(await a.fazer('comecarConversa', { id: id() })).toBe('ok');
  });
  it('sem o aceite da IA, a conversa com IA não abre', async () => {
    const [a] = await casal();
    expect(await a.fazer('comecarConversa', { id: id() })).toBe('espera');
    await expect(s.falar(a.conta, { tipo: 'separada', g: 1, passo: 0, antes: null, respostas: {}, falas: [{ de: 'pessoa', texto: 'oi' }] }, id())).rejects.toMatchObject({ estado: 403 });
  });
  it('crédito abre antes da hora, volta se o app encerrar e para no limite do dia', async () => {
    const [a] = await casal(true);
    expect(await s.creditar(a.conta, 5, 'loja-1')).toBe(true);
    expect(await s.creditar(a.conta, 5, 'loja-1')).toBe(true);
    const c1 = id();
    await a.fazer('comecarConversa', { id: c1 });
    await a.fazer('encerrarConversa', { id: c1, por: 'completa' });
    expect(saldo(a.eu)).toBe(5);
    const c2 = id();
    expect(await a.fazer('comecarConversa', { id: c2, credito: true })).toBe('ok');
    expect(saldo(a.eu)).toBe(4);
    await a.fazer('encerrarConversa', { id: c2, por: 'app' });
    expect(saldo(a.eu)).toBe(5);
    const c3 = id();
    expect(await a.fazer('comecarConversa', { id: c3, credito: true })).toBe('ok');
    await a.fazer('encerrarConversa', { id: c3, por: 'completa' });
    expect(await a.fazer('comecarConversa', { id: id(), credito: true })).toBe('sem_credito');
    expect(await total('credito:limite_dia')).toBe(1);
    expect(await s.creditar(a.conta, 5, 'loja-2')).toBe(true);
    expect(await s.creditar(a.conta, 1, 'loja-3')).toBe(false);
    expect(await total('credito:compra_barrada')).toBe(1);
  });
  it('o app não consegue se dar créditos nem assinatura', async () => {
    const [a] = await casal();
    for (const nome of ['creditar', 'assinar', 'comprarCreditos', 'constructor', '__proto__']) expect(await a.fazer(nome, { quantidade: 5 })).toEqual({ invalido: 'nome' });
    await a.fazer('minhas', { ...minhasParaEnviar(a.eu), assinatura: { plano: 'completo' }, creditos: { compras: [{ restam: 9 }] } } as never);
    expect(a.eu.assinatura).toBeUndefined();
    expect(saldo(a.eu)).toBe(0);
  });
  it('soma o mês por faixa, sem código de ninguém', async () => {
    const [a] = await casal(true);
    await s.creditar(a.conta, 1, 'loja-1');
    await s.limpar();
    agora += 25 * DIA;
    await s.limpar();
    expect(await total('mes:creditos_comprados:1')).toBe(1);
    expect(await total('mes:creditos_comprados:0')).toBe(1);
    expect(await total('mes:casais:sem_plano')).toBe(1);
  });
});

describe('IA', () => {
  const falas = [{ de: 'app' as const, texto: 'Qual foi o último pedido?' }, { de: 'pessoa' as const, texto: 'Pedi ao Teo ajuda com a louça.' }];
  const abrir = async () => {
    const [a, b] = await casal(true);
    const conversa = id();
    await a.fazer('comecarConversa', { id: conversa });
    return { a, b, conversa };
  };
  it('pergunta, sem receber apelido nem guardar o texto', async () => {
    const { a, conversa } = await abrir();
    const r = await s.falar(a.conta, { tipo: 'separada', g: 1, passo: 0, antes: 2, respostas: {}, falas }, conversa);
    expect(r).toMatchObject({ fala: padrao.fala, proximo: false, risco: 'nenhum', restam: 19 });
    expect(recebido[0]).toContain('Pedi ao meu par ajuda');
    expect(recebido[0]).not.toMatch(/Teo|Lua/);
    const { dados, codigo } = (await casais())[0];
    expect(JSON.stringify(cofre.abrir('respostas', dados, codigo))).not.toContain('louça');
  });
  it('sabe o que a pessoa respondeu no tema, e as de segurança e de Carinho e intimidade são barradas mesmo se o app mandar', async () => {
    const { a, conversa } = await abrir();
    const doTema = (g: number) => grupo(g).perguntas.map((q) => q.id);
    const mandar = (g: number) => s.falar(a.conta, { ...lerPedidoIA({ tipo: 'separada', g, passo: 0, antes: 2, falas, respostas: Object.fromEntries([...doTema(g), 9999].map((q) => [q, 1])) })! }, conversa);
    const comSeguranca = GRUPOS.find((x) => !x.opcional && x.perguntas.some((q) => q.seguranca))!;
    await mandar(comSeguranca.id);
    const dados = recebido.at(-1)!;
    for (const q of comSeguranca.perguntas) expect(dados.includes(`- ${q.tela} Resposta: ${q.cenas[1]}`)).toBe(podeIrParaIA(comSeguranca.id, q));
    const intimo = GRUPOS.find((x) => x.opcional)!;
    await mandar(intimo.id);
    expect(recebido.at(-1)).toContain('(nenhuma)');
    expect(recebido.at(-1)).toContain('Cena que a pessoa tinha escolhido: nenhuma');
    for (const q of intimo.perguntas) expect(recebido.at(-1)).not.toContain(`Resposta: ${q.cenas[1]}`);
  });
  it('conselho, rótulo ou fala sobre a resposta do par nunca chegam à pessoa', async () => {
    for (const ruim of ['Você deveria pedir desculpas, certo?', 'Isso parece um trauma. E depois?', 'Seu par respondeu outra coisa. Por quê?', 'Que bom.', 'a? b? c?']) expect(conferirFala(ruim, true)).toBeTruthy();
    const { a, conversa } = await abrir();
    respostas = [{ fala: 'Você deveria pedir desculpas, certo?' }, { fala: 'Eu recomendo conversar. Que tal?' }];
    const r = await s.falar(a.conta, { tipo: 'separada', g: 1, passo: 0, antes: 2, respostas: {}, falas }, conversa);
    expect(r.fala).toBe('Como foi a última vez que isso aconteceu?');
    expect(recebido).toHaveLength(2);
    expect(await total('ia:separada:pergunta_pronta')).toBe(1);
  });
  it('falha, recusa ou resposta quebrada viram pergunta pronta', async () => {
    const { a, conversa } = await abrir();
    for (const x of [[new Error('fora do ar')], ['{"fala":'], ['', '']]) {
      respostas = [...x, ...x];
      expect((await s.falar(a.conta, { tipo: 'separada', g: 1, passo: 0, antes: 2, respostas: {}, falas }, conversa)).fala).toMatch(/\?$/);
    }
  });
  it('relato de violência não chega à IA, encerra sem contar e não deixa motivo', async () => {
    const { a, conversa } = await abrir();
    const r = await s.falar(a.conta, { tipo: 'separada', g: 1, passo: 0, antes: 2, respostas: {}, falas: [falas[0], { de: 'pessoa', texto: 'Tenho medo do que ele faria.' }, falas[0], { de: 'pessoa', texto: 'Ele me bateu ontem.' }] }, conversa);
    expect(r.risco).toBe('violencia');
    expect(recebido).toHaveLength(0);
    await a.ver();
    expect(a.eu.uso![0]).toMatchObject({ por: 'app' });
    expect(await a.fazer('comecarConversa', { id: id() })).toBe('ok');
    expect(JSON.stringify((await pg.query('select nome from totais')).rows)).not.toMatch(/violencia|risco|seguranca/);
  });
  it('se só a IA percebe o risco, o efeito é o mesmo', async () => {
    const { a, conversa } = await abrir();
    respostas = [{ risco: 'vida', fala: '' }];
    expect((await s.falar(a.conta, { tipo: 'separada', g: 1, passo: 0, antes: 2, respostas: {}, falas }, conversa)).risco).toBe('vida');
    await a.ver();
    expect(a.eu.uso![0].por).toBe('app');
  });
  it('fora do assunto da relação, a IA não segue, e isso não fica em lugar nenhum', async () => {
    const { a, conversa } = await abrir();
    respostas = [{ fora: true, fala: '' }];
    const r = await s.falar(a.conta, { tipo: 'separada', g: 1, passo: 0, antes: 2, respostas: {}, falas }, conversa);
    expect(r).toMatchObject({ fora: true, fala: '', proximo: false, risco: 'nenhum' });
    expect(JSON.stringify((await pg.query('select nome from totais')).rows)).not.toMatch(/fora|saude/);
    await a.fazer('encerrarConversa', { id: conversa, por: 'app' });
    expect(await a.fazer('comecarConversa', { id: id() })).toBe('ok');
  });
  it('fecha no máximo de falas', async () => {
    const { a, conversa } = await abrir();
    let r;
    for (let i = 0; i < 21; i++) r = await s.falar(a.conta, { tipo: 'separada', g: 1, passo: 0, antes: 2, respostas: {}, falas }, conversa);
    expect(r!.proximo).toBe(true);
    await a.ver();
    expect(a.eu.uso![0].falas).toBe(20);
  });
  it('contestar não tem limite de plano e fecha com o motivo', async () => {
    const [a] = await casal(true);
    respostas = [{ proximo: true, motivo: 'mudou', fala: 'Desde dezembro a rotina mudou.' }];
    const r = await s.falar(a.conta, { tipo: 'contestar', g: 1, respostas: { 1: 0 }, falas: [falas[1]] });
    expect(r).toMatchObject({ proximo: true, motivo: 'mudou' });
    expect(a.eu.uso ?? []).toHaveLength(0);
  });
  it('a três: escreve a pergunta com os apelidos, que a IA não recebe', async () => {
    const [a, b] = await casal(true);
    for (const c of [a, b]) { c.responderTema(1, [3]); await c.minhas(); }
    await a.fazer('trioConvidar', { g: 1 });
    respostas = [{ fala: '{1}, o que você vive nesse tema? {2} só escuta por enquanto.' }];
    await b.fazer('trioAceitar', { id: id() });
    expect(b.e.casal.trio!.pergunta!.texto).toBe('Lua, o que você vive nesse tema? Teo só escuta por enquanto.');
    await a.fazer('trioFalar', { texto: 'Teo, sinto falta de conversar.' });
    expect(recebido[1]).toContain('{2}, sinto falta');
    expect(recebido.join()).not.toMatch(/Teo|Lua/);
    expect(a.e.casal.trio!.passo).toBe(1);
    expect(a.e.casal.conversas![0].falas).toBe(2);
    expect(await a.fazer('trioFalar', { texto: 'fora da vez' })).toBe('fora_da_vez');
  });
  it('a três sem o aceite dos dois usa o roteiro pronto e não conta', async () => {
    const [a, b] = await casal();
    await a.fazer('permitirIA', { valor: true });
    await a.fazer('trioConvidar', { g: 1 });
    expect(await b.fazer('trioAceitar', { id: id() })).toBe(true);
    expect(recebido).toHaveLength(0);
    expect(b.e.casal.conversas ?? []).toHaveLength(0);
  });
  it('a três: sinal de violência mostra a mesma tela aos dois e apaga as falas', async () => {
    const [a, b] = await casal(true);
    await a.fazer('trioConvidar', { g: 1 });
    await b.fazer('trioAceitar', { id: id() });
    await a.fazer('trioFalar', { texto: 'Você me bateu na semana passada.' });
    await b.ver();
    for (const c of [a, b]) expect(c.e.casal.trio).toMatchObject({ contatos: true, falas: [] });
    expect(JSON.stringify(a.e.casal.trio)).toBe(JSON.stringify(b.e.casal.trio));
    expect(b.e.casal.conversas![0].por).toBe('app');
  });
  it('só aceita pedido com formato certo', () => {
    expect(lerPedidoIA({ tipo: 'separada', g: 99, passo: 0, falas })).toBeNull();
    expect(lerPedidoIA({ tipo: 'separada', g: 1, passo: 9, falas })).toBeNull();
    expect(lerPedidoIA({ tipo: 'separada', g: 1, passo: 0, falas: [falas[0]] })).toBeNull();
    expect(lerPedidoIA({ tipo: 'separada', g: 1, passo: 0, falas })).toMatchObject({ antes: null });
  });
  it('nome com acento ou no meio de outra palavra', () => {
    expect(trocarNomes('Zé e zelador, ZÉ! 11 98765-4321', [['Zé', 'meu par']])).toBe('meu par e zelador, meu par! [contato]');
  });
  it('todas as perguntas prontas passam no próprio filtro', async () => {
    const quebrada: IA = async () => ({ texto: null, gasto });
    for (const passo of [0, 1, 2, 3]) for (let n = 1; n < 6; n++) {
      const f = Array.from({ length: n }, () => falas).flat();
      const r = await conversar(quebrada, { tipo: 'separada', g: 3, passo, antes: null, respostas: {}, falas: f }, 10);
      if (!r.proximo) expect(conferirFala(r.fala, true)).toBeNull();
    }
  });
});

describe('exigências do Google Play', () => {
  it('denúncia guarda só a fala, sem apelido e sem ligar à conta', async () => {
    const a = await Celular.novo();
    await a.fazer('apelido', { texto: 'Lua' });
    await s.denunciar(a.conta, 'Lua, o que houve depois?', 'ofensiva');
    const { rows } = await pg.query<Record<string, unknown>>('select * from denuncias');
    expect(rows).toHaveLength(1);
    expect(Object.keys(rows[0]).sort()).toEqual(['dia', 'fala', 'motivo']);
    expect(rows[0].fala).toBe('[nome], o que houve depois?');
  });
  it('a resposta de uma pergunta de segurança não sai do aparelho', () => {
    const e = A.estadoInicial();
    const g = GRUPOS.find((x) => x.perguntas.some((q) => q.seguranca))!;
    A.preencherExemplo(e, 'A', g.id, 'alinhados', agora);
    const q = g.perguntas.find((x) => x.seguranca)!;
    expect(e.pessoas.A.grupos[g.id].rodadas[0].respostas[q.id]).toBeDefined();
    const vai = minhasParaEnviar(e.pessoas.A).grupos[g.id].rodadas[0].respostas;
    expect(vai[q.id]).toBeUndefined();
    expect(Object.keys(vai)).toHaveLength(9);
  });
  it('a página de apagar diz o nome do app, e a de convite inválido não aparece em busca', async () => {
    const http = criarHttp(s, { lojas: { android: 'https://loja.example/?id=x', iphone: 'https://loja.example/' }, contato: 'ajuda@exemplo.com' });
    await new Promise<void>((ok) => http.listen(0, ok));
    const base = `http://127.0.0.1:${(http.address() as { port: number }).port}`;
    try {
      const r = await fetch(`${base}/apagar`);
      expect(r.status).toBe(200);
      const html = await r.text();
      expect(html).toContain('Nós em Dia');
      expect(html).toContain('ajuda@exemplo.com');
      const c = await fetch(`${base}/c/ABCDEF`);
      expect([c.status, c.headers.get('x-robots-tag')]).toEqual([404, 'noindex']);
      const { chave } = await (await fetch(`${base}/v1/entrar`, { method: 'POST' })).json();
      const denunciar = (dados: unknown) => fetch(`${base}/v1/denunciar`, { method: 'POST', headers: { authorization: `Bearer ${chave}` }, body: JSON.stringify(dados) }).then((x) => x.status);
      expect(await denunciar({ fala: 'Uma fala', motivo: 'conselho' })).toBe(200);
      expect(await denunciar({ fala: 'Uma fala', motivo: 'toString' })).toBe(400);
      expect((await fetch(`${base}/v1/ver`)).status).toBe(401);
      const mandar = (rota: string, dados: unknown) => fetch(`${base}${rota}`, { method: 'POST', headers: { authorization: `Bearer ${chave}` }, body: JSON.stringify(dados) }).then((x) => x.status);
      expect(await mandar('/v1/copia', { contato: 'pessoa@exemplo.com' })).toBe(200);
      expect(await mandar('/v1/copia', { contato: 'sem arroba' })).toBe(400);
      expect(await mandar('/v1/copia/codigo', { codigo: '12' })).toBe(400);
      expect(await mandar('/v1/copia/codigo', { codigo: cartas.at(-1)!.texto.match(/\d{6}/)![0] })).toBe(200);
      // Cabe um arquivo maior do que os outros pedidos, e só ali.
      const grande = Buffer.concat([Buffer.from('%PDF-2.0 /Encrypt 9 0 R '), Buffer.alloc(2_000_000, 7)]).toString('base64');
      expect(await mandar('/v1/copia/arquivo', { arquivo: grande })).toBe(200);
      expect(await mandar('/v1/copia/codigo', { codigo: grande })).toBe(413);
      expect(await mandar('/v1/falha', { tela: 'Casa', tipo: 'TypeError', versao: '0.1.0' })).toBe(200);
      expect(await mandar('/v1/falha', { tela: 'Casa', tipo: 'o que eu escrevi aqui', versao: '0.1.0' })).toBe(400);
      const { rows: totais } = await pg.query("select nome from totais where nome like 'falha:%'");
      expect(totais).toEqual([{ nome: 'falha:0.1.0:Casa:TypeError' }]);
    } finally {
      http.close();
    }
  });
});

describe('acesso e cópia dos dados', () => {
  it('a chave nova encerra a velha só quando é usada', async () => {
    const { chave } = await s.entrar();
    const conta = await s.reconhecer(chave);
    const nova = (await s.renovar(conta)).chave;
    // A resposta podia ter se perdido no caminho: a velha ainda abre.
    expect((await s.reconhecer(chave)).id).toBe(conta.id);
    expect((await s.reconhecer(nova)).id).toBe(conta.id);
    await expect(s.reconhecer(chave)).rejects.toThrow();
    expect((await s.reconhecer(nova)).id).toBe(conta.id);
  });
  const nova = async () => s.reconhecer((await s.entrar()).chave);
  const linhas = async (t: string) => (await pg.query<Record<string, unknown>>(`select * from ${t}`)).rows;
  const doCodigo = () => cartas.at(-1)!.texto.match(/\d{6}/)![0];
  const FECHADO = Buffer.from('%PDF-2.0 conteudo /Encrypt 9 0 R').toString('base64');
  const MIN = 60_000;
  it('a cópia pede o código, guarda tudo cifrado e apaga e-mail e arquivo depois do envio', async () => {
    const conta = await nova();
    await s.pedirCopia(conta, 'um@exemplo.com');
    await s.pedirCopia(conta, 'dois@exemplo.com');
    expect(await linhas('copias')).toHaveLength(1);
    expect(JSON.stringify([await linhas('copias'), await linhas('copias_codigos')])).not.toMatch(/exemplo|\b\d{6}\b(?!\d)"/);
    // Sem o código, o arquivo não é aceito.
    await expect(s.receberCopia(conta, FECHADO)).rejects.toThrow('sem_pedido');
    agora += 9 * MIN;
    expect(await s.confirmarCopia(conta, doCodigo())).toEqual({ ate: agora + 60 * MIN });
    // Um arquivo aberto nunca entra no servidor.
    await expect(s.receberCopia(conta, Buffer.from('%PDF-1.4 aberto').toString('base64'))).rejects.toThrow('formato');
    await s.receberCopia(conta, FECHADO);
    const c = cartas.at(-1)!;
    expect([c.para, c.assunto, c.anexo]).toEqual(['dois@exemplo.com', 'Seu arquivo do Nós em Dia', { nome: 'arquivo.pdf', base64: FECHADO }]);
    expect(await linhas('copias')).toMatchObject([{ situacao: 'enviada', contato: '', arquivo: null, codigo: null }]);
    expect(await linhas('copias_feitas')).toEqual([{ prova: conta.prova, pedida: agora, enviada: agora }]);
    agora += 25 * 60 * MIN;
    await s.limpar();
    expect(await linhas('copias')).toEqual([]);
    expect(await s.verCopia(conta)).toEqual({ situacao: 'enviada' });
    // Os e-mails não dizem do que o arquivo trata.
    expect(cartas.map((x) => x.assunto + x.texto).join()).not.toMatch(/casal|relaç|resposta|dados|cópia/i);
  });
  it('o código vale 10 minutos e 5 tentativas', async () => {
    const conta = await nova();
    await s.pedirCopia(conta, 'um@exemplo.com');
    const errado = doCodigo() === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) await expect(s.confirmarCopia(conta, errado)).rejects.toThrow('codigo_errado');
    await expect(s.confirmarCopia(conta, doCodigo())).rejects.toThrow('codigo_venceu');
    await s.pedirCopia(conta, 'um@exemplo.com');
    agora += 10 * MIN;
    await expect(s.confirmarCopia(conta, doCodigo())).rejects.toThrow('codigo_venceu');
  });
  it('tenta de novo dentro da hora, avisa quando não deu, e nada passa de um dia', async () => {
    const conta = await nova();
    await s.pedirCopia(conta, 'um@exemplo.com');
    await s.confirmarCopia(conta, doCodigo());
    correioCaiu = true;
    await s.receberCopia(conta, FECHADO);
    expect(await s.verCopia(conta)).toEqual({ situacao: 'enviando' });
    for (let i = 0; i < 60; i++) { agora += MIN; await s.enviarCopias(); }
    expect(await s.verCopia(conta)).toEqual({ situacao: 'falhou' });
    expect(await linhas('copias')).toMatchObject([{ arquivo: null }]);
    // A pessoa tenta de novo sem outro código, e começa outra hora.
    correioCaiu = false;
    await s.receberCopia(conta, FECHADO);
    expect(await s.verCopia(conta)).toEqual({ situacao: 'enviada' });
    const outra = await nova();
    await s.pedirCopia(outra, 'dois@exemplo.com');
    agora += 25 * 60 * MIN;
    await s.limpar();
    expect(await linhas('copias')).toEqual([]);
  });
  it('ninguém enche a caixa de outra pessoa, e o pedido some com a conta', async () => {
    for (let i = 0; i < 5; i++) await s.pedirCopia(await nova(), 'Alvo@exemplo.com');
    await expect(s.pedirCopia(await nova(), 'alvo@exemplo.com')).rejects.toThrow('devagar');
    const conta = await nova();
    await s.pedirCopia(conta, 'tres@exemplo.com');
    await s.apagar(conta);
    expect(await linhas('copias')).toHaveLength(5);
    const semCorreio = criarServico({ banco, cofre, ia, relogio: () => agora });
    await expect(semCorreio.pedirCopia(await nova(), 'um@exemplo.com')).rejects.toThrow('sem_envio');
  });
});
