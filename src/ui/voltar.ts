import type { NavigationAction, NavigationState, Router } from '@react-navigation/native';

/**
 * Ir para uma tela que já está aberta mais atrás volta para ela, em vez de abrir outra cópia por cima.
 * Com a cópia, a seta levava de volta à tela de onde a pessoa tinha acabado de sair, e ela ficava presa entre as duas.
 */
export const voltarParaAberta = <S extends NavigationState, A extends NavigationAction>(original: Router<S, A>): Partial<Router<S, A>> => ({
  getStateForAction: (estado, acao, opcoes) =>
    original.getStateForAction(estado, acao.type === 'NAVIGATE' ? { ...acao, payload: { ...acao.payload, pop: true } } : acao, opcoes),
});

/** O mesmo tipo de tela com outro tema é outra tela. */
export const porTema = ({ params }: { params?: { g?: number } }) => String(params?.g);
