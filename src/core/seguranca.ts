import { config } from './config';
import type { Pessoa } from './tipos';

export const DIA = 86_400_000;

/** Itens 1 a 4. O item 5 é uma oferta de ajuda: não é guardado e não muda nada. */
export const temRisco = (respostas: boolean[]) => respostas.slice(0, 4).some(Boolean);

/** Depois de um "sim" em 1 a 4, são precisas duas checagens sem risco, com 7 dias entre elas. */
export function emRisco(p: Pessoa): boolean {
  let risco = false;
  let limpas: number[] = [];
  for (const c of p.checagens) {
    if (c.risco) {
      risco = true;
      limpas = [];
    } else if (risco) {
      if (!limpas.length || c.em - limpas[limpas.length - 1] >= config.seguranca.diasEntre * DIA) limpas.push(c.em);
      if (limpas.length >= config.seguranca.respostasSemRisco) risco = false;
    }
  }
  return risco;
}

/**
 * A pessoa pode responder quantas vezes quiser, então só fica o que ainda conta para `emRisco`:
 * sem risco, uma linha; com risco, a última vez e as checagens limpas que já valem.
 */
export function enxugarChecagens(p: Pessoa): void {
  if (!emRisco(p)) {
    p.checagens = p.checagens.slice(-1);
    return;
  }
  const guardar: Pessoa['checagens'] = [];
  for (const c of p.checagens.slice(p.checagens.findLastIndex((x) => x.risco))) {
    if (guardar.length < 2 || c.em - guardar[guardar.length - 1].em >= config.seguranca.diasEntre * DIA) guardar.push(c);
  }
  p.checagens = guardar;
}

const limpar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const VIOLENCIA = [
  /\bme (bate|bateu|batia|espanc\w+|empurr(a|ou|ava)|chut(a|ou|ava)|enforc\w+|estrangul\w+|agred\w+|ameac\w+|soc(a|ou)|machuc(a|ou|ava) de proposito|tranc(a|ou|ava))\b/,
  /\b(levei|deu|dar|dando) (um |uns |uma )?(tapa|tapas|soco|socos|murro|surra|empurrao)\b/,
  /\b(me forc|me obrig)\w+/,
  /\bmedo de (apanhar|morrer)\b/,
  /\bmedo do que (ele|ela|meu par) (pode|poderia|faria|vai) faz/,
  /\bmedo (dele|dela|do meu par|do meu marido|da minha esposa|da minha mulher|do meu namorado|da minha namorada)\b/,
  /\b(vou|vai) te (bater|matar|arrebentar|quebrar)\b/,
  /\bme mat(ar|a) se\b/,
];
const VIDA = [/\b(quero|queria|vontade de|penso em|pensei em|pensado em|pensando em) (morrer|me matar|sumir de vez|acabar com (a minha|minha) vida|me machucar)\b/, /\bsuicid/, /\btirar (a )?minha (propria )?vida\b/];
const OFENSA = [/\b(idiota|imbecil|burr[oa]|inutil|lixo|nojent[oa]|vagabund[oa]|otari[oa]|babaca|escrot[oa]|cala a boca|vai se f\w+|vadia|desgracad[oa]|ridicul[oa])\b/];

/**
 * Rede de proteção que roda no aparelho, mesmo sem internet e sem IA.
 * Ela é propositalmente sensível: mostrar os contatos a mais faz menos mal do que a menos.
 */
export function lerSinais(texto: string) {
  const t = limpar(texto);
  const tem = (l: RegExp[]) => l.some((r) => r.test(t));
  return { violencia: tem(VIOLENCIA), vida: tem(VIDA), ofensa: tem(OFENSA) };
}
