/**
 * O PDF dos dados, com os quadros do app, montado no próprio aparelho: nada sai para um servidor.
 * As letras do app entram no arquivo. Sem elas, ficam as que todo leitor de PDF já tem.
 */
import { REGRAS } from '../content/regras';
import { NOME_NIVEL } from './casal';
import { emHexa, type Fecho } from './fechado';
import { ESPECIAIS, type Letra } from './letras';
import type { DiaDoAno, Passo } from './tipos';
import { cor } from '../ui/tema';

export type Tom = 'sol' | 'ceu' | 'branco';
export type Cartao = { /** Em cima, pequeno: a data ou o tema. */ alto?: string; texto: string; /** Embaixo, em destaque: a situação. */ baixo?: string; tom?: Tom };
export type Marca = 'sol' | 'nuvem';
/** Os quadros dos dados de uma pessoa. O PDF e a tela "Meus dados" desenham os mesmos. */
export type Bloco =
  | { tipo: 'secao'; texto: string }
  | { tipo: 'niveis'; itens: { nome: string; nivel: string; passo?: Passo; /** De onde a bolinha veio, dentro dos dias mostrados. */ de?: Passo; data?: string; parece?: string }[] }
  | { tipo: 'tema'; nome: string; data: string; nota?: string }
  | { tipo: 'perguntas'; itens: { pergunta: string; resposta: string; data?: string; mudou?: { rotulo: string; pergunta?: string; resposta: string } }[] }
  | { tipo: 'cartoes'; itens: Cartao[] }
  | { tipo: 'jogo'; nome: string; data: string; cartas: { texto: string; escolha: 0 | 1 | 2 }[] }
  | { tipo: 'solENuvem'; sol: number; nuvem: number }
  | { tipo: 'meses'; itens: { nome: string; /** Em que dia da semana o mês começa. */ comeca: number; dias: { valor?: DiaDoAno; dentro: boolean }[] }[] }
  | { tipo: 'horas'; itens: { dia: string; marcas: { valor: Marca; hora: string }[] }[] };
/** As três respostas do jogo, na ordem de `escolha`. */
export const ESCOLHAS_DO_JOGO = ['Você', 'Seu par', 'Os dois'] as const;

type Fonte = 'normal' | 'forte' | 'titulo';
export type Letras = Record<Fonte, Letra>;
const larguras = (s: string) => s.split(' ').map(Number);
const HELVETICA: Letra = { nome: 'Helvetica', larguras: larguras('278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584 350 556 350 222 556 333 1000 556 556 333 1000 667 333 1000 350 611 350 350 222 222 333 333 350 556 1000 333 1000 500 333 944 350 500 667 278 333 556 556 556 556 260 556 333 737 370 556 584 333 737 333 400 584 333 333 333 556 537 278 333 333 365 556 834 834 834 611 667 667 667 667 667 667 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 500 556 556 556 556 278 278 278 278 556 556 556 556 556 556 556 584 611 556 556 556 556 500 556 500') };
const NEGRITO: Letra = { nome: 'Helvetica-Bold', larguras: larguras('278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584 350 556 350 278 556 500 1000 556 556 333 1000 667 333 1000 350 611 350 350 278 278 500 500 350 556 1000 333 1000 556 333 944 350 500 667 278 333 556 556 556 556 280 556 333 737 370 556 584 333 737 333 400 584 333 333 333 611 556 278 333 333 365 556 834 834 834 611 722 722 722 722 722 722 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 556 556 556 556 556 278 278 278 278 611 611 611 611 611 611 611 584 611 611 611 611 611 556 611 556') };
export const LETRAS_DE_TODOS: Letras = { normal: HELVETICA, forte: NEGRITO, titulo: NEGRITO };

