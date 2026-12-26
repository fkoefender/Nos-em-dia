import { randomUUID } from 'node:crypto';
import * as A from '../../src/core/acoes';
import { inicioDoGratis, recalcular, suspenso } from '../../src/core/casal';
import { COMANDOS, PedidoInvalido, ehComando, rodar } from '../../src/core/comandos';
import { config } from '../../src/core/config';
import { contarParado } from '../../src/core/parado';
import { temPlanoPago } from '../../src/core/assinatura';
import { compradosNoMes, comprarCreditos, conversaAberta, limiteDeUso } from '../../src/core/conversas';
import { planoDoCasal } from '../../src/core/assinatura';
import { textoDo } from '../../src/core/juntos';
import { pagoNoConvite as pagoEm } from '../../src/core/pagar';
import { DIA } from '../../src/core/seguranca';
import { diaQueExiste } from '../../src/core/datas';
import { apagarSemanaSuspensa, apagarTelasDoCasal, limparPercurso, receberPercurso, temPercurso } from '../../src/core/toques';
import { DADOS } from '../../src/content/dados';
import { COPIA_TELAS_DO_CASAL } from '../../src/content/textos';
import { outra, type Estado, type GrupoPessoa, type Percurso, type Pessoa, type Quem } from '../../src/core/tipos';
import { visaoPara, type Minhas, type Visao } from '../../src/core/visao';
import { GRUPOS } from '../../src/content/grupos';
import { TABELAS, diaDe, somar, type Banco, type Consulta } from './banco';
import { acasoSeguro, codigoDeSeis, novaChave, novoCodigo, resumo, type Cofre } from './cofre';
import { abreTrio, conversar, type IA, type PedidoIA, type RespostaIA } from './ia';

export type Conta = { id: string; prova: string };
type Ligacao = { casal: string; quem: Quem };
type Doc = { e: Estado; /** Últimos pedidos já feitos: o app pode repetir o envio sem repetir o efeito. */ feitos: string[]; falasHoje?: Partial<Record<Quem, { dia: string; n: number }>>; /** Contas ligadas a este casal, cifradas com a chave da ligação: sozinho, o documento não diz quem é. */ contas: Partial<Record<Quem, string>>; /** Com quem cada um já usou os dias grátis, e desde quando: uma marca do casal, que não diz quem é. Eles valem uma vez por casal. */ gratis?: Partial<Record<Quem, { casal: string; em: number }[]>>; /** Código do registro de uso de cada um. Nasce com o primeiro toque e é trocado quando a permissão sai. */ usos?: Partial<Record<Quem, string>> };
export type Pedido = { op: string; nome: string; args?: Record<string, unknown> };
export class Recusado extends Error {
  constructor(
    public estado: number,
    public motivo: string,
  ) {
    super(motivo);
  }
}

/** Estado vazio, sem o que é só do aparelho. */
function docNovo(): Doc {
  const e = A.estadoInicial();
  e.percurso = { A: { codigo: '', eventos: [], toques: [] }, B: { codigo: '', eventos: [], toques: [] } };
  return { e, feitos: [], contas: {} };
}

/** Quem manda e-mails. Sem uma empresa contratada, fica `null`, e o app só oferece salvar no celular. */
export type Correio = (x: { para: string; assunto: string; texto: string; anexo?: { nome: string; base64: string } }) => Promise<void>;
const E = DADOS.copia.email;

