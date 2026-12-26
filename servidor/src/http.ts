import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { PedidoInvalido } from '../../src/core/comandos';
import { config } from '../../src/core/config';
import { type Entrada, paginaDeEntrar, paginaDoPedido, paginaDosPedidos } from './leitura';
import { GRUPOS } from '../../src/content/grupos';
import { paginaDeApagar, paginaDoConvite, type Lojas } from './pagina';
import { Recusado, type Pedido, type Servico } from './servico';

const MAXIMO = 512 * 1024;
/** O arquivo da cópia completa, já fechado com senha. */
const MAXIMO_COPIA = 12 * 1024 * 1024;

/** Conta batidas por minuto na memória. Protege o servidor e o código do convite de quem tenta adivinhar. */
function freio(limite: number, janela = 60_000) {
  const vistos = new Map<string, { ate: number; n: number }>();
  return (quem: string) => {
    const agora = Date.now();
    if (vistos.size > 50_000) for (const [k, v] of vistos) if (v.ate < agora) vistos.delete(k);
    const x = vistos.get(quem);
    if (!x || x.ate < agora) return void vistos.set(quem, { ate: agora + janela, n: 1 });
    if (++x.n > limite) throw new Recusado(429, 'devagar');
  };
}

async function textoDoCorpo(req: IncomingMessage, maximo: number): Promise<string> {
  // Quem já avisa que passa do limite recebe a resposta, em vez de uma conexão cortada no meio.
  if (Number(req.headers['content-length']) > maximo) {
    req.resume();
    throw new Recusado(413, 'grande');
  }
  const partes: Buffer[] = [];
  let n = 0;
  for await (const p of req) {
    n += (p as Buffer).length;
    if (n > maximo) throw new Recusado(413, 'grande');
    partes.push(p as Buffer);
  }
  return Buffer.concat(partes).toString('utf8');
}
async function corpo(req: IncomingMessage, maximo = MAXIMO): Promise<any> {
  const t = await textoDoCorpo(req, maximo);
  if (!t) return {};
  try {
    return JSON.parse(t);
  } catch {
    throw new Recusado(400, 'formato');
  }
}

