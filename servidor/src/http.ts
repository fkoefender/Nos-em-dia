import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { PedidoInvalido } from '../../src/core/comandos';
import { config } from '../../src/core/config';
import { lerPedidoIA } from './ia';
import { DENUNCIA } from '../../src/content/textos';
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

async function corpo(req: IncomingMessage, maximo = MAXIMO): Promise<any> {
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
  if (!n) return {};
  try {
    return JSON.parse(Buffer.concat(partes).toString('utf8'));
  } catch {
    throw new Recusado(400, 'formato');
  }
}

/** `proxies`: quantos intermediários de confiança existem na frente. O endereço vem do que o último deles viu. */
export function criarHttp(s: Servico, { lojas, origem = '', proxies = 0, contato = '' }: { lojas: Lojas; origem?: string; proxies?: number; contato?: string }) {
  const geral = freio(120);
  const contasNovas = freio(20, 3_600_000);
  const convites = freio(20, 3_600_000);
  const conversas = freio(20);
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
      case 'POST /v1/ia': {
        conversas(conta.id);
        const b = await corpo(req);
        const p = lerPedidoIA(b);
        if (!p) throw new Recusado(400, 'formato');
        return responder(res, 200, await s.falar(conta, p, typeof b.conversa === 'string' ? b.conversa : undefined));
      }
      case 'POST /v1/denunciar': {
        conversas(conta.id);
        const { fala, motivo } = await corpo(req);
        if (typeof fala !== 'string' || !fala.trim() || fala.length > 600 || !Object.hasOwn(DENUNCIA.motivos, motivo)) throw new Recusado(400, 'formato');
        await s.denunciar(conta, fala.trim(), motivo);
        return responder(res, 200, { recebida: true });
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
      case 'POST /v1/apagar':
        await s.apagar(conta);
        return responder(res, 200, { apagada: true });
      default:
        throw new Recusado(404, 'nao_existe');
    }
  }

  const mostrar = (res: ServerResponse, estado: number, html: string, escondida = false) =>
    void res
      .writeHead(estado, {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'referrer-policy': 'no-referrer',
        ...(escondida ? { 'x-robots-tag': 'noindex' } : {}),
        'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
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
