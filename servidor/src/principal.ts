import { readFileSync } from 'node:fs';
import pg from 'pg';
import { aplicarConfig } from '../../src/core/config';
import type { Banco } from './banco';
import { criarCofre } from './cofre';
import { criarHttp } from './http';
import { criarEntrada } from './leitura';
import { criarServico } from './servico';

// Semana e domingo contam no horário de Brasília, como nos celulares.
process.env.TZ = 'America/Sao_Paulo';

const precisa = (nome: string): string => {
  const v = process.env[nome];
  if (!v) throw new Error(`Falta a variável ${nome}`);
  return v;
};

// Números grandes viram number: datas em milissegundos cabem com folga.
pg.types.setTypeParser(20, Number);
const poco = new pg.Pool({ connectionString: precisa('DATABASE_URL'), max: 10 });
poco.on('error', () => console.error('banco: conexão perdida'));
const banco: Banco = {
  query: (sql, v) => poco.query(sql, v as unknown[]) as never,
  async transacao(f) {
    for (let volta = 0; ; volta++) {
      const c = await poco.connect();
      try {
        await c.query('begin');
        const r = await f({ query: (sql, v) => c.query(sql, v as unknown[]) as never });
        await c.query('commit');
        return r;
      } catch (x) {
        await c.query('rollback').catch(() => {});
        // Os dois celulares mexeram ao mesmo tempo: tenta de novo.
        if (volta < 3 && ['40P01', '40001'].includes((x as { code?: string }).code ?? '')) continue;
        throw x;
      } finally {
        c.release();
      }
    }
  },
};

if (process.env.AJUSTES) aplicarConfig(JSON.parse(readFileSync(process.env.AJUSTES, 'utf8')));
const servico = criarServico({
  banco,
  cofre: criarCofre({ respostas: precisa('CHAVE_RESPOSTAS'), ligacao: precisa('CHAVE_LIGACAO') }),
});
await servico.preparar();
await servico.pulsar();
setInterval(() => void servico.pulsar().catch(() => console.error('pulso: falhou')), 10_000).unref();
const limpar = () => void servico.limpar().catch((x) => console.error('limpeza: falhou', x?.code ?? x?.name));
// Sem empresa de e-mail contratada, `correio` fica vazio e não há o que enviar.
setInterval(() => void servico.enviarCopias().catch(() => console.error('cópia: envio falhou')), 60_000).unref();
setTimeout(limpar, 60_000).unref();
setInterval(limpar, 6 * 3_600_000).unref();

const http = criarHttp(servico, {
  lojas: { android: process.env.LOJA_ANDROID ?? 'https://play.google.com/store/apps/details?id=br.com.nosemdia.app', iphone: process.env.LOJA_IPHONE ?? 'https://apps.apple.com/br/' },
  origem: process.env.ORIGEM_DEMONSTRACAO,
  contato: process.env.CONTATO,
  // Quem lê os pedidos de "Algo não parece certo?". O valor sai de `npm run leitor -- nome`.
  entrada: criarEntrada(process.env.LEITURA ?? ''),
  proxies: Number(process.env.PROXIES ?? 0),
});
const porta = Number(process.env.PORT ?? 8787);
http.listen(porta, () => console.log(`servidor na porta ${porta}`));
process.on('SIGTERM', () => http.close(() => void poco.end().then(() => process.exit(0))));
