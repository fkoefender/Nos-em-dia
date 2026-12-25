import { useEffect, useRef } from 'react';

/**
 * Guarda sozinho o que a pessoa está fazendo: pouco depois de cada mudança e ao sair da tela.
 * Devolve `limpar`, para chamar ao enviar ou guardar: a tela pode fechar no mesmo toque, e sem isso o texto já enviado voltaria.
 */
export function useRascunho<T>(valor: T | null, guardar: (v: T | null) => void): () => void {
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
  const limpar = useRef(() => {
    salvo.current = 'null';
    ultimo.current = { ...ultimo.current, texto: 'null', valor: null };
    ultimo.current.guardar(null);
  });
  useEffect(() => {
    const t = setTimeout(salvar.current, 400);
    return () => clearTimeout(t);
  }, [texto]);
  useEffect(() => {
    const s = salvar.current;
    return () => s();
  }, []);
  return limpar.current;
}