/** `proxies`: quantos intermediários de confiança existem na frente. O endereço vem do que o último deles viu. */
export function criarHttp(s: Servico, { lojas, origem = '', proxies = 0, contato = '', entrada }: { entrada?: Entrada; lojas: Lojas; origem?: string; proxies?: number; contato?: string }) {
  const geral = freio(120);
  const contasNovas = freio(20, 3_600_000);
  const convites = freio(20, 3_600_000);
  const senhas = freio(5, 15 * 60_000);
  const ipDe = (req: IncomingMessage) => {
    const cadeia = String(req.headers['x-forwarded-for'] ?? '').split(',').map((x) => x.trim()).filter(Boolean);
    return (proxies && cadeia[cadeia.length - proxies]) || req.socket.remoteAddress || '';
  };

  async function atender(req: IncomingMessage, res: ServerResponse) {
    const url = new URL(req.url ?? '/', 'http://servidor');
    const rota = `${req.method} ${url.pathname}`;
    const ip = ipDe(req);
    if (rota === 'GET /saude') return responder(res, 200, { ok: true });
    geral(ip);

    const convite = /^\/c\/([A-Za-z]{4,10})(\/baixar)?$/.exec(url.pathname);
    if (req.method === 'GET' && convite) {
      const [, codigo, baixar] = convite;
      convites(`pagina ${ip}`);
      const vale = await s.conviteVale(codigo);
      if (baixar) {
        await s.somar('convite:baixar');
        const android = /android/i.test(String(req.headers['user-agent']));
        // A loja do Android devolve este texto ao app depois de instalar. No iPhone, a pessoa cola o convite.
        const destino = android ? `${lojas.android}&referrer=${encodeURIComponent(`convite=${codigo.toUpperCase()}`)}` : lojas.iphone;
        res.writeHead(302, { location: destino, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }).end();
        return;
      }
      if (vale) await s.somar('convite:pagina');
      return mostrar(res, vale ? 200 : 404, paginaDoConvite(codigo.toUpperCase(), vale), true);
    }

    if (/^\/ler(\/|$)/.test(url.pathname)) return ler(req, res, url.pathname, ip);
    if (rota === 'GET /apagar') return mostrar(res, 200, paginaDeApagar(contato));
    if (rota === 'GET /v1/config') return responder(res, 200, { ajustes: ajustes() });
    if (rota === 'POST /v1/entrar') {
      contasNovas(ip);
      return responder(res, 201, await s.entrar());
    }
    // Só um número a mais no total do dia, sem conta: em que tela o app quebrou e o nome do erro.
    if (rota === 'POST /v1/falha') {
      convites(`falha ${ip}`);
      const { tela, tipo, versao } = await corpo(req);
      if (![tela, tipo].every((x) => typeof x === 'string' && /^[A-Za-z]{2,30}$/.test(x)) || typeof versao !== 'string' || !/^[\d.]{1,12}$/.test(versao)) throw new Recusado(400, 'formato');
      await s.somar(`falha:${versao}:${tela}:${tipo}`);
      return responder(res, 200, { recebida: true });
    }
    if (!url.pathname.startsWith('/v1/')) throw new Recusado(404, 'nao_existe');

    const chave = /^Bearer ([\w-]{20,100})$/.exec(req.headers.authorization ?? '')?.[1];
    if (!chave) throw new Recusado(401, 'sem_conta');
    const conta = await s.reconhecer(chave);
    geral(conta.id);
    switch (rota) {
      case 'POST /v1/abrir':
        // Uma linha por abertura do app: data, hora e endereço, como manda o Marco Civil.
        await s.registrarAcesso(conta, ip, req.socket.remotePort);
        return responder(res, 200, { visao: await s.ver(conta) });
      case 'GET /v1/ver':
        return responder(res, 200, { visao: await s.ver(conta) });
      case 'POST /v1/fazer': {
        const { pedidos } = await corpo(req);
        if (!Array.isArray(pedidos) || pedidos.length > 100 || !pedidos.every((p: Pedido) => p && typeof p.op === 'string' && /^[\w-]{6,40}$/.test(p.op) && typeof p.nome === 'string' && (p.args === undefined || (typeof p.args === 'object' && p.args)))) throw new Recusado(400, 'formato');
        if (pedidos.some((p: Pedido) => p.nome === 'conectar' || p.nome === 'pagoNoConvite')) convites(conta.id);
        return responder(res, 200, await s.fazer(conta, pedidos));
      }
      case 'GET /v1/baixar':
        return responder(res, 200, await s.baixar(conta));
      case 'POST /v1/renovar':
        return responder(res, 200, await s.renovar(conta));
      case 'POST /v1/copia': {
        const { contato } = await corpo(req);
        if (contato !== null && !(typeof contato === 'string' && contato.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contato))) throw new Recusado(400, 'formato');
        await s.pedirCopia(conta, contato);
        return responder(res, 200, { feito: true });
      }
      case 'GET /v1/copia':
        return responder(res, 200, await s.verCopia(conta));
      case 'POST /v1/copia/codigo': {
        const { codigo } = await corpo(req);
        if (typeof codigo !== 'string' || !/^\d{6}$/.test(codigo)) throw new Recusado(400, 'formato');
        return responder(res, 200, await s.confirmarCopia(conta, codigo));
      }
      case 'POST /v1/copia/arquivo': {
        const { arquivo } = await corpo(req, MAXIMO_COPIA);
        if (typeof arquivo !== 'string') throw new Recusado(400, 'formato');
        await s.receberCopia(conta, arquivo);
        return responder(res, 200, { feito: true });
      }
      case 'POST /v1/conferencia': {
        // Sem quem leia, o app não pode prometer uma resposta.
        if (!entrada?.ligada) throw new Recusado(503, 'sem_leitura');
        convites(`conferencia ${conta.id}`);
        const { id, tema, texto, versao, conta: deu, aceite } = await corpo(req);
        const cabe = typeof id === 'string' && /^[\w-]{6,40}$/.test(id) && (tema === 0 || GRUPOS.some((g) => g.id === tema)) && typeof texto === 'string' && texto.trim() && texto.length <= config.conferencia.letras;
        const certo = typeof versao === 'string' && /^[\d.]{1,12}$/.test(versao) && [undefined, 'igual', 'mudou'].includes(deu) && typeof aceite === 'string' && /^[\d.+a-z-]{4,20}$/.test(aceite);
        if (!cabe || !certo) throw new Recusado(400, 'formato');
        return responder(res, 201, await s.pedirConferencia(conta, { id, tema, texto, versao, conta: deu, aceite }));
      }
      case 'GET /v1/conferencia':
        return responder(res, 200, { pedidos: await s.verConferencias(conta) });
      case 'POST /v1/conferencia/apagar': {
        const { id } = await corpo(req);
        if (typeof id !== 'string') throw new Recusado(400, 'formato');
        await s.apagarConferencia(conta, id);
        return responder(res, 200, { feito: true });
      }
      case 'POST /v1/apagar':
        await s.apagar(conta);
        return responder(res, 200, { apagada: true });
      default:
        throw new Recusado(404, 'nao_existe');
    }
  }

  const BISCOITO = '__Host-ler';
  /** A página de quem lê os pedidos. Tudo no servidor, sem script, e nenhum texto de pedido passa pelo endereço da página nem pelo registro de erros. */
  async function ler(req: IncomingMessage, res: ServerResponse, caminho: string, ip: string) {
    if (!entrada?.ligada) throw new Recusado(404, 'nao_existe');
    const ir = (para: string, biscoito?: string) => void res.writeHead(303, { location: para, 'cache-control': 'no-store', ...(biscoito === undefined ? {} : { 'set-cookie': `${BISCOITO}=${biscoito}; Path=/; Secure; HttpOnly; SameSite=Strict${biscoito ? '' : '; Max-Age=0'}` }) }).end();
    const pagina = (estado: number, html: string) => mostrar(res, estado, html, true, true);
    const campos = async () => new URLSearchParams(await textoDoCorpo(req, 32 * 1024));
    const post = req.method === 'POST';
    if (post && caminho === '/ler/entrar') {
      try {
        senhas(ip);
      } catch {
        return pagina(429, paginaDeEntrar('Muitas tentativas. Espere 15 minutos.'));
      }
      const x = await campos();
      const chave = await entrada.entrar(x.get('nome')?.trim().toLowerCase() ?? '', x.get('senha') ?? '');
      return chave ? ir('/ler', chave) : pagina(401, paginaDeEntrar('Nome ou senha errados.'));
    }
    const chave = new RegExp(`(?:^|;\\s*)${BISCOITO}=([\\w-]{20,100})`).exec(req.headers.cookie ?? '')?.[1] ?? '';
    const sessao = entrada.ver(chave);
    if (!sessao) return post || caminho !== '/ler' ? ir('/ler') : pagina(200, paginaDeEntrar());
    const dados = post ? await campos() : undefined;
    // Só vale um formulário que esta sessão desenhou.
    if (dados && dados.get('prova') !== sessao.prova) throw new Recusado(403, 'formato');
    if (post && caminho === '/ler/sair') {
      entrada.sair(chave);
      return ir('/ler', '');
    }
    if (!post && caminho === '/ler') return pagina(200, paginaDosPedidos(await s.pedidosParaLer(), sessao.prova, Date.now()));
    const codigo = /^\/ler\/([0-9a-f]{32})$/.exec(caminho)?.[1];
    if (!codigo) return ir('/ler');
    if (dados) {
      const texto = (dados.get('texto') ?? '').replace(/\r\n/g, '\n').trim();
      if (texto && texto.length <= config.conferencia.letras) await s.responderConferencia(codigo, texto);
      return ir(`/ler/${codigo}`);
    }
    const x = await s.lerPedido(codigo, sessao.quem);
    return x ? pagina(200, paginaDoPedido(x, sessao.prova, Date.now())) : ir('/ler');
  }

  const mostrar = (res: ServerResponse, estado: number, html: string, escondida = false, formulario = false) =>
    void res
      .writeHead(estado, {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'referrer-policy': 'no-referrer',
        ...(escondida ? { 'x-robots-tag': 'noindex' } : {}),
        'content-security-policy': `default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action ${formulario ? "'self'" : "'none'"}; frame-ancestors 'none'`,
      })
      .end(html);
  const cabecalhos = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
  const responder = (res: ServerResponse, estado: number, dados: unknown) => void res.writeHead(estado, cabecalhos).end(JSON.stringify(dados));

  return createServer((req, res) => {
    // Só a demonstração no navegador precisa disto. No app instalado, `origem` fica vazia.
    if (origem) {
      res.setHeader('access-control-allow-origin', origem);
      res.setHeader('access-control-allow-headers', 'authorization, content-type');
      if (req.method === 'OPTIONS') return void res.writeHead(204).end();
    }
    atender(req, res).catch((x) => {
      if (x instanceof Recusado) return responder(res, x.estado, { erro: x.motivo });
      if (x instanceof PedidoInvalido) return responder(res, 400, { erro: 'formato' });
      // Sem corpo, endereço nem conta no registro de erros.
      console.error('erro', x instanceof Error ? (x.stack ?? x.name).split('\n').slice(0, 4).join(' ') : 'desconhecido');
      if (!res.headersSent) responder(res, 500, { erro: 'falha' });
      else res.end();
    });
  });
}

/** O que o app pode mudar sem uma versão nova. Endereço do servidor e modo de prévia ficam com o app. */
function ajustes() {
  const { previa: _p, servidor: _s, ...resto } = config;
  return resto;
}
