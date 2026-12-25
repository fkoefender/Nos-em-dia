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
  Casa: { aba?: 'inicio' | 'relatorio' | 'historia' | 'voce'; /** Abre a História direto em Só minha. */ lado?: 'minha' } | undefined;
  Grupo: { g: number };
  Separada: { g: number };
  Trio: { g?: number } | undefined;
  Creditos: undefined;
  Contestar: undefined;
  Respostas: { g: number };
  Guardado: { em: number };
  Momentos: undefined;
  Lembretes: { texto?: string };
  Contatos: undefined;
  Ativar: { passo?: 2 } | undefined;
  /** `inicio`: logo depois do cadastro, sem seta de voltar. */
  Configurar: { inicio?: boolean } | undefined;
  Proximo: undefined;
  Bom: undefined;
  Balanco: undefined;
  Planos: undefined;
  Juntos: undefined;
  Cartao: undefined;
  Retrospectiva: undefined;
  RelatorioEmTelas: { lado: 'nosso' | 'meu' };
  Olhar: undefined;
  MeuAno: undefined;
};
declare global {
  namespace ReactNavigation {
    interface RootParamList extends Rotas {}
  }
}
