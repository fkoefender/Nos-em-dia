import { Asset } from 'expo-asset';
import { lerLetra } from '../core/letras';
import { LETRAS_DE_TODOS, type Letras } from '../core/pdf';
import { ARQUIVOS } from './arquivosDeLetra';

/** Na prévia, a letra já está dentro da página. Não há pedido à internet. */
export async function letrasDoApp(): Promise<Letras> {
  try {
    const [normal, forte, titulo] = await Promise.all(ARQUIVOS.map(async ([nome, arquivo]) => {
      const uri = Asset.fromModule(arquivo).uri;
      if (uri.startsWith('data:')) return lerLetra(nome, Uint8Array.from(atob(uri.slice(uri.indexOf(',') + 1)), (c) => c.charCodeAt(0)));
      return lerLetra(nome, new Uint8Array(await (await fetch(uri)).arrayBuffer()));
    }));
    return { normal, forte, titulo };
  } catch {
    return LETRAS_DE_TODOS;
  }
}
