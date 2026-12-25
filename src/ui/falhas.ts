import { VERSAO_APP } from '../core/toques';
import { apagar, gravar, ler } from '../nativo/guardar';
import { telaAtual } from './toque';

const CHAVE = 'falha-v1';
export type Falha = { tela: string; tipo: string; versao: string };

/** Quando uma tela quebra, fica guardado só em que tela foi e o nome do erro. A mensagem do erro não: ela poderia trazer algo que a pessoa escreveu. */
export const guardarFalha = (x: unknown) => {
  const tipo = x instanceof Error && /^[A-Za-z]{2,30}$/.test(x.name) ? x.name : 'Outro';
  return gravar(CHAVE, JSON.stringify({ tela: telaAtual(), tipo, versao: VERSAO_APP } satisfies Falha)).catch(() => {});
};
/** Lê e já tira do aparelho: cada falha é contada uma vez, ou nenhuma. */
export async function tirarFalha(): Promise<Falha | null> {
  const x = await ler(CHAVE).catch(() => null);
  if (!x) return null;
  await apagar(CHAVE).catch(() => {});
  return JSON.parse(x) as Falha;
}

/** As que acontecem fora do desenho da tela, como num toque. No navegador, este gancho não existe. */
type Ganchos = { getGlobalHandler(): (x: unknown, fatal?: boolean) => void; setGlobalHandler(f: (x: unknown, fatal?: boolean) => void): void };
export function ouvirFalhas() {
  const g = (globalThis as { ErrorUtils?: Ganchos }).ErrorUtils;
  if (!g) return;
  const antes = g.getGlobalHandler();
  g.setGlobalHandler((x, fatal) => { void guardarFalha(x); antes(x, fatal); });
}
