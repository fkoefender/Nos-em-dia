import { config } from './config';
import { inicioDoDia } from './momentos';
import { DIA } from './seguranca';
import type { DiaDoAno, Pessoa } from './tipos';

export const chaveDoDia = (em: number) => {
  const d = new Date(em);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
function agrupar<T extends { em: number }>(l: T[]) {
  const dias = new Map<string, T[]>();
  for (const m of l) dias.set(chaveDoDia(m.em), [...(dias.get(chaveDoDia(m.em)) ?? []), m]);
  return dias;
}
const resultado = (l: { valor: string }[]): DiaDoAno | undefined => {
  const [sol, nuvem] = ['sol', 'nuvem'].map((v) => l.filter((m) => m.valor === v).length);
  return !sol && !nuvem ? undefined : sol === nuvem ? 'empate' : sol > nuvem ? 'sol' : 'nuvem';
};

/** Depois do prazo da hora, fica só o dia e o resultado dele; depois de um ano, nem isso. Quem não aceitou o quadro não guarda o dia. */
export function resumirDias(p: Pessoa, agora: number) {
  const corte = inicioDoDia(agora - config.retencao.horarioMomentoDias * DIA);
  const velhos = p.momentos.filter((m) => m.em < corte);
  if (velhos.length && p.quadroDoAno) {
    for (const [dia, l] of agrupar(velhos)) {
      const r = resultado(l);
      if (r) (p.ano ??= {})[dia] ??= r;
    }
  }
  if (velhos.length) p.momentos = p.momentos.filter((m) => m.em >= corte);
  if (p.ano) for (const dia of Object.keys(p.ano)) if (dia < chaveDoDia(agora - config.retencao.diaMomentoDias * DIA)) delete p.ano[dia];
}

export type Quadradinho = { em: number; valor?: DiaDoAno; /** Só nos dias em que a hora ainda está guardada. */ marcas: { em: number; valor: 'sol' | 'nuvem' }[] };
/** Os últimos doze meses, um por dia, até hoje. Não conta nem compara nada. */
export function quadroDoAno(p: Pessoa, agora: number): Quadradinho[] {
  const n = config.retencao.diaMomentoDias;
  const porDia = agrupar(p.momentos.filter((m) => m.em <= agora && (m.valor === 'sol' || m.valor === 'nuvem')));
  const d = new Date(inicioDoDia(agora));
  d.setDate(d.getDate() - n);
  return Array.from({ length: n }, () => {
    d.setDate(d.getDate() + 1);
    const chave = chaveDoDia(d.getTime());
    const marcas = (porDia.get(chave) ?? []).map((m) => ({ em: m.em, valor: m.valor as 'sol' | 'nuvem' })).sort((a, b) => a.em - b.em);
    return { em: d.getTime(), valor: resultado(marcas) ?? p.ano?.[chave], marcas };
  });
}

/**
 * As marcas do dia escolhido até hoje. Dos dias em que a hora já saiu do app só sobrou o resultado, então cada um conta como uma marca;
 * o dia empatado, como uma de cada.
 */
export function contaDoSol(p: Pessoa, agora: number, desde: number): { sol: number; nuvem: number; /** Dias antigos somados. */ antigos: number } {
  const c = { sol: 0, nuvem: 0, antigos: 0 };
  for (const d of quadroDoAno(p, agora)) {
    if (d.em < desde) continue;
    for (const m of d.marcas) c[m.valor]++;
    if (d.marcas.length || !d.valor) continue;
    c.antigos++;
    if (d.valor !== 'nuvem') c.sol++;
    if (d.valor !== 'sol') c.nuvem++;
  }
  return c;
}
