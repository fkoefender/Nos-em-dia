/** A parte do desenho que aparece, com folga para as metades se abrirem. */
export const QUADRO = { x: -2, y: 0, l: 44, a: 42 };
/** O coração da barra de sol e nuvem. O desenho é nosso. */
export const CORACAO = {
  inteiro: 'M20 11.5 C18.6 8.6 15.9 6.8 12.7 6.8 C8 6.8 4.5 10.4 4.5 15.3 C4.5 23.2 12 29 20 35.2 C28 29 35.5 23.2 35.5 15.3 C35.5 10.4 32 6.8 27.3 6.8 C24.1 6.8 21.4 8.6 20 11.5 Z',
  esquerda: 'M20 11.5 C18.6 8.6 15.9 6.8 12.7 6.8 C8 6.8 4.5 10.4 4.5 15.3 C4.5 23.2 12 29 20 35.2 L17.4 28.6 L22 23.2 L16.8 17.6 Z',
  direita: 'M20 11.5 C21.4 8.6 24.1 6.8 27.3 6.8 C32 6.8 35.5 10.4 35.5 15.3 C35.5 23.2 28 29 20 35.2 L17.4 28.6 L22 23.2 L16.8 17.6 Z',
  racha: 'M20 11.5 L16.8 17.6 L22 23.2 L17.4 28.6 L20 35.2',
  brilho: 'M8 14.6 C8.2 12 9.8 10.4 12.4 10.2',
  brilhoDireito: 'M26.6 10.2 C28.6 10 30.4 10.8 31.4 12.4',
};
const entre = (x: number) => Math.max(0, Math.min(1, x));
/**
 * Como o coração está, conforme a parte de sol, de 0 a 1. No meio a meio ele está inteiro e sem fogo.
 * Daí para cima, o fogo cresce. Daí para baixo, ele perde a cor, racha e, com quase só nuvem, se parte.
 */
export const estadoDoCoracao = (sol: number) => ({
  fogo: entre((sol - 0.5) / 0.5),
  frio: entre((0.5 - sol) / 0.35),
  racha: entre((0.5 - sol) / 0.3),
  aberto: entre((0.25 - sol) / 0.25),
});
/** Em poucas palavras, para quem ouve a tela. */
export function coracaoEmPalavras(sol: number): string {
  const { fogo, aberto } = estadoDoCoracao(sol);
  return aberto > 0 ? 'Coração partido' : fogo > 0.3 ? 'Coração em chamas' : fogo > 0 ? 'Coração com fogo baixo' : sol < 0.5 ? 'Coração rachando' : 'Coração inteiro';
}
