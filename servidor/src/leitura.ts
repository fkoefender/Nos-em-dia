import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { CONTESTAR, NOME_APP } from '../../src/content/textos';
import { config } from '../../src/core/config';
import { DIA } from '../../src/core/seguranca';
import { grupo } from '../../src/content/grupos';
import { dataComAno, dataCurta } from '../../src/ui/tempo';
import { diaDe } from './banco';
import { novaChave, resumo } from './cofre';
import { moldura } from './pagina';

/** O que a pessoa que lê recebe: nunca conta, apelido, casal nem outra resposta. */
export type PedidoAberto = { codigo: string; tema: number; em: number; ate: number; respondida: number | null };
export type PedidoLido = PedidoAberto & { texto: string; versao: string; conta?: 'igual' | 'mudou'; resposta?: string };

const derivar = (senha: string, sal: Buffer) => new Promise<Buffer>((sim, nao) => scrypt(senha.normalize('NFKC'), sal, 32, { N: 2 ** 15, maxmem: 2 ** 26 }, (x, chave) => (x ? nao(x) : sim(chave))));

/** Para o comando que cria a entrada: a senha aparece uma vez, e o servidor guarda só o resumo dela. */
export async function novaEntrada(nome: string) {
  const senha = randomBytes(15).toString('base64url');
  const sal = randomBytes(16);
  return { senha, valor: `${nome}:${sal.toString('base64url')}:${(await derivar(senha, sal)).toString('base64url')}` };
}

const PARADA = 30 * 60_000;
const INTEIRA = 8 * 3_600_000;
type Sessao = { quem: string; prova: string; uso: number; desde: number };

/** Quem pode ler os pedidos. Sem a variável `LEITURA`, ninguém entra, e o servidor não aceita pedidos novos. */
export function criarEntrada(leitura: string, relogio: () => number = Date.now) {
  const pessoas = leitura.split(/\s+/).filter(Boolean).map((x) => x.split(':')).filter((x) => x.length === 3);
  const sessoes = new Map<string, Sessao>();
  return {
    ligada: pessoas.length > 0,
    async entrar(nome: string, senha: string): Promise<string | null> {
      const achou = pessoas.find((x) => x[0] === nome);
      // Um nome que não existe leva o mesmo tempo que uma senha errada.
      const [, sal, certo] = achou ?? ['', 'AAAAAAAAAAAAAAAAAAAAAA', ''];
      const feito = await derivar(senha.slice(0, 200), Buffer.from(sal, 'base64url'));
      const guardado = Buffer.from(certo, 'base64url');
      if (guardado.length !== feito.length || !timingSafeEqual(guardado, feito)) return null;
      const chave = novaChave();
      const agora = relogio();
      for (const [k, s] of sessoes) if (agora - s.uso > PARADA) sessoes.delete(k);
      sessoes.set(resumo(chave), { quem: nome, prova: novaChave(), uso: agora, desde: agora });
      return chave;
    },
    /** A sessão fecha com 30 minutos parada ou 8 horas de uso. */
    ver(chave: string): Sessao | null {
      const s = sessoes.get(resumo(chave));
      const agora = relogio();
      if (!s || agora - s.uso > PARADA || agora - s.desde > INTEIRA) {
        sessoes.delete(resumo(chave));
        return null;
      }
      s.uso = agora;
      return s;
    },
    sair: (chave: string) => void sessoes.delete(resumo(chave)),
  };
}
export type Entrada = ReturnType<typeof criarEntrada>;

