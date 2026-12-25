import { inicioDoDia } from './momentos';
import type { Passo } from './tipos';

export const inicioDoMes = (em: number) => { const d = new Date(em); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
export const outroMes = (mes: number, n: number) => { const d = new Date(mes); return new Date(d.getFullYear(), d.getMonth() + n, 1).getTime(); };
const seguinte = (dia: number) => { const d = new Date(dia); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(); };

/** O mês em semanas de segunda a domingo. Vazio é o que fica fora do mês. */
export function semanasDoMes(mes: number): (number | null)[][] {
  const d = new Date(mes);
  const [ano, m] = [d.getFullYear(), d.getMonth()];
  const antes = (new Date(ano, m, 1).getDay() + 6) % 7;
  const total = new Date(ano, m + 1, 0).getDate();
  return Array.from({ length: Math.ceil((antes + total) / 7) }, (_, s) =>
    Array.from({ length: 7 }, (_, i) => {
      const dia = s * 7 + i - antes + 1;
      return dia < 1 || dia > total ? null : new Date(ano, m, dia).getTime();
    }));
}

type Tema = { grupo: number; nome: string; medicoes: { em: number; passo: Passo }[] };
export type DiaDosTemas = {
  /** Quantos temas estavam em cada posição no fim do dia. */
  niveis: Record<Passo, number>;
  total: number;
  /** Os temas que ganharam retrato nesse dia, com a posição de antes. */
  novos: { grupo: number; nome: string; antes?: Passo; hoje: Passo }[];
};
/** Como os temas do casal estavam no fim de um dia. Usa só o que os dois já veem. */
export function temasNoDia(temas: Tema[], em: number): DiaDosTemas | null {
  const [dia, fim] = [inicioDoDia(em), seguinte(inicioDoDia(em))];
  const niveis: DiaDosTemas['niveis'] = { desalinhados: 0, desalinhando: 0, alinhando: 0, alinhados: 0 };
  const novos: DiaDosTemas['novos'] = [];
  let total = 0;
  for (const t of temas) {
    const ultima = t.medicoes.findLast((m) => m.em < fim);
    if (!ultima) continue;
    total++;
    niveis[ultima.passo]++;
    if (ultima.em >= dia) novos.push({ grupo: t.grupo, nome: t.nome, antes: t.medicoes.findLast((m) => m.em < dia)?.passo, hoje: ultima.passo });
  }
  return total ? { niveis, total, novos } : null;
}
