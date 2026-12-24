import * as Clipboard from 'expo-clipboard';

export const copiar = (texto: string) => Clipboard.setStringAsync(texto).then((ok) => ok, () => false);

/** Só lê quando a pessoa toca em "Colar convite". */
export const colar = () => Clipboard.getStringAsync().catch(() => '');

/** Aceita as 6 letras sozinhas ou a mensagem inteira, com o link no fim. */
export const extrairCodigo = (texto: string) => (texto.trim().match(/(?:^|\/)([A-Za-z]{6})$/)?.[1] ?? '').toUpperCase();
