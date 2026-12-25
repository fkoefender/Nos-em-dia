import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, View } from 'react-native';
import { TRAVA } from '../content/trava';
import { config } from '../core/config';
import { useEsconder } from '../nativo/semfoto';
import { destravar, temSenha } from '../nativo/trava';
import { Botao, Circulos, Escolha, T } from '../ui/base';
import { useLoja } from '../ui/loja';
import { cor } from '../ui/tema';

/** As duas escolhas, iguais na configuração inicial e em Permissões. Valem na hora do toque. */
export function EscolhasDaTrava() {
  const { eu, p, agir } = useLoja();
  const [recado, setRecado] = useState('');
  const mudar = async () => {
    if (!p.trava && !(await temSenha())) return setRecado(TRAVA.semSenha);
    // Desligar também pede o desbloqueio: senão, bastaria o app aberto na mão de outra pessoa.
    if (!(await destravar())) return;
    setRecado('');
    agir((x) => void (x.pessoas[eu].trava = !x.pessoas[eu].trava));
  };
  return (
    <>
      <Escolha quadrado marcado={!!p.trava} texto={TRAVA.pedir} onPress={() => void mudar()} />
      {recado ? <T tipo="forte">{recado}</T> : null}
      <Escolha quadrado marcado={!!p.esconde} texto={TRAVA.esconder} onPress={() => agir((x) => void (x.pessoas[eu].esconde = !x.pessoas[eu].esconde))} />
      <T tipo="pequeno">{TRAVA.limite}</T>
    </>
  );
}

/** Cobre o app quando ele abre e quando volta depois de um tempo fora. Por baixo, a tela continua onde estava. */
export function Trava({ children }: { children: ReactNode }) {
  const { p } = useLoja();
  const [fechado, setFechado] = useState(!!p.trava);
  const saiu = useRef(0);
  const trava = useRef(!!p.trava);
  trava.current = !!p.trava;
  useEsconder(!!p.esconde);
  const abrir = () => void destravar().then((ok) => { if (ok) setFechado(false); });
  useEffect(() => {
    const s = AppState.addEventListener('change', (x) => {
      if (x === 'background') saiu.current = Date.now();
      else if (x === 'active' && saiu.current) {
        // A folha de enviar e o pedido da digital também tiram o app da frente por um instante.
        if (trava.current && Date.now() - saiu.current >= config.travaSegundos * 1000) setFechado(true);
        saiu.current = 0;
      }
    });
    return () => s.remove();
  }, []);
  useEffect(() => {
    if (fechado && !config.previa) abrir();
  }, [fechado]);
  const coberto = fechado && !!p.trava;
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }} accessibilityElementsHidden={coberto} importantForAccessibility={coberto ? 'no-hide-descendants' : 'auto'} aria-hidden={coberto}>{children}</View>
      {coberto ? (
        <View accessibilityViewIsModal style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: cor.fundo, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 18 }}>
          <Circulos visao={{ situacao: 'comecar' }} largura={180} />
          <T tipo="titulo">{TRAVA.fechado}</T>
          <Botao texto={TRAVA.botao} onPress={abrir} />
          {config.previa ? <T tipo="pequeno">{TRAVA.previa}</T> : null}
        </View>
      ) : null}
    </View>
  );
}
