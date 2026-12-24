/** Na prévia, a mensagem é copiada. No celular, abre a folha de envio. */
export async function compartilhar(texto: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(texto);
    return 'Mensagem copiada. No app do celular, este botão abre o envio.';
  } catch {
    return 'Não deu para copiar aqui. Selecione o texto acima.';
  }
}
