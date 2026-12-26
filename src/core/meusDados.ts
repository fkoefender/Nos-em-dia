import { BODAS, porExtenso } from '../content/bodas';
import { DIAS } from '../content/dias';
import { grupo, RETOMADA, TEMAS } from '../content/grupos';
import { ITENS, LISTA } from '../content/itens';
import { OLHAR } from '../content/juntos';
import { RODADAS } from '../content/quem';
import { NOME_IA, SOL_E_NUVEM } from '../content/textos';
import { contaDoSol, quadroDoAno } from './ano';
import { naJanela } from './assinatura';
import { medidasDe, NAO_DISPONIVEL, suspenso, visaoDoGrupo } from './casal';
import { paraTela } from './inicioJuntos';
import { textoDo } from './juntos';
import { marcadosEm } from './itens';
import { inicioDoDia } from './momentos';
import { tipoDe } from './olhar';
import type { Bloco, Cartao, Marca } from './pdf';
import { DIA } from './seguranca';
import type { Desejo, Estado, Pessoa, Quem, Resposta, Rodada } from './tipos';

const MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const dataNoArquivo = (em: number) => { const d = new Date(em); return `${d.getDate() === 1 ? '1º' : d.getDate()} ${MES[d.getMonth()].slice(0, 3).toLowerCase()} ${d.getFullYear()}`; };
const data = dataNoArquivo;
const hora = (em: number) => { const d = new Date(em); return `${d.getHours()}h${d.getMinutes() ? String(d.getMinutes()).padStart(2, '0') : ''}`; };
const SITUACAO: Record<Desejo['situacao'], string> = { aberto: 'Em aberto', caminho: 'A caminho', realizado: 'Realizado', mudou: 'Mudou', passou: 'Não faz mais sentido' };
const PARECE = { muito: 'Para você, parece com vocês', pouco: 'Para você, parece um pouco', nada: 'Para você, não parece' };
const resposta = (cenas: string[], x: Resposta | undefined) => (x?.cena != null ? cenas[x.cena] : x?.tipo === 'nao_sei' ? 'Não sei ou não se aplica' : x?.tipo === 'prefiro_nao' ? 'Prefiro não responder' : 'Sem resposta');

/** O primeiro dia que o PDF mostra, com os dias do plano. Zero: desde o começo. */
export const desdeQuando = (dias: number | null, agora: number) => (dias === null ? 0 : inicioDoDia(agora - dias * DIA));

/** Quando a pessoa começou a usar o app, pelo que é dela. */
export function primeiroDia(e: Estado, q: Quem, agora: number): number {
  const p = e.pessoas[q];
  const datas = [
    ...e.aceites.filter((a) => a.codigo === e.percurso[q].codigo).map((a) => a.em),
    ...Object.values(p.grupos).flatMap((g) => g.rodadas.map((r) => r.inicio)),
    ...p.momentos.map((m) => m.em),
    ...p.desejos.map((d) => d.em),
    ...e.casal.historico.map((h) => h.em),
  ].filter((x) => x > 0);
  return inicioDoDia(Math.min(agora, ...datas));
}

/** As marcas que ainda têm hora, do dia escolhido até hoje. */
export const marcasDoSol = (p: Pessoa, agora: number, desde: number) => quadroDoAno(p, agora).filter((d) => d.em >= desde).flatMap((d) => d.marcas);

export type Dados = { /** Uma seção por assunto, cada uma com os quadros dela. */ secoes: { nome: string; blocos: Bloco[] }[]; temas: number; escritos: number; marcas: number; combinados: number };
/**
 * O que é da própria pessoa, nos quadros do app. Nunca traz o que o par respondeu, escreveu ou fez sozinho.
 * Respostas de segurança e de Carinho e intimidade ficam fora, iguais para todos, para o arquivo não expor ninguém. Só a cópia completa pode trazer, se a pessoa pedir.
 * `desde`: só o que tem data daí em diante. O nível de hoje aparece sempre. `tudo` é a versão para ler dentro do app, com as conversas com a IA.
 */
