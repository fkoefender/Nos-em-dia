import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

/** O sol e nuvem do Início sempre começa oculto. O olho mostra só até a pessoa sair do app, e nada disso é guardado. */
let aVista = false;
const quemOlha = new Set<() => void>();
export function mostrarSol(x: boolean) {
  aVista = x;
  quemOlha.forEach((f) => f());
}
AppState.addEventListener('change', (s) => { if (s === 'background') mostrarSol(false); });

export const useSolAVista = () => useSyncExternalStore((f) => { quemOlha.add(f); return () => quemOlha.delete(f); }, () => aVista, () => false);
