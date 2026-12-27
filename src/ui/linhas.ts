/** Quanto cada letra ocupa na fonte dos títulos, em relação ao tamanho dela. É uma média por grupo, medida na própria fonte. */
const GRUPOS: [RegExp, number][] = [
  [/[ilíjIÍ.,:;!'’‘]/, 0.27],
  [/[tfrszçc"“”()\-1]/, 0.45],
  [/[mwMWOÓGQ]/, 0.84],
  [/[A-ZÁÀÂÃÉÊÔÕÚÇ]/, 0.68],
];
const ESPACO = 0.25;
export const larguraDe = (t: string) => [...t].reduce((s, x) => s + (x === ' ' ? ESPACO : (GRUPOS.find(([r]) => r.test(x))?.[1] ?? 0.56)), 0);

/** Enche cada linha até o limite, como um parágrafo comum. */
const encher = (palavras: string[], limite: number) => {
  const linhas: string[][] = [[]];
  let usado = 0;
  for (const p of palavras) {
    const l = larguraDe(p);
    if (usado && usado + ESPACO + l > limite) { linhas.push([]); usado = 0; }
    linhas[linhas.length - 1].push(p);
    usado += (usado ? ESPACO : 0) + l;
  }
  return linhas;
};

/** O mesmo número de linhas, só que de tamanho parecido: nenhuma palavra fica sozinha embaixo. `limite` é a largura livre dividida pelo tamanho da letra. */
export function linhasParelhas(texto: string, limite: number): string[][] {
  const palavras = texto.trim().split(/\s+/);
  const quantas = encher(palavras, limite).length;
  for (let x = larguraDe(palavras.join(' ')) / quantas; x < limite; x += ESPACO) {
    const linhas = encher(palavras, x);
    if (linhas.length === quantas) return linhas;
  }
  return encher(palavras, limite);
}

/** Um nome composto em duas linhas, para a letra não ficar pequena dentro do círculo. */
export function nomeEmLinhas(nome: string): string[] {
  const p = nome.trim().split(/\s+/);
  const maior = (k: number) => Math.max(larguraDe(p.slice(0, k).join(' ')), larguraDe(p.slice(k).join(' ')));
  const k = p.slice(1).map((_, i) => i + 1).sort((a, b) => maior(a) - maior(b))[0];
  return k ? [p.slice(0, k).join(' '), p.slice(k).join(' ')] : [p.join(' ')];
}
