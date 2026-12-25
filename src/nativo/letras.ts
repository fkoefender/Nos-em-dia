import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { lerLetra } from '../core/letras';
import { LETRAS_DE_TODOS, type Letras } from '../core/pdf';
import { ARQUIVOS } from './arquivosDeLetra';

/** As letras do app, para o PDF. Se alguma não abrir, ficam as que todo leitor de PDF tem. */
export async function letrasDoApp(): Promise<Letras> {
  try {
    const [normal, forte, titulo] = await Promise.all(ARQUIVOS.map(async ([nome, arquivo]) => {
      const a = await Asset.fromModule(arquivo).downloadAsync();
      return lerLetra(nome, await new File(a.localUri!).bytes());
    }));
    return { normal, forte, titulo };
  } catch {
    return LETRAS_DE_TODOS;
  }
}
