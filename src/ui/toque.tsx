import { Pressable, type PressableProps } from 'react-native';
import type { TipoToque } from '../core/tipos';

type Toque = { tela: string; tipo: TipoToque; segundos: number; sigilosa: boolean };
let tela = 'Entrada';
let aberta = Date.now();
let sigilosa = false;
let ouvinte: ((t: Toque) => void) | undefined;

export function telaAberta(nome: string) {
  tela = nome;
  aberta = Date.now();
}
/** Ligada enquanto uma pergunta de segurança está na tela. */
export const marcarSigilosa = (v: boolean) => void (sigilosa = v);
export const ouvirToques = (f: typeof ouvinte) => {
  ouvinte = f;
  return () => void (ouvinte = undefined);
};

/** Pressable que avisa o registro de percurso. O registro decide se pode guardar. */
export function Toque({ tipo = 'botao', onPress, ...resto }: PressableProps & { tipo?: TipoToque }) {
  return (
    <Pressable
      {...resto}
      onPress={(ev) => {
        ouvinte?.({ tela, tipo, segundos: (Date.now() - aberta) / 1000, sigilosa });
        onPress?.(ev);
      }}
    />
  );
}
