import type { TipoDeMomento } from '../core/olhar';

export type ParteDoSol = 'semana' | 'horarios' | 'ano' | 'escritos';
export type Rotas = {
  Entrada: undefined;
  Permissoes: undefined;
  Protecao: undefined;
  /** `semPlano`: veio da contestação, que nunca depende de plano. */
  Perguntas: { g: number; semPlano?: boolean };
  /** `inicio`: logo depois do cadastro. `g`: já vem marcado. */
  Escolher: { inicio?: boolean; g?: number } | undefined;
  Checagem: undefined;
  Resumo: { g: number };
  Login: { inicio?: boolean; volta?: boolean };
  Convite: { inicio?: boolean } | undefined;
  Conectar: undefined;
  Casa: { aba?: 'inicio' | 'relatorio' | 'historia' | 'voce' } | undefined;
  /** Tudo de sol, nuvem e escritos. `parte`: a que já abre. */
  SolNuvem: { parte?: ParteDoSol } | undefined;
  Grupo: { g: number };
  /** As 5 perguntas de um tema que falta confirmar. */
  Cinco: { g: number };
  Uso: undefined;
  Contestar: undefined;
  Respostas: { g: number };
  Guardado: { em: number };
  Momentos: undefined;
  Lembretes: { texto?: string };
  Contatos: { /** Já abre na cópia completa dos dados. */ copia?: boolean } | undefined;
  Ativar: { passo?: 2 } | undefined;
  /** `inicio`: logo depois do cadastro, sem seta de voltar. */
  Configurar: { inicio?: boolean } | undefined;
  /** O que a pessoa marcou e de que plano é cada coisa. */
  Grade: undefined;
  Bom: undefined;
  Balanco: undefined;
  /** `presente`: veio do convite, para dar uma assinatura de presente. */
  Planos: { presente?: boolean; /** A forma de pagar escolhida no convite. */ forma?: 'parte' } | undefined;
  Combinados: undefined;
  Juntos: undefined;
  Cartao: undefined;
  Quem: undefined;
  Dias: undefined;
  Datas: undefined;
  /** O primeiro ano dos recém-casados. */
  Bodas: undefined;
  Retrospectiva: undefined;
  RelatorioEmTelas: { lado: 'nosso' | 'meu' };
  /** `tipo`: já abre na primeira pergunta. */
  Olhar: { tipo?: TipoDeMomento } | undefined;
  Sonhos: undefined;
  Ajustes: { parte: 'permissoes' | 'casal' | 'resultado' | 'dados' | 'pdf' | 'sobre' | 'sair' };
};
declare global {
  namespace ReactNavigation {
    interface RootParamList extends Rotas {}
  }
}
