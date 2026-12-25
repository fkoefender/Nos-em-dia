import { Pressable, type PressableProps } from 'react-native';
import { vibrar } from '../nativo/vibrar';
import type { TipoToque } from '../core/tipos';

type Toque = { tela: string; tipo: TipoToque; segundos: number; sigilosa: boolean };
let tela = 'Entrada';
let aberta = Date.now();
let sigilosa = false;
let vibra = true;
let ouvinte: ((t: Toque) => void) | undefined;
let ouvinteTela: ((nome: string) => void) | undefined;

/** `calada`: a abertura não entra no registro. */
export function telaAberta(nome: string, calada = false) {
  tela = nome;
  aberta = Date.now();
  if (!calada) ouvinteTela?.(nome);
}
export const telaAtual = () => tela;
/** A tela já aberta passou a poder ser registrada, como o tema opcional depois de "Responder". */
export const telaComecou = (nome: string) => ouvinteTela?.(nome);
/** Cada pergunta conta do zero: senão, a que ficou sem registro apareceria como um intervalo dobrado na seguinte. */
export const zerarRelogio = () => void (aberta = Date.now());
/** Ligada enquanto uma pergunta de segurança está na tela. */
export const marcarSigilosa = (v: boolean) => void (sigilosa = v);
export const ouvirToques = (f: typeof ouvinte) => {
  ouvinte = f;
  return () => void (ouvinte = undefined);
};

export const ouvirTelas = (f: typeof ouvinteTela) => {
  ouvinteTela = f;
  return () => void (ouvinteTela = undefined);
};

export const ligarVibracao = (v: boolean) => void (vibra = v);
/** O toque leve de cada linha que passa pelo meio da roda. */
export const tique = () => { if (vibra) vibrar(); };
/** Telas calmas: nenhum efeito, igual para todos. */
const CALMAS = ['Checagem', 'Contatos'];

/** Pressable que avisa o registro de percurso. O registro decide se pode guardar. */
export function Toque({ tipo = 'botao', sigiloso = false, onPress, ...resto }: PressableProps & { tipo?: TipoToque; /** Nunca entra no registro, em nenhuma tela. */ sigiloso?: boolean }) {
  return (
    <Pressable
      {...resto}
      onPress={(ev) => {
        ouvinte?.({ tela, tipo, segundos: (Date.now() - aberta) / 1000, sigilosa: sigilosa || sigiloso });
        if (vibra && !CALMAS.includes(tela)) vibrar();
        onPress?.(ev);
      }}
    />
  );
}
