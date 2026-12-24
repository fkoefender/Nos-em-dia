import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';

/**
 * Banco local cifrado com SQLCipher. A chave é aleatória e fica no Keychain (iPhone) ou no Keystore (Android).
 * Exige uma compilação própria do app: o Expo Go não traz o SQLCipher.
 */
let banco: SQLite.SQLiteDatabase | undefined;

async function abrir() {
  if (banco) return banco;
  let chave = await SecureStore.getItemAsync('chave-do-banco');
  if (!chave) {
    chave = Array.from(Crypto.getRandomBytes(32), (b) => b.toString(16).padStart(2, '0')).join('');
    await SecureStore.setItemAsync('chave-do-banco', chave, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY });
  }
  const b = await SQLite.openDatabaseAsync('nos-em-dia.db');
  await b.execAsync(`PRAGMA key = "x'${chave}'"; CREATE TABLE IF NOT EXISTS dados (chave TEXT PRIMARY KEY, valor TEXT NOT NULL);`);
  banco = b;
  return b;
}

export async function ler(chave: string): Promise<string | null> {
  const linha = await (await abrir()).getFirstAsync<{ valor: string }>('SELECT valor FROM dados WHERE chave = ?', chave);
  return linha?.valor ?? null;
}
export async function gravar(chave: string, valor: string) {
  await (await abrir()).runAsync('INSERT OR REPLACE INTO dados (chave, valor) VALUES (?, ?)', chave, valor);
}
