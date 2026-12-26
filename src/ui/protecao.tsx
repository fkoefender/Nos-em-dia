import { Component, type ErrorInfo, type ReactNode } from 'react';
import { config } from '../core/config';
import { recomecar } from '../nativo/guardar';
import { guardarFalha } from './falhas';
import { NaoAbriu } from './naoabriu';

/**
 * Um erro em qualquer tela deixaria o app inteiro em branco. Aqui ele vira uma tela com saída, e nada do que a pessoa guardou é apagado sem ela pedir.
 * O texto do erro só aparece na prévia: no app de verdade, ele poderia trazer algo que a pessoa escreveu.
 */
export class Protecao extends Component<{ children: ReactNode }, { erro: string | null; vez: number }> {
  state = { erro: null as string | null, vez: 0 };
  static getDerivedStateFromError(x: unknown) {
    return { erro: x instanceof Error ? x.message : String(x) };
  }
  componentDidCatch(x: Error, onde: ErrorInfo) {
    void guardarFalha(x);
    if (config.previa) this.setState({ erro: `${x.message} ${(onde.componentStack ?? '').split('\n').slice(1, 4).join(' ')}`.slice(0, 400) });
  }
  deNovo = () => this.setState((s) => ({ erro: null, vez: s.vez + 1 }));
  render() {
    const { erro, vez } = this.state;
    if (erro === null) return <Dentro key={vez}>{this.props.children}</Dentro>;
    return <NaoAbriu naTela={vez === 0} detalhe={config.previa ? erro : undefined} tentar={this.deNovo} recomecar={() => void recomecar().then(this.deNovo, this.deNovo)} />;
  }
}
/** Com outra chave, o app é montado do começo, e lê de novo o que está guardado. */
const Dentro = ({ children }: { children: ReactNode }) => children;
