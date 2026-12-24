export const temCalendario = true;

/** Na prévia não existe calendário do celular. */
export async function porNoCalendario(_quando: number): Promise<string> {
  return 'No app do celular, este botão abre o seu calendário já preenchido.';
}
