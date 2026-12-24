import type { Estado, Quem } from '../core/tipos';

/** No navegador não há notificação com botões. A prévia mostra o cartão de Sol e Nuvem na tela inicial. */
export const pedirPermissao = async () => true;
export const agendar = async (_e: Estado, _q: Quem) => {};
export const ouvirRespostas = (_: (enviadoEm: number, valor: 'sol' | 'nuvem' | 'agora_nao') => void) => () => {};
