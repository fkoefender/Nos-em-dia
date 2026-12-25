export type ParteDoSol = 'semana' | 'horarios' | 'ano' | 'escritos';
export type Rotas = {
  Entrada: undefined;
  Permissoes: undefined;
  Protecao: undefined;
  Perguntas: { g: number };
  Checagem: undefined;
  Resumo: { g: number };
  Login: { inicio?: boolean; volta?: boolean };
  Convite: { inicio?: boolean } | undefined;
  Conectar: undefined;
  /** `sol`: abre o Retrato em Só meu, já nesta parte do sol e nuvem. */
  Casa: { aba?: 'inicio' | 'relatorio' | 'historia' | 'voce'; sol?: ParteDoSol } | undefined;
  Grupo: { g: number };
  Separada: { g: number; /** Abre já nas 5 perguntas, sem perguntar o jeito. */ direto?: boolean; /** Vai para a conversa com a IA, sem mostrar as 5 perguntas como opção. */ ia?: boolean };
  Trio: { g?: number } | undefined;
  Creditos: undefined;
  Contestar: undefined;
  Respostas: { g: number };
  MinhasMudancas: undefined;
  Guardado: { em: number };
  Momentos: undefined;
  Lembretes: { texto?: string };
  Contatos: undefined;
  Ativar: { passo?: 2 } | undefined;
  /** `inicio`: logo depois do cadastro, sem seta de voltar. */
  Configurar: { inicio?: boolean } | undefined;
  Bom: undefined;
  Balanco: undefined;
  Planos: undefined;
  Combinados: undefined;
  Juntos: undefined;
  Cartao: undefined;
  Quem: undefined;
  Retrospectiva: undefined;
  RelatorioEmTelas: { lado: 'nosso' | 'meu' };
  Olhar: undefined;
  Ajustes: { parte: 'permissoes' | 'casal' | 'dados' | 'pdf' | 'sobre' };
};
declare global {
  namespace ReactNavigation {
    interface RootParamList extends Rotas {}
  }
}
