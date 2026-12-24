import { config } from './config';

/** Recebe só se o casal assina. Nenhum outro dado da pessoa pode entrar nesta decisão. */
export function anuncioAtual(assinante: boolean) {
  const a = config.anuncio;
  return a.ligado && !assinante && a.empresa && a.texto && a.link.startsWith('https://') ? a : null;
}
