import type { ToqueDoWidget } from '../core/tipos';

/** Na prévia não existe tela inicial do celular. A tela Minha semana mostra uma cópia que funciona. */
export const temWidget = true;
export const podeFixar = false;
export const configurarWidget = async (_ativo: boolean, _pergunta: string) => {};
export const lerToques = async (): Promise<ToqueDoWidget[]> => [];
export const descartarToques = async (_ids: string[]) => {};
export const fixarWidget = async () => false;
export const configurarDias = async (_dia?: string, _emMeses?: boolean) => {};
export const fixarDias = async () => false;
