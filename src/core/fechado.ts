/**
 * Fecha um PDF com senha, no próprio aparelho: AES de 256 bits, revisão 6 do padrão (ISO 32000-2, 7.6.4).
 * Qualquer leitor de PDF abre com a senha. As contas de cifra vêm da biblioteca @noble; aqui fica só a ordem que o padrão pede.
 */
import { cbc, ecb } from '@noble/ciphers/aes.js';
import { sha256, sha384, sha512 } from '@noble/hashes/sha2.js';

/** Bytes ao acaso, do gerador seguro do aparelho. */
export type Acaso = (n: number) => Uint8Array;
export type Fecho = { /** O número do arquivo, que o padrão exige. */ numero: string; /** O que entra no arquivo para o leitor conferir a senha. */ dicionario: string; cifrar(dados: Uint8Array): Uint8Array };

const juntar = (...l: Uint8Array[]) => {
  const r = new Uint8Array(l.reduce((s, x) => s + x.length, 0));
  let i = 0;
  for (const x of l) { r.set(x, i); i += x.length; }
  return r;
};
export const emHexa = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const semSobra = { disablePadding: true };
const ZERO = new Uint8Array(16);

/** O resumo da senha, lento de propósito: no mínimo 64 voltas. */
function resumo(senha: Uint8Array, sal: Uint8Array, dono: Uint8Array): Uint8Array {
  let k = sha256(juntar(senha, sal, dono));
  for (let volta = 1; ; volta++) {
    const um = juntar(senha, k, dono);
    const muitos = new Uint8Array(um.length * 64);
    for (let i = 0; i < 64; i++) muitos.set(um, i * um.length);
    const c = cbc(k.slice(0, 16), k.slice(16, 32), semSobra).encrypt(muitos);
    const resto = c.slice(0, 16).reduce((s, x) => s + x, 0) % 3;
    k = (resto === 0 ? sha256 : resto === 1 ? sha384 : sha512)(c);
    if (volta >= 64 && c[c.length - 1] <= volta - 32) return k.slice(0, 32);
  }
}

export function criarFecho(senha: string, acaso: Acaso): Fecho {
  const s = Uint8Array.from(senha, (x) => x.charCodeAt(0));
  const chave = acaso(32);
  const [confereU, abreU, confereO, abreO] = [acaso(8), acaso(8), acaso(8), acaso(8)];
  const nada = new Uint8Array(0);
  const U = juntar(resumo(s, confereU, nada), confereU, abreU);
  const UE = cbc(resumo(s, abreU, nada), ZERO, semSobra).encrypt(chave);
  const O = juntar(resumo(s, confereO, U), confereO, abreO);
  const OE = cbc(resumo(s, abreO, U), ZERO, semSobra).encrypt(chave);
  // Quem tem a senha pode tudo com o arquivo: imprimir, copiar e mudar.
  const permite = juntar(Uint8Array.of(0xfc, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x54, 0x61, 0x64, 0x62), acaso(4));
  const Perms = ecb(chave, semSobra).encrypt(permite);
  return {
    numero: emHexa(acaso(16)),
    dicionario: `<< /Filter /Standard /V 5 /R 6 /Length 256 /P -4 /EncryptMetadata true /CF << /StdCF << /AuthEvent /DocOpen /CFM /AESV3 /Length 32 >> >> /StmF /StdCF /StrF /StdCF /U <${emHexa(U)}> /UE <${emHexa(UE)}> /O <${emHexa(O)}> /OE <${emHexa(OE)}> /Perms <${emHexa(Perms)}> >>`,
    cifrar(dados) {
      const comeco = acaso(16);
      return juntar(comeco, cbc(chave, comeco).encrypt(dados));
    },
  };
}

/** Sem letras que se confundem, para dar certo ao digitar: nada de l, i, o, 0 e 1. */
const LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789';
export function novaSenha(acaso: Acaso, tamanho = 12): string {
  let r = '';
  // Um byte acima do último múltiplo sai do sorteio, para toda letra ter a mesma chance.
  while (r.length < tamanho) for (const b of acaso(tamanho)) if (b < 256 - (256 % LETRAS.length) && r.length < tamanho) r += LETRAS[b % LETRAS.length];
  return r;
}

export function emBase64(b: Uint8Array): string {
  const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const partes: string[] = [];
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    partes.push(L[n >> 18] + L[(n >> 12) & 63] + (i + 1 < b.length ? L[(n >> 6) & 63] : '=') + (i + 2 < b.length ? L[n & 63] : '='));
  }
  return partes.join('');
}
