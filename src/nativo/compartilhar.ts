import { Share } from 'react-native';

/** Abre a folha de envio do celular. Devolve o que dizer na tela, ou vazio. */
export async function compartilhar(texto: string): Promise<string> {
  const r = await Share.share({ message: texto });
  return r.action === Share.sharedAction ? 'Convite enviado.' : '';
}
