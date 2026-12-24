/** Só para testar dois celulares no navegador. A prévia não usa servidor. */
import { gravar, ler } from './guardar';

const NOME = 'conta-no-servidor';
export const lerConta = async () => (await ler(NOME)) || null;
export const gravarConta = (v: string) => gravar(NOME, v);
export const apagarConta = () => gravar(NOME, '');
