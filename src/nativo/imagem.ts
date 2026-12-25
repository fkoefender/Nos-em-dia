import { File, Paths } from 'expo-file-system';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import type Svg from 'react-native-svg';

/** Transforma o desenho em imagem e abre a folha de envio do celular. Devolve o que dizer na tela, ou vazio. */
export async function enviarDesenho(svg: InstanceType<typeof Svg> | null, nome: string, tamanho: { width: number; height: number }): Promise<string> {
  try {
    if (!svg || !(await isAvailableAsync())) return 'Este celular não deixou enviar a imagem.';
    const base64 = await new Promise<string>((pronto) => svg.toDataURL((x: string) => pronto(x), tamanho));
    const arquivo = new File(Paths.cache, nome);
    arquivo.create({ overwrite: true });
    arquivo.write(base64.replace(/\s/g, ''), { encoding: 'base64' });
    await shareAsync(arquivo.uri, { mimeType: 'image/png', UTI: 'public.png' });
    return '';
  } catch {
    return 'Não deu para criar a imagem agora. Tente de novo.';
  }
}
