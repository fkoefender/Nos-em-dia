import { usePreventScreenCapture } from 'expo-screen-capture';

/** Enquanto a tela está aberta, o celular não deixa tirar foto dela nem mostra o conteúdo na lista de apps abertos. */
export const useSemFoto = () => usePreventScreenCapture('sem-foto');