export function criarServico({ banco, cofre, ia, correio = null, relogio = Date.now }: { banco: Banco; cofre: Cofre; ia: IA | null; correio?: Correio | null; relogio?: () => number }) {
  const abrirLigacao = (texto: string, id: string) => cofre.abrir<Ligacao>('ligacao', texto, id);

  async function lerDoc(c: Consulta, codigo: string): Promise<Doc> {
    const { rows } = await c.query<{ dados: string }>('select dados from casais where codigo = $1 for update', [codigo]);
    if (!rows[0]) throw new Recusado(409, 'mudou'); // o par desfez o vínculo neste instante: o app tenta de novo
    const d = cofre.abrir<Doc>('respostas', rows[0].dados, codigo);
    A.completar(d.e);
    return d;
  }
  async function gravarDoc(c: Consulta, codigo: string, d: Doc) {
    await guardarAceites(c, d.e);
    contarParado(d.e, relogio());
    d.feitos = d.feitos.slice(-80);
    await c.query('insert into casais (codigo, dados, mudou) values ($1, $2, $3) on conflict (codigo) do update set dados = excluded.dados, mudou = excluded.mudou', [codigo, cofre.fechar('respostas', d, codigo), relogio()]);
  }
  /**
   * O registro de uso mora fora do documento do casal. Aqui ele entra só para a conta e sai de novo antes de o documento ser gravado.
   * O que não pode ser guardado nunca chega ao banco.
   */
  async function comPercurso(c: Consulta, d: Doc, f: (e: Estado) => void) {
    const limpo = (codigo: string) => ({ codigo, eventos: [], toques: [] });
    const provas = { A: d.e.percurso.A.codigo, B: d.e.percurso.B.codigo };
    for (const q of ['A', 'B'] as Quem[]) {
      const uso = d.usos?.[q];
      const { rows } = uso ? await c.query<{ dados: Percurso }>('select dados from percursos where codigo = $1', [uso]) : { rows: [] };
      d.e.percurso[q] = { ...limpo(provas[q]), ...rows[0]?.dados };
    }
    const antes = JSON.stringify(d.e.percurso);
    f(d.e);
    const mudou = JSON.stringify(d.e.percurso) !== antes;
    for (const q of ['A', 'B'] as Quem[]) {
      const p = d.e.percurso[q];
      d.e.percurso[q] = limpo(provas[q]);
      if (!mudou) continue;
      const uso = d.usos?.[q];
      if (temPercurso(p)) {
        const codigo = uso ?? novoCodigo();
        d.usos = { ...d.usos, [q]: codigo };
        await c.query('insert into percursos (codigo, dados) values ($1, $2) on conflict (codigo) do update set dados = excluded.dados', [codigo, JSON.stringify({ toques: p.toques, eventos: p.eventos, ultima: p.ultima })]);
      } else if (uso) {
        await c.query('delete from percursos where codigo = $1', [uso]);
        delete d.usos![q];
      }
    }
  }
  /** Com o resultado fora do ar, a semana sai do registro dos dois, seja quem for que o tirou. */
  const semSemanaSuspensa = async (c: Consulta, d: Doc, agora: number) => {
    if (d.usos && d.e.casal.ativo && suspenso(d.e)) await comPercurso(c, d, (e) => void (['A', 'B'] as Quem[]).forEach((q) => apagarSemanaSuspensa(e, q, agora)));
  };

  /** A prova do aceite sai do documento do casal e vai para a tabela que fica 5 anos. */
  async function guardarAceites(c: Consulta, e: Estado) {
    for (const a of e.aceites.filter((x) => x.codigo)) await gravarAceite(c, a.codigo, a);
    e.aceites = [];
  }
  const gravarAceite = (c: Consulta, prova: string, a: { texto: string; aceito: boolean; versao: string; em: number }) =>
    c.query('insert into aceites (prova, texto, aceito, versao, em) values ($1, $2, $3, $4, $5) on conflict do nothing', [prova, a.texto, a.aceito, a.versao, a.em]);

  async function ligacaoDe(c: Consulta, conta: Conta): Promise<Ligacao> {
    const { rows } = await c.query<{ ligacao: string }>('select ligacao from contas where id = $1 for update', [conta.id]);
    if (!rows[0]) throw new Recusado(401, 'sem_conta');
    return abrirLigacao(rows[0].ligacao, conta.id);
  }
  const religar = (c: Consulta, id: string, l: Ligacao) => c.query('update contas set ligacao = $2 where id = $1', [id, cofre.fechar('ligacao', l, id)]);

  /** Abre, muda e grava os dados de um casal, um pedido por vez. */
  const mexer = <T>(conta: Conta, f: (x: { c: Consulta; d: Doc; e: Estado; q: Quem; codigo: string; agora: number }) => Promise<T> | T): Promise<T> =>
    banco.transacao(async (c) => {
      const l = await ligacaoDe(c, conta);
      const d = await lerDoc(c, l.casal);
      const saida = await f({ c, d, e: d.e, q: l.quem, codigo: l.casal, agora: relogio() });
      await semSemanaSuspensa(c, d, relogio());
      await gravarDoc(c, l.casal, d);
      return saida;
    });

  async function entrar(): Promise<{ chave: string }> {
    const chave = novaChave();
    const id = randomUUID();
    const codigo = novoCodigo();
    const agora = relogio();
    const prova = cofre.marca(id);
    const d = docNovo();
    d.e.percurso.A.codigo = prova;
    d.contas.A = cofre.fechar('ligacao', id, codigo);
    await banco.transacao(async (c) => {
      await gravarDoc(c, codigo, d);
      await c.query('insert into contas (id, chave, ligacao, prova, criada, uso) values ($1, $2, $3, $4, $5, $5)', [id, resumo(chave), cofre.fechar('ligacao', { casal: codigo, quem: 'A' }, id), prova, agora]);
    });
    return { chave };
  }

  async function reconhecer(chave: string): Promise<Conta> {
    const { rows } = await banco.query<Conta>('update contas set uso = $2 where chave = $1 returning id, prova', [resumo(chave), relogio()]);
    if (rows[0]) return rows[0];
    // O primeiro uso da chave nova encerra a velha.
    const { rows: nova } = await banco.query<Conta>('update contas set uso = $2, chave = chave_nova, chave_nova = null where chave_nova = $1 returning id, prova', [resumo(chave), relogio()]);
    if (!nova[0]) throw new Recusado(401, 'sem_conta');
    return nova[0];
  }
  /** A velha continua valendo até o aparelho usar a nova. A entrada por e-mail deve trocar a chave por aqui: é o que tira o acesso do celular perdido. */
  async function renovar(conta: Conta): Promise<{ chave: string }> {
    const chave = novaChave();
    await banco.query('update contas set chave_nova = $2 where id = $1', [conta.id, resumo(chave)]);
    return { chave };
  }

  const registrarAcesso = (conta: Conta, ip: string, porta: number | undefined) => banco.query('insert into acessos (conta, em, ip, porta) values ($1, $2, $3, $4)', [conta.id, relogio(), ip, porta ?? null]);

  const ver = (conta: Conta): Promise<Visao> =>
    banco.transacao(async (c) => {
      const l = await ligacaoDe(c, conta);
      return visaoPara((await lerDoc(c, l.casal)).e, l.quem, relogio());
    });

  // ---------- Pedidos do app ----------

  async function fazer(conta: Conta, pedidos: Pedido[]): Promise<{ visao: Visao; resultados: Record<string, unknown> }> {
    const resultados: Record<string, unknown> = {};
    for (const p of pedidos) {
      try {
        if (p.nome === 'conectar') resultados[p.op] = await conectar(conta, p.op, String(p.args?.codigo ?? ''));
        else if (p.nome === 'pagoNoConvite') resultados[p.op] = await pagoNoConvite(String(p.args?.codigo ?? ''));
        else if (p.nome === 'chegar') await chegar(conta);
        else if (p.nome === 'desfazer') await desfazer(conta);
        else if (p.nome === 'cancelarConvite') await cancelarConvite(conta);
        else if (p.nome === 'retirarUso') await retirarUso(conta);
        else if (p.nome === 'manterUso') await mexer(conta, ({ e, q, agora }) => A.decidirUso(e, q, true, agora));
        else if (p.nome === 'minhas') await receberMinhas(conta, p.args as unknown as Minhas);
        else if (p.nome === 'percurso') await receberUso(conta, p);
        else if (p.nome === 'aceite') await receberAceite(conta, p.args ?? {});
        else if (ehComando(p.nome)) resultados[p.op] = await comando(conta, p);
        else throw new PedidoInvalido('nome');
      } catch (x) {
        // Um pedido malformado não prende a fila do aparelho.
        if (!(x instanceof PedidoInvalido)) throw x;
        resultados[p.op] = { invalido: x.message };
      }
    }
    return { visao: await ver(conta), resultados };
  }

  async function comando(conta: Conta, p: Pedido) {
    const nome = p.nome as keyof typeof COMANDOS;
    const args = { ...p.args };
    const saida = await mexer(conta, async ({ c, d, e, q, agora, codigo }) => {
      if (d.feitos.includes(p.op)) return undefined;
      d.feitos.push(p.op);
      // O código do convite nasce aqui, com sorteio seguro e sem repetir outro que ainda vale.
      if (nome === 'convidar') {
        if (e.casal.conectou[outra(q)]) return undefined;
        await apagarConvite(c, e);
        args.codigo = await codigoLivre(c);
        await c.query('insert into convites (codigo, ligacao, ate) values ($1, $2, $3)', [cofre.marca(String(args.codigo)), cofre.fechar('ligacao', { casal: codigo, quem: q }, String(args.codigo)), agora + config.convite.dias * DIA]);
      }
      const antes = { minuto: e.pessoas[q].minuto, relatorios: e.casal.relatorios.length };
      const r = rodar(e, q, nome, args, agora);
      if (nome === 'copiarConvite' && !antes.minuto && e.pessoas[q].minuto) await somar(c, agora, 'convite:copiado');
      if (nome === 'confirmarConexao') await somar(c, agora, 'convite:confirmado');
      if (nome === 'comecarConversa' && r !== 'ok') {
        const qual = r === 'sem_credito' ? limiteDeUso(e.pessoas[q], agora)?.qual : undefined;
        await somar(c, agora, qual ? `credito:limite_${qual}` : 'conversa:espera');
      }
      if (e.casal.relatorios.length > antes.relatorios) await somar(c, agora, 'relatorio');
      return r;
    });
    if (nome === 'trioAceitar' || nome === 'trioFalar') await perguntarNoTrio(conta);
    return saida;
  }

  async function codigoLivre(c: Consulta): Promise<string> {
    for (;;) {
      const codigo = A.sortearCodigo(acasoSeguro);
      const { rows } = await c.query('select 1 from convites where codigo = $1', [cofre.marca(codigo)]);
      if (!rows.length) return codigo;
    }
  }

  /** O sim do par: a conta dele passa para os dados de quem convidou e leva junto o que já era dele. */
  async function conectar(conta: Conta, op: string, digitado: string): Promise<'ok' | 'nao_vale'> {
    const codigo = digitado.trim().toUpperCase();
    return banco.transacao(async (c) => {
      const minha = await ligacaoDe(c, conta);
      const { rows } = await c.query<{ ligacao: string }>('select ligacao from convites where codigo = $1 for update', [cofre.marca(codigo)]);
      const agora = relogio();
      if (!rows[0]) {
        // Repetição de um envio que já deu certo: o convite foi usado e os dois estão no mesmo casal.
        return (await lerDoc(c, minha.casal)).feitos.includes(op) ? 'ok' : 'nao_vale';
      }
      const dele = cofre.abrir<Ligacao>('ligacao', rows[0].ligacao, codigo);
      if (dele.casal === minha.casal) return 'nao_vale';
      const meu = await lerDoc(c, minha.casal);
      const { rows: existe } = await c.query('select 1 from casais where codigo = $1', [dele.casal]);
      if (!existe.length) return 'nao_vale';
      const d = await lerDoc(c, dele.casal);
      const q = outra(dele.quem);
      // Quem já tem par precisa desfazer o vínculo antes, com o aviso próprio dessa tela.
      if (meu.e.casal.ativo || meu.e.casal.conectou[outra(minha.quem)] || d.e.casal.convite?.de !== dele.quem || !A.conectar(d.e, q, codigo, agora)) return 'nao_vale';
      d.e.pessoas[q] = meu.e.pessoas[minha.quem];
      d.e.percurso[q].codigo = conta.prova;
      d.contas[q] = cofre.fechar('ligacao', conta.id, dele.casal);
      const usados = [...(d.gratis?.[dele.quem] ?? []), ...(meu.gratis?.[minha.quem] ?? [])];
      if (meu.gratis?.[minha.quem]) d.gratis = { ...d.gratis, [q]: meu.gratis[minha.quem] };
      const contaDele = contaDe(d, dele.casal, dele.quem);
      const jaUsaram = contaDele && usados.find((x) => x.casal === marcaDoCasal(conta.id, contaDele));
      if (jaUsaram) d.e.casal.comecouAntes = jaUsaram.em;
      if (meu.usos?.[minha.quem]) d.usos = { ...d.usos, [q]: meu.usos[minha.quem] };
      for (const a of d.e.aceites) a.codigo ||= conta.prova;
      if (meu.falasHoje?.[minha.quem]) d.falasHoje = { ...d.falasHoje, [q]: meu.falasHoje[minha.quem] };
      d.feitos.push(op);
      await gravarDoc(c, dele.casal, d);
      await c.query('delete from casais where codigo = $1', [minha.casal]);
      await c.query('delete from convites where codigo = $1', [cofre.marca(codigo)]);
      await religar(c, conta.id, { casal: dele.casal, quem: q });
      await somar(c, agora, 'convite:conectado');
      return 'ok';
    });
  }

  /** Se a página ou o servidor caíram durante o minuto, a semana é dada do mesmo jeito. */
  const chegar = (conta: Conta) =>
    mexer(conta, async ({ c, e, q, agora }) => {
      const m = e.pessoas[outra(q)].minuto;
      if (!m || m.cumprido) return A.chegarNaPergunta(e, q, agora);
      const { rows } = await c.query('select 1 from quedas where de < $2 and ate > $1 limit 1', [m.em, m.em + config.convite.semana.segundos * 1000]);
      A.chegarNaPergunta(e, q, agora, rows.length > 0);
      await somar(c, agora, m.cumprido ? 'convite:no_prazo' : 'convite:fora_do_prazo');
    });

  /** Só para quem tem o código: se quem convidou já pagou algo. Não diz quem é, qual plano nem quanto. */
  const pagoNoConvite = (codigo: string) =>
    banco.transacao(async (c) => {
      const { rows } = await c.query<{ ligacao: string }>('select ligacao from convites where codigo = $1 and ate > $2', [cofre.marca(codigo.trim().toUpperCase()), relogio()]);
      if (!rows[0]) return null;
      const { casal } = cofre.abrir<Ligacao>('ligacao', rows[0].ligacao, codigo.trim().toUpperCase());
      const { rows: existe } = await c.query('select 1 from casais where codigo = $1', [casal]);
      return existe.length ? pagoEm((await lerDoc(c, casal)).e, relogio()) : null;
    });
  /** A mesma marca para os dois, em qualquer ordem. */
  const marcaDoCasal = (a: string, b: string) => cofre.marca(`gratis:${[a, b].sort().join(':')}`);

  /** "Não é meu par" devolve a outra conta para os dados dela, sem dizer nada além de que não há conexão. */
  async function cancelarConvite(conta: Conta) {
    const sair = await mexer(conta, async ({ c, e, q }) => {
      if (e.casal.ativo) return false;
      if (e.casal.conectou[outra(q)]) return true;
      await apagarConvite(c, e);
      A.cancelarConvite(e);
      return false;
    });
    if (sair) await desfazer(conta, false, true);
  }

  const retirarUso = (conta: Conta) =>
    mexer(conta, async ({ c, e, q, agora }) => {
      A.decidirUso(e, q, false, agora);
      await somar(c, agora, 'convite:retirou');
    });

  /** Cada pessoa sai com o que é dela, em dados novos. Os da relação que acabou são apagados. */
  async function desfazer(conta: Conta, apagar = false, recusou = false) {
    await banco.transacao(async (c) => {
      const l = await ligacaoDe(c, conta);
      const d = await lerDoc(c, l.casal);
      await guardarAceites(c, d.e);
      const par = outra(l.quem);
      const contaDoPar = contaDe(d, l.casal, par);
      await apagarConvite(c, d.e);
      const comecou = d.e.casal.ativo ? inicioDoGratis(d.e) : null;
      await comPercurso(c, d, (e) => {
        for (const q of ['A', 'B'] as Quem[]) if (e.casal.ativo) apagarTelasDoCasal(e.percurso[q]);
        if (apagar) e.percurso[l.quem] = { codigo: '', eventos: [], toques: [] };
      });
      // Quem apaga a conta leva junto as marcas dos dias grátis. As que ficaram com pares de antes saem na limpeza.
      const apagadas = apagar ? (d.gratis?.[l.quem] ?? []).map((x) => x.casal) : [];
      for (const marca of apagadas) await c.query('insert into marcas_apagadas (marca, em) values ($1, $2) on conflict (marca) do nothing', [marca, relogio()]);
      for (const [id, quem] of [[conta.id, l.quem], [contaDoPar, par]] as [string | null, Quem][]) {
        if (!id || (apagar && id === conta.id)) continue;
        const novo = docNovo();
        novo.e.pessoas.A = soDaPessoa(d.e.pessoas[quem]);
        novo.e.percurso.A.codigo = d.e.percurso[quem].codigo;
        novo.e.casal.desfeito = d.e.casal.ativo || d.e.casal.desfeito;
        // Desfazer cancela a assinatura (decisão do produto, 25/12/2026). O texto na tela é igual para os dois.
        if (!recusou && temPlanoPago(d.e, relogio())) novo.e.casal.cancelou = true;
        if (recusou) naoEraOPar(d.e, novo.e, quem, quem !== l.quem);
        const usados = (d.gratis?.[quem] ?? []).filter((x) => !apagadas.includes(x.casal));
        if (comecou !== null) {
          novo.e.pessoas.A.gratisAntes = true;
          // Quem apaga tudo não deixa marca: a conta dele deixou de existir.
          if (!apagar && contaDoPar) {
            const casal = marcaDoCasal(conta.id, contaDoPar);
            if (!usados.some((x) => x.casal === casal)) usados.push({ casal, em: comecou });
          }
        }
        if (usados.length) novo.gratis = { A: usados };
        novo.feitos = d.feitos;
        if (d.usos?.[quem]) novo.usos = { A: d.usos[quem] };
        const codigo = novoCodigo();
        novo.contas.A = cofre.fechar('ligacao', id, codigo);
        await gravarDoc(c, codigo, novo);
        await religar(c, id, { casal: codigo, quem: 'A' });
      }
      await c.query('delete from casais where codigo = $1', [l.casal]);
      if (apagar) await c.query('delete from copias where conta = $1', [conta.id]);
      if (apagar) await c.query('delete from contas where id = $1', [conta.id]);
    });
  }
  /** A conexão não chegou a existir: o que cada um pagou continua com quem pagou, e quem entrou fica sabendo que ela não foi feita. */
  function naoEraOPar(antes: Estado, novo: Estado, quem: Quem, saiu: boolean) {
    const { presente, dividido } = antes.casal;
    if (antes.pessoas[quem].assinatura) novo.pessoas.A.assinatura = antes.pessoas[quem].assinatura;
    if (presente?.de === quem) novo.casal.presente = { ...presente, de: 'A' };
    if (dividido?.pagou[quem]) novo.casal.dividido = { ...dividido, pagou: { A: dividido.pagou[quem] }, noConvite: true };
    if (saiu) novo.casal.recusado = { quem: 'A', em: relogio() };
  }
  /** Respostas voltam a existir só no aparelho de cada um até haver outro vínculo. */
  const soDaPessoa = (p: Pessoa): Pessoa => ({ ...A.novaPessoa(), apelido: p.apelido, minuto: p.minuto, semanaExtra: p.semanaExtra, gratisAntes: p.gratisAntes, uniaoRespondida: p.uniaoRespondida, uso: p.uso, creditos: p.creditos, iaVersao: p.iaVersao, permissoes: { ...A.novaPessoa().permissoes, ia: p.permissoes.ia, percurso: p.permissoes.percurso } });

  const contaDe = (d: Doc, codigo: string, quem: Quem) => (d.contas[quem] ? cofre.abrir<string>('ligacao', d.contas[quem], codigo) : null);
  const apagarConvite = async (c: Consulta, e: Estado) => {
    if (e.casal.convite) await c.query('delete from convites where codigo = $1', [cofre.marca(e.casal.convite.codigo)]);
  };

  // ---------- Respostas ----------

  /** Só entra depois de os dois permitirem os níveis. Antes disso, o servidor recusa mesmo que o app mande. */
  const receberMinhas = (conta: Conta, bruto: Minhas) =>
    mexer(conta, ({ e, q, agora }) => {
      if (!e.casal.ativo) return;
      const m = conferirMinhas(bruto);
      const p = e.pessoas[q];
      const antes = p.grupos;
      p.grupos = m.grupos;
      p.checagens = m.checagens;
      p.checagemPendente = m.checagemPendente;
      p.permissoes.intimidade = m.intimidade;
      p.desejos = m.sonhos;
      p.datas = m.datas;
      p.escolhidos = m.escolhidos;
      p.escolhidosNoPlano = m.escolhidosNoPlano;
      for (const g of GRUPOS) if (m.grupos[g.id]?.versao !== antes[g.id]?.versao) recalcular(e, g.id, agora);
    });

  /** Descarta sem dizer: a resposta ao aparelho é a mesma com ou sem o aceite do par. */
  const receberUso = (conta: Conta, p: Pedido) =>
    mexer(conta, async ({ c, d, q, agora }) => {
      if (d.feitos.includes(p.op)) return;
      d.feitos.push(p.op);
      await comPercurso(c, d, (e) => receberPercurso(e, q, p.args ?? {}, agora));
    });

  const receberAceite = async (conta: Conta, a: Record<string, unknown>) => {
    if (typeof a.texto !== 'string' || !/^[a-z_]{2,40}$/.test(a.texto) || typeof a.aceito !== 'boolean' || typeof a.versao !== 'string' || a.versao.length > 20) throw new PedidoInvalido('aceite');
    const valor = a.aceito;
    // A permissão do percurso também fica ao lado das respostas, porque as telas do casal dependem das duas. O par nunca a recebe.
    if (a.texto === 'percurso') {
      await mexer(conta, ({ c, d, q }) =>
        comPercurso(c, d, (e) => {
          e.pessoas[q].permissoes.percurso = valor;
          if (valor) return;
          e.percurso[q] = { codigo: '', eventos: [], toques: [] };
          if (e.casal.ativo) apagarTelasDoCasal(e.percurso[outra(q)]);
        }),
      );
    }
    return gravarAceite(banco, conta.prova, { texto: a.texto, aceito: a.aceito, versao: a.versao, em: relogio() });
  };

  // ---------- IA ----------

  const falasPorDia = config.conversas.falasMaximo * 4;
  /** Freio de custo por conta, bem acima do uso normal. Não aparece como limite de plano. */
  function gastarFala(d: Doc, q: Quem, agora: number): boolean {
    const dia = diaDe(agora);
    const x = d.falasHoje?.[q]?.dia === dia ? d.falasHoje[q]! : { dia, n: 0 };
    if (x.n >= falasPorDia) return false;
    d.falasHoje = { ...d.falasHoje, [q]: { dia, n: x.n + 1 } };
    return true;
  }
  const somarCusto = async (tipo: string, r: RespostaIA) => {
    const agora = relogio();
    for (const [k, n] of Object.entries(r.gasto)) if (n) await somar(banco, agora, `ia:${tipo}:${k}`, n);
    if (r.pronta) await somar(banco, agora, `ia:${tipo}:pergunta_pronta`);
  };

  /** Nem o texto nem o motivo do fim são guardados: a conversa mora no aparelho e volta inteira a cada fala. */
  async function falar(conta: Conta, pedido: PedidoIA, id?: string) {
    if (!ia) throw new Recusado(503, 'sem_ia');
    const vez = await mexer(conta, ({ d, e, q, agora }) => {
      const [meu, dele] = [e.pessoas[q].apelido, e.pessoas[outra(q)].apelido];
      const falas = pedido.falas.map((f) => ({ ...f, texto: trocarNomes(f.texto, [[dele, 'meu par'], [meu, 'eu']]) }));
      if (!e.pessoas[q].permissoes.ia) throw new Recusado(403, 'sem_permissao');
      if (pedido.tipo === 'separada') {
        const c = conversaAberta(e, q, 'separada', agora);
        if (!c || c.id !== id) throw new Recusado(409, 'sem_conversa');
        if (c.falas >= config.conversas.falasMaximo) return { restam: -1, falas };
        if (!gastarFala(d, q, agora)) throw new Recusado(429, 'muitas_falas');
        c.falas++;
        return { restam: config.conversas.falasMaximo - c.falas, falas };
      }
      if (!gastarFala(d, q, agora)) throw new Recusado(429, 'muitas_falas');
      return { restam: config.conversas.falasMaximo, falas };
    });
    const r = await conversar(ia, { ...pedido, falas: vez.falas }, vez.restam);
    await somarCusto(pedido.tipo, r);
    if (r.risco !== 'nenhum' && pedido.tipo === 'separada') await mexer(conta, ({ e, q, agora }) => rodar(e, q, 'encerrarConversa', { id, por: 'app' }, agora));
    return { fala: r.fala, proximo: r.proximo || vez.restam <= 0, cena: r.cena, motivo: r.motivo, risco: r.risco, fora: r.fora, restam: Math.max(0, vez.restam) };
  }

  /** Escreve a pergunta do próximo passo. Se a IA falhar, o roteiro pronto já está na tela. */
  async function perguntarNoTrio(conta: Conta) {
    if (!ia) return;
    const t = await mexer(conta, ({ d, e, q, agora }) => {
      const x = A.trioAtual(e, agora);
      if (!x?.aceito || !x.conversa || x.fim || x.pergunta?.passo === x.passo || x.pausaAte) return null;
      const c = e.casal.conversas?.find((y) => y.id === x.conversa);
      if (c) c.falas = x.passo + 1;
      if (!gastarFala(d, q, agora)) return null;
      const nomes: [string, string][] = [[e.pessoas.A.apelido, '{1}'], [e.pessoas.B.apelido, '{2}']];
      return { trio: { ...x, falas: x.falas.map((f) => ({ ...f, texto: trocarNomes(f.texto, nomes) })) }, passo: A.passoDoTrio(e, x), conversa: x.conversa };
    });
    if (!t) return;
    const r = await abreTrio(ia, t.trio, t.passo.tipo, t.passo.vez);
    await somarCusto('a_tres', r);
    // Fora do assunto da relação, quem conduz é o roteiro pronto, que volta ao tema.
    if ((r.pronta || r.fora) && r.risco === 'nenhum') return;
    await mexer(conta, ({ e, q, agora }) => {
      const x = e.casal.trio;
      if (!x || x.conversa !== t.conversa || x.passo !== t.trio.passo) return;
      if (r.risco !== 'nenhum') return A.pararTrio(e, q, agora);
      x.pergunta = { passo: x.passo, texto: r.fala.replaceAll('{1}', e.pessoas.A.apelido).replaceAll('{2}', e.pessoas.B.apelido) };
    });
  }

  /** Só a fala da IA, o motivo e o dia. Sem conta, sem hora e sem apelidos: não dá para voltar à pessoa. */
  async function denunciar(conta: Conta, fala: string, motivo: string) {
    await banco.transacao(async (c) => {
      const l = await ligacaoDe(c, conta);
      const { e } = await lerDoc(c, l.casal);
      const limpa = trocarNomes(fala, [[e.pessoas.A.apelido, '[nome]'], [e.pessoas.B.apelido, '[nome]']]);
      await c.query('insert into denuncias (dia, motivo, fala) values ($1, $2, $3)', [diaDe(relogio()), motivo, limpa]);
      await somar(c, relogio(), `ia:denuncia:${motivo}`);
    });
  }

  // ---------- Compras ----------

  /** Chamado só depois de a loja confirmar a compra. O app não chega até aqui sozinho. */
  const creditar = (conta: Conta, quantidade: number, compra: string) =>
    mexer(conta, async ({ c, e, q, agora }) => {
      const ok = comprarCreditos(e.pessoas[q], quantidade, compra, agora);
      await somar(c, agora, ok ? `credito:pacote_${quantidade}` : 'credito:compra_barrada');
      return ok;
    });
  const comprasBarradas = () => somar(banco, relogio(), 'credito:compra_barrada');

  // ---------- Direitos da pessoa ----------

  /** Só o que a pessoa forneceu e os níveis do casal. O texto é igual para todos e não diz se há registro do par. */
  const baixar = (conta: Conta) =>
    banco.transacao(async (c) => {
      const l = await ligacaoDe(c, conta);
      const d = await lerDoc(c, l.casal);
      const { e } = d;
      const v = visaoPara(e, l.quem, relogio());
      const { rows: aceites } = await c.query('select texto, aceito, versao, em from aceites where prova = $1 order by em', [conta.prova]);
      const { rows: acessos } = await c.query('select em, ip, porta from acessos where conta = $1 order by em', [conta.id]);
      const p = e.pessoas[l.quem];
      const uso = d.usos?.[l.quem];
      const { rows: usos } = uso ? await c.query<{ dados: Percurso }>('select dados from percursos where codigo = $1', [uso]) : { rows: [] };
      const percurso: Percurso = usos[0]?.dados ?? { codigo: '', eventos: [], toques: [] };
      apagarTelasDoCasal(percurso);
      return {
        aviso: 'Enviamos os dados que você forneceu e os níveis do casal. Não informamos se existe registro feito por outra pessoa nem o que ele contém. Esta resposta é igual para todos.',
        apelido: p.apelido,
        respostas: p.grupos,
        sonhosDoCasal: p.desejos,
        datasDoCasal: p.datas ?? [],
        niveis: v.casal.niveis,
        pedidos: v.casal.pedidos.filter((x) => x.de === l.quem),
        frases: v.casal.frases.filter((x) => x.de === l.quem),
        juntos: v.casal.juntos.flatMap((x) => (x.partes[l.quem] ? [{ tipo: x.tipo, pergunta: textoDo(x), ...x.partes[l.quem] }] : [])),
        conversas: p.uso ?? [],
        creditos: p.creditos ?? null,
        assinatura: p.assinatura ?? null,
        // Só as datas: dizer com quem seria informar sobre outra pessoa.
        diasGratis: (d.gratis?.[l.quem] ?? []).map((x) => ({ desde: x.em })),
        toques: percurso.toques,
        etapas: percurso.eventos,
        telasDoCasal: COPIA_TELAS_DO_CASAL,
        aceites,
        acessos,
      };
    });

  // ---------- Cópia completa por e-mail ----------

  type LinhaCopia = { conta: string; em: number; contato: string; codigo: string | null; erros: number; confirmada: number | null; arquivo: string | null; tentar: number | null; situacao: 'codigo' | 'confirmada' | 'enviando' | 'enviada' | 'falhou' };
  const K = config.copia;
  const copiaDe = async (conta: Conta) => (await banco.query<LinhaCopia>('select * from copias where conta = $1', [conta.id])).rows[0];

  /** Manda o código que confirma o e-mail. Um pedido por conta: pedir de novo troca o anterior. `null` cancela e apaga. */
  async function pedirCopia(conta: Conta, contato: string | null) {
    if (contato === null) return void (await banco.query('delete from copias where conta = $1', [conta.id]));
    if (!correio) throw new Recusado(503, 'sem_envio');
    const agora = relogio();
    // O freio conta por conta e por endereço, para ninguém encher a caixa de outra pessoa.
    for (const quem of [conta.prova, cofre.marca(`copia:${contato.toLowerCase()}`)]) {
      const { rows } = await banco.query<{ n: number }>('select count(*)::int as n from copias_codigos where quem = $1 and em > $2', [quem, agora - DIA]);
      if (rows[0].n >= K.pedidosPorDia) throw new Recusado(429, 'devagar');
    }
    const codigo = codigoDeSeis();
    await banco.transacao(async (c) => {
      for (const quem of [conta.prova, cofre.marca(`copia:${contato.toLowerCase()}`)]) await c.query('insert into copias_codigos (quem, em) values ($1, $2)', [quem, agora]);
      await c.query('delete from copias where conta = $1', [conta.id]);
      await c.query('insert into copias (conta, em, contato, codigo) values ($1, $2, $3, $4)', [conta.id, agora, cofre.fechar('ligacao', { contato }, conta.id), cofre.marca(`${conta.id}:${codigo}`)]);
    });
    try {
      await correio({ para: contato, assunto: E.assuntoCodigo, texto: E.textoCodigo(codigo, K.codigoMinutos) });
    } catch {
      await banco.query('delete from copias where conta = $1', [conta.id]);
      throw new Recusado(503, 'sem_envio');
    }
    await somar(banco, agora, 'copia:pedida');
  }

  /** A hora de prazo conta daqui. Cada erro é guardado antes da resposta, e o código sai depois do último. */
  async function confirmarCopia(conta: Conta, codigo: string) {
    const agora = relogio();
    const { rows } = await banco.query<LinhaCopia>("update copias set erros = erros + 1 where conta = $1 and situacao = 'codigo' and codigo is not null and erros < $2 and em > $3 returning *", [conta.id, K.tentativas, agora - K.codigoMinutos * 60_000]);
    if (!rows[0]) throw new Recusado(410, 'codigo_venceu');
    if (rows[0].codigo !== cofre.marca(`${conta.id}:${codigo}`)) throw new Recusado(400, 'codigo_errado');
    await banco.query("update copias set situacao = 'confirmada', codigo = null, confirmada = $2 where conta = $1", [conta.id, agora]);
    return { ate: agora + K.minutos * 60_000 };
  }

  /** O arquivo chega fechado com a senha que só o aparelho sabe. Um arquivo aberto é recusado. */
  async function receberCopia(conta: Conta, arquivo: string) {
    const b = Buffer.from(arquivo, 'base64');
    if (b.subarray(0, 5).toString('latin1') !== '%PDF-' || !b.includes('/Encrypt ')) throw new Recusado(400, 'formato');
    const agora = relogio();
    const x = await copiaDe(conta);
    if (!x?.confirmada || x.situacao === 'enviada') throw new Recusado(409, 'sem_pedido');
    // Tentar de novo, depois de uma falha, começa outra hora com o mesmo e-mail já confirmado.
    await banco.query("update copias set arquivo = $2, tentar = $3, situacao = 'enviando', confirmada = $4 where conta = $1", [conta.id, cofre.fechar('ligacao', { arquivo }, conta.id), agora, x.situacao === 'falhou' ? agora : x.confirmada]);
    await enviarCopias();
  }

  /** Roda a cada minuto. Tenta dentro da hora prometida; depois dela, o arquivo sai do servidor e o app avisa. */
  async function enviarCopias() {
    if (!correio) return;
    const agora = relogio();
    const { rows } = await banco.query<{ conta: string; tentar: number }>("select conta, tentar from copias where situacao = 'enviando' and tentar <= $1 order by tentar limit 50", [agora]);
    for (const { conta, tentar } of rows) {
      // Só um servidor fica com cada envio: quem muda a hora primeiro é quem manda.
      const { rows: minha } = await banco.query<LinhaCopia>("update copias set tentar = $3 where conta = $1 and tentar = $2 and situacao = 'enviando' returning *", [conta, tentar, agora + K.repetirMinutos * 60_000]);
      const x = minha[0];
      if (!x?.arquivo) continue;
      const { contato } = cofre.abrir<{ contato: string }>('ligacao', x.contato, conta);
      const { arquivo } = cofre.abrir<{ arquivo: string }>('ligacao', x.arquivo, conta);
      const foi = await correio({ para: contato, assunto: E.assunto, texto: E.texto, anexo: { nome: E.arquivo, base64: arquivo } }).then(() => true, () => false);
      if (foi) await fecharCopia(x, 'enviada');
      else if (relogio() + K.repetirMinutos * 60_000 > x.confirmada! + K.minutos * 60_000) {
        await banco.query("update copias set situacao = 'falhou', arquivo = null, tentar = null where conta = $1", [conta]);
        await somar(banco, agora, 'copia:falhou');
      }
    }
  }
  /** O e-mail e o arquivo saem na hora. Ficam só as datas do pedido e do envio, para provar que foi atendido. */
  async function fecharCopia(x: LinhaCopia, situacao: 'enviada' | 'vencida') {
    await banco.transacao(async (c) => {
      const { rows } = await c.query<Conta>('select id, prova from contas where id = $1', [x.conta]);
      if (situacao === 'enviada') await c.query("update copias set situacao = 'enviada', contato = '', codigo = null, arquivo = null, tentar = null where conta = $1", [x.conta]);
      else await c.query('delete from copias where conta = $1', [x.conta]);
      if (rows[0]) await c.query('insert into copias_feitas (prova, pedida, enviada) values ($1, $2, $3)', [rows[0].prova, x.confirmada ?? x.em, situacao === 'enviada' ? relogio() : null]);
    });
    if (situacao === 'enviada') await somar(banco, relogio(), 'copia:enviada');
  }
  /** Um dia depois, só as datas ainda contam o que houve. */
  async function verCopia(conta: Conta): Promise<{ situacao: LinhaCopia['situacao'] | null }> {
    const x = await copiaDe(conta);
    if (x) return { situacao: x.situacao };
    const { rows } = await banco.query<{ enviada: number | null }>('select enviada from copias_feitas where prova = $1 order by pedida desc limit 1', [conta.prova]);
    return { situacao: rows[0] ? (rows[0].enviada ? 'enviada' : 'falhou') : null };
  }

  // ---------- Rotina ----------

  /** Roda todo dia. O que venceu sai mesmo que ninguém abra o app. */
  async function limpar() {
    const agora = relogio();
    const r = config.retencao;
    await banco.query('delete from acessos where em < $1', [agora - r.acessoDias * DIA]);
    await banco.query('delete from aceites where em < $1', [agora - r.aceiteAnos * 365.25 * DIA]);
    await banco.query('delete from denuncias where dia < $1', [diaDe(agora - r.denunciaDias * DIA)]);
    // Nada de um pedido, nem o e-mail, passa de um dia no servidor.
    const { rows: velhas } = await banco.query<LinhaCopia>('select * from copias where coalesce(confirmada, em) < $1', [agora - config.copia.apagaHoras * 3_600_000]);
    for (const x of velhas) {
      if (x.confirmada && x.situacao !== 'enviada') await fecharCopia(x, 'vencida');
      else await banco.query('delete from copias where conta = $1', [x.conta]);
    }
    await banco.query('delete from copias_codigos where em < $1', [agora - DIA]);
    await banco.query('delete from copias_feitas where pedida < $1', [agora - config.copia.guardaAnos * 365.25 * DIA]);
    await banco.query('delete from convites where ate < $1', [agora]);
    await banco.query('delete from quedas where ate < $1', [agora - DIA]);
    const { rows: paradas } = await banco.query<Conta>('select id, prova from contas where uso < $1', [agora - (r.semUsoDias + r.semRespostaDias) * DIA]);
    for (const p of paradas) if (!(await adiarParada(p, agora))) await desfazer(p, true);
    const { rows: marcas } = await banco.query<{ marca: string }>('select marca from marcas_apagadas');
    const apagadas = new Set(marcas.map((x) => x.marca));
    const { rows } = await banco.query<{ codigo: string }>('select codigo from casais');
    for (const { codigo } of rows) {
      await banco.transacao(async (c) => {
        const { rows: ainda } = await c.query('select 1 from casais where codigo = $1', [codigo]);
        if (!ainda.length) return;
        const d = await lerDoc(c, codigo);
        A.limparVencidos(d.e, agora);
        for (const q of ['A', 'B'] as Quem[]) if (apagadas.size && d.gratis?.[q]) d.gratis[q] = d.gratis[q]!.filter((x) => !apagadas.has(x.casal));
        if (d.usos) await comPercurso(c, d, (e) => limparPercurso(e, agora));
        await gravarDoc(c, codigo, d);
      });
    }
    // A anotação espera um dia: alcança também quem trocou de vínculo no meio desta limpeza.
    await banco.query('delete from marcas_apagadas where em < $1', [agora - DIA]);
    await fecharMes(agora, rows.map((x) => x.codigo));
    await pulsar();
  }

  /** Com um plano pago, a conta não conta como parada. Quando ele acaba, ainda há o tempo do aviso antes de apagar. */
  const adiarParada = (conta: Conta, agora: number) => banco.transacao(async (c) => {
    const pago = temPlanoPago((await lerDoc(c, (await ligacaoDe(c, conta)).casal)).e, agora);
    if (pago) await c.query('update contas set uso = $2 where id = $1', [conta.id, agora - config.retencao.semUsoDias * DIA]);
    return pago;
  });

  /** Uma vez por mês, em totais: quantas pessoas compraram e usaram cada quantidade de créditos, por plano. */
  async function fecharMes(agora: number, codigos: string[]) {
    const mes = diaDe(agora).slice(0, 7);
    const { rows } = await banco.query<{ valor: string }>("select valor from servidor where nome = 'mes'");
    if (rows[0]?.valor === mes) return;
    await banco.query("insert into servidor (nome, valor) values ('mes', $1) on conflict (nome) do update set valor = excluded.valor", [mes]);
    if (!rows[0]) return;
    const faixa = (n: number) => (n === 0 ? '0' : n === 1 ? '1' : n < 10 ? '2a9' : '10');
    const soma = new Map<string, number>();
    const mais = (k: string) => soma.set(k, (soma.get(k) ?? 0) + 1);
    for (const codigo of codigos) {
      const { rows: x } = await banco.query<{ dados: string }>('select dados from casais where codigo = $1', [codigo]);
      if (!x[0]) continue;
      const { e } = cofre.abrir<Doc>('respostas', x[0].dados, codigo);
      const plano = planoDoCasal(e, agora);
      mais(`mes:casais:${plano?.plano ?? 'sem_plano'}`);
      for (const q of ['A', 'B'] as Quem[]) {
        if (!e.percurso[q].codigo) continue;
        const p = e.pessoas[q];
        mais(`mes:creditos_comprados:${faixa(compradosNoMes(p, agora))}`);
        mais(`mes:creditos_usados:${faixa((p.creditos?.usos ?? []).filter((u) => agora - u.em < 30 * DIA).length)}`);
        if (p.assinatura?.resposta) mais(`mes:anual:${p.assinatura.resposta}`);
      }
    }
    for (const [k, n] of soma) await somar(banco, agora, k, n);
  }

  /** Um sinal de vida a cada poucos segundos. Um buraco entre dois sinais é uma queda nossa. */
  async function pulsar() {
    const agora = relogio();
    const { rows } = await banco.query<{ valor: string }>("select valor from servidor where nome = 'pulso'");
    const antes = Number(rows[0]?.valor ?? agora);
    if (agora - antes > 30_000) await banco.query('insert into quedas (de, ate) values ($1, $2)', [antes, agora]);
    await banco.query("insert into servidor (nome, valor) values ('pulso', $1) on conflict (nome) do update set valor = excluded.valor", [String(agora)]);
  }

  /** Página do convite: não diz de quem é e só soma que foi aberta. */
  async function conviteVale(codigo: string): Promise<boolean> {
    const { rows } = await banco.query('select 1 from convites where codigo = $1 and ate > $2', [cofre.marca(codigo.toUpperCase()), relogio()]);
    return rows.length > 0;
  }

  return {
    preparar: async () => void (await banco.transacao(async (c) => { for (const t of TABELAS.split(';\n')) if (t.trim()) await c.query(t); })),
    entrar, reconhecer, renovar, pedirCopia, confirmarCopia, receberCopia, enviarCopias, verCopia, registrarAcesso, ver, fazer, falar, denunciar, creditar, comprasBarradas, baixar, limpar, pulsar, conviteVale,
    apagar: (conta: Conta) => desfazer(conta, true),
    somar: (nome: string) => somar(banco, relogio(), nome),
  };
}
export type Servico = ReturnType<typeof criarServico>;

