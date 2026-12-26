import { fimDoGratis, nosDiasGratis, suspenso } from './casal';
import { RODADAS } from '../content/quem';
import { config } from './config';
import { fimDoDividido, fimDoPresente, fimSeParar, inicioDoMesPago, maisMeses, pagoJunto, situacaoDividido, situacaoPresente, valor, type Valendo } from './pagar';
import { DIA } from './seguranca';
import type { Assinatura, Ciclo, Estado, PlanoId, Quem } from './tipos';

const ANO = 365;

export const planos = () => config.assinatura.planos;
export const nomePlano = (id: PlanoId) => planos().find((x) => x.id === id)!.nome;
export const reais = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;
/** O valor cobrado de uma vez é sempre o número da tela. No anual, nunca mostrar só a parcela. */
export const precoDe = (id: PlanoId, ciclo: Ciclo) => `${reais(planos().find((x) => x.id === id)![ciclo])} por ${ciclo === 'mes' ? 'mês' : 'ano'}`;

/** Mais um ano do mesmo plano, pago antes de o atual vencer. Os centavos quebrados caem a favor de quem paga. */
export const precoDeRenovar = (id: PlanoId) => Math.floor(valor(id, 'ano') * (100 - config.assinatura.descontoRenovar) + 1e-6) / 100;
/** Quanto o anual custa a menos que 12 meses no mensal, em %. Vale para todos os planos: fica o menor, sem arredondar para cima. */
export const menosNoAno = () => Math.min(...planos().map((p) => Math.floor((1 - p.ano / (12 * p.mes)) * 100)));

/** Os números que a tela mostra ao renovar. A parcela é só um apoio e arredonda para cima, para nunca parecer menor do que é. */
export function contaDeRenovar(id: PlanoId) {
  const paga = precoDeRenovar(id);
  const mensal = 12 * valor(id, 'mes');
  return { mensal, ano: valor(id, 'ano'), paga, economia: mensal - paga, porMes: Math.ceil((paga / 12) * 100 - 1e-6) / 100 };
}

/** O anual não renova sozinho: sem um novo sim, termina e nada é cobrado. O mensal vai até cancelar. */
export const fimDoPlano = (a: Assinatura) => (a.ciclo === 'ano' ? contaDe(a) + ANO * DIA : null);
/** De onde contam os meses ou o ano pago, já com os dias a mais. */
const contaDe = (a: Assinatura) => a.em + (a.mais ?? 0) * DIA;

/** Pago durante os dias grátis: o plano só começa quando eles terminam (decisão do produto, 25/12/2026). */
export const vaiComecar = (e: Estado, a: Assinatura | undefined, agora: number) => !!a?.espera && nosDiasGratis(e, agora);
/** Há algo pago pelo casal, já valendo ou à espera de começar. */
export const temPlanoPago = (e: Estado, agora: number) => !!planoDoCasal(e, agora) || (['A', 'B'] as Quem[]).some((q) => vaiComecar(e, e.pessoas[q].assinatura, agora)) || ['espera', 'vai_comecar'].includes(situacaoDividido(e, agora) ?? '') || ['enviado', 'vai_comecar'].includes(situacaoPresente(e, agora) ?? '');

