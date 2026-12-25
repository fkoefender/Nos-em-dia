import { DIAS } from '../content/dias';
import { paraTela } from './inicioJuntos';
import { DADOS } from '../content/dados';
import { grupo, RETOMADA, TEMAS } from '../content/grupos';
import { ANO, OLHAR } from '../content/juntos';
import { RODADAS } from '../content/quem';
import { NOME_IA } from '../content/textos';
import { NAO_DISPONIVEL, suspenso, visaoDoGrupo } from './casal';
import { textoDo } from './juntos';
import { tipoDe } from './olhar';
import type { Trecho } from './pdf';
import type { Desejo, Estado, Quem, Resposta, Rodada } from './tipos';

const doisDigitos = (n: number) => String(n).padStart(2, '0');
const data = (em: number) => { const d = new Date(em); return `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}/${d.getFullYear()}`; };
const hora = (em: number) => { const d = new Date(em); return `${d.getHours()}h${d.getMinutes() ? doisDigitos(d.getMinutes()) : ''}`; };
const SITUACAO: Record<Desejo['situacao'], string> = { aberto: 'em aberto', caminho: 'a caminho', realizado: 'realizado', mudou: 'mudou', passou: 'não faz mais sentido' };
const PARECE = { muito: 'parece com vocês', pouco: 'parece um pouco', nada: 'não parece' };

const MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const resposta = (cenas: string[], x: Resposta | undefined) => (x?.cena != null ? cenas[x.cena] : x?.tipo === 'nao_sei' ? 'Não sei ou não se aplica' : x?.tipo === 'prefiro_nao' ? 'Prefiro não responder' : 'Sem resposta');

/**
 * O que é da própria pessoa, em texto que se lê. Nunca traz o que o par respondeu, escreveu ou fez sozinho.
 * Respostas de segurança e de Carinho e intimidade ficam fora sempre, iguais para todos, para o arquivo não expor ninguém.
 * `tudo` é a versão para ler dentro do app, com as conversas com a IA.
 */
