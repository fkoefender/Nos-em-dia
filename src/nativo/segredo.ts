import * as SecureStore from 'expo-secure-store';

/** A chave que abre a conta no servidor fica no Keychain ou no Keystore, fora do banco e das cópias do celular. */
const NOME = 'conta-no-servidor';
export const lerConta = () => SecureStore.getItemAsync(NOME);
export const gravarConta = (v: string) => SecureStore.setItemAsync(NOME, v, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY });
export const apagarConta = () => SecureStore.deleteItemAsync(NOME);