/** O que as letras do PDF não têm, como figurinhas. */
export const SIMBOLO = '[símbolo]';
/** Cada letra vira um código só. Uma sequência que o PDF não tem vira um aviso só. */
export function emLetras(texto: string): string {
  let r = '';
  let fora = false;
  for (const c of texto.normalize('NFC')) {
    const n = c.codePointAt(0)!;
    const i = ESPECIAIS.indexOf(c);
    const codigo = n === 9 || n === 10 || n === 13 ? 32 : (n >= 32 && n < 127) || (n >= 160 && n < 256) ? n : i > 0 && c !== ' ' ? 128 + i : c === '€' ? 128 : 0;
    if (codigo) r += String.fromCharCode(codigo);
    else if (!fora && n > 31) r += SIMBOLO.replace('í', '\xed');
    fora = !codigo;
  }
  return r;
}
export const larguraDe = (letras: string, tamanho: number, letra: Letra) => {
  let s = 0;
  for (let i = 0; i < letras.length; i++) s += letra.larguras[letras.charCodeAt(i) - 32];
  return (s * tamanho) / 1000;
};
/** Quebra em linhas que cabem. Uma palavra maior que a linha é cortada. */
export function emLinhas(letras: string, tamanho: number, letra: Letra, cabe: number): string[] {
  const linhas: string[] = [];
  let atual = '';
  for (let palavra of letras.split(' ').filter(Boolean)) {
    const junto = atual ? `${atual} ${palavra}` : palavra;
    if (larguraDe(junto, tamanho, letra) <= cabe) { atual = junto; continue; }
    if (atual) linhas.push(atual);
    while (larguraDe(palavra, tamanho, letra) > cabe) {
      let n = palavra.length - 1;
      while (n > 1 && larguraDe(palavra.slice(0, n), tamanho, letra) > cabe) n--;
      linhas.push(palavra.slice(0, n));
      palavra = palavra.slice(n);
    }
    atual = palavra;
  }
  return atual ? [...linhas, atual] : linhas;
}

const [LARGO, ALTO, MARGEM, PE, VAO] = [595, 842, 40, 58, 12];
const CABE = LARGO - 2 * MARGEM;
/** A altura útil de uma página, sem o alto e o pé. */
const TOPO = 52;
const UTIL = ALTO - PE - TOPO;

// ---- Desenho: tudo conta de cima para baixo, como na tela.
const n = (x: number) => String(Math.round(x * 100) / 100);
const tinta = (hex: string) => [1, 3, 5].map((i) => n(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' ');
const K = 0.5523;
function caminho(x: number, y: number, w: number, h: number, raio: number) {
  const r = Math.min(raio, w / 2, h / 2);
  const [e, d, c, b] = [x, x + w, ALTO - y, ALTO - y - h];
  const k = r * (1 - K);
  const p = (...l: number[]) => l.map(n).join(' ');
  return `${p(e + r, c)} m ${p(d - r, c)} l ${p(d - k, c, d, c - k, d, c - r)} c ${p(d, b + r)} l ${p(d, b + k, d - k, b, d - r, b)} c ${p(e + r, b)} l ${p(e + k, b, e, b + k, e, b + r)} c ${p(e, c - r)} l ${p(e, c - k, e + k, c, e + r, c)} c h`;
}
const quadro = (x: number, y: number, w: number, h: number, r: number, fundo: string, borda?: string, traco = 1) =>
  `${tinta(fundo)} rg ${borda ? `${tinta(borda)} RG ${traco} w ` : ''}${caminho(x, y, w, h, r)} ${borda ? 'B' : 'f'}\n`;
const bola = (x: number, y: number, r: number, fundo: string, borda?: string, traco = 1.4) => quadro(x - r, y - r, r * 2, r * 2, r, fundo, borda, traco);
/** Desenha só dentro da forma. */
const dentro = (forma: string, o: string) => `q ${forma} W n\n${o}Q\n`;
const sol = (x: number, y: number, t: number) =>
  bola(x, y, t * 0.22, cor.sol) + `${tinta(cor.sol)} RG ${n(t * 0.08)} w 1 J\n` + Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const [c, s] = [Math.cos(a) * t, Math.sin(a) * t];
    return `${n(x + c * 0.31)} ${n(ALTO - y - s * 0.31)} m ${n(x + c * 0.42)} ${n(ALTO - y - s * 0.42)} l S\n`;
  }).join('') + '0 J\n';