const TROCAS: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Texto escrito por outra pessoa nunca vira parte da página. */
export const seguro = (t: string) => t.replace(/[&<>"']/g, (x) => TROCAS[x]);

const nome = (tema: number) => (tema ? grupo(tema).nome : CONTESTAR.semUmTema);
const conta = (x: PedidoLido) => (x.conta === 'igual' ? 'O app refez a conta, e ela deu o mesmo.' : x.conta === 'mudou' ? 'O app refez a conta, achou um erro e já corrigiu.' : 'Sem informação sobre a conta deste pedido.');
const sair = (prova: string) => `<form method="post" action="/ler/sair"><input type="hidden" name="prova" value="${prova}"><button class="leve">Sair</button></form>`;

export const paginaDeEntrar = (recado = '') =>
  moldura(`<h1>Pedidos para ler</h1>
<p>Só para quem cuida do ${NOME_APP}.</p>
${recado ? `<p class="aviso" role="alert">${recado}</p>` : ''}
<form method="post" action="/ler/entrar">
<label>Nome<input name="nome" autocomplete="username" autocapitalize="none" required></label>
<label>Senha<input name="senha" type="password" autocomplete="current-password" required></label>
<button class="botao">Entrar</button>
</form>`);

const diasAte = (ate: number, agora: number) => (Date.parse(diaDe(ate)) - Date.parse(diaDe(agora))) / DIA;
const prazo = (ate: number, agora: number) => {
  const dias = diasAte(ate, agora);
  return dias < 0 ? 'passou do prazo' : dias === 0 ? 'responder hoje' : dias === 1 ? 'falta 1 dia' : `faltam ${dias} dias`;
};

export function paginaDosPedidos(lista: PedidoAberto[], prova: string, agora: number) {
  const linha = (x: PedidoAberto) =>
    `<li><a href="/ler/${x.codigo}"><b>${nome(x.tema)}</b><span>${dataCurta(x.em)}</span><span${x.respondida === null && diasAte(x.ate, agora) <= 1 ? ' class="ja"' : ''}>${x.respondida === null ? `${prazo(x.ate, agora)}, até ${dataCurta(x.ate)}` : `respondido em ${dataCurta(x.respondida)}`}</span></a></li>`;
  const [abertos, feitos] = [lista.filter((x) => x.respondida === null), lista.filter((x) => x.respondida !== null)];
  return moldura(`<h1>Pedidos para ler</h1>
<p>Quem enviou já viu a conta refeita e ainda não concorda. Abrir um pedido registra a data e quem leu.</p>
<h2>Esperando resposta: ${abertos.length}</h2>
${abertos.length ? `<ul>${abertos.map(linha).join('')}</ul>` : '<p>Nenhum pedido agora.</p>'}
${feitos.length ? `<h2>Respondidos: ${feitos.length}</h2>\n<ul>${feitos.map(linha).join('')}</ul>` : ''}
${sair(prova)}`);
}

export function paginaDoPedido(x: PedidoLido, prova: string, agora: number, recado = '') {
  return moldura(`<p><a href="/ler">Todos os pedidos</a></p>
<h1>${nome(x.tema)}</h1>
<p>Enviado em ${dataComAno(x.em)}. Código ${x.codigo.slice(0, 8)}. Versão ${seguro(x.versao)} do app.<br>${conta(x)}</p>
<blockquote>${seguro(x.texto)}</blockquote>
${
  x.resposta === undefined
    ? `<h2>Sua resposta</h2>
<p>Ela aparece no app, só para quem enviou, até ${dataCurta(x.ate)} (${prazo(x.ate, agora)}). Diga o que você conferiu e o que muda. Fale do resultado e do app. Não dê conselho nem opinião sobre a relação. Você não tem as respostas do par, e nada aqui deve sugerir o que ele respondeu.</p>
<p class="aviso">Se o texto falar de medo, ameaça ou violência, responda que há contatos em Ajuda, no app, e que em perigo o número é 190.</p>
${recado ? `<p class="aviso" role="alert">${recado}</p>` : ''}
<form method="post" action="/ler/${x.codigo}">
<input type="hidden" name="prova" value="${prova}">
<label>Resposta<textarea name="texto" rows="7" maxlength="${config.conferencia.letras}" required></textarea></label>
<button class="botao">Enviar resposta</button>
</form>`
    : `<h2>Sua resposta, em ${dataCurta(x.respondida!)}</h2>
<blockquote>${seguro(x.resposta)}</blockquote>
<p>O pedido e a resposta somem em ${dataCurta(x.respondida! + config.retencao.contestacaoDias * DIA)}.</p>`
}`);
}
