/** Os códigos 128 a 159, que mudam em relação ao Unicode. Espaço onde não há letra. */
export const ESPECIAIS = '€ ‚ƒ„…†‡ˆ‰Š‹Œ Ž  ‘’“”•–—˜™š›œ žŸ';

/** Uma letra do app, pronta para entrar em um PDF. `larguras` vai do código 32 ao 255, em milésimos do tamanho. */
export type Letra = { nome: string; larguras: number[]; arquivo?: { dados: Uint8Array; sobe: number; desce: number; caixa: number[] } };

/** Lê de um arquivo TTF só o que o PDF precisa saber dele. */
export function lerLetra(nome: string, dados: Uint8Array): Letra {
  const v = new DataView(dados.buffer, dados.byteOffset, dados.byteLength);
  const tabelas: Record<string, number> = {};
  for (let i = 0, p = 12; i < v.getUint16(4); i++, p += 16) tabelas[String.fromCharCode(...dados.subarray(p, p + 4))] = v.getUint32(p + 8);
  const { head, hhea, hmtx, cmap } = tabelas;
  const mil = (n: number) => Math.round((n * 1000) / v.getUint16(head + 18));
  // A tabela que liga cada letra ao desenho dela, no formato 4, o de todas as letras do app.
  const mapa = Array.from({ length: v.getUint16(cmap + 2) }, (_, i) => cmap + v.getUint32(cmap + 8 + i * 8)).find((x) => v.getUint16(x) === 4);
  if (mapa === undefined) throw new Error('letra sem mapa');
  const partes = v.getUint16(mapa + 6) / 2;
  const [fim, inicio] = [mapa + 14, mapa + 16 + partes * 2];
  const desenho = (c: number) => {
    for (let k = 0; k < partes; k++) {
      if (v.getUint16(fim + k * 2) < c) continue;
      const de = v.getUint16(inicio + k * 2);
      if (de > c) return 0;
      const [soma, onde] = [v.getUint16(inicio + (partes + k) * 2), inicio + (partes * 2 + k) * 2];
      const pulo = v.getUint16(onde);
      const g = pulo ? v.getUint16(onde + pulo + (c - de) * 2) : c;
      return g || !pulo ? (g + soma) & 0xffff : 0;
    }
    return 0;
  };
  const medidas = v.getUint16(hhea + 34);
  const unicode = (n: number) => (n > 127 && n < 160 ? ESPECIAIS.charCodeAt(n - 128) : n);
  return {
    nome,
    larguras: Array.from({ length: 224 }, (_, i) => mil(v.getUint16(hmtx + Math.min(desenho(unicode(i + 32)), medidas - 1) * 4))),
    arquivo: { dados, sobe: mil(v.getInt16(hhea + 4)), desce: mil(v.getInt16(hhea + 6)), caixa: [36, 38, 40, 42].map((k) => mil(v.getInt16(head + k))) },
  };
}