export function meusDados(e: Estado, q: Quem, agora: number, { desde = 0, tudo = false, reservados = false }: { desde?: number; tudo?: boolean; /** Só na cópia completa, quando a pessoa marca a opção. */ reservados?: boolean } = {}): Dados {
  const p = e.pessoas[q];
  const secoes: Dados['secoes'] = [];
  const secao = (nome: string, blocos: Bloco[]) => { if (blocos.some((b) => !('itens' in b) || b.itens.length)) secoes.push({ nome, blocos }); };
  const cartoes = (itens: Cartao[]): Bloco => ({ tipo: 'cartoes', itens });
  const nosDias = <X extends { em: number }>(l: X[]) => l.filter((x) => x.em >= desde).sort((a, b) => b.em - a.em);
  const temas = TEMAS.filter((g) => reservados || !g.opcional);
  let combinados = 0;
  let frases = 0;

  // O resumo abre o PDF. Os dias, um a um, ficam no fim.
  const { sol, nuvem } = contaDoSol(p, agora, desde);
  if (sol + nuvem) secao(SOL_E_NUVEM.meu, [{ tipo: 'solENuvem', sol, nuvem }]);

  if (e.casal.ativo) {
    if (suspenso(e)) secao('De vocês dois', [cartoes([{ texto: NAO_DISPONIVEL }])]);
    else {
      secao('Os temas de vocês dois hoje', [{ tipo: 'niveis', itens: temas.flatMap((g) => {
        const v = visaoDoGrupo(e, g.id, agora);
        if (v.situacao === 'comecar') return [];
        const caminho = naJanela(medidasDe(e, g.id), desde);
        const minha = p.parece?.[g.id];
        return [{ nome: g.nome, nivel: v.rotulo, passo: v.passo, de: caminho.findLast((m) => m.passo !== v.passo)?.passo, data: v.em ? data(v.em) : undefined, parece: minha && PARECE[minha.valor] }];
      }) }]);
      if (e.casal.inicioJuntos) secao(DIAS.nome, [cartoes([{ texto: DIAS.desde(paraTela(e.casal.inicioJuntos)), tom: 'sol' }])]);
      const uniao = e.casal.casamento?.data ?? e.casal.casamento?.partes[q];
      if (uniao && uniao !== 'guardada') secao(BODAS.nome, [cartoes([{ texto: BODAS.guardada(porExtenso(uniao)), tom: 'sol' }])]);
      else if (p.uniaoRespondida) secao(BODAS.nome, [cartoes([{ texto: BODAS.jaRespondeu, tom: 'sol' }])]);
      const feitos = nosDias(e.casal.pedidos.filter((x) => x.tipo === 'tarefa' && x.situacao === 'aceito'));
      combinados = feitos.length;
      secao('Combinados', [cartoes(feitos.map((x) => ({ alto: data(x.em), texto: x.texto, tom: 'ceu' })))]);
      const minhas = nosDias(e.casal.juntos.flatMap((x) => (x.partes[q] ? [{ x, em: x.partes[q].em, minha: x.partes[q] }] : [])));
      secao('Um tempo para vocês, a sua parte', [
        { tipo: 'perguntas', itens: minhas.flatMap(({ x, em, minha }) => (x.tipo === 'pergunta' ? [{ pergunta: textoDo(x), resposta: minha.texto ?? '', data: data(em) }] : [])) },
        cartoes(minhas.flatMap(({ x, em, minha }) => (x.tipo === 'cartao' ? [{ alto: data(em), texto: textoDo(x), baixo: `Você marcou ${minha.n ?? 0}`, tom: 'sol' as const }] : []))),
        ...minhas.flatMap(({ x, em, minha }): Bloco[] => (x.tipo === 'jogo' ? [{ tipo: 'jogo', nome: `Quem de nós dois? ${RODADAS[x.tema].nome}`, data: data(em), cartas: (minha.cartas ?? []).map((c, i) => ({ texto: RODADAS[x.tema].cartas[i], escolha: c === 2 ? 2 : (c === 0) === (q === 'A') ? 0 : 1 })) }] : [])),
      ]);
      const levadas = nosDias(e.casal.frases.filter((f) => f.de === q && (reservados || !grupo(f.grupo).opcional)));
      frases = levadas.length;
      secao('Frases que você trouxe', [cartoes(levadas.map((f) => ({ alto: `${data(f.em)} · ${grupo(f.grupo).nome}`, texto: `“${f.texto}”`, tom: 'sol' })))]);
    }
  }

  const rodada = (g: number, x: Rodada): Bloco[] => [
    { tipo: 'tema', nome: grupo(g).nome, data: data(x.fim!) },
    x.pulada ? cartoes([{ texto: 'Você preferiu não responder este tema.' }]) : { tipo: 'perguntas', itens: grupo(g).perguntas.filter((k) => reservados || !k.seguranca).map((k) => {
      const [era, nova] = [x.respostas[k.id], x.revistas[k.id]];
      const nela = { pergunta: k.tela, resposta: resposta(k.cenas, era) };
      if (nova === undefined) return nela;
      if (x.marcadas?.includes(k.id)) return { ...nela, mudou: { rotulo: 'Pergunta nova', pergunta: RETOMADA[k.id].tela, resposta: RETOMADA[k.id].cenas[nova] } };
      return nova === era?.cena ? nela : { ...nela, mudou: { rotulo: 'Depois você mudou para', resposta: k.cenas[nova] } };
    }) },
  ];
  const prontas = temas.map((g) => ({ g: g.id, l: (p.grupos[g.id]?.rodadas ?? []).filter((x) => x.fim && Math.max(x.fim, x.revisadoEm ?? 0) >= desde) }));
  secao('Suas respostas', prontas.flatMap(({ g, l }) => l.flatMap((x) => rodada(g, x))));

  const [sonhos, guardados, olhares] = [nosDias(p.desejos), nosDias(p.guardados), nosDias(p.olhares ?? [])];
  secao('Seus sonhos e desejos', [cartoes(sonhos.map((d) => ({ alto: data(d.em), texto: d.texto, baixo: SITUACAO[d.situacao], tom: 'sol' })))]);
  secao('Suas datas importantes', [cartoes([...(p.datas ?? [])].sort((a, b) => a.dia.localeCompare(b.dia)).map((d) => ({ alto: d.todoAno ? `${d.dia.slice(8)}/${d.dia.slice(5, 7)}, todo ano` : paraTela(d.dia), texto: d.nome, tom: 'sol' })))]);
  secao('Suas frases guardadas', [cartoes(guardados.map((x) => ({ alto: data(x.em), texto: x.texto, tom: 'ceu' })))]);
  secao(OLHAR.nome, olhares.flatMap((m): Bloco[] => {
    const t = OLHAR.tipos[tipoDe(m)];
    return [{ tipo: 'tema', nome: t.nome, data: data(m.em) }, { tipo: 'perguntas', itens: m.textos.flatMap((x, i) => (x.trim() ? [{ pergunta: t.perguntas[i], resposta: x }] : [])) }];
  }));
  const lembretes = p.lembretes.filter((l) => l.origem !== 'par' && l.quando >= desde).sort((a, b) => b.quando - a.quando);
  secao('Seus lembretes', [cartoes(lembretes.map((l) => ({ alto: `${data(l.quando)}, ${hora(l.quando)}`, texto: l.texto, baixo: l.feito ? 'Feito' : undefined })))]);

  // Um dia de cada vez: com a hora enquanto ela está guardada, e depois só com o resultado do dia.
  const dias = quadroDoAno(p, agora).filter((d) => d.em >= desde);
  const comMarca = dias.filter((d) => d.valor);
  const meses = new Map<string, Date>();
  for (const d of comMarca) { const x = new Date(d.em); meses.set(`${MES[x.getMonth()]} de ${x.getFullYear()}`, new Date(x.getFullYear(), x.getMonth(), 1)); }
  const valorDe = new Map(dias.map((d) => [d.em, d.valor]));
  if (comMarca.length) secao(SOL_E_NUVEM.diaADia, [
    { tipo: 'meses', itens: [...meses].map(([nome, d]) => ({ nome, comeca: d.getDay(), dias: Array.from({ length: new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() }, (_, i) => {
      const em = new Date(d.getFullYear(), d.getMonth(), i + 1).getTime();
      return { valor: valorDe.get(em), dentro: valorDe.has(em) };
    }) })) },
    { tipo: 'horas', itens: dias.filter((d) => d.marcas.length).reverse().map((d) => ({ dia: data(d.em).slice(0, -5), marcas: d.marcas.map((m) => ({ valor: m.valor, hora: hora(m.em) })) })) },
  ]);

  if (tudo) {
    secao(LISTA.titulo, [cartoes(p.quero?.length ? [{ texto: marcadosEm(p.quero).map((x) => ITENS[x].nome).join(', ') }] : [])]);
    secao(`Suas conversas com ${NOME_IA}`, temas.flatMap((g): Bloco[] => {
      const c = p.conversas[g.id];
      return c?.falas.length ? [{ tipo: 'tema', nome: g.nome, data: data(c.em) }, cartoes(c.falas.map((f) => ({ alto: f.de === 'app' ? `${NOME_IA}, a IA do app` : 'Você', texto: f.texto, tom: f.de === 'app' ? 'ceu' : 'sol' })))] : [];
    }));
    secao('Como você vê um resultado', [cartoes(temas.flatMap((g) => (p.visoes?.[g.id] ? [{ alto: `${g.nome}, ${data(p.visoes[g.id].em)}`, texto: p.visoes[g.id].texto }] : [])))]);
  }
  return { secoes, temas: prontas.filter((x) => x.l.length).length, escritos: sonhos.length + guardados.length + olhares.length + frases, marcas: sol + nuvem, combinados };
}
