import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, randomInt } from 'node:crypto';

export type Cofre = {
  fechar(uso: Uso, valor: unknown, dono: string): string;
  abrir<T>(uso: Uso, texto: string, dono: string): T;
  /** Resumo com chave, para achar um convite ou guardar a prova de um aceite sem guardar o original. */
  marca(texto: string): string;
};
type Uso = 'respostas' | 'ligacao';

/** Duas chaves-mestras diferentes: quem tiver só uma não junta quem entrou ao que foi respondido. */
export function criarCofre(chaves: Record<Uso, string>): Cofre {
  const ler = (nome: Uso) => {
    const b = Buffer.from(chaves[nome] ?? '', 'base64');
    if (b.length !== 32) throw new Error(`A chave de ${nome} precisa ter 32 bytes em base64`);
    return b;
  };
  const mestras = { respostas: ler('respostas'), ligacao: ler('ligacao') };
  if (mestras.respostas.equals(mestras.ligacao)) throw new Error('As duas chaves do cofre precisam ser diferentes');
  const derivar = (m: Buffer, para: string) => Buffer.from(hkdfSync('sha256', m, '', para, 32));
  const cifra = { respostas: derivar(mestras.respostas, 'cifra'), ligacao: derivar(mestras.ligacao, 'cifra') };
  const paraMarca = derivar(mestras.ligacao, 'marca');
  return {
    fechar(uso, valor, dono) {
      const iv = randomBytes(12);
      const c = createCipheriv('aes-256-gcm', cifra[uso], iv).setAAD(Buffer.from(dono));
      const corpo = Buffer.concat([c.update(JSON.stringify(valor), 'utf8'), c.final()]);
      return Buffer.concat([iv, c.getAuthTag(), corpo]).toString('base64');
    },
    abrir(uso, texto, dono) {
      const b = Buffer.from(texto, 'base64');
      const d = createDecipheriv('aes-256-gcm', cifra[uso], b.subarray(0, 12), { authTagLength: 16 }).setAAD(Buffer.from(dono));
      d.setAuthTag(b.subarray(12, 28));
      return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
    },
    marca: (texto) => createHmac('sha256', paraMarca).update(texto).digest('hex'),
  };
}

export const novaChave = () => randomBytes(32).toString('base64url');
export const resumo = (t: string) => createHash('sha256').update(t).digest('hex');
export const codigoDeSeis = () => String(randomInt(0, 1_000_000)).padStart(6, '0');
export const novoCodigo = () => randomBytes(16).toString('hex');
export const acasoSeguro = () => randomInt(0, 2 ** 40) / 2 ** 40;
