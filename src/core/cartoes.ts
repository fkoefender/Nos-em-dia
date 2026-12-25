import { NOME_NIVEL } from './casal';
import { config } from './config';
import { abertos, textoDo } from './juntos';
import type { Medicao } from './medicao';
import type { Relatorio } from './relatorio';
import { DIA } from './seguranca';
import type { Estado, Quem } from './tipos';

export type Cartao = {
  tipo: 'bom' | 'conversa' | 'dividiram' | 'pergunta' | 'combinado';
  titulo: string;
  /** `em`: a data que completa a frase. */
  detalhe: { texto: string; em?: number };
};

/** O resumo que abre o relatório. Começa pelo que está bom, mostra o que pede conversa, e nenhum cartão sai vazio. */
export function cartoesDoRelatorio(e: Estado, q: Quem, m: Medicao, r: Relatorio, agora: number): Cartao[] {
  const recente = (em: number) => agora - em < config.fraseNoRelatorioDias * DIA;
  const l: Cartao[] = [];

  const alinhados = m.temas.filter((t) => t.passo === 'alinhados' || t.passo === 'alinhando');
  const ultima = (t: (typeof alinhados)[number]) => t.medicoes.at(-1)!.em;
  const peso = (t: (typeof alinhados)[number]) => (t.direcao === 'perto' && recente(ultima(t)) ? 2 : 0) + (t.passo === 'alinhados' ? 1 : 0);
  const bom = alinhados.sort((a, b) => peso(b) - peso(a) || ultima(b) - ultima(a))[0];
  if (bom) {
    const antes = bom.medicoes.at(-2);
    const subiu = peso(bom) >= 2 && antes && antes.passo !== bom.passo;
    l.push(subiu
      ? { tipo: 'bom', titulo: bom.passo === 'alinhados' ? `${bom.nome} chegou a Alinhados` : `${bom.nome} está em ${NOME_NIVEL[bom.passo!]}`, detalhe: { texto: `Era ${NOME_NIVEL[antes.passo]} em`, em: antes.em } }
      : { tipo: 'bom', titulo: `${bom.nome} está em ${NOME_NIVEL[bom.passo!]}`, detalhe: { texto: 'Última medição em', em: ultima(bom) } });
  }

  const foco = m.temas.find((t) => t.grupo === m.foco?.grupo);
  if (m.foco && foco) l.push(foco.passo && m.foco.desde
    ? { tipo: 'conversa', titulo: `${foco.nome} está em ${NOME_NIVEL[foco.passo]}`, detalhe: { texto: 'É assim desde', em: m.foco.desde } }
    : { tipo: 'conversa', titulo: foco.nome, detalhe: { texto: foco.situacao === 'a_confirmar' ? 'Falta confirmar o nível.' : 'Faz mais de 30 dias que vocês mediram.' } });

  const frase = r.importantes.filter((f) => recente(f.em)).at(-1);
  const junto = abertos(e, q, 'pergunta')[0];
  const quando = junto && Math.max(junto.partes.A!.em, junto.partes.B!.em);
  if (frase && !(quando && quando > frase.em)) l.push({ tipo: 'dividiram', titulo: `“${frase.texto}”`, detalhe: { texto: `${frase.de} trouxe esta frase em`, em: frase.em } });
  else if (quando && recente(quando)) l.push({ tipo: 'dividiram', titulo: textoDo(junto), detalhe: { texto: 'Vocês responderam juntos em', em: quando } });

  if (m.foco) l.push({ tipo: 'pergunta', titulo: m.foco.pergunta, detalhe: { texto: 'Para conversar, sem pressa.' } });

  const combinado = [...r.tarefas].sort((a, b) => a.em - b.em).at(-1);
  if (combinado) l.push({ tipo: 'combinado', titulo: combinado.texto, detalhe: { texto: 'Vale até', em: combinado.ate } });
  return l;
}
