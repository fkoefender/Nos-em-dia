import { useNavigation } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { DADOS } from '../content/dados';
import { chegaAte, codigoDaPrevia, codigoVale, copiaCompleta, copiaVale, eEmail, mascarado, terminarCopia } from '../core/copia';
import { config } from '../core/config';
import { criarFecho, emBase64, novaSenha } from '../core/fechado';
import { montarPdf } from '../core/pdf';
import type { Copia, Pessoa } from '../core/tipos';
import { acaso } from '../nativo/acaso';
import { copiar } from '../nativo/copiar';
import { letrasDoApp } from '../nativo/letras';
import { desbloquear, entregarPdf } from '../nativo/pdf';
import { Aviso, useFechados } from '../ui/aviso';
import { Bloco, Botao, Campo, Escolha, T } from '../ui/base';
import { useLoja } from '../ui/loja';
import { diaMes, horaCurta } from '../ui/tempo';
import { cor } from '../ui/tema';

const C = DADOS.copia;
const hora = (em: number) => horaCurta(new Date(em).getHours() + new Date(em).getMinutes() / 60);

/** Pergunta ao servidor o que houve com o envio, ao abrir a tela. */
function useEnvio() {
  const { eu, p, agir, sinc } = useLoja();
  useEffect(() => {
    if (p.copia?.situacao === 'enviando') void sinc.copia.ver().then((s) => { if (s) agir((x, em) => { const c = x.pessoas[eu].copia; if (c) terminarCopia(c, s, em); }); });
  }, []);
}

/** No Início, só quando o e-mail não saiu. Não diz do que se trata, porque o par pode ver a tela. */
export function AvisoDaCopia() {
  const nav = useNavigation();
  const { p } = useLoja();
  const { fechou, fechar } = useFechados();
  useEnvio();
  const id = `copia${p.copia?.confirmada}`;
  if (p.copia?.situacao !== 'falhou' || fechou(id)) return null;
  return <Aviso titulo={C.recado} fechar={() => fechar(id)}><Botao jeito="contorno" sigiloso texto={C.ver} onPress={() => nav.navigate('Contatos', { copia: true })} /></Aviso>;
}

