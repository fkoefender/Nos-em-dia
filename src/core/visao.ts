import { casamentoPara, conectados } from './casamento';
import { pergunta } from '../content/grupos';
import { novaPessoa, novoCasal } from './acoes';
import { osDoisEscolheram } from './gratis';
import { juntosPara } from './juntos';
import { emRisco } from './seguranca';
import { checagensFeitas, comecarPlano, inicioDoGratis, suspenso } from './casal';
import { structuredCloneSimples } from './config';
import type { Casal, Estado, GrupoPessoa, Pessoa, Publicado, Quem } from './tipos';
import { outra } from './tipos';

/**
 * O que sai do aparelho e o que volta do servidor. Tudo passa por listas do que pode ir:
 * campo novo em `Pessoa` fica no aparelho até alguém escolher colocá-lo aqui.
 */

/** Só depois de os dois permitirem os níveis. Sem tempo, posição, conversa, sol e nuvem, sonho particular ou frase de aviso. */
export type Minhas = {
  grupos: Record<number, GrupoPessoa>;
  checagens: Pessoa['checagens'];
  checagemPendente: boolean;
  intimidade: boolean;
  sonhos: Pessoa['desejos'];
  datas?: Pessoa['datas'];
  escolhidos?: Pessoa['escolhidos'];
  escolhidosNoPlano?: Pessoa['escolhidosNoPlano'];
};

/** A resposta de uma pergunta de segurança nunca sai do aparelho: vai só se falta refazer a checagem. */
const podeIr = ([id]: [string, unknown]) => !pergunta(+id).seguranca;

export function minhasParaEnviar(p: Pessoa): Minhas {
  const grupos: Minhas['grupos'] = {};
  for (const [g, gp] of Object.entries(p.grupos)) {
    const prontas = gp.rodadas.filter((r) => r.fim);
    if (!prontas.length) continue;
    grupos[+g] = {
      versao: gp.versao,
      rodadas: prontas.map((r) => ({
        inicio: r.inicio,
        fim: r.fim,
        pulada: r.pulada,
        ritmo: r.ritmo,
        ritmoNovas: r.ritmoNovas,
        revistas: Object.fromEntries(Object.entries(r.revistas).filter(podeIr)),
        revisadoEm: r.revisadoEm,
        lado: r.lado,
        marcadas: r.marcadas,
        respostas: Object.fromEntries(Object.entries(r.respostas).filter(podeIr).map(([id, x]) => [id, { cena: x.cena, tipo: x.tipo, versao: x.versao }])),
      })),
    };
  }
  return structuredCloneSimples({ grupos, checagens: p.checagens.length ? [{ em: 0, risco: emRisco(p) }] : [], checagemPendente: p.checagemPendente, intimidade: p.permissoes.intimidade, sonhos: p.desejos.filter((d) => d.doCasal), datas: p.datas?.filter((d) => d.doCasal), escolhidos: p.escolhidos, escolhidosNoPlano: p.escolhidosNoPlano });
}

export type Visao = {
  quem: Quem;
  agora: number;
  eu: Pick<Pessoa, 'minuto' | 'semanaExtra' | 'gratisAntes' | 'conferirUso' | 'uso' | 'creditos' | 'assinatura'> & { apelido: string; lembretes: Pessoa['lembretes'] };
  par: Pick<Pessoa, 'apelido' | 'semanaExtra' | 'assinatura' | 'escolhidos' | 'escolhidosNoPlano'> & { intimidade: boolean; sonhos: Pessoa['desejos']; datas?: Pessoa['datas'] };
  casal: Casal;
};

