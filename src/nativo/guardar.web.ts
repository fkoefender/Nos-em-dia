/** Prévia no navegador: fica só neste aparelho e funciona mesmo quando o armazenamento está bloqueado. */
const memoria = new Map<string, string>();
export async function ler(chave: string): Promise<string | null> {
  try {
    return localStorage.getItem(chave) ?? memoria.get(chave) ?? null;
  } catch {
    return memoria.get(chave) ?? null;
  }
}
export async function gravar(chave: string, valor: string) {
  memoria.set(chave, valor);
  try {
    localStorage.setItem(chave, valor);
  } catch {
    // Sem armazenamento, a prévia continua só na memória.
  }
}
export async function apagar(chave: string) {
  memoria.delete(chave);
  try {
    localStorage.removeItem(chave);
  } catch {
    // Sem armazenamento, só havia a cópia na memória.
  }
}
export async function recomecar() {
  memoria.clear();
  try {
    localStorage.clear();
  } catch {
    // Sem armazenamento, não há o que apagar.
  }
}
