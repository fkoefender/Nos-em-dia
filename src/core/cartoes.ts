import { PARA_PENSAR } from '../content/textos';
import { NOME_NIVEL, rodadaPronta } from './casal';
import { config } from './config';
import { abertos, textoDo } from './juntos';
import type { Medicao, MedicaoMinha, TemaMeu } from './medicao';
import { antesEHoje, daSemana, type Mudanca, type Relatorio } from './relatorio';
import { DIA, emRisco } from './seguranca';
import type { Estado, Pessoa, Quem } from './tipos';

export type Cartao = {
  tipo: 'bom' | 'olhar' | 'pergunta' | 'juntos' | 'dividiram' | 'combinado';
  titulo: string;
  /** O tema do cartão "O que está bom". */
  grupo?: number;
  /** `em`: a data que completa a frase. */
  detalhe?: { texto: string; em?: number };
};

/** O resumo que abre o retrato. Começa pelo que está bom e pelo que o casal fez, e termina no tema para olhar primeiro, com a pergunta que leva à conversa. Nenhum cartão sai vazio. */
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
      ? { tipo: 'bom', grupo: bom.grupo, titulo: bom.passo === 'alinhados' ? `${bom.nome} chegou a Alinhados` : `${bom.nome} está em ${NOME_NIVEL[bom.passo!]}`, detalhe: { texto: `Era ${NOME_NIVEL[antes.passo]} em`, em: antes.em } }
      : { tipo: 'bom', grupo: bom.grupo, titulo: `${bom.nome} está em ${NOME_NIVEL[bom.passo!]}`, detalhe: { texto: 'Última vez em', em: ultima(bom) } });
  }

  const frase = r.importantes.filter((f) => recente(f.em)).at(-1);
  const junto = abertos(e, q, 'pergunta')[0];
  const quando = junto && Math.max(junto.partes.A!.em, junto.partes.B!.em);
  if (frase && !(quando && quando > frase.em)) l.push({ tipo: 'dividiram', titulo: `“${frase.texto}”`, detalhe: { texto: `${frase.de} trouxe esta frase em`, em: frase.em } });
  else if (quando && recente(quando)) l.push({ tipo: 'dividiram', titulo: textoDo(junto), detalhe: { texto: 'Vocês responderam juntos em', em: quando } });

  const combinado = [...r.tarefas].sort((a, b) => a.em - b.em).at(-1);
  if (combinado) l.push({ tipo: 'combinado', titulo: combinado.texto, detalhe: { texto: 'Vale até', em: combinado.ate } });

  if (m.cruzamento) l.push({ tipo: 'juntos', titulo: m.cruzamento.pergunta });
  if (m.foco) {
    l.push({ tipo: 'olhar', titulo: m.foco.nome, detalhe: m.foco.desde ? { texto: `${m.foco.porque} É assim desde`, em: m.foco.desde } : { texto: m.foco.porque } });
    if (m.foco.pergunta) l.push({ tipo: 'pergunta', titulo: m.foco.pergunta, detalhe: { texto: PARA_PENSAR.casal } });
  }
  return l;
}

/**
 * O mesmo resumo, no lado de cada um. Só com as respostas da própria pessoa, como a tela promete.
 * `andou`: o último tema em que sentir e fazer ficaram parecidos. `mudou`: a última resposta que veio mais para perto.
 */
export function destaquesMeus(p: Pessoa, m: MedicaoMinha, agora: number): { andou?: TemaMeu; mudou?: Mudanca } {
  // Com sinal de risco, o app não comemora aproximação.
  if (emRisco(p) || p.checagemPendente) return {};
  const andou = m.temas.filter((t) => t.antes && t.antes !== 'perto' && t.hoje === 'perto').sort((a, b) => b.em - a.em)[0];
  // Uma por semana, entre todas. Quando só há uma, ela sai depois de quatro semanas.
  const mudaram = antesEHoje(p).filter((x) => x.perto).sort((a, b) => b.em - a.em);
  const mudou = mudaram.length === 1 && agora - (rodadaPronta(p.grupos[mudaram[0].grupo])?.fim ?? agora) > 28 * DIA ? undefined : daSemana(mudaram, 1, agora)[0];
  return { andou, mudou };
}
