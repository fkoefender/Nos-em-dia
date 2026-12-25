/** O coração da barra de sol e nuvem. O desenho é nosso. As chamas e as metades cabem em um quadro de 40 por 40. */
export const CORACAO = {
  inteiro: 'M20 11.5 C18.6 8.6 15.9 6.8 12.7 6.8 C8 6.8 4.5 10.4 4.5 15.3 C4.5 23.2 12 29 20 35.2 C28 29 35.5 23.2 35.5 15.3 C35.5 10.4 32 6.8 27.3 6.8 C24.1 6.8 21.4 8.6 20 11.5 Z',
  esquerda: 'M20 11.5 C18.6 8.6 15.9 6.8 12.7 6.8 C8 6.8 4.5 10.4 4.5 15.3 C4.5 23.2 12 29 20 35.2 L17.4 28.6 L22 23.2 L16.8 17.6 Z',
  direita: 'M20 11.5 C21.4 8.6 24.1 6.8 27.3 6.8 C32 6.8 35.5 10.4 35.5 15.3 C35.5 23.2 28 29 20 35.2 L17.4 28.6 L22 23.2 L16.8 17.6 Z',
  racha: 'M20 11.5 L16.8 17.6 L22 23.2 L17.4 28.6 L20 35.2',
  brilho: 'M8.6 16.5 C8.4 13.5 10 11 12.6 10.8',
  fogo: 'M 20.0 38.5 C 10.0 36.0 4.0 29.0 5.0 20.5 C 5.4 16.5 8.2 13.5 7.8 8.5 C 10.8 10.0 12.2 12.0 12.6 14.0 C 13.2 9.0 15.2 4.5 20.6 1.0 C 20.4 5.0 22.4 7.4 24.4 10.4 C 25.6 9.0 26.2 7.4 26.2 5.4 C 31.0 9.2 35.4 14.5 35.0 21.5 C 34.6 29.5 29.5 36.0 20.0 38.5 Z',
  chama: 'M 20.0 36.5 C 12.0 34.0 7.8 28.5 8.6 22.0 C 9.0 19.0 10.4 17.4 10.8 15.0 C 12.6 16.0 13.8 17.0 14.4 18.4 C 14.8 14.0 16.6 10.5 19.6 7.8 C 20.0 11.5 22.4 13.4 24.6 16.2 C 25.8 15.2 26.4 14.0 26.8 12.4 C 29.8 15.2 31.8 18.8 31.4 23.0 C 30.8 29.5 27.0 34.5 20.0 36.5 Z',
  /** As línguas de fogo na frente, já no quadro de 60 por 72. */
  frente: 'M30 70 C22 69 15 64 14 57 C13.500 53 15 51 14.600 47.500 C17.600 49.500 18.600 52 18.800 54.500 C20.200 53 20.800 51.500 20.600 49.500 C23.600 52.500 23.400 57 25 60 C26.600 58.800 27.200 57 27 55 C30 57.500 30 60 31.500 62 C33.500 60.500 34.500 58.500 34.500 56 C36.600 57.500 37 59 37.200 60.500 C39.800 57.500 39.600 53 42.600 50 C42.600 52 43.200 53.500 44.400 54.500 C44.600 51.500 45 49.500 46.200 47.500 C45.800 51 47 53.500 46 57.500 C44.500 64.500 38 69 30 70 Z',
  frenteClara: 'M30 70 C24 69 19 65.500 17.500 60 C19.500 61 20.500 62.500 21.500 64 C22.500 62.500 22.700 61.500 22.700 60 C25 61.500 25.500 64 27 66 C28.500 65 29 64 29.200 62.500 C31 64 31.500 65 32 66.500 C34.500 64.500 34.500 62.500 37 60.500 C37 62 37.500 63 38.500 64 C39.500 62.500 40.500 61 42.500 60 C41.500 65.500 36 69 30 70 Z',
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
