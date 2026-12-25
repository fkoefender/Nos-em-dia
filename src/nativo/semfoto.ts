import { useEffect } from 'react';
import { allowScreenCaptureAsync, preventScreenCaptureAsync, usePreventScreenCapture } from 'expo-screen-capture';

/** Enquanto a tela está aberta, o celular não deixa tirar foto dela nem mostra o conteúdo na lista de apps abertos. */
export const useSemFoto = () => usePreventScreenCapture('sem-foto');

/** O mesmo, no app inteiro, para quem ligou "Esconder o app". */
export function useEsconder(ligado: boolean) {
  useEffect(() => {
    if (!ligado) return;
    preventScreenCaptureAsync('app').catch(() => {});
    return () => void allowScreenCaptureAsync('app').catch(() => {});
  }, [ligado]);
}
