import { CommonActions, StackRouter } from '@react-navigation/routers';
import { describe, expect, it } from 'vitest';
import { porTema, voltarParaAberta } from './voltar';

const routeNames = ['Casa', 'Grupo', 'Separada'];
const opcoes = { routeNames, routeParamList: {}, routeGetIdList: { Casa: undefined, Grupo: porTema, Separada: porTema } } as never;

function abrir() {
  const original = StackRouter({});
  const r = { ...original, ...voltarParaAberta(original) };
  let estado = r.getInitialState(opcoes);
  const ir = (acao: object) => void (estado = r.getStateForAction(estado, acao as never, opcoes) as typeof estado);
  return { ir, telas: () => estado.routes.map((x) => `${x.name}${(x.params as { g?: number })?.g ?? ''}`).join(' ') };
}

describe('a seta de voltar nunca prende em duas telas', () => {
  it('"Voltar ao tema" volta para o tema que já estava aberto, e dali a seta sai para o Início', () => {
    const { ir, telas } = abrir();
    ir(CommonActions.navigate('Grupo', { g: 10 }));
    ir(CommonActions.navigate('Separada', { g: 10 }));
    ir(CommonActions.navigate('Grupo', { g: 10 }));
    expect(telas()).toBe('Casa Grupo10');
    ir(CommonActions.goBack());
    expect(telas()).toBe('Casa');
  });
  it('outro tema é outra tela, e ir ao Início não empilha outro Início', () => {
    const { ir, telas } = abrir();
    ir(CommonActions.navigate('Grupo', { g: 10 }));
    ir(CommonActions.navigate('Grupo', { g: 2 }));
    expect(telas()).toBe('Casa Grupo10 Grupo2');
    ir(CommonActions.navigate('Casa', { aba: 'historia' }));
    expect(telas()).toBe('Casa');
  });
});
