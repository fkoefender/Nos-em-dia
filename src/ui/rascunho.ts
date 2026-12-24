import { useEffect, useRef } from 'react';

/** Guarda sozinho o que a pessoa está fazendo: pouco depois de cada mudança e ao sair da tela. */
export function useRascunho<T>(valor: T | null, guardar: (v: T | null) => void) {
  const texto = JSON.stringify(valor);
  const salvo = useRef(texto);
  const ultimo = useRef({ texto, valor, guardar });
  ultimo.current = { texto, valor, guardar };
  const salvar = useRef(() => {
    const u = ultimo.current;
    if (u.texto === salvo.current) return;
    salvo.current = u.texto;
    u.guardar(u.valor);
  });
  useEffect(() => {
    const t = setTimeout(salvar.current, 400);
    return () => clearTimeout(t);
  }, [texto]);
  useEffect(() => {
    const s = salvar.current;
    return () => s();
  }, []);
}