/** O que uma pessoa pode receber. Nada aqui diz por que o resultado está fora do ar, nem o que o par fez sozinho. */
export function visaoPara(e: Estado, q: Quem, agora: number): Visao {
  const par = outra(q);
  const c = structuredCloneSimples(e.casal);
  const [eu, dele] = [e.pessoas[q], e.pessoas[par]];
  const fora = c.ativo && suspenso(e);
  const mostra = c.ativo && !fora && checagensFeitas(e);
  const niveis = Object.fromEntries(Object.entries(c.niveis).map(([g, n]) => [g, { nivel: n.nivel, estado: n.estado, palpavel: n.palpavel, em: n.em } as Publicado]));
  const semCredito = (l: Casal['conversas']) => l?.map((x) => ({ ...x, credito: x.credito === q ? q : undefined }));
  const trio = c.trio && (!fora || c.trio.contatos) ? { ...c.trio, credito: c.trio.convidou === q ? c.trio.credito : undefined } : undefined;
  return structuredCloneSimples({
    quem: q,
    agora,
    eu: { apelido: eu.apelido, minuto: eu.minuto, semanaExtra: eu.semanaExtra, gratisAntes: eu.gratisAntes, conferirUso: eu.conferirUso, uso: eu.uso, creditos: eu.creditos, assinatura: eu.assinatura, lembretes: eu.lembretes.filter((l) => l.origem === 'par') },
    par: {
      apelido: c.conectou[par] || c.conectou[q] ? dele.apelido : '',
      semanaExtra: dele.semanaExtra && { dias: dele.semanaExtra.dias },
      assinatura: dele.assinatura && { plano: dele.assinatura.plano, ciclo: dele.assinatura.ciclo, em: dele.assinatura.em, depois: dele.assinatura.depois, mais: dele.assinatura.mais },
      // Os temas de um só aparecem para o outro quando os dois já escolheram.
      escolhidos: osDoisEscolheram(e, 'escolhidos') ? dele.escolhidos : undefined,
      escolhidosNoPlano: osDoisEscolheram(e, 'escolhidosNoPlano') ? dele.escolhidosNoPlano : undefined,
      intimidade: c.ativo && dele.permissoes.intimidade && eu.permissoes.intimidade,
      sonhos: c.ativo && !fora ? dele.desejos.filter((d) => d.doCasal) : [],
      datas: c.ativo && !fora ? dele.datas?.filter((d) => d.doCasal) : undefined,
    },
    casal: {
      ...c,
      convite: c.convite && (c.convite.de === q ? c.convite : { ...c.convite, codigo: '' }),
      confirmou: { ...c.confirmou, [par]: c.ativo && c.confirmou[par] } as Casal['confirmou'],
      // Quem pausou só sabe da própria pausa.
      pausas: c.pausas.filter((x) => x === q),
      indisponivel: fora || undefined,
      paradoDesde: undefined,
      comecouAntes: undefined,
      recusado: c.recusado?.quem === q ? c.recusado : undefined,
      niveis: mostra ? niveis : {},
      historico: mostra ? c.historico : [],
      frases: fora ? [] : c.frases,
      // Enquanto o plano dividido não abre, ninguém fica sabendo se o par já pagou.
      dividido: c.dividido && (c.dividido.abriu === undefined ? { ...c.dividido, pagou: c.dividido.pagou[q] ? { [q]: c.dividido.pagou[q] } : {} } : c.dividido),
      casamento: fora || !conectados(c) ? undefined : casamentoPara(c, q),
      juntos: fora || !c.ativo ? [] : juntosPara(c, q),
      // "Feito" é privado de quem recebeu o pedido.
      pedidos: fora ? [] : c.pedidos.map((x) => (x.de === q ? { ...x, feitaEm: undefined } : x)),
      marcarParaOutro: c.marcarParaOutro.length === 2 ? c.marcarParaOutro : c.marcarParaOutro.filter((x) => x === q),
      conversas: semCredito(c.conversas),
      trio,
    },
  });
}

/** Quem aceita um convite passa a ser a segunda pessoa do casal, e o aparelho acompanha. */
function mudarDeLado(e: Estado, quem: Quem) {
  if (e.ativa === quem) return;
  e.pessoas = { A: e.pessoas.B, B: e.pessoas.A };
  e.percurso = { A: e.percurso.B, B: e.percurso.A };
  if (e.contador) e.contador = { A: e.contador.B, B: e.contador.A };
  e.ativa = quem;
}

export function aplicarVisao(e: Estado, v: Visao) {
  mudarDeLado(e, v.quem);
  const eu = e.pessoas[v.quem];
  e.casal = { ...novoCasal(), ...v.casal };
  const { lembretes, apelido, semanaExtra, ...campos } = v.eu;
  for (const k of ['minuto', 'gratisAntes', 'conferirUso', 'uso', 'creditos', 'assinatura'] as const) {
    if (campos[k] === undefined) delete eu[k];
    else Object.assign(eu, { [k]: k === 'assinatura' ? { ...eu.assinatura, ...campos.assinatura } : campos[k] });
  }
  if (apelido) eu.apelido = apelido;
  eu.semanaExtra = semanaExtra && { ...semanaExtra, vista: eu.semanaExtra?.vista };
  // "Feito" e a nova hora de um lembrete vindo do par ficam só no aparelho.
  const meus = new Map(eu.lembretes.map((l) => [l.id, l]));
  eu.lembretes = [...eu.lembretes.filter((l) => l.origem !== 'par'), ...lembretes.map((l) => ({ ...l, ...meus.get(l.id) }))];
  if (inicioDoGratis(e) !== null) comecarPlano(eu);
  const par = novaPessoa();
  Object.assign(par, { apelido: v.par.apelido, semanaExtra: v.par.semanaExtra, assinatura: v.par.assinatura, escolhidos: v.par.escolhidos, escolhidosNoPlano: v.par.escolhidosNoPlano, desejos: v.par.sonhos, datas: v.par.datas });
  par.permissoes.intimidade = v.par.intimidade;
  // O servidor só manda níveis quando as duas checagens foram feitas.
  par.checagens = v.casal.ativo ? [{ em: 0, risco: false }] : [];
  e.pessoas[outra(v.quem)] = par;
}
