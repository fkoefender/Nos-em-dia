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
  Casa: { aba?: 'inicio' | 'relatorio' | 'historia' | 'voce' } | undefined;
  Grupo: { g: number };
  Separada: { g: number };
  Trio: { g?: number } | undefined;
  Creditos: undefined;
  Contestar: { g: number };
  Respostas: { g: number };
  Guardado: { em: number };
  Momentos: undefined;
  Lembretes: { texto?: string };
  Contatos: undefined;
  Ativar: { passo?: 2 } | undefined;
  Proximo: undefined;
  Bom: undefined;
  Balanco: undefined;
  Planos: undefined;
};
declare global {
  namespace ReactNavigation {
    interface RootParamList extends Rotas {}
  }
}
