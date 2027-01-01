import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import type { ToqueDoWidget } from '../core/tipos';

type Modulo = {
  configurar(ativo: boolean, pergunta: string): Promise<void>;
  toques(): Promise<ToqueDoWidget[]>;
  descartar(ids: string[]): Promise<void>;
  fixar(): Promise<boolean>;
  /** Só no Android. Sem data, o widget pede para abrir o app. */
  configurarDias?(dia: string, emMeses: boolean): Promise<void>;
  fixarDias?(): Promise<boolean>;
};
/** O código do widget está em modules/widget-sol-nuvem (Android e ponte) e em targets/widget (iPhone). */
const modulo = requireOptionalNativeModule<Modulo>('WidgetSolNuvem');

export const temWidget = !!modulo && (Platform.OS === 'android' || parseInt(String(Platform.Version), 10) >= 17);
export const podeFixar = Platform.OS === 'android';

export const configurarWidget = async (ativo: boolean, pergunta: string) => modulo?.configurar(ativo, pergunta);
export const lerToques = async () => (await modulo?.toques()) ?? [];
export const descartarToques = async (ids: string[]) => modulo?.descartar(ids);
export const fixarWidget = async () => (await modulo?.fixar()) ?? false;
export const configurarDias = async (dia?: string, emMeses = false) => modulo?.configurarDias?.(dia ?? '', emMeses);
export const fixarDias = async () => (await modulo?.fixarDias?.()) ?? false;
