import { File, Paths } from 'expo-file-system';
import { authenticateAsync, getEnrolledLevelAsync, SecurityLevel } from 'expo-local-authentication';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import { DADOS } from '../content/dados';

const copia = () => new File(Paths.cache, DADOS.arquivo);
/** A folha de envio ainda lê o arquivo depois de fechar. A cópia some alguns minutos depois, ou na próxima vez que o app abrir. */
const ESPERA = 5 * 60_000;
export function limparPdf() {
  try {
    const f = copia();
    if (f.exists) f.delete();
  } catch { /* sem cópia para apagar */ }
}

/** Pede o desbloqueio do celular, quando ele tem um. */
export async function desbloquear(motivo: string): Promise<boolean> {
  try {
    return (await getEnrolledLevelAsync()) === SecurityLevel.NONE || (await authenticateAsync({ promptMessage: motivo, cancelLabel: 'Cancelar' })).success;
  } catch {
    return false;
  }
}

/** Pede o desbloqueio e abre a folha para escolher onde guardar. Devolve o que dizer na tela. */
export async function entregarPdf(montar: () => Uint8Array, jaDesbloqueou = false): Promise<string> {
  try {
    if (!jaDesbloqueou && !(await desbloquear(DADOS.desbloquear))) return DADOS.semSenha;
    if (!(await isAvailableAsync())) return DADOS.falhou;
    limparPdf();
    const f = copia();
    f.create();
    f.write(montar());
    setTimeout(limparPdf, ESPERA);
    await shareAsync(f.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
    return '';
  } catch {
    limparPdf();
    return DADOS.falhou;
  }
}
