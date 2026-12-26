import { novaEntrada } from './leitura';

/** `npm run leitor -- nome`: cria a senha de quem lê os pedidos. Ela aparece só desta vez. */
const nome = process.argv[2] ?? '';
if (!/^[a-z0-9]{2,20}$/.test(nome)) throw new Error('Diga um nome só com letras minúsculas e números');
const { senha, valor } = await novaEntrada(nome);
console.log(`Senha de ${nome}: ${senha}\nVariável LEITURA do servidor: ${valor}`);