/** A cópia completa: por e-mail, com o código e a senha, ou salva na hora. Nada daqui entra no registro de toques. */
export function PedirCopia() {
  const { e, eu, p, agora, agir, sinc } = useLoja();
  const c = p.copia && copiaVale(p.copia, agora) ? p.copia : undefined;
  const [contato, setContato] = useState('');
  const [codigo, setCodigo] = useState('');
  const [marcou, setMarcou] = useState(false);
  const [recado, setRecado] = useState('');
  const [indo, setIndo] = useState(false);
  const [semRede, setSemRede] = useState(false);
  const [aVista, setAVista] = useState(false);
  // Quem pega o celular já desbloqueado não encontra a senha na tela.
  useEffect(() => {
    const s = AppState.addEventListener('change', (x) => { if (x === 'background') setAVista(false); });
    return () => s.remove();
  }, []);
  const porEmail = config.previa || (config.copia.porEmail && sinc.ligado);
  const reservados = c && c.situacao !== 'codigo' ? !!c.reservados : marcou;
  const mudar = (f: (x: Pessoa, em: number) => void) => agir((x, em) => f(x.pessoas[eu], em));

  useEnvio();

  /** Um toque por vez, e sempre com o celular desbloqueado na hora. */
  const seguro = async (f: () => Promise<string>, pedeSenha = true) => {
    if (indo) return;
    setIndo(true);
    setRecado('');
    setRecado(pedeSenha && !(await desbloquear(C.desbloquear)) ? C.semSenha : await f());
    setIndo(false);
  };
  /** `null`: há uma parte no servidor que não veio, e o arquivo não pode sair como se fosse completo. */
  const arquivo = async (comReservados: boolean, { senha, soDaqui }: { senha?: string; soDaqui?: boolean } = {}) => {
    const letras = await letrasDoApp();
    const servidor = soDaqui ? null : await sinc.baixar();
    return servidor === undefined ? null : () => {
      const { secoes, temas, escritos, marcas, combinados, registros } = copiaCompleta(e, eu, agora, { reservados: comReservados, servidor });
      const { numeros } = DADOS;
      return montarPdf({
        titulo: soDaqui ? C.noArquivoSemRede : C.noArquivo,
        sob: `Nós em Dia, ${diaMes(agora)} de ${new Date(agora).getFullYear()}`,
        dias: DADOS.ultimos(null),
        numeros: ([[temas, numeros.temas], [escritos, numeros.escritos], [marcas, numeros.marcas], [combinados, numeros.combinados]] as const).flatMap(([n, nome]) => (n ? [[n, nome(n)] as [number, string]] : [])),
        recado: `${comReservados ? '' : `${C.semReservados} `}${C.anexo}`,
        rodape: DADOS.rodape,
        blocos: secoes.flatMap((s) => [{ tipo: 'secao' as const, texto: s.nome }, ...s.blocos]),
      }, letras, { fecho: senha ? criarFecho(senha, acaso) : undefined, anexo: { nome: 'registros.json', dados: new TextEncoder().encode(JSON.stringify(registros, null, 1)) } });
    };
  };
  const salvar = (soDaqui?: boolean) => seguro(async () => {
    const montar = await arquivo(reservados, { soDaqui });
    setSemRede(!montar);
    return montar ? entregarPdf(montar, true) : '';
  });
  const mandar = async (senha: string, comReservados: boolean) => {
    const montar = await arquivo(comReservados, { senha });
    const foi = !!montar && (await sinc.copia.mandar(emBase64(montar())));
    if (!foi) mudar((x, em) => x.copia && terminarCopia(x.copia, 'falhou', em));
    return '';
  };
  const pedir = (para: string) => seguro(async () => {
    const r = await sinc.copia.pedir(para);
    if (r !== 'ok') return r === 'devagar' ? C.devagar : C.semEnvio;
    setCodigo('');
    mudar((x, em) => void (x.copia = { em, contato: para, situacao: 'codigo' }));
    return '';
  });
  const confirmar = (x: Copia) => seguro(async () => {
    const certo = config.previa ? codigo === codigoDaPrevia(x) : await sinc.copia.confirmar(codigo);
    if (!certo) {
      mudar((y) => void (y.copia && (y.copia.erros = (y.copia.erros ?? 0) + 1)));
      return codigoVale({ ...x, erros: (x.erros ?? 0) + 1 }, agora) ? C.errado : '';
    }
    const senha = novaSenha(acaso);
    mudar((y, em) => void (y.copia = { em: x.em, contato: x.contato, situacao: 'enviando', confirmada: em, senha, ...(marcou ? { reservados: true } : {}) }));
    return mandar(senha, marcou);
  }, false);
  const deNovo = (x: Copia) => seguro(async () => {
    mudar((y, em) => y.copia && Object.assign(y.copia, { situacao: 'enviando', confirmada: em }));
    return mandar(x.senha!, !!x.reservados);
  });
  const largar = () => { mudar((x) => void delete x.copia); sinc.copia.cancelar(); setRecado(''); };

  const caixa = <Escolha quadrado marcado={marcou} texto={C.reservados} onPress={() => setMarcou(!marcou)} />;
  return (
    <Bloco>
      {!porEmail ? <><T>{C.soSalvar}</T>{caixa}</> : !c ? (
        <>
          <T>{C.como}</T>
          <Campo rotulo={C.campo} valor={contato} mudar={setContato} dica={C.dica} linhas={1} maximo={120} />
          <T tipo="pequeno">{C.cuidado}</T>
          {caixa}
          <Botao sigiloso texto={C.pedir} desligado={indo || !eEmail(contato.trim())} onPress={() => pedir(contato.trim())} />
        </>
      ) : c.situacao === 'codigo' ? (
        <>
          <T tipo="forte">{codigoVale(c, agora) ? C.mandamos(mascarado(c.contato)) : C.venceu}</T>
          {codigoVale(c, agora) ? (
            <>
              <Campo rotulo={C.codigo} valor={codigo} mudar={(t) => setCodigo(t.replace(/\D/g, ''))} dica="000000" linhas={1} maximo={6} numeros />
              {config.previa ? <T tipo="pequeno">{C.previa(codigoDaPrevia(c))}</T> : null}
              <Botao sigiloso texto={C.confirmar} desligado={indo || codigo.length !== 6} onPress={() => confirmar(c)} />
            </>
          ) : null}
          <Botao jeito="texto" sigiloso texto={C.outro} onPress={() => pedir(c.contato)} />
          <Botao jeito="texto" sigiloso texto={C.cancelar} onPress={largar} />
        </>
      ) : (
        <>
          <T tipo="forte">{c.situacao === 'falhou' ? C.falhou : c.situacao === 'enviada' ? C.enviada(c.contato) : C.pedido(hora(c.confirmada!), hora(chegaAte(c)), mascarado(c.contato))}</T>
          <Bloco fundo={cor.solClaro}>
            {aVista ? (
              <>
                <T>{C.senha}</T>
                <T tipo="titulo" style={{ letterSpacing: 2 }}>{c.senha}</T>
                <T tipo="pequeno">{C.anote}</T>
                <Botao jeito="contorno" sigiloso texto={C.copiarSenha} onPress={() => void copiar(c.senha!).then((ok) => ok && setRecado(C.copiou))} />
              </>
            ) : <Botao sigiloso texto={C.verSenha} desligado={indo} onPress={() => seguro(async () => { setAVista(true); return ''; })} />}
            <T tipo="pequeno">{C.dias(config.copia.senhaDias)}</T>
          </Bloco>
          {c.situacao === 'falhou' ? <Botao sigiloso texto={C.tentar} desligado={indo} onPress={() => deNovo(c)} /> : null}
          {config.previa ? <><T tipo="pequeno">{C.previa()}</T><Botao jeito="contorno" sigiloso texto={C.previaArquivo} desligado={indo} onPress={() => seguro(async () => { const montar = await arquivo(!!c.reservados, { senha: c.senha }); return montar ? entregarPdf(montar, true) : C.semRede; })} /></> : null}
          <Botao jeito="texto" sigiloso texto={c.situacao === 'enviando' ? C.cancelar : C.novo} onPress={largar} />
        </>
      )}
      {/* Sempre à vista, em qualquer ponto do pedido. */}
      {porEmail ? <T>{C.agora}</T> : null}
      {reservados ? <T tipo="pequeno">{C.aberto}</T> : null}
      <Botao jeito="contorno" sigiloso texto={C.salvar} desligado={indo} onPress={() => salvar()} />
      {semRede ? <><T tipo="forte">{C.semRede}</T><Botao jeito="contorno" sigiloso texto={C.salvarSoDaqui} desligado={indo} onPress={() => salvar(true)} /></> : null}
      <T tipo="pequeno">{DADOS.aviso}</T>
      {recado ? <T tipo="forte">{recado}</T> : null}
    </Bloco>
  );
}
