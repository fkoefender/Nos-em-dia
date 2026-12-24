import { config } from './config';
import { DIA } from './seguranca';
import { NOME_NIVEL, suspenso, visaoDoGrupo } from './casal';
import { GRUPOS, grupo } from '../content/grupos';
import { PROXIMO_PASSO } from '../content/textos';
import type { Estado, Nivel } from './tipos';

export type Relatorio = {
  em: number;
  niveis: { grupo: number; nome: string; nivel?: Nivel; frase: string; em?: number; valeAtualizar?: boolean }[];
  tarefas: { id: string; texto: string; de: string; feita: boolean }[];
  importantes: { id: string; texto: string; de: string }[];
  andouBem: string[];
  proximoPasso: string;
};

const PESO: Record<Nivel, number> = { desalinhados: 0, afastando: 1, alinhados: 2 };

/** Monta o relatório só com o que o casal já pode ver. Notas, respostas e conversas não entram aqui. */
export function montarRelatorio(e: Estado, agora: number): Relatorio | null {
  if (!e.casal.ativo || suspenso(e)) return null;
  const nome = (q: 'A' | 'B') => e.pessoas[q].apelido || (q === 'A' ? 'Pessoa A' : 'Pessoa B');
  const desde = e.casal.relatorios.filter((r) => r < agora).at(-1) ?? 0;
  const melhoraram: string[] = [];

  const niveis = GRUPOS.map((g) => ({ g, v: visaoDoGrupo(e, g.id, agora) }))
    .filter(({ v }) => v.situacao !== 'comecar')
    .map(({ g, v }) => {
      const h = e.casal.historico.filter((x) => x.grupo === g.id);
      const [antes, ultimo] = h.length > 1 ? h.slice(-2) : [undefined, h.at(-1)];
      let frase = v.rotulo;
      if (v.nivel && antes && ultimo && ultimo.em > desde && antes.nivel !== v.nivel) {
        frase = `passou de ${NOME_NIVEL[antes.nivel]} para ${NOME_NIVEL[v.nivel]}`;
        if (PESO[v.nivel] > PESO[antes.nivel]) melhoraram.push(g.nome);
      }
      return { grupo: g.id, nome: g.nome, nivel: v.nivel, frase, em: v.em, valeAtualizar: v.valeAtualizar };
    });

  const aceitos = e.casal.pedidos.filter((p) => p.tipo === 'tarefa' && p.situacao === 'aceito' && !(p.confirmadaEm && p.confirmadaEm < agora - 7 * DIA));
  const feitas = aceitos.filter((p) => p.confirmadaEm).length;
  const andouBem = [
    ...(aceitos.length ? [`${feitas} de ${aceitos.length} ${aceitos.length === 1 ? 'tarefa feita' : 'tarefas feitas'}`] : []),
    ...melhoraram.map((n) => `${n} mudou para um nível mais próximo`),
  ];
  const foco = niveis.filter((n) => n.nivel).sort((a, b) => PESO[a.nivel!] - PESO[b.nivel!])[0];
  return {
    em: agora,
    niveis,
    tarefas: aceitos.map((p) => ({ id: p.id, texto: p.proposta ?? p.texto, de: nome(p.de), feita: !!p.confirmadaEm })),
    importantes: e.casal.frases.map((f) => ({ id: f.id, texto: f.texto, de: nome(f.de) })),
    andouBem,
    proximoPasso: PROXIMO_PASSO[(foco?.grupo ?? 1) - 1],
  };
}

/** O primeiro relatório é grátis; a cobrança começa no segundo, 14 dias depois. */
export function precisaAssinar(e: Estado, agora: number): boolean {
  if (!config.assinatura.ligada) return false;
  const primeiro = e.casal.relatorios[0];
  return primeiro !== undefined && agora - primeiro >= config.assinatura.diasGratis * DIA;
}

export const nomeGrupo = (g: number) => grupo(g).nome;
