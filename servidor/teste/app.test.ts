import { randomBytes } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

// O aparelho de mentira guarda tudo na memória; o resto é o código do app falando com o servidor de verdade.
const memoria = vi.hoisted(() => new Map<string, string>());
vi.mock('../../src/nativo/guardar', () => ({ gravar: async (k: string, v: string) => void memoria.set(k, v), ler: async (k: string) => memoria.get(k) ?? null }));
vi.mock('../../src/nativo/segredo', () => ({ gravarConta: async (v: string) => void memoria.set('conta', v), lerConta: async () => memoria.get('conta') ?? null, apagarConta: async () => void memoria.delete('conta') }));

import * as A from '../../src/core/acoes';
import { config } from '../../src/core/config';
import { criarSinc } from '../../src/ui/sinc';
import type { Banco } from '../src/banco';
import { criarCofre } from '../src/cofre';
import { criarHttp } from '../src/http';
import { criarEntrada, novaEntrada } from '../src/leitura';
import { criarServico, type Servico } from '../src/servico';

let s: Servico;
let http: ReturnType<typeof criarHttp>;
beforeAll(async () => {
  const pg = new PGlite();
  const banco: Banco = { query: (q, v) => pg.query(q, v) as never, transacao: (f) => pg.transaction((t) => f({ query: (q, v) => t.query(q, v) as never })) as never };
  const chave = () => randomBytes(32).toString('base64');
  s = criarServico({ banco, cofre: criarCofre({ respostas: chave(), ligacao: chave() }) });
  await s.preparar();
  http = criarHttp(s, { lojas: { android: 'https://a.example/', iphone: 'https://i.example/' }, entrada: criarEntrada((await novaEntrada('leitor')).valor) });
  await new Promise<void>((ok) => http.listen(0, '127.0.0.1', ok));
  config.servidor = `http://127.0.0.1:${(http.address() as { port: number }).port}`;
});
afterAll(() => void http.close());

it('o app envia um pedido, recebe a resposta e apaga, mesmo sem ter conta antes', async () => {
  const e = A.estadoInicial();
  const { conferencia } = criarSinc({ estado: () => e, trocar: () => {}, avisar: () => {} });
  const pedido = { id: A.novaOp(), tema: 3, texto: 'O nível não combina com o que eu respondi.', versao: '0.1.0', conta: 'igual' as const, aceite: '2026-12-26.6' };
  // Dois toques seguidos: uma conta e um pedido só.
  const [um, dois] = await Promise.all([conferencia.enviar(pedido), conferencia.enviar(pedido)]);
  expect(um).toMatchObject({ em: expect.any(Number), ate: expect.any(Number) });
  expect(dois === null || (dois as { em: number }).em === (um as { em: number }).em).toBe(true);
  expect(await conferencia.enviar({ ...pedido, id: A.novaOp(), texto: 'Ele me bate quando bebe' })).toBe('ajuda');
  const [x] = await s.pedidosParaLer();
  await s.responderConferencia(x.codigo, 'Conferi.');
  expect(await conferencia.ver()).toMatchObject([{ id: pedido.id, grupo: 3, texto: pedido.texto, resposta: { texto: 'Conferi.' } }]);
  expect(await conferencia.apagar(pedido.id)).toBe(true);
  expect(await conferencia.ver()).toEqual([]);
  // Com o servidor fora, nada é dado como enviado nem como apagado.
  const certo = config.servidor;
  config.servidor = 'http://127.0.0.1:1';
  expect([await conferencia.enviar({ ...pedido, id: A.novaOp() }), await conferencia.ver(), await conferencia.apagar('x')]).toEqual([null, null, false]);
  config.servidor = certo;
});
