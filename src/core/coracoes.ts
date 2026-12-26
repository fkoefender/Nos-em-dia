/** A parte do desenho que aparece, com folga para as metades se abrirem. */
export const QUADRO = { x: -2, y: 0, l: 44, a: 42 };
/** O coração da barra de sol e nuvem. O desenho é nosso. */
export const CORACAO = {
  inteiro: 'M20 11.5 C18.6 8.6 15.9 6.8 12.7 6.8 C8 6.8 4.5 10.4 4.5 15.3 C4.5 23.2 12 29 20 35.2 C28 29 35.5 23.2 35.5 15.3 C35.5 10.4 32 6.8 27.3 6.8 C24.1 6.8 21.4 8.6 20 11.5 Z',
  esquerda: 'M20 11.5 C18.6 8.6 15.9 6.8 12.7 6.8 C8 6.8 4.5 10.4 4.5 15.3 C4.5 23.2 12 29 20 35.2 L17.4 28.6 L22 23.2 L16.8 17.6 Z',
  direita: 'M20 11.5 C21.4 8.6 24.1 6.8 27.3 6.8 C32 6.8 35.5 10.4 35.5 15.3 C35.5 23.2 28 29 20 35.2 L17.4 28.6 L22 23.2 L16.8 17.6 Z',
  racha: 'M20 11.5 L16.8 17.6 L22 23.2 L17.4 28.6 L20 35.2',
};
const entre = (x: number) => Math.max(0, Math.min(1, x));
/** As faixas da parte de sol, pedidas assim: acima de `todo`, pega fogo inteiro, com chamas para fora; com `pulsa` ou mais, bate e queima; com `fogo` ou mais, só o fogo se mexe; abaixo, ele fica parado e sem fogo; abaixo de `roxo`, muda de cor. */
export const FAIXAS_DO_CORACAO = { todo: 0.9, pulsa: 0.75, fogo: 0.5, roxo: 0.25 };
/** Só o desenho, sem dizer nada sobre sol e nuvem: inteiro, parado e sem fogo. */
const CALMO = { todo: false, pulsa: false, fogo: 0, frio: 0, racha: 0, aberto: 0 };
/**
 * Como o coração está, conforme a parte de sol, de 0 a 1. O fogo nasce baixo, mas já visível, e cresce com o sol.
 * Abaixo do meio, ele racha aos poucos e, com quase só nuvem, se parte.
 */
export const estadoDoCoracao = (sol: number | 'calmo') => {
  if (sol === 'calmo') return CALMO;
  const { todo, pulsa, fogo, roxo } = FAIXAS_DO_CORACAO;
  return {
    todo: sol > todo,
    pulsa: sol >= pulsa,
    fogo: sol >= fogo ? 0.35 + 0.65 * entre((sol - fogo) / (1 - fogo)) : 0,
    frio: sol < roxo ? 0.6 + 0.4 * entre((roxo - sol) / roxo) : 0,
    racha: entre((fogo - sol) / 0.3),
    aberto: entre((roxo - sol) / roxo),
  };
};
/** Em poucas palavras, para quem ouve a tela. */
export function coracaoEmPalavras(sol: number): string {
  const { todo, pulsa, fogo, roxo } = FAIXAS_DO_CORACAO;
  return sol > todo ? 'Coração inteiro em chamas, pulsando' : sol >= pulsa ? 'Coração em chamas, pulsando' : sol >= fogo ? 'Coração parado, com fogo dentro' : sol >= roxo ? 'Coração parado e sem fogo' : 'Coração roxo, partido e sem fogo';
}
