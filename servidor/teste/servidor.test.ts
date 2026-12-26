import { randomBytes, randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as A from '../../src/core/acoes';
import { inicioDoGratis, nosDiasGratis, suspenso, visaoDoGrupo } from '../../src/core/casal';
import { nossaLinha } from '../../src/core/historia';
import { darPresente } from '../../src/core/pagar';
import { DIA } from '../../src/core/seguranca';
import type { Cena, Estado } from '../../src/core/tipos';
import { aplicarVisao, minhasParaEnviar } from '../../src/core/visao';
import { inicioDaSemana } from '../../src/core/momentos';
import { COPIA_TELAS_DO_CASAL, VERSAO_ACEITE } from '../../src/content/textos';
import { GRUPOS, grupo } from '../../src/content/grupos';
import type { Banco } from '../src/banco';
import { criarCofre } from '../src/cofre';
import { criarHttp } from '../src/http';
import { criarEntrada, novaEntrada } from '../src/leitura';
import { criarServico, type Correio, type Conta, type Servico } from '../src/servico';

let pg: PGlite;
let banco: Banco;
let agora = 0;
let s: Servico;
let cartas: Parameters<Correio>[0][] = [];
let correioCaiu = false;
const chave = () => randomBytes(32).toString('base64');
const cofre = criarCofre({ respostas: chave(), ligacao: chave() });

beforeAll(async () => {
  pg = new PGlite();
  banco = { query: (q, v) => pg.query(q, v) as never, transacao: (f) => pg.transaction((t) => f({ query: (q, v) => t.query(q, v) as never })) as never };
  s = criarServico({ banco, cofre, relogio: () => agora, correio: async (x) => { if (correioCaiu) throw new Error('fora'); cartas.push(x); } });
  await s.preparar();
});
beforeEach(async () => {
  for (const t of ['contas', 'casais', 'percursos', 'convites', 'aceites', 'acessos', 'totais', 'servidor', 'quedas', 'copias', 'copias_codigos', 'copias_feitas', 'conferencias', 'conferencias_feitas', 'leituras']) await pg.query(`delete from ${t}`);
  agora = Date.UTC(2027, 0, 10, 15);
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
async function casal() {
  const [a, b] = await conectados();
  await a.fazer('permitirNiveis');
  await b.fazer('permitirNiveis');
  await a.ver();
  for (const c of [a, b]) {
    A.salvarChecagem(c.e, c.e.ativa, [false, false, false, false, false], agora);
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
    a.eu.cinco[1] = { em: agora, rodada: agora, passo: 5, fila: [], cenas: {}, textos: { 5: 'conclusao-secreta' }, escreveu: false };
    const t = JSON.stringify(minhasParaEnviar(a.eu));
    for (const x of ['nuvem', 'secret', 'posicao', '"ms"']) expect(t).not.toContain(x);
  });
  it('o sonho dividido que se realizou aparece no mesmo dia na história dos dois', async () => {
    const [a, b] = await casal();
    a.eu.desejos = [{ id: 's1', texto: 'Ver o mar juntos', em: agora - 9 * DIA, situacao: 'realizado', mudouEm: agora - DIA, doCasal: true }];
    await a.minhas();
    await b.ver();
    const [de, para] = [a, b].map((c) => nossaLinha(c.e, c.e.ativa, agora).filter((x) => x.texto.includes('Ver o mar')).map((x) => x.em));
    expect(para).toEqual([agora - DIA]);
    expect(para).toEqual(de);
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
    const [a] = await casal();
    await s.registrarAcesso(a.conta, '203.0.113.9', 1);
    await a.fazer('pedir', { id: id(), texto: 'Andar no parque', tipo: 'tarefa' });
    agora += 31 * DIA;
    await s.limpar();
    const x = (await casais())[0];
    expect(cofre.abrir<{ e: Estado }>('respostas', x.dados, x.codigo).e.casal.pedidos).toEqual([]);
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

describe('o que o app não decide sozinho', () => {
  it('o app não consegue se dar uma assinatura', async () => {
    const [a] = await casal();
    for (const nome of ['assinar', 'constructor', '__proto__']) expect(await a.fazer(nome, { quantidade: 5 })).toEqual({ invalido: 'nome' });
    await a.fazer('minhas', { ...minhasParaEnviar(a.eu), assinatura: { plano: 'completo' } } as never);
    expect(a.eu.assinatura).toBeUndefined();
  });
  it('soma o mês em totais, sem código de ninguém', async () => {
    await casal();
    await s.limpar();
    agora += 25 * DIA;
    await s.limpar();
    expect(await total('mes:casais:sem_plano')).toBe(1);
  });
});

describe('exigências do Google Play', () => {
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
    const semCorreio = criarServico({ banco, cofre, relogio: () => agora });
    await expect(semCorreio.pedirCopia(await nova(), 'um@exemplo.com')).rejects.toThrow('sem_envio');
  });
});

describe('"Algo não parece certo?": o pedido que uma pessoa lê', () => {
  const linhas = async (t: string) => (await pg.query<Record<string, unknown>>(`select * from ${t}`)).rows;
  const pedido = (x: Partial<Parameters<Servico['pedirConferencia']>[1]> = {}) => ({ id: 'pedido-um', tema: 3, texto: 'O nível não combina com o que eu respondi.', versao: '0.1.0', conta: 'igual' as const, aceite: VERSAO_ACEITE, ...x });
  const nova = async () => s.reconhecer((await s.entrar()).chave);

  it('guarda fechado, com um aceite por envio, e repetir o envio não repete o pedido', async () => {
    const conta = await nova();
    const r = await s.pedirConferencia(conta, pedido());
    expect(r).toEqual({ em: agora, ate: agora + 5 * DIA });
    agora += 1000;
    expect(await s.pedirConferencia(conta, pedido())).toEqual(r);
    await s.pedirConferencia(conta, pedido({ id: 'pedido-dois', tema: 0 }));
    expect((await linhas('aceites')).filter((x) => x.texto === 'contestacao')).toHaveLength(2);
    const cru = JSON.stringify(await linhas('conferencias'));
    expect(cru).not.toMatch(/combina|0\.1\.0/);
    expect(cru).not.toContain(conta.id);
    expect(cru).not.toContain(conta.prova);
    expect(await s.verConferencias(conta)).toMatchObject([{ id: 'pedido-um', grupo: 3, texto: pedido().texto }, { id: 'pedido-dois', grupo: 0 }]);
    // Outra pessoa não vê nem apaga.
    const outra = await nova();
    expect(await s.verConferencias(outra)).toEqual([]);
    await s.apagarConferencia(outra, 'pedido-um');
    expect(await linhas('conferencias')).toHaveLength(2);
  });
  it('texto com sinal de violência ou de risco não é guardado', async () => {
    const conta = await nova();
    expect(() => s.pedirConferencia(conta, pedido({ texto: 'Ele me bate quando bebe' }))).toThrow('ajuda');
    expect(await linhas('conferencias')).toEqual([]);
    expect(await linhas('aceites')).toEqual([]);
  });
  it('quem lê vê o texto e um código, cada leitura fica registrada, e a resposta chega uma vez', async () => {
    const [a, b] = await casal();
    await s.pedirConferencia(a.conta, pedido());
    const [x] = await s.pedidosParaLer();
    expect(Object.keys(x).sort()).toEqual(['ate', 'codigo', 'em', 'respondida', 'tema']);
    expect(await linhas('leituras')).toEqual([]);
    const lido = (await s.lerPedido(x.codigo, 'leitor'))!;
    expect(Object.keys(lido).sort()).toEqual(['ate', 'codigo', 'conta', 'em', 'respondida', 'tema', 'texto', 'versao']);
    expect(await linhas('leituras')).toMatchObject([{ codigo: x.codigo, quem: 'leitor' }]);
    agora += DIA;
    expect(await s.responderConferencia(x.codigo, 'Conferi, e a conta segue a regra.')).toBe(true);
    expect(await s.responderConferencia(x.codigo, 'Outra')).toBe(false);
    expect((await s.verConferencias(a.conta))[0].resposta).toEqual({ texto: 'Conferi, e a conta segue a regra.', em: agora });
    // O par não recebe nada disso.
    expect(JSON.stringify([await s.ver(b.conta), await s.baixar(b.conta), await s.verConferencias(b.conta)])).not.toMatch(/combina|segue a regra|contestacao/);
    expect((await s.baixar(a.conta)).pedidosDeConferencia).toHaveLength(1);
  });
  it('o texto some 30 dias depois da resposta, ou com o pedido ou a conta, e as datas ficam', async () => {
    const [um, dois, tres] = [await nova(), await nova(), await nova()];
    for (const c of [um, dois, tres]) await s.pedirConferencia(c, pedido());
    await s.apagarConferencia(dois, 'pedido-um');
    await s.apagar(tres);
    const lista = await s.pedidosParaLer();
    expect(lista).toHaveLength(1);
    await s.lerPedido(lista[0].codigo, 'leitor');
    await s.responderConferencia(lista[0].codigo, 'Certo.');
    const espera = await nova();
    await s.pedirConferencia(espera, pedido());
    agora += 29 * DIA;
    await s.limpar();
    expect(await linhas('conferencias')).toHaveLength(2);
    agora += 2 * DIA;
    await s.limpar();
    // Sem resposta, o pedido continua aberto.
    expect(await s.verConferencias(espera)).toHaveLength(1);
    expect(await linhas('conferencias')).toHaveLength(1);
    expect(await linhas('conferencias_feitas')).toHaveLength(4);
    expect(await linhas('leituras')).toHaveLength(1);
    agora += 183 * DIA;
    await s.limpar();
    expect(await linhas('leituras')).toEqual([]);
    agora += 6 * 365 * DIA;
    await s.limpar();
    expect(await linhas('conferencias_feitas')).toEqual([]);
  });
  it('a conta refeita no servidor é a mesma para os dois e não sai com os números dela', async () => {
    const [a, b] = await casal();
    for (const c of [a, b]) { c.responderTema(1, [3, 2]); await c.minhas(); }
    expect(await a.fazer('refazerConta', { g: 1 })).toEqual({ r: 'igual' });
    expect(await b.fazer('refazerConta', { g: 0 })).toEqual({ r: 'igual' });
    expect(await a.fazer('refazerConta', { g: 2 })).toEqual({ r: 'sem_resultado' });
    expect(await a.fazer('refazerConta', { g: 99 })).toHaveProperty('invalido');
    await a.ver();
    expect(a.e.casal.niveis[1].conta).toBeUndefined();
    expect(a.e.casal.niveis[1].notas).toBeUndefined();
  });

  describe('a página de quem lê', () => {
    const subir = async (leitura: string) => {
      const http = criarHttp(s, { lojas: { android: 'https://a.example/', iphone: 'https://i.example/' }, entrada: criarEntrada(leitura) });
      await new Promise<void>((ok) => http.listen(0, '127.0.0.1', ok));
      const base = `http://127.0.0.1:${(http.address() as { port: number }).port}`;
      const pagina = (rota: string, { campos, biscoito }: { campos?: Record<string, string>; biscoito?: string } = {}) =>
        fetch(base + rota, { redirect: 'manual', headers: biscoito ? { cookie: biscoito } : {}, ...(campos ? { method: 'POST', body: new URLSearchParams(campos) } : {}) });
      return { base, pagina, fim: () => http.close() };
    };
    it('sem uma pessoa para ler, a página não existe e o app não pode enviar', async () => {
      const { base, pagina, fim } = await subir('');
      expect((await pagina('/ler')).status).toBe(404);
      const { chave } = await s.entrar();
      const r = await fetch(`${base}/v1/conferencia`, { method: 'POST', headers: { authorization: `Bearer ${chave}` }, body: JSON.stringify(pedido()) });
      expect([r.status, await r.json()]).toEqual([503, { erro: 'sem_leitura' }]);
      fim();
    });
    it('pede nome e senha, mostra o texto sem deixar que ele vire código e aceita só o formulário dela', async () => {
      const { senha, valor } = await novaEntrada('leitor');
      expect(valor).not.toContain(senha);
      const { base, pagina, fim } = await subir(valor);
      const { chave } = await s.entrar();
      const manda = (x: object) => fetch(`${base}/v1/conferencia`, { method: 'POST', headers: { authorization: `Bearer ${chave}` }, body: JSON.stringify(x) });
      expect((await manda(pedido({ texto: '<script>alert(1)</script> & "mudou"' }))).status).toBe(201);
      for (const errado of [{ tema: 99 }, { texto: ' ' }, { texto: 'a'.repeat(1201) }, { conta: 'fora' as never }, { aceite: undefined }, { versao: '<b>' }]) expect((await manda(pedido({ id: 'outro-id', ...errado }))).status).toBe(400);

      expect(await (await pagina('/ler')).text()).toContain('name="senha"');
      expect((await pagina('/ler/entrar', { campos: { nome: 'leitor', senha: 'errada' } })).status).toBe(401);
      expect((await pagina('/ler/entrar', { campos: { nome: 'ninguem', senha } })).status).toBe(401);
      const entrou = await pagina('/ler/entrar', { campos: { nome: 'leitor', senha } });
      const cookie = entrou.headers.get('set-cookie')!;
      expect(cookie).toMatch(/^__Host-ler=[\w-]+; Path=\/; Secure; HttpOnly; SameSite=Strict$/);
      const biscoito = cookie.split(';')[0];
      const lista = await (await pagina('/ler', { biscoito })).text();
      expect(lista).toContain('Esperando resposta: 1');
      expect(lista).not.toContain('alert');
      const rota = /href="(\/ler\/[0-9a-f]{32})"/.exec(lista)![1];
      // Sem entrar, o endereço do pedido leva para a entrada.
      expect((await pagina(rota)).headers.get('location')).toBe('/ler');
      const aberto = await pagina(rota, { biscoito });
      expect(aberto.headers.get('content-security-policy')).toContain("form-action 'self'");
      const html = await aberto.text();
      expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;mudou&quot;');
      expect(html).not.toContain('<script');
      const prova = /name="prova" value="([\w-]+)"/.exec(html)![1];
      expect((await pagina(rota, { biscoito, campos: { texto: 'Oi', prova: 'x' } })).status).toBe(403);
      expect((await pagina(rota, { biscoito, campos: { texto: 'Conferi.\r\nSegue a regra.', prova } })).headers.get('location')).toBe(rota);
      const visto = await (await fetch(`${base}/v1/conferencia`, { headers: { authorization: `Bearer ${chave}` } })).json();
      expect(visto.pedidos[0].resposta.texto).toBe('Conferi.\nSegue a regra.');
      await pagina('/ler/sair', { biscoito, campos: { prova } });
      expect((await pagina(rota, { biscoito })).headers.get('location')).toBe('/ler');
      // Quem erra cinco vezes espera.
      for (let i = 0; i < 2; i++) await pagina('/ler/entrar', { campos: { nome: 'leitor', senha: 'errada' } });
      expect((await pagina('/ler/entrar', { campos: { nome: 'leitor', senha } })).status).toBe(429);
      fim();
    });
    it('a entrada fecha parada por 30 minutos ou depois de 8 horas', async () => {
      const { senha, valor } = await novaEntrada('leitor');
      let hora = 0;
      const x = criarEntrada(valor, () => hora);
      const c = (await x.entrar('leitor', senha))!;
      for (; hora < 8 * 3_600_000; hora += 20 * 60_000) expect(x.ver(c)).not.toBeNull();
      hora += 60_000;
      expect(x.ver(c)).toBeNull();
      const d = (await x.entrar('leitor', senha))!;
      hora += 31 * 60_000;
      expect(x.ver(d)).toBeNull();
    });
  });
});