/** O aparelho pode ser velho ou ter sido mexido: só passa o que tem o formato e o tamanho certos. */
export function conferirMinhas(m: Minhas): Minhas {
  const nao = (): never => { throw new PedidoInvalido('minhas'); };
  const num = (x: unknown, max = 1e15) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max ? x : nao());
  const cena = (x: unknown) => ([0, 1, 2, 3].includes(x as number) ? (x as 0 | 1 | 2 | 3) : nao());
  if (!m || typeof m !== 'object' || typeof m.grupos !== 'object') nao();
  const grupos: Record<number, GrupoPessoa> = {};
  for (const g of GRUPOS) {
    const x = m.grupos[g.id];
    if (!x) continue;
    if (!Array.isArray(x.rodadas) || x.rodadas.length > 200) nao();
    const ids = new Set(g.perguntas.filter((p) => !p.seguranca).map((p) => p.id));
    grupos[g.id] = {
      versao: num(x.versao, 1e6),
      rodadas: x.rodadas.map((r) => ({
        inicio: num(r.inicio),
        fim: num(r.fim),
        pulada: r.pulada ? true : undefined,
        ritmo: r.ritmo === undefined ? undefined : num(r.ritmo, 2),
        ritmoNovas: r.ritmoNovas === undefined ? undefined : num(r.ritmoNovas, 2),
        revisadoEm: r.revisadoEm === undefined ? undefined : num(r.revisadoEm),
        marcadas: r.marcadas === undefined ? undefined : Array.isArray(r.marcadas) ? [...ids].filter((id) => r.marcadas!.includes(id)) : nao(),
        lado: r.lado === undefined ? undefined : (['perto', 'longe'] as const).find((l) => l === r.lado) ?? nao(),
        revistas: Object.fromEntries(Object.entries(r.revistas ?? {}).filter(([id]) => ids.has(+id)).map(([id, c]) => [id, cena(c)])),
        respostas: Object.fromEntries(
          Object.entries(r.respostas ?? {}).filter(([id]) => ids.has(+id)).map(([id, a]) => [id, { cena: a.cena === null ? null : cena(a.cena), tipo: (['cena', 'nao_sei', 'prefiro_nao'] as const).find((t) => t === a.tipo) ?? nao(), versao: num(a.versao, 1e6) }]),
        ),
      })),
    };
  }
  if (!Array.isArray(m.checagens) || !Array.isArray(m.sonhos) || m.sonhos.length > 300) nao();
  if (m.datas !== undefined && (!Array.isArray(m.datas) || m.datas.length > config.datas.maximo)) nao();
  // Mais do que isto nem o casal inteiro escolhe.
  const escolha = (x: Minhas['escolhidos'], entre: number[]) => (x === undefined ? undefined : Array.isArray(x.temas) ? { temas: entre.filter((g) => x.temas.includes(g)).slice(0, config.gratis.temas), em: num(x.em) } : nao());
  return {
    grupos,
    datas: m.datas?.map((d) => ({ id: String(d.id).slice(0, 40), nome: String(d.nome).slice(0, config.datas.letras), dia: diaQueExiste(d.dia) ? d.dia : nao(), todoAno: d.todoAno === true, em: num(d.em), doCasal: true })),
    checagens: m.checagens.slice(-50).map((c) => ({ em: num(c.em), risco: c.risco === true })),
    checagemPendente: m.checagemPendente === true,
    intimidade: m.intimidade === true,
    escolhidos: escolha(m.escolhidos, config.gratis.livres),
    escolhidosNoPlano: escolha(m.escolhidosNoPlano, GRUPOS.map((g) => g.id).filter((g) => !config.gratis.livres.includes(g))),
    sonhos: m.sonhos.map((d) => ({
      id: String(d.id).slice(0, 40),
      texto: String(d.texto).slice(0, 600),
      em: num(d.em),
      situacao: (['aberto', 'caminho', 'realizado', 'mudou', 'passou'] as const).find((s) => s === d.situacao) ?? nao(),
      doCasal: true,
    })),
  };
}

/** Apelidos e contatos não vão para a IA. */
export function trocarNomes(texto: string, nomes: [string, string][]): string {
  let t = texto.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[contato]').replace(/(\+?55\s?)?\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/g, '[contato]');
  for (const [nome, por] of nomes) {
    if (nome.trim().length < 2) continue;
    t = t.replace(new RegExp(`(?<![\\p{L}{])${nome.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}}])`, 'giu'), por);
  }
  return t;
}
