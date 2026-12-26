import { getRandomBytes } from 'expo-crypto';

/** Bytes ao acaso, do gerador seguro do aparelho. */
export const acaso = (n: number): Uint8Array => getRandomBytes(n);
