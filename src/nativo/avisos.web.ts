import type { Estado, Quem, RespostaAviso } from '../core/tipos';

/** No navegador não há notificação com botões. A prévia mostra o cartão de Sol e Nuvem na tela inicial. */
export const pedirPermissao = async () => true;
export const agendar = async (_e: Estado, _q: Quem) => {};
export const ouvirRespostas = (_: (enviadoEm: number, valor: RespostaAviso) => void, _marcar: (vez: number) => void) => () => {};
export const ouvirRetrato = (_: (g: number) => void, __: () => void) => () => {};
export const respostasGuardadas = async (): Promise<{ enviadoEm: number; valor: RespostaAviso; em: number }[]> => [];
export const esquecerGuardadas = async () => {};
