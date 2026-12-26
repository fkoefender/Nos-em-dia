import { chaveDoDia, quadroDoAno } from './ano';
import { TEMAS } from '../content/grupos';
import type { DiaDoAno, Guardado, Pessoa } from './tipos';

/** O que a própria pessoa marcou e respondeu no dia de um texto dela. Só junta o que já está no aparelho: não conta para ninguém e não conclui nada. */
export type DiaDoEscrito = { valor?: DiaDoAno; /** Só enquanto a hora de cada marca ainda está guardada. */ sol: number; nuvem: number; /** Temas que a pessoa terminou de responder naquele dia. */ temas: string[] };
export type Escrito = Guardado & { dia: DiaDoEscrito };

/** Do mais novo ao mais antigo. Sem o aceite deste uso, o sol e a nuvem ficam de fora. Carinho e intimidade nunca aparece entre os temas, como no PDF. */
export function escritos(p: Pessoa, agora: number): Escrito[] {
  const marcas = new Map(p.diaNoEscrito ? quadroDoAno(p, agora).map((d) => [chaveDoDia(d.em), d]) : []);
  const temas = TEMAS.filter((g) => !g.opcional).map((g) => ({ nome: g.nome, dias: (p.grupos[g.id]?.rodadas ?? []).flatMap((r) => (r.fim && !r.pulada ? [chaveDoDia(r.fim)] : [])) }));
  return [...p.guardados].sort((a, b) => b.em - a.em).map((g) => {
    const chave = chaveDoDia(g.em);
    const d = marcas.get(chave);
    const conta = (v: 'sol' | 'nuvem') => d?.marcas.filter((m) => m.valor === v).length ?? 0;
    return { ...g, dia: { valor: d?.valor, sol: conta('sol'), nuvem: conta('nuvem'), temas: temas.filter((t) => t.dias.includes(chave)).map((t) => t.nome) } };
  });
}
