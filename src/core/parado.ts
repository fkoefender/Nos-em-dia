import { fimDoPlano, vaiComecar, vigente } from './assinatura';
import { nosDiasGratis, suspenso } from './casal';
import { config } from './config';
import { comecoDoPresente, fimDoDividido, fimDoPresente } from './pagar';
import { DIA } from './seguranca';
import type { Estado, Quem } from './tipos';

/**
 * Resultado fora do ar por mais de 7 dias, por qualquer motivo: os dias parados voltam para o plano de quem pagou.
 * Roda depois de cada mudança. A data em que parou nunca sai do servidor, e nenhuma tela diz o motivo.
 * Com a loja, os dias a mais adiam a próxima cobrança.
 */
export function contarParado(e: Estado, agora: number) {
  const c = e.casal;
  if (!c.ativo) return void delete c.paradoDesde;
  if (suspenso(e)) return void (c.paradoDesde ??= agora);
  const de = c.paradoDesde;
  delete c.paradoDesde;
  if (de === undefined || agora - de <= config.assinatura.paradoDias * DIA) return;

  /** Só os dias em que havia plano pago. */
  const dias = (comeco: number, fim: number | null) => Math.max(0, Math.ceil((Math.min(agora, fim ?? agora) - Math.max(de, comeco)) / DIA));
  /** Se o plano terminou durante a parada, os dias contam de agora: antes disso ninguém poderia usar. */
  const adiar = (n: number, fim: number | null) => n + (fim === null ? 0 : Math.max(0, Math.ceil((agora - fim) / DIA)));
  let somou = 0;
  for (const q of ['A', 'B'] as Quem[]) {
    const a = vigente(e.pessoas[q].assinatura, agora);
    if (!a || vaiComecar(e, a, agora)) continue;
    const fim = fimDoPlano(a);
    const n = dias(a.desde ?? a.em, fim);
    if (!n) continue;
    e.pessoas[q].assinatura = { ...a, mais: (a.mais ?? 0) + adiar(n, fim), ...(a.depois ? { depois: { ...a.depois, em: a.depois.em + n * DIA } } : {}) };
    delete e.pessoas[q].assinatura!.avisoVisto;
    somou = Math.max(somou, n);
  }
  const { dividido: d, presente: x } = c;
  if (d?.abriu !== undefined && !(d.espera && nosDiasGratis(e, agora))) {
    const fim = fimDoDividido(e);
    const n = dias(d.abriu, fim);
    if (n) {
      d.mais = (d.mais ?? 0) + adiar(n, fim);
      if (d.ate) d.ate += adiar(n, fim) * DIA;
      somou = Math.max(somou, n);
    }
  }
  if (x?.aceito !== undefined) {
    // O presente que espera o plano de antes terminar começa mais tarde, junto com ele.
    if (x.depoisDe && x.depoisDe > de) x.depoisDe += somou * DIA;
    const comeco = comecoDoPresente(e);
    const fim = fimDoPresente(e);
    const n = comeco === null ? 0 : dias(comeco, fim);
    if (n) x.mais = (x.mais ?? 0) + adiar(n, fim);
    somou = Math.max(somou, n);
  }
  if (somou) c.somou = { dias: somou, em: agora };
}
