import { diasGratis } from './casal';
import { config } from './config';
import { pagoJunto, type Valendo } from './pagar';
import { DIA } from './seguranca';
import type { Assinatura, Ciclo, Estado, PlanoId, Quem } from './tipos';

const ANO = 365;

export const planos = () => config.assinatura.planos;
export const nomePlano = (id: PlanoId) => planos().find((x) => x.id === id)!.nome;
export const reais = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;
/** O valor cobrado de uma vez é sempre o número da tela. No anual, nunca mostrar só a parcela. */
export const precoDe = (id: PlanoId, ciclo: Ciclo) => `${reais(planos().find((x) => x.id === id)![ciclo])} por ${ciclo === 'mes' ? 'mês' : 'ano'}`;

/** O anual não renova sozinho: sem um novo sim, termina e nada é cobrado. O mensal vai até cancelar. */
export const fimDoPlano = (a: Assinatura) => (a.ciclo === 'ano' ? a.em + ANO * DIA : null);

/** Qualquer que seja a forma de pagar, os dois usam o mesmo. A de quem paga tudo é da pessoa e continua com a pessoa se o vínculo acabar. */
export function planoDoCasal(e: Estado, agora: number): (Valendo & { /** Só quando uma pessoa paga tudo. */ de?: Quem }) | null {
  for (const de of ['A', 'B'] as Quem[]) {
    const a = e.pessoas[de].assinatura;
    if (a && agora < (fimDoPlano(a) ?? Infinity)) return { ...a, fim: fimDoPlano(a), de };
  }
  return pagoJunto(e, agora);
}

/** O valor pode ser visto a qualquer hora; a oferta só vem no fim do período grátis. */
export function precisaAssinar(e: Estado, agora: number): boolean {
  const primeiro = e.casal.relatorios[0];
  if (!config.assinatura.ligada || primeiro === undefined) return false;
  return agora - primeiro >= diasGratis(e) * DIA && !planoDoCasal(e, agora);
}

/** Quantas rodadas do jogo, quantas perguntas por semana e se há o gráfico dos combinados. O plano vale para os dois, então os dois veem o mesmo. */
export function limitesJuntos(e: Estado, agora: number): { jogo: number; perguntas: number; combinam: boolean } {
  const a = planoDoCasal(e, agora);
  return a ? planos().find((x) => x.id === a.plano)! : config.assinatura.semPlano;
}
/** Todos os dias desde o primeiro retrato do casal. */
const desdeOComeco = (e: Estado, agora: number) => Math.max(config.assinatura.historicoGratisDias, Math.ceil((agora - Math.min(agora, ...e.casal.historico.map((h) => h.em))) / DIA));
/** Os dias do plano. `null`: tudo, desde o começo. */
export function diasDoPlano(e: Estado, agora: number): number | null {
  const a = planoDoCasal(e, agora);
  if (a) return planos().find((x) => x.id === a.plano)!.historicoDias;
  return precisaAssinar(e, agora) ? config.assinatura.historicoDepoisDias : config.assinatura.historicoGratisDias;
}
/** Quantos dias os gráficos e a comparação mostram. O plano muda só o que aparece: nenhuma medição é apagada. */
export const diasDeHistorico = (e: Estado, agora: number): number => diasDoPlano(e, agora) ?? desdeOComeco(e, agora);

/**
 * As medições da janela. A primeira delas traz também o ponto de onde a bolinha saiu, mesmo que ele seja mais antigo;
 * sem nenhuma na janela, fica a atual, para o nível nunca sumir.
 */
export function naJanela<M extends { em: number }>(medidas: M[], desde: number): M[] {
  const k = medidas.findIndex((m) => m.em >= desde);
  return k < 0 ? medidas.slice(-1) : medidas.slice(Math.max(0, k - 1));
}

export function assinar(e: Estado, q: Quem, plano: PlanoId, ciclo: Ciclo, agora: number) {
  // Quem renova antes do fim não perde os dias que já pagou.
  const antes = e.pessoas[q].assinatura;
  const fim = antes && ciclo === 'ano' ? fimDoPlano(antes) : null;
  e.pessoas[q].assinatura = { plano, ciclo, em: Math.max(agora, fim ?? 0) };
  // Uma divisão que ainda não abriu sai do caminho, e o que foi pago nela volta.
  if (e.casal.dividido?.abriu === undefined) delete e.casal.dividido;
  delete e.casal.ofertaAdiada;
}

/** Depois de "Agora não", a oferta só volta quando alguém pede outro relatório. Não guarda de quem foi. */
export const adiarOferta = (e: Estado) => void (e.casal.ofertaAdiada = true);

/** Só para quem paga: 30 dias antes do fim do anual e, sem resposta, de novo 7 dias antes. */
export function avisoDoAnual(e: Estado, q: Quem, agora: number): { fim: number; qual: number } | null {
  const a = e.pessoas[q].assinatura;
  const fim = a && fimDoPlano(a);
  if (!a || !fim || agora >= fim || a.resposta) return null;
  const qual = [...config.assinatura.avisosAnual].sort((x, y) => x - y).find((d) => fim - agora <= d * DIA);
  return qual === undefined || a.avisoVisto === qual ? null : { fim, qual };
}

export function responderAnual(e: Estado, q: Quem, resposta: 'mais_um_ano' | 'nao') {
  e.pessoas[q].assinatura!.resposta = resposta;
}
