import { authenticateAsync, getEnrolledLevelAsync, SecurityLevel } from 'expo-local-authentication';
import { TRAVA } from '../content/trava';

/** O celular tem senha, digital ou rosto? */
export const temSenha = async () => (await getEnrolledLevelAsync().catch(() => SecurityLevel.NONE)) !== SecurityLevel.NONE;

/** Quem tirou a senha do celular depois de ligar a trava não fica preso do lado de fora. */
export async function destravar(): Promise<boolean> {
  if (!(await temSenha())) return true;
  return (await authenticateAsync({ promptMessage: TRAVA.pedido, cancelLabel: 'Cancelar' }).catch(() => ({ success: false }))).success;
}
