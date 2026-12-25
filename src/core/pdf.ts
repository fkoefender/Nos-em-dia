/**
 * Um PDF simples, só com texto, montado no próprio aparelho: nada sai para um servidor.
 * Usa as letras que todo leitor de PDF já tem, com os acentos do português.
 */
export type Trecho = { tipo: 'secao' | 'sub' | 'forte' | 'texto' | 'pequeno'; texto: string };

/** Largura de cada letra, do código 32 ao 255, em milésimos do tamanho. */
const LARGURAS = {
  normal: '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584 350 556 350 222 556 333 1000 556 556 333 1000 667 333 1000 350 611 350 350 222 222 333 333 350 556 1000 333 1000 500 333 944 350 500 667 278 333 556 556 556 556 260 556 333 737 370 556 584 333 737 333 400 584 333 333 333 556 537 278 333 333 365 556 834 834 834 611 667 667 667 667 667 667 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 500 556 556 556 556 278 278 278 278 556 556 556 556 556 556 556 584 611 556 556 556 556 500 556 500'.split(' ').map(Number),
  forte: '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584 350 556 350 278 556 500 1000 556 556 333 1000 667 333 1000 350 611 350 350 278 278 500 500 350 556 1000 333 1000 556 333 944 350 500 667 278 333 556 556 556 556 280 556 333 737 370 556 584 333 737 333 400 584 333 333 333 611 556 278 333 333 365 556 834 834 834 611 722 722 722 722 722 722 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 556 556 556 556 556 278 278 278 278 611 611 611 611 611 611 611 584 611 611 611 611 611 556 611 556'.split(' ').map(Number),
};
/** Os códigos 128 a 159, que mudam em relação ao Unicode. Espaço onde não há letra. */
const ESPECIAIS = '€ ‚ƒ„…†‡ˆ‰Š‹Œ Ž  ‘’“”•–—˜™š›œ žŸ';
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

const ESTILO = {
  secao: { tamanho: 17, linha: 22, antes: 24, forte: true, cor: '0.322 0.078 0.212' },
  sub: { tamanho: 12.5, linha: 17, antes: 14, forte: true, cor: '0.322 0.078 0.212' },
  forte: { tamanho: 10.5, linha: 14.5, antes: 8, forte: true, cor: '0.322 0.078 0.212' },
  texto: { tamanho: 10.5, linha: 14.5, antes: 2, forte: false, cor: '0.322 0.078 0.212' },
  pequeno: { tamanho: 9, linha: 12.5, antes: 2, forte: false, cor: '0.435 0.290 0.365' },
} as const;
const [LARGO, ALTO, MARGEM, PE] = [595, 842, 56, 64];

export const larguraDe = (letras: string, tamanho: number, forte: boolean) => {
  const l = LARGURAS[forte ? 'forte' : 'normal'];
  let s = 0;
  for (let i = 0; i < letras.length; i++) s += l[letras.charCodeAt(i) - 32];
  return (s * tamanho) / 1000;
};

/** Quebra em linhas que cabem. Uma palavra maior que a linha é cortada. */
export function emLinhas(letras: string, tamanho: number, forte: boolean, cabe: number): string[] {
  const linhas: string[] = [];
  let atual = '';
  for (let palavra of letras.split(' ').filter(Boolean)) {
    const junto = atual ? `${atual} ${palavra}` : palavra;
    if (larguraDe(junto, tamanho, forte) <= cabe) { atual = junto; continue; }
    if (atual) linhas.push(atual);
    while (larguraDe(palavra, tamanho, forte) > cabe) {
      let n = palavra.length - 1;
      while (n > 1 && larguraDe(palavra.slice(0, n), tamanho, forte) > cabe) n--;
      linhas.push(palavra.slice(0, n));
      palavra = palavra.slice(n);
    }
    atual = palavra;
  }
  return atual ? [...linhas, atual] : linhas;
}