/** Qualquer que seja a forma de pagar, os dois usam o mesmo. A de quem paga tudo é da pessoa e continua com a pessoa se o vínculo acabar. */
export function planoDoCasal(e: Estado, agora: number): (Valendo & { /** Só quando uma pessoa paga tudo. */ de?: Quem }) | null {
  for (const de of ['A', 'B'] as Quem[]) {
    const a = vigente(e.pessoas[de].assinatura, agora);
    if (a && !vaiComecar(e, a, agora) && agora < (fimDoPlano(a) ?? Infinity)) return { ...a, fim: fimDoPlano(a), de };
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
  if (!a) return config.assinatura.semPlano;
  const x = planos().find((y) => y.id === a.plano)!;
  let meses = 0;
  while (maisMeses(a.desde ?? a.em, meses + 1) <= agora) meses++;
  return { ...x, jogo: Math.min(RODADAS.length, x.jogo + meses * x.jogoPorMes) };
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
  e.pessoas[q].assinatura = nosDiasGratis(e, agora) ? { plano, ciclo, em: fimDoGratis(e) ?? agora, espera: true } : { plano, ciclo, em: Math.max(agora, fim ?? 0), ...(fim && fim > agora ? { desde: antes!.desde ?? antes!.em, ...(antes!.plano === plano ? { paga: precoDeRenovar(plano) } : {}) } : {}) };
  // Uma divisão que ainda não abriu sai do caminho, e o que foi pago nela volta.
  if (e.casal.dividido?.abriu === undefined) delete e.casal.dividido;
  delete e.casal.ofertaAdiada;
}

/** A assinatura como está hoje: quando o mês pago termina, entra o plano menor que a pessoa escolheu. */
export const vigente = (a: Assinatura | undefined, agora: number): Assinatura | undefined => (a?.depois && agora >= a.depois.em ? { plano: a.depois.plano, ciclo: 'mes', em: a.depois.em, desde: a.desde ?? a.em } : a);

/**
 * Troca de plano (decisão do produto, 25/12/2026), só para quem assinou. Subir vale na hora, em qualquer dia.
 * No mensal, cobra só a diferença dos dias que faltam. Para o anual, a loja cobra o preço inteiro, e o que sobrou vira dias a mais.
 * Descer espera o fim do que já foi pago e não devolve nada. O anual não desce no meio.
 * Desistir da compra inteira em 7 dias é outra coisa e continua valendo.
 * Os valores daqui são os da prévia: com a loja, o número da tela vem dela.
 */
export type Troca = { como: 'proporcional'; paga: number; fim: number } | { como: 'inteiro'; paga: number; mais: number; fim: number } | { como: 'depois'; em: number } | { como: 'espera'; em: number };
export function trocaPara(e: Estado, q: Quem, plano: PlanoId, ciclo: Ciclo, agora: number): Troca | null {
  const a = vigente(e.pessoas[q].assinatura, agora);
  if (!a || planoDoCasal(e, agora)?.de !== q || (a.plano === plano && a.ciclo === ciclo)) return null;
  const ordem = (id: PlanoId) => planos().findIndex((x) => x.id === id);
  const pago = fimDoPlano(a) ?? fimSeParar(contaDe(a), agora);
  const sobe = ordem(plano) >= ordem(a.plano) && valor(plano, ciclo) > valor(a.plano, a.ciclo);
  if (!sobe) return a.ciclo === 'mes' ? { como: 'depois', em: pago } : { como: 'espera', em: pago };
  // O mês pago começa no dia da assinatura: em meses curtos, voltar um mês a partir do fim daria outro dia.
  const mes = pago - inicioDoMesPago(contaDe(a), agora);
  if (ciclo === 'mes') return { como: 'proporcional', paga: Math.round((valor(plano, 'mes') - valor(a.plano, 'mes')) * Math.min(1, (pago - agora) / mes) * 100) / 100, fim: pago };
  // Num ano renovado com desconto, cada dia dele vale o que foi pago, e os que ainda restam do ano anterior valem o preço cheio.
  const comDesconto = a.paga === undefined ? 0 : pago - Math.max(agora, contaDe(a));
  const sobra = (valor(a.plano, a.ciclo) * (pago - agora - comDesconto) + (a.paga ?? 0) * comDesconto) / (a.ciclo === 'ano' ? ANO * DIA : mes);
  const mais = Math.ceil((sobra / valor(plano, 'ano')) * ANO - 1e-6);
  return { como: 'inteiro', paga: valor(plano, 'ano'), mais, fim: agora + (ANO + mais) * DIA };
}
export function trocarPlano(e: Estado, q: Quem, plano: PlanoId, ciclo: Ciclo, agora: number): boolean {
  const t = trocaPara(e, q, plano, ciclo, agora);
  if (!t || t.como === 'espera') return false;
  const a = vigente(e.pessoas[q].assinatura, agora)!;
  if (t.como === 'depois') {
    if (ciclo !== 'mes') return false;
    e.pessoas[q].assinatura = { ...a, depois: { plano, em: t.em } };
  } else if (t.como === 'inteiro') e.pessoas[q].assinatura = { plano, ciclo, em: agora, desde: a.desde ?? a.em, mais: t.mais };
  else e.pessoas[q].assinatura = { plano, ciclo, em: a.em, ...(a.desde ? { desde: a.desde } : {}), ...(a.mais ? { mais: a.mais } : {}) };
  return true;
}
/** Enquanto o plano menor não começou, dá para ficar no atual. */
export const manterPlano = (e: Estado, q: Quem) => void delete e.pessoas[q].assinatura?.depois;

/** Depois de "Agora não", a oferta só volta quando alguém pede outro relatório. Não guarda de quem foi. */
export const adiarOferta = (e: Estado) => void (e.casal.ofertaAdiada = true);

/** Só para quem paga: 30 dias antes do fim do anual e de novo 7 dias antes. “Quero mais um ano” não paga nada sozinho, então o aviso segue até o pagamento. */
export function avisoDoAnual(e: Estado, q: Quem, agora: number): { fim: number; qual: number } | null {
  const a = e.pessoas[q].assinatura;
  const fim = a && fimDoPlano(a);
  if (!a || !fim || agora >= fim || a.resposta === 'nao' || vaiComecar(e, a, agora)) return null;
  const qual = [...config.assinatura.avisosAnual].sort((x, y) => x - y).find((d) => fim - agora <= d * DIA);
  return qual === undefined || a.avisoVisto === qual ? null : { fim, qual };
}

/** Os dois recebem o mesmo aviso antes do fim: o par só não vê a pergunta de quem paga. */
export function anualAcabando(e: Estado, q: Quem, agora: number): { fim: number; qual: number } | null {
  const plano = planoDoCasal(e, agora);
  if (!plano?.fim || plano.ciclo !== 'ano' || plano.de === q) return null;
  const qual = [...config.assinatura.avisosAnual].sort((x, y) => x - y).find((d) => plano.fim! - agora <= d * DIA);
  return qual === undefined ? null : { fim: plano.fim, qual };
}
/** O plano que terminou há poucos dias, igual para os dois. */
export function planoAcabou(e: Estado, agora: number): { plano: PlanoId; fim: number } | null {
  if (planoDoCasal(e, agora) || temPlanoPago(e, agora)) return null;
  const { dividido: d, presente: x } = e.casal;
  const fins = [
    ...(['A', 'B'] as Quem[]).map((q) => { const a = e.pessoas[q].assinatura; return a && { plano: a.plano, fim: fimDoPlano(a) }; }),
    d && { plano: d.plano, fim: fimDoDividido(e) },
    x && { plano: x.plano, fim: fimDoPresente(e) },
  ].flatMap((y) => (y && y.fim !== null && y.fim <= agora && agora - y.fim < config.assinatura.avisoDoFimDias * DIA ? [{ plano: y.plano, fim: y.fim }] : []));
  return fins.sort((y, z) => z.fim - y.fim)[0] ?? null;
}

/** Os dias grátis terminaram há pouco, e ninguém assinou: a data do fim. Igual para os dois, e com o resultado fora do ar não diz nada. */
export function gratisAcabou(e: Estado, agora: number): number | null {
  const fim = fimDoGratis(e);
  if (fim === null || !e.casal.ativo || suspenso(e) || !precisaAssinar(e, agora) || temPlanoPago(e, agora) || planoAcabou(e, agora)) return null;
  return agora - fim < config.assinatura.avisoDoFimDias * DIA ? fim : null;
}

/** Sem resposta, volta a valer como antes da pergunta. */
export function responderAnual(e: Estado, q: Quem, resposta?: 'mais_um_ano' | 'nao') {
  if (resposta) e.pessoas[q].assinatura!.resposta = resposta;
  else delete e.pessoas[q].assinatura!.resposta;
}
