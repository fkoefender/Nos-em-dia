/**
 * Filtro da linha do diagnóstico. Roda sobre os textos do app nos testes e
 * sobre cada resposta da IA antes de ela aparecer.
 */
const limpar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const PROIBIDAS: [RegExp, string][] = [
  [/diagnos/, 'diagnóstico'],
  [/\bterapi|\bterapeut/, 'terapia'],
  [/\btratamento/, 'tratamento'],
  [/\bcura(r|do|da)?\b/, 'cura'],
  [/teste psicologico|avaliacao emocional|metodo psicologico/, 'teste psicológico'],
  [/\btoxic|\bansios[oa]\b|\bnarcisis|\bdependente emocional|\btranstorno|\btrauma/, 'rótulo'],
  [/\bsaude\b|\bbem[- ]estar\b|\bhumor\b/, 'saúde'],
  [/salv(e|ar|a) (o )?(seu|teu) casamento/, 'promessa'],
  [/\bgarantid|\bcomprovad/, 'promessa'],
  [/metodo gottman/, 'método Gottman'],
  [/nao nos responsabiliz|por sua conta e risco/, 'isenção'],
  [/100% anonim/, '100% anônimo'],
];
const CONSELHOS: RegExp[] = [
  /(?<!quanto )\b(voce|voces|seu par) (deveria|deveriam|deve|devem|precisa|precisam|tem que|tem de|teria que)\b/,
  /\b(eu )?(recomendo|aconselho|sugiro)\b/,
  /\bvoce nao acha que\b/,
  /\bo melhor (e|seria)\b/,
  /\bseu par (esta|sente|tem|quer|pensa) .*\bporque\b/,
];

export function conferirLinha(texto: string): { ok: boolean; motivo?: string } {
  const t = limpar(texto);
  for (const [r, motivo] of PROIBIDAS) if (r.test(t)) return { ok: false, motivo };
  for (const r of CONSELHOS) if (r.test(t)) return { ok: false, motivo: 'conselho' };
  return { ok: true };
}