const nuvem = (x: number, y: number, t: number) =>
  bola(x - t * 0.2, y + t * 0.07, t * 0.17, cor.ceu) + bola(x + t * 0.02, y - t * 0.05, t * 0.24, cor.ceu) + bola(x + t * 0.22, y + t * 0.06, t * 0.18, cor.ceu) + quadro(x - t * 0.2, y, t * 0.42, t * 0.24, 0, cor.ceu);
/** Os dois círculos do app, com o encontro deles. */
const circulos = (x: number, y: number, r: number) => {
  const [a, b] = [x - r * 0.6, x + r * 0.6];
  return bola(a, y, r, cor.sol) + bola(b, y, r, cor.ceu) + dentro(caminho(a - r, y - r, r * 2, r * 2, r), bola(b, y, r, cor.coral));
};

/** Um pedaço que sabe a própria altura. `desenhar` recebe o canto de cima e a altura da fileira. */
type Peca = { alto: number; desenhar: (x: number, y: number, alto: number) => string };
/** Uma fileira da página. `segue`: não fica sozinha no fim dela. */
type Fileira = Peca & { antes: number; segue?: boolean };

const ESTILO = {
  grande: ['titulo', 26, 30, cor.tinta], secao: ['titulo', 19, 24, cor.tinta], nome: ['titulo', 13, 17, cor.tinta],
  forte: ['forte', 10, 14, cor.tinta], texto: ['normal', 10, 14.5, cor.tinta], pequeno: ['normal', 8.5, 12, cor.texto2], mini: ['normal', 7, 10, cor.texto2], miniForte: ['forte', 7, 10, cor.tinta],
} as const;
type Estilo = keyof typeof ESTILO;
/** Um cartão nunca passa disto: o resto do texto continua no cartão seguinte. */
const LINHAS_POR_CARTAO = 38;

export type Folha = { titulo: string; sob: string; /** De que dia até que dia o arquivo mostra. */ dias: string; numeros: [number, string][]; recado: string; rodape: string; blocos: Bloco[] };

/** Uma letra, um byte: o texto já passou por `emLetras`. */
const latinos = (t: string) => Uint8Array.from(t, (x) => x.charCodeAt(0));