const escrever = (letras: string, x: number, y: number, tamanho: number, forte: boolean, cor: string) =>
  `BT /${forte ? 'F2' : 'F1'} ${tamanho} Tf ${cor} rg ${x.toFixed(1)} ${y.toFixed(1)} Td (${letras.replace(/[\\()]/g, '\\$&')}) Tj ET\n`;
const circulo = (x: number, y: number, r: number, cor: string) => {
  const k = r * 0.5523;
  return `${cor} rg ${x + r} ${y} m ${x + r} ${y + k} ${x + k} ${y + r} ${x} ${y + r} c ${x - k} ${y + r} ${x - r} ${y + k} ${x - r} ${y} c ${x - r} ${y - k} ${x - k} ${y - r} ${x} ${y - r} c ${x + k} ${y - r} ${x + r} ${y - k} ${x + r} ${y} c f\n`;
};

/** Devolve o arquivo inteiro, um byte por posição. */
export function montarPdf({ titulo, sob, rodape, trechos }: { titulo: string; sob: string; rodape: string; trechos: Trecho[] }): Uint8Array {
  const cabe = LARGO - 2 * MARGEM;
  // O alto da primeira página, com os dois círculos do app.
  let pagina = `0.992 0.894 0.925 rg 0 ${ALTO - 120} ${LARGO} 120 re f\n${circulo(LARGO - 116, ALTO - 60, 26, '1 0.780 0.400')}${circulo(LARGO - 84, ALTO - 60, 26, '0.961 0.608 0.725')}`
    + escrever(emLetras(titulo), MARGEM, ALTO - 62, 23, true, ESTILO.secao.cor) + escrever(emLetras(sob), MARGEM, ALTO - 84, 10.5, false, ESTILO.pequeno.cor);
  const paginas: string[] = [];
  let y = ALTO - 132;
  const virar = () => { paginas.push(pagina); pagina = ''; y = ALTO - MARGEM; };
  trechos.forEach((t, i) => {
    const s = ESTILO[t.tipo];
    const linhas = emLinhas(emLetras(t.texto), s.tamanho, s.forte, cabe);
    // Um título nunca fica sozinho no fim da página.
    const junto = s.forte && trechos[i + 1] ? 44 : 0;
    if (y - s.antes - s.linha - junto < PE) virar();
    else y -= s.antes;
    for (const l of linhas) {
      if (y - s.linha < PE) virar();
      y -= s.linha;
      pagina += escrever(l, MARGEM, y, s.tamanho, s.forte, s.cor);
    }
  });
  paginas.push(pagina);

  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R /Lang (pt-BR) /ViewerPreferences << /DisplayDocTitle true >> >>',
    `<< /Type /Pages /Count ${paginas.length} /Kids [${paginas.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Title (${emLetras(titulo).replace(/[\\()]/g, '\\$&')}) >>`,
    ...paginas.flatMap((conteudo, i) => {
      const tudo = conteudo + emLinhas(emLetras(rodape), 8, false, cabe - 40).map((l, n) => escrever(l, MARGEM, 38 - n * 10, 8, false, ESTILO.pequeno.cor)).join('')
        + escrever(`${i + 1} de ${paginas.length}`, LARGO - MARGEM - 30, 38, 8, false, ESTILO.pequeno.cor);
      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LARGO} ${ALTO}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`,
        `<< /Length ${tudo.length} >>\nstream\n${tudo}endstream`,
      ];
    }),
  ];
  let arquivo = '%PDF-1.4\n';
  const onde = objetos.map((o, i) => { const n = arquivo.length; arquivo += `${i + 1} 0 obj\n${o}\nendobj\n`; return n; });
  const tabela = arquivo.length;
  arquivo += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${onde.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${tabela}\n%%EOF\n`;
  const bytes = new Uint8Array(arquivo.length);
  for (let i = 0; i < arquivo.length; i++) bytes[i] = arquivo.charCodeAt(i);
  return bytes;
}