export function meusDados(e: Estado, q: Quem, agora: number, tudo = false): Trecho[] {
  const p = e.pessoas[q];
  const r: Trecho[] = [];
  const secao = (titulo: string, itens: Trecho[]) => { if (itens.length) r.push({ tipo: 'secao', texto: titulo }, ...itens); };
  const texto = (t: string): Trecho => ({ tipo: 'texto', texto: t });
  const par = (titulo: string, sob: string): Trecho[] => [{ tipo: 'forte', texto: titulo }, texto(sob)];
  const temas = TEMAS.filter((g) => !g.opcional);

  if (e.casal.ativo) {
    if (suspenso(e)) secao('De vocês dois', [texto(NAO_DISPONIVEL)]);
    else {
      const niveis = temas.map((g) => ({ g, v: visaoDoGrupo(e, g.id, agora) })).filter((x) => x.v.situacao !== 'comecar');
      secao('Os temas de vocês dois hoje', niveis.map(({ g, v }) => texto(`${g.nome}: ${v.rotulo}${v.em ? `, em ${data(v.em)}` : ''}${p.parece?.[g.id] ? `. Para você, ${PARECE[p.parece[g.id].valor]}` : ''}.`)));
      if (e.casal.inicioJuntos) secao(DIAS.nome, [texto(DIAS.desde(paraTela(e.casal.inicioJuntos)))]);
      secao('Combinados', e.casal.pedidos.filter((x) => x.tipo === 'tarefa' && x.situacao === 'aceito').map((x) => texto(`${data(x.em)}: ${x.texto}`)));
      secao('Um tempo para vocês, a sua parte', e.casal.juntos.flatMap((x) => {
        const minha = x.partes[q];
        if (!minha) return [];
        if (x.tipo === 'jogo') return [{ tipo: 'forte' as const, texto: `Quem de nós dois? ${RODADAS[x.tema].nome}, ${data(minha.em)}` }, ...(minha.cartas ?? []).map((c, i) => texto(`${RODADAS[x.tema].cartas[i]} ${c === 2 ? 'Os dois' : (c === 0) === (q === 'A') ? 'Você' : 'Seu par'}`))];
        return par(`${textoDo(x)}, ${data(minha.em)}`, minha.texto ?? `Você marcou ${minha.n ?? 0}.`);
      }));
      secao('Frases que você trouxe', e.casal.frases.filter((f) => f.de === q && !grupo(f.grupo).opcional).map((f) => texto(`${data(f.em)}, ${grupo(f.grupo).nome}: “${f.texto}”`)));
    }
  }

  const rodada = (g: number, x: Rodada): Trecho[] => [
    { tipo: 'sub', texto: `${grupo(g).nome}, ${data(x.fim!)}` },
    ...(x.pulada ? [texto('Você preferiu não responder este tema.')] : grupo(g).perguntas.filter((k) => !k.seguranca).flatMap((k) => {
      const [era, nova] = [x.respostas[k.id], x.revistas[k.id]];
      const l = par(k.tela, resposta(k.cenas, era));
      if (nova === undefined) return l;
      if (x.marcadas?.includes(k.id)) return [...l, { tipo: 'pequeno' as const, texto: `Pergunta nova: ${RETOMADA[k.id].tela}` }, texto(RETOMADA[k.id].cenas[nova])];
      return nova === era?.cena ? l : [...l, { tipo: 'pequeno' as const, texto: 'Depois você mudou para:' }, texto(k.cenas[nova])];
    })),
  ];
  secao('Suas respostas', temas.flatMap((g) => (p.grupos[g.id]?.rodadas ?? []).filter((x) => x.fim).flatMap((x) => rodada(g.id, x))));

  secao('Seus sonhos e desejos', p.desejos.map((d) => texto(`${data(d.em)}: ${d.texto} (${SITUACAO[d.situacao]})`)));
  secao('Suas frases guardadas', p.guardados.map((x) => texto(`${data(x.em)}: ${x.texto}`)));
  secao(OLHAR.nome, (p.olhares ?? []).flatMap((m) => {
    const t = OLHAR.tipos[tipoDe(m)];
    return [{ tipo: 'sub' as const, texto: `${t.nome}, ${data(m.em)}` }, ...m.textos.flatMap((x, i) => (x.trim() ? par(t.perguntas[i], x) : []))];
  }));
  secao('Seus lembretes', p.lembretes.filter((l) => l.origem !== 'par').map((l) => texto(`${data(l.quando)}, ${hora(l.quando)}: ${l.texto}${l.feito ? ' (feito)' : ''}`)));

  const dias = new Map<string, string[]>();
  for (const m of p.momentos) if (m.valor === 'sol' || m.valor === 'nuvem') dias.set(data(m.em), [...(dias.get(data(m.em)) ?? []), `${m.valor} às ${hora(m.em)}`]);
  secao('Seu sol e nuvem', [...dias].map(([d, x]) => texto(`${d}: ${x.join(', ')}`)));
  const meses = new Map<string, Record<'sol' | 'nuvem' | 'empate', number[]>>();
  for (const [dia, v] of Object.entries(p.ano ?? {}).sort()) {
    const [a, m, d] = dia.split('-').map(Number);
    const nome = `${MES[m - 1]} de ${a}`;
    if (!meses.has(nome)) meses.set(nome, { sol: [], nuvem: [], empate: [] });
    meses.get(nome)![v].push(d);
  }
  secao('Meu ano', [...meses].flatMap(([nome, x]) => par(nome, [['Sol', x.sol], ['Nuvem', x.nuvem], [ANO.empate, x.empate]].filter(([, d]) => d.length).map(([n, d]) => `${n}: ${(d as number[]).join(', ')}`).join('. '))));

  if (tudo) {
    secao(`Suas conversas com ${NOME_IA}`, temas.flatMap((g) => {
      const c = p.conversas[g.id];
      return c?.falas.length ? [{ tipo: 'sub' as const, texto: `${g.nome}, ${data(c.em)}` }, ...c.falas.map((f) => texto(`${f.de === 'app' ? NOME_IA : 'Você'}: ${f.texto}`))] : [];
    }));
    secao('Como você vê um resultado', temas.filter((g) => p.visoes?.[g.id]).map((g) => texto(`${g.nome}, ${data(p.visoes![g.id].em)}: ${p.visoes![g.id].texto}`)));
  }
  return r.length ? r : [texto(DADOS.vazio)];
}
