import { nosDiasGratis } from './casal';
import { config } from './config';
import { fimSeParar, maisMeses, pagoJunto, valor, type Valendo } from './pagar';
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
    const a = vigente(e.pessoas[de].assinatura, agora);
    if (a && agora < (fimDoPlano(a) ?? Infinity)) return { ...a, fim: fimDoPlano(a), de };
  }
  return pagoJunto(e, agora);
}

/** O valor pode ser visto a qualquer hora; a oferta só vem no fim do período grátis. */
export function precisaAssinar(e: Estado, agora: number): boolean {
  return config.assinatura.ligada && !nosDiasGratis(e, agora) && !planoDoCasal(e, agora);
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
  const doPlano = a && planos().find((x) => x.id === a.plano)!.historicoDias;
  if (a) return doPlano && nosDiasGratis(e, agora) ? Math.max(doPlano, config.assinatura.historicoGratisDias) : doPlano;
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

/** A assinatura como está hoje: quando o mês pago termina, entra o plano menor que a pessoa escolheu. */
export const vigente = (a: Assinatura | undefined, agora: number): Assinatura | undefined => (a?.depois && agora >= a.depois.em ? { plano: a.depois.plano, ciclo: 'mes', em: a.depois.em } : a);

/**
 * Troca de plano (decisão do produto, 25/12/2026), só para quem assinou. Subir vale na hora: em até 7 dias a pessoa completa o valor;
 * depois, paga a diferença dos dias que faltam, até haver outra decisão. Descer espera o fim do que já foi pago e não devolve nada.
 * O anual não desce no meio. Desistir da compra inteira em 7 dias é outra coisa e continua valendo.
 * Os valores daqui são os da prévia: com a loja, o número da tela vem dela.
 */
export type Troca = { como: 'completa' | 'proporcional'; paga: number; fim: number } | { como: 'depois'; em: number } | { como: 'espera'; em: number };
export function trocaPara(e: Estado, q: Quem, plano: PlanoId, ciclo: Ciclo, agora: number): Troca | null {
  const a = vigente(e.pessoas[q].assinatura, agora);
  if (!a || planoDoCasal(e, agora)?.de !== q || (a.plano === plano && a.ciclo === ciclo)) return null;
  const ordem = (id: PlanoId) => planos().findIndex((x) => x.id === id);
  const pago = fimDoPlano(a) ?? fimSeParar(a.em, agora);
  const sobe = ordem(plano) >= ordem(a.plano) && valor(plano, ciclo) > valor(a.plano, a.ciclo);
  if (!sobe) return a.ciclo === 'mes' ? { como: 'depois', em: pago } : { como: 'espera', em: pago };
  const centavos = (v: number) => Math.round(v * 100) / 100;
  if (agora - a.em < config.assinatura.trocaDias * DIA) return { como: 'completa', paga: centavos(valor(plano, ciclo) - valor(a.plano, a.ciclo)), fim: ciclo === 'ano' ? a.em + ANO * DIA : pago };
  const comecou = a.ciclo === 'ano' ? a.em : maisMeses(pago, -1);
  const falta = Math.max(0, (pago - agora) / (pago - comecou));
  if (ciclo === a.ciclo) return { como: 'proporcional', paga: centavos((valor(plano, ciclo) - valor(a.plano, a.ciclo)) * falta), fim: pago };
  return { como: 'proporcional', paga: centavos(valor(plano, ciclo) - valor(a.plano, a.ciclo) * falta), fim: agora + ANO * DIA };
}
export function trocarPlano(e: Estado, q: Quem, plano: PlanoId, ciclo: Ciclo, agora: number): boolean {
  const t = trocaPara(e, q, plano, ciclo, agora);
  if (!t || t.como === 'espera') return false;
  const a = vigente(e.pessoas[q].assinatura, agora)!;
  if (t.como === 'depois') {
    if (ciclo !== 'mes') return false;
    e.pessoas[q].assinatura = { ...a, depois: { plano, em: t.em } };
  } else e.pessoas[q].assinatura = { plano, ciclo, em: t.como === 'proporcional' && ciclo !== a.ciclo ? agora : a.em };
  return true;
}
/** Enquanto o plano menor não começou, dá para ficar no atual. */
export const manterPlano = (e: Estado, q: Quem) => void delete e.pessoas[q].assinatura?.depois;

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
