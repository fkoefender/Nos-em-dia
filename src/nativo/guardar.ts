import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';

/**
 * Banco local cifrado com SQLCipher. A chave é aleatória e fica no Keychain (iPhone) ou no Keystore (Android).
 * Exige uma compilação própria do app: o Expo Go não traz o SQLCipher.
 */
let banco: Promise<SQLite.SQLiteDatabase> | undefined;

/** Uma abertura por vez, para duas leituras juntas não criarem duas chaves. Se falhar, a próxima tenta de novo. */
const abrir = () => (banco ??= abrirBanco().catch((erro) => {
  banco = undefined;
  throw erro;
}));

async function abrirBanco() {
  let chave = await SecureStore.getItemAsync('chave-do-banco');
  if (!chave) {
    chave = Array.from(Crypto.getRandomBytes(32), (b) => b.toString(16).padStart(2, '0')).join('');
    await SecureStore.setItemAsync('chave-do-banco', chave, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY });
  }
  const b = await SQLite.openDatabaseAsync('nos-em-dia.db');
  await b.execAsync(`PRAGMA key = "x'${chave}'"; CREATE TABLE IF NOT EXISTS dados (chave TEXT PRIMARY KEY, valor TEXT NOT NULL);`);
  return b;
}

/** Só depois de a pessoa escolher começar do zero: apaga o banco que não abre mais. */
export async function recomecar() {
  banco = undefined;
  await SQLite.deleteDatabaseAsync('nos-em-dia.db').catch(() => {});
  await SecureStore.deleteItemAsync('chave-do-banco');
}

export async function ler(chave: string): Promise<string | null> {
  const linha = await (await abrir()).getFirstAsync<{ valor: string }>('SELECT valor FROM dados WHERE chave = ?', chave);
  return linha?.valor ?? null;
}
export async function apagar(chave: string) {
  await (await abrir()).runAsync('DELETE FROM dados WHERE chave = ?', chave);
}
export async function gravar(chave: string, valor: string) {
  await (await abrir()).runAsync('INSERT OR REPLACE INTO dados (chave, valor) VALUES (?, ?)', chave, valor);
}