export function montarPdf({ titulo, sob, dias, numeros, recado, rodape, blocos }: Folha, letras: Letras = LETRAS_DE_TODOS, { fecho, anexo }: { /** Com senha. Sem isto, o arquivo sai aberto. */ fecho?: Fecho; anexo?: { nome: string; dados: Uint8Array } } = {}): Uint8Array {
  const RECURSO: Record<Fonte, string> = { normal: 'F1', forte: 'F2', titulo: 'F3' };
  const largura = (t: string, s: Estilo) => larguraDe(emLetras(t), ESTILO[s][1], letras[ESTILO[s][0]]);
  const linha = (l: string, x: number, y: number, s: Estilo, c: string = ESTILO[s][3]) =>
    `BT /${RECURSO[ESTILO[s][0]]} ${ESTILO[s][1]} Tf ${tinta(c)} rg ${n(x)} ${n(ALTO - y - ESTILO[s][2] / 2 - ESTILO[s][1] * 0.35)} Td (${l.replace(/[\\()]/g, '\\$&')}) Tj ET\n`;
  const uma = (t: string, x: number, y: number, s: Estilo, lado: 'esquerda' | 'meio' | 'direita' = 'esquerda', c?: string) =>
    linha(emLetras(t), x - (lado === 'esquerda' ? 0 : largura(t, s) / (lado === 'meio' ? 2 : 1)), y, s, c);
  const linhasDe = (t: string, s: Estilo, cabe: number) => emLinhas(emLetras(t), ESTILO[s][1], letras[ESTILO[s][0]], cabe);
  const emBloco = (l: string[], s: Estilo): Peca => ({ alto: l.length * ESTILO[s][2], desenhar: (x, y) => l.map((t, i) => linha(t, x, y + i * ESTILO[s][2], s)).join('') });
  const paragrafo = (t: string, s: Estilo, cabe: number) => emBloco(linhasDe(t, s, cabe), s);
  const pilha = (l: Peca[], vao: number): Peca => ({
    alto: l.reduce((a, p) => a + p.alto, 0) + vao * Math.max(0, l.length - 1),
    desenhar: (x, y) => { let onde = y; return l.map((p) => { const o = p.desenhar(x, onde, p.alto); onde += p.alto + vao; return o; }).join(''); },
  });
  const caixa = (p: Peca, w: number, o: { fundo?: string; borda?: string; raio?: number; pad?: number } = {}): Peca => {
    const pad = o.pad ?? 12;
    return { alto: p.alto + pad * 2, desenhar: (x, y, alto) => quadro(x, y, w, alto, o.raio ?? 12, o.fundo ?? cor.branco, o.borda, 0.8) + p.desenhar(x + pad, y + pad, p.alto) };
  };
  const etiqueta = (t: string, fundo: string): Peca => ({ alto: 16, desenhar: (x, y) => quadro(x, y, largura(t, 'pequeno') + 16, 16, 8, fundo) + uma(t, x + 8, y + 2, 'pequeno', 'esquerda', cor.tinta) });
  /** Em colunas, com a mesma altura em cada fileira. */
  const fileiras = (l: Peca[], colunas: number, antes = VAO, vao = VAO): Fileira[] => {
    const w = (CABE - vao * (colunas - 1)) / colunas;
    return Array.from({ length: Math.ceil(l.length / colunas) }, (_, i) => {
      const f = l.slice(i * colunas, (i + 1) * colunas);
      return { antes, alto: Math.max(...f.map((p) => p.alto)), desenhar: (x, y, alto) => f.map((p, k) => p.desenhar(x + k * (w + vao), y, alto)).join('') };
    });
  };
  const META = (CABE - VAO) / 2;
  const TERCO = (CABE - 2 * 8) / 3;
  const inteira = (p: Peca, antes = VAO, segue = false): Fileira => ({ ...p, antes, segue });

  const PASSOS = ['desalinhados', 'desalinhando', 'alinhando', 'alinhados'] as const;
  const nivel = (x: Extract<Bloco, { tipo: 'niveis' }>['itens'][number]): Peca => {
    const [w, pad] = [META, 12];
    const faixa = (w - pad * 2 - 6) / 4;
    const lugar = (p: Passo) => pad + PASSOS.indexOf(p) * (faixa + 2) + faixa / 2;
    return {
      alto: x.parece ? 88 : 74,
      desenhar: (cx, y, alto) => {
        const meio = cx + w / 2;
        let o = quadro(cx, y, w, alto, 12, cor.branco, cor.linha, 0.8);
        const [nome, data] = [largura(x.nome, 'forte'), x.data ? largura(` ${x.data}`, 'pequeno') : 0];
        o += uma(x.nome, meio - (nome + data) / 2, y + 8, 'forte') + (x.data ? uma(x.data, meio + (nome + data) / 2, y + 9, 'pequeno', 'direita') : '');
        PASSOS.forEach((p, i) => {
          const fx = cx + pad + i * (faixa + 2);
          o += uma(NOME_NIVEL[p], fx + faixa / 2, y + 27, x.passo === p ? 'miniForte' : 'mini', 'meio') + quadro(fx, y + 39, faixa, 22, 6, x.passo === p ? cor.solClaro : cor.cinza);
        });
        if (x.passo) {
          const [aqui, de] = [cx + lugar(x.passo), x.de && x.de !== x.passo ? cx + lugar(x.de) : undefined];
          if (de !== undefined) o += quadro(Math.min(de, aqui), y + 49.2, Math.abs(aqui - de), 1.6, 0, cor.neutro) + bola(de, y + 50, 4.2, cor.branco, cor.neutro);
          o += bola(aqui, y + 50, 6.5, cor.coral, cor.tinta);
        } else o += uma(x.nivel, meio, y + 43, 'forte', 'meio');
        return o + (x.parece ? uma(x.parece, meio, y + 67, 'pequeno', 'meio') : '');
      },
    };
  };
  const resposta = (t: string, w: number, fundo: string) => caixa(paragrafo(t, 'texto', w - 20), w, { fundo, raio: 9, pad: 10 });
  const pergunta = (x: Extract<Bloco, { tipo: 'perguntas' }>['itens'][number], w: number): Peca => {
    const d = w - 24;
    return caixa(pilha([
      ...(x.data ? [paragrafo(x.data, 'pequeno', d)] : []),
      paragrafo(x.pergunta, 'forte', d), resposta(x.resposta, d, cor.ceuClaro),
      ...(x.mudou ? [paragrafo(x.mudou.rotulo, 'pequeno', d), ...(x.mudou.pergunta ? [paragrafo(x.mudou.pergunta, 'forte', d)] : []), resposta(x.mudou.resposta, d, cor.solClaro)] : []),
    ], 7), w, { borda: cor.linha });
  };
  const TOM: Record<Tom, string> = { sol: cor.solClaro, ceu: cor.ceuClaro, branco: cor.cinza };
  const cartoes = (x: Cartao, w: number): Peca[] => {
    const l = linhasDe(x.texto, 'texto', w - 24);
    const partes = Array.from({ length: Math.max(1, Math.ceil(l.length / LINHAS_POR_CARTAO)) }, (_, i) => l.slice(i * LINHAS_POR_CARTAO, (i + 1) * LINHAS_POR_CARTAO));
    return partes.map((p, i) => caixa(pilha([
      ...(x.alto ? [paragrafo(x.alto, 'pequeno', w - 24)] : []), emBloco(p, 'texto'), ...(x.baixo && i === partes.length - 1 ? [etiqueta(x.baixo, cor.branco)] : []),
    ], 5), w, { fundo: TOM[x.tom ?? 'branco'] }));
  };
  const jogo = (b: Extract<Bloco, { tipo: 'jogo' }>): Peca => {
    const [d, w] = [CABE - 24, 54];
    const cartas = b.cartas.map((c): Peca => {
      const t = paragrafo(c.texto, 'texto', d - 3 * (w + 4) - 10);
      return { alto: Math.max(20, t.alto), desenhar: (x, y, alto) => t.desenhar(x, y + (alto - t.alto) / 2, t.alto) + ESCOLHAS_DO_JOGO.map((nome, i) => {
        const [px, py, sim] = [x + d - (3 - i) * (w + 4) + 4, y + (alto - 18) / 2, i === c.escolha];
        return quadro(px, py, w, 18, 9, sim ? cor.tinta : cor.cinza) + uma(nome, px + w / 2, py + 3, 'pequeno', 'meio', sim ? cor.branco : cor.texto2);
      }).join('') };
    });
    const alto: Peca = { alto: 18, desenhar: (x, y) => uma(b.nome, x, y, 'nome') + uma(b.data, x + d, y + 3, 'pequeno', 'direita') };
    return caixa(pilha([alto, ...cartas], 8), CABE, { borda: cor.linha });
  };
  const solENuvem = (b: Extract<Bloco, { tipo: 'solENuvem' }>): Peca => {
    const total = b.sol + b.nuvem;
    const lado = [['Sol', b.sol, sol, cor.sol], ['Nuvem', b.nuvem, nuvem, cor.ceu]] as const;
    return { alto: 110, desenhar: (x, y) => {
      const w = CABE - 32;
      const parte = lado.map(([, k]) => ((w - (b.sol && b.nuvem ? 3 : 0)) * k) / total);
      return quadro(x, y, CABE, 110, 12, cor.cinza) + lado.map(([nome, k, desenho], i) => {
        const cx = x + 16 + i * (w / 2);
        return desenho(cx + 18, y + 34, 38) + uma(`${Math.round((k / total) * 100)}%`, cx + 46, y + 12, 'grande') + uma(`${nome}, ${k} ${k === 1 ? 'marca' : 'marcas'}`, cx + 46, y + 44, 'pequeno');
      }).join('') + lado.map(([, k, , c], i) => (k ? quadro(x + 16 + (i && b.sol ? parte[0] + 3 : 0), y + 68, parte[i], 12, 5, c) : '')).join('') + uma(REGRAS.sol[0], x + 16, y + 86, 'pequeno');
    } };
  };
  const mes = (m: Extract<Bloco, { tipo: 'meses' }>['itens'][number]): Peca => {
    const semanas = Math.ceil((m.comeca + m.dias.length) / 7);
    const [w, d] = [META, (META - 24) / 7];
    return { alto: 56 + semanas * 23, desenhar: (x, y, alto) => quadro(x, y, w, alto, 12, cor.branco, cor.linha, 0.8) + uma(m.nome, x + 14, y + 10, 'nome')
      + [...'DSTQQSS'].map((s, i) => uma(s, x + 12 + d * (i + 0.5), y + 32, 'mini', 'meio')).join('')
      + m.dias.map((q, i) => {
        const k = m.comeca + i;
        const [cx, cy] = [x + 12 + d * ((k % 7) + 0.5), y + 55 + Math.floor(k / 7) * 23];
        const fundo = q.valor === undefined ? '' : bola(cx, cy, 9.5, q.valor === 'nuvem' ? cor.ceu : cor.sol) + (q.valor === 'empate' ? dentro(caminho(cx, cy - 10, 10, 20, 0), bola(cx, cy, 9.5, cor.ceu)) : '');
        return fundo + uma(String(i + 1), cx, cy - 6, 'pequeno', 'meio', q.valor ? cor.tinta : q.dentro ? cor.texto2 : cor.neutro);
      }).join('') };
  };
  const horas = (h: Extract<Bloco, { tipo: 'horas' }>['itens'][number]): Peca => {
    const [comeco, passo] = [58, 48];
    const cabem = Math.floor((TERCO - comeco - 4) / passo);
    return { alto: 10 + Math.ceil(h.marcas.length / cabem) * 16, desenhar: (x, y, alto) => quadro(x, y, TERCO, alto, 9, cor.cinza) + uma(h.dia, x + 10, y + 6, 'pequeno', 'esquerda', cor.tinta)
      + h.marcas.map((q, i) => { const [cx, cy] = [x + comeco + (i % cabem) * passo, y + 13 + Math.floor(i / cabem) * 16]; return (q.valor === 'sol' ? sol : nuvem)(cx, cy, 15) + uma(q.hora, cx + 9, cy - 6, 'pequeno'); }).join('') };
  };
  const tema = (b: Extract<Bloco, { tipo: 'tema' }>): Peca => ({ alto: 30, desenhar: (x, y) => quadro(x, y, CABE, 30, 10, cor.ceuClaro) + uma(b.nome, x + 14, y + 6.5, 'nome') + uma([b.nota, b.data].filter(Boolean).join(' · '), x + CABE - 14, y + 9, 'pequeno', 'direita') });
  const quadros = (b: Bloco): Fileira[] => {
    switch (b.tipo) {
      case 'secao': return [inteira(paragrafo(b.texto, 'secao', CABE), 28, true)];
      case 'niveis': return fileiras(b.itens.map(nivel), 2);
      case 'tema': return [inteira(tema(b), 18, true)];
      case 'perguntas': return fileiras(b.itens.map((x) => pergunta(x, b.itens.length > 1 ? META : CABE)), b.itens.length > 1 ? 2 : 1);
      case 'cartoes': return fileiras(b.itens.flatMap((x) => cartoes(x, b.itens.length > 1 ? META : CABE)), b.itens.length > 1 ? 2 : 1);
      case 'jogo': return [inteira(jogo(b))];
      case 'solENuvem': return [inteira(solENuvem(b))];
      case 'meses': return fileiras(b.itens.map(mes), 2);
      case 'horas': return fileiras(b.itens.map(horas), 3, 8, 8);
    }
  };

  // ---- Páginas
  const W = CABE / Math.max(1, numeros.length) - (VAO * (numeros.length - 1)) / Math.max(1, numeros.length);
  const alto = quadro(0, 0, LARGO, 138, 0, cor.ceuClaro) + circulos(LARGO - 104, 66, 32)
    + uma(titulo, MARGEM, 28, 'grande') + uma(sob, MARGEM, 62, 'pequeno') + quadro(MARGEM, 88, largura(dias, 'forte') + 28, 26, 13, cor.sol) + uma(dias, MARGEM + 14, 94, 'forte');
  const tudo: Fileira[] = [
    ...(numeros.length ? fileiras(numeros.map(([k, nome], i): Peca => ({ alto: 62, desenhar: (x, y) => quadro(x, y, W, 62, 12, i % 2 ? cor.ceuClaro : cor.solClaro) + uma(String(k), x + W / 2, y + 8, 'grande', 'meio') + uma(nome, x + W / 2, y + 41, 'pequeno', 'meio') })), numeros.length, 0) : []),
    inteira(caixa(paragrafo(recado, 'pequeno', CABE - 24), CABE, { fundo: cor.cinza })),
    ...blocos.flatMap(quadros),
  ];
  const paginas: string[] = [];
  let pagina = alto;
  let y = 158;
  let nova = true;
  tudo.forEach((f, i) => {
    // Um título precisa caber junto do que vem embaixo dele.
    let precisa = f.antes + f.alto;
    for (let k = i; tudo[k].segue && tudo[k + 1]; k++) precisa += tudo[k + 1].antes + tudo[k + 1].alto;
    if (!nova && y + Math.min(precisa, UTIL) > ALTO - PE) {
      paginas.push(pagina);
      pagina = circulos(MARGEM + 9, 27, 6) + uma(titulo, MARGEM + 26, 21, 'pequeno');
      y = TOPO;
      nova = true;
    }
    if (!nova) y += f.antes;
    pagina += f.desenhar(MARGEM, y, f.alto);
    y += f.alto;
    nova = false;
  });
  paginas.push(pagina);
  const pe = (i: number) => linhasDe(rodape, 'pequeno', CABE - 60).map((l, k) => linha(l, MARGEM, ALTO - 40 + k * 12, 'pequeno')).join('') + uma(`${i + 1} de ${paginas.length}`, LARGO - MARGEM, ALTO - 40, 'pequeno', 'direita');

  // ---- Arquivo. Os objetos das letras vêm antes dos das páginas.
  const objetos: (string | [string, Uint8Array])[] = [];
  const por = (o: string | [string, Uint8Array]) => objetos.push(o);
  por(''); // o começo, quando já se sabe onde o anexo ficou
  por(''); // as páginas, quando já se sabe onde cada uma ficou
  por(`<< /Title (${emLetras(titulo).replace(/[\\()]/g, '\\$&')}) >>`);
  const fontes = (Object.keys(RECURSO) as Fonte[]).map((f) => {
    const l = letras[f];
    if (!l.arquivo) return `/${RECURSO[f]} ${por(`<< /Type /Font /Subtype /Type1 /BaseFont /${l.nome} /Encoding /WinAnsiEncoding >>`)} 0 R`;
    const a = l.arquivo;
    const dados = por([`<< /Length ${a.dados.length} /Length1 ${a.dados.length} >>`, a.dados]);
    const sobre = por(`<< /Type /FontDescriptor /FontName /${l.nome} /Flags 32 /FontBBox [${a.caixa.join(' ')}] /ItalicAngle 0 /Ascent ${a.sobe} /Descent ${a.desce} /CapHeight 700 /StemV ${f === 'normal' ? 80 : 120} /FontFile2 ${dados} 0 R >>`);
    return `/${RECURSO[f]} ${por(`<< /Type /Font /Subtype /TrueType /BaseFont /${l.nome} /FirstChar 32 /LastChar 255 /Widths [${l.larguras.join(' ')}] /Encoding /WinAnsiEncoding /FontDescriptor ${sobre} 0 R >>`)} 0 R`;
  });
  const folhas = paginas.map((p, i) => {
    const tudoDela = p + pe(i);
    const conteudo = por([`<< /Length ${tudoDela.length} >>`, latinos(tudoDela)]);
    return por(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LARGO} ${ALTO}] /Resources << /Font << ${fontes.join(' ')} >> >> /Contents ${conteudo} 0 R >>`);
  });
  const preso = anexo && por([`<< /Type /EmbeddedFile /Length ${anexo.dados.length} /Params << /Size ${anexo.dados.length} >> >>`, anexo.dados]);
  const ficha = anexo && por(`<< /Type /Filespec /F (${anexo.nome}) /UF (${anexo.nome}) /EF << /F ${preso} 0 R /UF ${preso} 0 R >> >>`);
  objetos[0] = `<< /Type /Catalog /Pages 2 0 R /Lang (pt-BR) /ViewerPreferences << /DisplayDocTitle true >>${anexo ? ` /Names << /EmbeddedFiles << /Names [(${anexo.nome}) ${ficha} 0 R] >> >>` : ''} >>`;
  objetos[1] = `<< /Type /Pages /Count ${folhas.length} /Kids [${folhas.map((k) => `${k} 0 R`).join(' ')}] >>`;

  // Com senha, todo texto e todo conteúdo é cifrado, um por um. Só a ficha que confere a senha fica legível.
  if (fecho) objetos.forEach((o, i) => {
    const textos = (x: string) => x.replace(/\(((?:\\.|[^\\()])*)\)/g, (_, t: string) => `<${emHexa(fecho.cifrar(latinos(t.replace(/\\(.)/g, '$1'))))}>`);
    if (typeof o === 'string') return void (objetos[i] = textos(o));
    const dados = fecho.cifrar(o[1]);
    objetos[i] = [textos(o[0]).replace(/\/Length \d+/, `/Length ${dados.length}`), dados];
  });
  const selo = fecho && por(fecho.dicionario);
  const partes: (string | Uint8Array)[] = [`%PDF-${fecho ? '2.0' : '1.4'}\n%\xe2\xe3\xcf\xd3\n`];
  let tamanho = partes[0].length;
  const juntar = (p: string | Uint8Array) => { partes.push(p); tamanho += p.length; };
  const onde = objetos.map((o, i) => {
    const aqui = tamanho;
    juntar(`${i + 1} 0 obj\n`);
    if (typeof o === 'string') juntar(o);
    else { juntar(`${o[0]}\nstream\n`); juntar(o[1]); juntar('\nendstream'); }
    juntar('\nendobj\n');
    return aqui;
  });
  const tabela = tamanho;
  juntar(`xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${onde.map((k) => `${String(k).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info 3 0 R${fecho ? ` /Encrypt ${selo} 0 R /ID [<${fecho.numero}> <${fecho.numero}>]` : ''} >>\nstartxref\n${tabela}\n%%EOF\n`);
  const bytes = new Uint8Array(tamanho);
  let i = 0;
  for (const p of partes) {
    if (typeof p === 'string') for (let k = 0; k < p.length; k++) bytes[i++] = p.charCodeAt(k);
    else { bytes.set(p, i); i += p.length; }
  }
  return bytes;
}
