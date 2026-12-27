// @ts-expect-error o app não usa os tipos do Node; só este teste lê arquivos
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import * as T from '../content/textos';
import { MINHA_HISTORIA } from '../content/minhaHistoria';
import { REGRAS } from '../content/regras';
import { COMEMORATIVAS, DATAS } from '../content/datas';
import { GRUPOS, grupo, RETOMADA } from '../content/grupos';
import { ANO, AVISOS_JUNTOS, COMBINADOS, EM_TELAS, JUNTOS, MIMO, O_QUE_MARCAR, OLHAR, PARECE, PERGUNTAS_JUNTOS, PASSINHO, RECOMPENSA, RETRO, TEMAS_DO_CARTAO } from '../content/juntos';
import { minhasParaEnviar } from './visao';
import { DESCOBERTAS } from '../content/descobertas';
import PERGUNTAS_RETRATO from '../content/perguntasRetrato.json';
import * as A from './acoes';
import { agradecer, esquecerRelato, lembrancas, marcarVisto, semFesta, sortear } from './descobertas';
import { anuncioAtual } from './anuncio';
import { diasGratis, inicioDoGratis, NAO_DISPONIVEL, nosDiasGratis, recalcular, rotuloPara, SUA_PARTE, visaoDoGrupo, refazerConta } from './casal';
import { CONFIG_PADRAO, aplicarConfig, config } from './config';
import { conferirLinha } from './linha';
import { inicioDaSemana, conversaSobreAvisos, inicioDoDia, mapaDaSemana, padroes, perguntaDoAviso, planejarDia, rotinaComRespostas, rotinaPadrao } from './momentos';
import { calcular, classificar, confianca, distancia, nota, type Juntas, type Pontos } from './niveis';
import * as S from './assinatura';
import { QUEM, RODADAS } from '../content/quem';
import { montarRelatorio } from './relatorio';
import { DIA, emRisco, lerSinais } from './seguranca';
import { guardarRelatorio, planoGratis } from './plano';
import { abrirTela, apagarSuspensos, registrarToque, semanaParaApagar, temPercurso, tirarPercurso } from './toques';
import type { Cena, Estado, Quem } from './tipos';

const AGORA = new Date(2027, 0, 13, 15, 0).getTime();
const SEM = [false, false, false, false, false];
const p = (l: number[], base = 100): Pontos => Object.fromEntries(l.map((c, i) => [base + 1 + i, c as Cena]));
const AMBOS: Quem[] = ['A', 'B'];

function casal(): Estado {
  const e = A.estadoInicial();
  AMBOS.forEach((q) => {
    A.entrar(e, q, { estatisticas: false, percurso: true }, AGORA);
    e.pessoas[q].apelido = q === 'A' ? 'Lua' : 'Teo';
    A.salvarChecagem(e, q, SEM, AGORA);
    A.confirmarVinculo(e, q, AGORA);
  });
  return e;
}
function responderTudo(e: Estado, q: Quem, g: number, cenas: (number | null)[], em = AGORA, extra = {}) {
  A.abrirRodada(e, q, g, em);
  GRUPOS[g - 1].perguntas.forEach((x, i) =>
    A.responder(e, q, g, x.id, { cena: cenas[i] as Cena | null, tipo: cenas[i] === null ? 'nao_sei' : 'cena', posicao: i % 4, ms: 9000, ...extra }, em),
  );
  A.concluirRodada(e, q, g, em);
}
const dez = (c: number) => Array(10).fill(c);
const uma = (x: Pontos): Juntas => Object.fromEntries(Object.entries(x).map(([id, c]) => [id, [c as Cena]]));

beforeEach(() => aplicarConfig({}));

describe('conteúdo', () => {
  it('tem 150 perguntas, 5 de sentimento e 5 de prática por grupo', () => {
    expect(GRUPOS.flatMap((g) => g.perguntas).map((x) => x.id)).toEqual(Array.from({ length: 150 }, (_, i) => i + 1));
    for (const g of GRUPOS) {
      expect(g.perguntas.filter((x) => x.mede === 'sentimento')).toHaveLength(5);
      for (const x of g.perguntas) expect(new Set(x.cenas).size).toBe(4);
    }
    expect(GRUPOS.flatMap((g) => g.perguntas).filter((x) => x.seguranca).map((x) => x.id)).toEqual([63, 84, 105]);
  });
  it('nenhum texto cruza a linha do diagnóstico', () => {
    const { bomSaber: _limites, ...aceite } = T.ACEITE;
    const textos = JSON.stringify([MINHA_HISTORIA, MINHA_HISTORIA.numeros.respostas(2), MINHA_HISTORIA.mudou.resumo(1, 2), MINHA_HISTORIA.mudou.resumo(0, 2), MINHA_HISTORIA.lembranca.titulo('7 de dezembro'), DATAS, DATAS.avisoDiscreto('x'), DATAS.dividir('Teo'), DATAS.origem.dele('Teo'), COMEMORATIVAS, REGRAS, RODADAS, QUEM, QUEM.espera('Teo'), QUEM.jaJogou('Teo'), [0, 2, 4, 5].map((n) => QUEM.frase(n, 5)), MIMO, GRUPOS.map((g) => MIMO.vale(g.nome)), T.GRATIS, T.MAIS_PRECISO, T.AJUDA_NO_FIM, T.PEDIDO, T.PEDIDO.passos('Teo'), T.PEDIDO.escrever('Teo'), T.PEDIDO.depois('Teo'), T.LEMBRAR, T.FALTA_CONFIRMAR, GRUPOS, RETOMADA, T.CINCO, T.CINCO.perto(3, 5), T.CINCO.longe(3, 5), aceite, T.PERMISSOES, T.PROTECAO, PERGUNTAS_RETRATO, T.PARA_PENSAR, T.ACEITE_CURTO, T.CONTA_PARADA.texto(config.retencao), T.SIGNIFICADO, T.PERMISSAO_CASAL, T.PERMISSAO_INTIMIDADE, T.CONVITE, T.CONECTAR, T.CONECTAR.recusar(7), T.LOGIN, T.SEM_CONEXAO, T.PODE_FALTAR, T.MARCAR_PARA_OUTRO, T.MARCAR_PARA_OUTRO.aceito('Teo'), T.PAGINA_CONVITE.texto(7), T.PAGINA_CONVITE.extra('1 minuto', 7), T.SEMANA_CONVITE, T.SEMANA_CONVITE.antes('1 minuto', 7), DESCOBERTAS, T.CONTESTAR, T.CONTESTAR.conta.igual('Alinhando'), T.CONTESTAR.conta.mudou('Carinho', 'Alinhando'), T.CONTESTAR.enviar.como(5), T.CONTESTAR.enviar.junto('Carinho', true), T.CONTESTAR.pedido.enviado('1 de janeiro'), T.CONTESTAR.pedido.ate('1 de janeiro'), T.ESPERA, T.ATIVAR, T.PERMISSAO_MOMENTOS, T.FALTA_CONFIRMAR, T.CRUZAMENTO, T.CRUZAMENTO.doisLados('Dinheiro', 'Conflitos'), T.CRUZAMENTO.longe.texto(1), T.SENTIR_FAZER, T.SENTIR_FAZER_LEGENDA, T.SENTIR_FAZER_COMO, T.SENTIR_FAZER_ANTES, T.WIDGET, T.SONHOS, T.SONHOS.dividir('Teo'), T.SOL_E_NUVEM, T.DIAS_DO_CASAL, T.DIAS_DO_CASAL.frase('Teo'), T.DIAS_DO_CASAL.sonho('Teo'), T.DIAS_DO_CASAL.realizado('Teo'), T.DIAS_DO_CASAL.resumo(2, 9), T.QUANDO, T.PRAZO, T.PORQUE, T.REGRA_DO_NIVEL, T.REGRA_DO_NIVEL.linhas(config.cortes), T.MESMA_RESPOSTA, T.CRUZAMENTO.perto.texto(1), T.PORQUE.falta(65, 30, 15), PASSINHO, T.CHAMARIZ, T.CHAMARIZ.titulo('Dinheiro'), T.CHAMARIZ.texto(19, true), T.PRAZO.vale, T.PRAZO.recentes(1, 15, 7), T.CHAMARIZ.emDia('Dinheiro', '3 de janeiro'), T.PRIMEIRA_MEDICAO, T.ANALISE, T.ANALISE.area.vazios(['Alinhados', 'Alinhando']), T.ANALISE.refez.sobre(2, 15), T.ANALISE.refez.nenhum(['Igual']), T.ANALISE.emDia.sobre(2, 15, 7), T.CONFIGURAR, T.CONFIGURAR.avisosComSol(3), T.LEMBRAR, T.LEMBRAR.discreta(T.TITULO_LEMBRETE), PERGUNTAS_JUNTOS, TEMAS_DO_CARTAO, JUNTOS, JUNTOS.pergunta.combinar.explica('Teo'), JUNTOS.pergunta.aviso('Teo'), JUNTOS.pergunta.jaRespondeu('Teo'), JUNTOS.pergunta.espera('Teo'), JUNTOS.pergunta.guardadas(2), JUNTOS.pergunta.numeros.leitura(2, ['1 sobre cada um']), AVISOS_JUNTOS, O_QUE_MARCAR, COMBINADOS, COMBINADOS.como('Teo'), COMBINADOS.valendo(2), COMBINADOS.novo('x'), OLHAR, OLHAR.grafico.em.ruim(1), OLHAR.grafico.em.ruim(3), OLHAR.grafico.em.bom(1), OLHAR.grafico.em.bom(3), OLHAR.grafico.poucos(3), PARECE, RECOMPENSA, RECOMPENSA.conta(2, '7 de dezembro'), ANO, RETRO, RETRO.semanasDe(13, 14), RETRO.semanasDe(14, 14), RETRO.assistir(6), RETRO.lembranca('7 de dezembro'), RETRO.realizado(2), EM_TELAS, EM_TELAS.seuPalpite('Dinheiro'), EM_TELAS.nosso.mesmos(14), EM_TELAS.nosso.mais(2), EM_TELAS.nosso.frase('Teo'), EM_TELAS.nosso.combinado(3), EM_TELAS.meu.comparadas(40, 49)]).match(/"[^"]+"/g)!;
    expect(textos.filter((t) => !conferirLinha(t).ok)).toEqual([]);
    // Medir a relação soa como avaliação psicológica: na tela, é "vez" ou "retrato".
    expect(textos.filter((t) => /mediç/i.test(t))).toEqual([]);
  });
});

describe('o app não é de saúde', () => {
  it('a quinta pergunta não deixa rastro nenhum', () => {
    const antes = casal();
    const [sim, nao] = [true, false].map((v) => {
      const e = structuredClone(antes);
      A.salvarChecagem(e, 'A', [false, false, false, false, v], AGORA);
      return JSON.stringify(e);
    });
    expect(sim).toBe(nao);
  });
  it('o filtro barra as palavras de saúde', () => {
    for (const t of ['Cuide da sua saúde.', 'Mais bem-estar para vocês', 'Como está o seu humor?']) expect(conferirLinha(t).ok).toBe(false);
  });
});

describe('níveis', () => {
  it('repete o exemplo do documento: 80 e 57, distância 27, sai no meio', () => {
    const a = p([3, 3, 3, 3, 3, 3, 2, 2, 1, 1], 0);
    const b = p([2, 2, 2, 2, 2, 2, 1, 2, 1, 1], 0);
    expect([nota(a), nota(b), distancia(a, b)].map(Math.round)).toEqual([80, 57, 23]);
    expect(classificar(80, 57, 27)).toBe('afastando');
  });
  it('a diferença cruza o que um sentiu com o que o outro fez, no mesmo momento', () => {
    const todas = (c: number) => Object.fromEntries(GRUPOS[1].perguntas.map((x) => [x.id, c as Cena])) as Pontos;
    const [[recebe, fez]] = GRUPOS[1].espelhos;
    // A sentiu que ninguém ouvia, e B diz que parou para ouvir: antes, só a própria pergunta dos dois era comparada.
    const [a, b] = [{ ...todas(3), [recebe]: 0 as Cena }, todas(3)];
    expect(distancia(a, b)).toBeCloseTo((100 * 2) / 12, 5);
    expect(distancia(b, a)).toBeCloseTo(distancia(a, b), 5);
    // B também diz que não ouviu: os dois contam a mesma história nesse ponto.
    expect(distancia(a, { ...b, [fez]: 0 as Cena })).toBeCloseTo(100 / 12, 5);
    // Sem a resposta do outro lado, compara a mesma pergunta.
    const sem = (x: Pontos) => Object.fromEntries(Object.entries(x).filter(([id]) => +id !== recebe)) as Pontos;
    expect(distancia(sem(a), { ...sem(b), [fez]: 0 as Cena })).toBeGreaterThan(0);
  });
  it('cada espelho liga um sentimento a uma atitude do mesmo tema, e nada de segurança nem de intimidade entra', () => {
    for (const g of GRUPOS) {
      const mede = (id: number) => g.perguntas.find((x) => x.id === id && !x.seguranca)?.mede;
      for (const par of g.espelhos) expect(par.map(mede)).toEqual(['sentimento', 'pratica']);
      expect(new Set(g.espelhos.flat()).size).toBe(g.espelhos.length * 2);
      expect(g.par.map(mede).every(Boolean)).toBe(true);
      if (g.opcional) expect(g.espelhos).toEqual([]);
    }
    expect(GRUPOS.flatMap((g) => g.espelhos)).toHaveLength(17);
    // Um pode sentir controle e o outro negar: cruzar isso avisaria quem controla.
    expect(GRUPOS.flatMap((g) => g.espelhos.flat()).filter((id) => [62, 69, 104, 108].includes(id))).toEqual([]);
  });
  it('o que a pessoa faz é perguntado pelo que aconteceu ou costuma acontecer, e não por suposição', () => {
    const fazer = GRUPOS.flatMap((g) => g.perguntas).filter((x) => x.mede === 'pratica');
    expect(fazer.flatMap((x) => [x.tela, RETOMADA[x.id]?.tela ?? '']).filter((t) => /^Se /.test(t))).toEqual([]);
  });
  it('respeita os cortes nas bordas', () => {
    expect(classificar(39.9, 90, 0)).toBe('desalinhados');
    expect(classificar(40, 40, 0)).toBe('afastando');
    expect(classificar(65, 65, 30)).toBe('alinhados');
    expect(classificar(64.9, 90, 10)).toBe('afastando');
    expect(classificar(90, 90, 30.1)).toBe('afastando');
    expect(classificar(90, 90, 45)).toBe('desalinhados');
  });
  it('todo tema tem três ideias simples no fim, sem repetir as de outras telas', () => {
    const todas = GRUPOS.flatMap((g) => [...MIMO.ideias[g.id]]);
    expect(todas).toHaveLength(45);
    expect(new Set([...todas, ...Object.values(PASSINHO.ideias).flat(), ...RECOMPENSA.vales]).size).toBe(45 + Object.values(PASSINHO.ideias).flat().length + RECOMPENSA.vales.length);
    expect(todas.join(' ')).not.toMatch(/toque|beij|abra[cç]|cama|senha|celular dele|onde (est|and)|dinheiro/i);
  });
  it('dois que concordam que está ruim saem Desalinhados', () => {
    expect(calcular(uma(p(dez(0))), uma(p(dez(0))))).toMatchObject({ nivel: 'desalinhados', claro: true });
  });
  it('a fronteira não é clara e o cálculo é repetível', () => {
    const [a, b] = [p([2, 2, 2, 2, 2, 2, 2, 2, 2, 2]), p([2, 2, 2, 2, 2, 2, 2, 2, 2, 2])];
    expect(calcular(uma(a), uma(b)).claro).toBe(false);
    expect(calcular(uma(a), uma(b))).toEqual(calcular(uma(a), uma(b)));
  });
  it('os cortes mudam pela configuração, sem mexer no código', () => {
    aplicarConfig({ cortes: { alto: 85 } });
    expect(classificar(80, 80, 0)).toBe('afastando');
    expect(config.cortes.baixo).toBe(CONFIG_PADRAO.cortes.baixo);
  });
});

describe('casal', () => {
  it('sem as duas partes, mostra só Para começar', () => {
    const e = casal();
    expect(visaoDoGrupo(e, 1, AGORA).rotulo).toBe('Para começar');
    responderTudo(e, 'A', 1, dez(3));
    expect(visaoDoGrupo(e, 1, AGORA)).toEqual({ situacao: 'comecar', rotulo: 'Para começar' });
    responderTudo(e, 'B', 1, dez(3));
    expect(visaoDoGrupo(e, 1, AGORA).nivel).toBe('alinhados');
  });
  it('menos de 7 em comum fica sem nível', () => {
    const e = casal();
    responderTudo(e, 'A', 1, [3, 3, 3, 3, 3, 3, 3, null, null, null]);
    responderTudo(e, 'B', 1, [null, 3, 3, 3, 3, 3, 3, 3, 3, 3]);
    expect(visaoDoGrupo(e, 1, AGORA).situacao).toBe('sem_nivel');
  });
  it('completar o que faltava, na lista das próprias respostas, traz o nível', () => {
    const e = casal();
    responderTudo(e, 'A', 1, [3, 3, 3, 3, 3, 3, 3, null, null, null]);
    responderTudo(e, 'B', 1, [null, 3, 3, 3, 3, 3, 3, 3, 3, 3]);
    delete e.pessoas.A.grupos[1].rodadas[0].respostas[8];
    for (const id of [8, 9, 10]) A.corrigirResposta(e, 'A', 1, id, 3, AGORA);
    A.corrigirResposta(e, 'B', 1, 1, 3, AGORA);
    expect(visaoDoGrupo(e, 1, AGORA).nivel).toBe('alinhados');
  });
  it('a visão do casal nunca leva nota nem quem mudou', () => {
    const e = casal();
    AMBOS.forEach((q) => responderTudo(e, q, 1, dez(3)));
    const visto = JSON.stringify([visaoDoGrupo(e, 1, AGORA), montarRelatorio(e, AGORA)]);
    expect(visto).not.toMatch(/nota|base|versao|respostas|firmeza|revis/);
  });
  it('mudança de uma pessoa só aparece quando as duas atualizam', () => {
    const e = casal();
    AMBOS.forEach((q) => responderTudo(e, q, 1, dez(3)));
    const antes = visaoDoGrupo(e, 1, AGORA);
    responderTudo(e, 'A', 1, dez(0), AGORA + DIA);
    expect(visaoDoGrupo(e, 1, AGORA + DIA)).toEqual(antes);
    responderTudo(e, 'B', 1, dez(3), AGORA + DIA);
    expect(visaoDoGrupo(e, 1, AGORA + DIA).nivel).toBe('desalinhados');
  });
  it('a confirmar vira nível com aviso depois das duas revisões', () => {
    const e = casal();
    AMBOS.forEach((q) => responderTudo(e, q, 1, dez(2)));
    expect(visaoDoGrupo(e, 1, AGORA).situacao).toBe('a_confirmar');
    A.concluirRevisao(e, 'A', 1, {}, AGORA);
    expect(visaoDoGrupo(e, 1, AGORA).situacao).toBe('a_confirmar');
    A.concluirRevisao(e, 'B', 1, {}, AGORA);
    expect(visaoDoGrupo(e, 1, AGORA)).toMatchObject({ nivel: 'alinhados', podeMudar: true, palpavel: true });
  });
  it('queda de 15 pontos em grupo Alinhado sai de Alinhados', () => {
    const e = casal();
    AMBOS.forEach((q) => responderTudo(e, q, 1, dez(3)));
    responderTudo(e, 'A', 1, [3, 3, 3, 3, 3, 3, 3, 2, 2, 2], AGORA + DIA);
    responderTudo(e, 'B', 1, [3, 3, 3, 3, 3, 2, 2, 2, 2, 2], AGORA + DIA);
    expect(visaoDoGrupo(e, 1, AGORA + DIA).nivel).toBe('afastando');
  });
  it('sem atualizar por mais de 7 dias, vale atualizar', () => {
    const e = casal();
    AMBOS.forEach((q) => responderTudo(e, q, 1, dez(3)));
    expect(visaoDoGrupo(e, 1, AGORA + 7 * DIA).valeAtualizar).toBe(false);
    expect(visaoDoGrupo(e, 1, AGORA + 8 * DIA).valeAtualizar).toBe(true);
  });
  it('convite vale 7 dias, serve uma vez e o novo cancela o anterior', () => {
    const e = A.estadoInicial();
    const c1 = A.criarConvite(e, 'A', AGORA);
    expect(c1).toMatch(/^[A-Z]{6}$/);
    expect(A.conviteValido(e, c1.toLowerCase(), AGORA + 7 * DIA)).toBe(true);
    expect(A.conviteValido(e, c1, AGORA + 7 * DIA + 1)).toBe(false);
    const c2 = A.criarConvite(e, 'A', AGORA);
    expect(A.conviteValido(e, c1, AGORA)).toBe(c1 === c2);
    AMBOS.forEach((q) => A.confirmarVinculo(e, q, AGORA));
    expect(A.conviteValido(e, c2, AGORA)).toBe(false);
  });
});

describe('validade', () => {
  const rodada = (extra: object, cenas: number[] = dez(3)) => {
    const e = casal();
    responderTudo(e, 'A', 1, cenas, AGORA, extra);
    return e.pessoas.A.grupos[1].rodadas[0];
  };
  it('combina os três sinais', () => {
    const contra = GRUPOS[0].perguntas.map((x) => (x.id === GRUPOS[0].par[0] ? 0 : 3));
    expect(confianca(1, rodada({}))).toBe('confiavel');
    expect(confianca(1, rodada({ ms: 1000 }))).toBe('confiavel');
    expect(confianca(1, rodada({ ms: 1000, posicao: 0 }))).toBe('rever');
    expect(confianca(1, rodada({ ms: 1000, posicao: 0 }, contra))).toBe('insuficiente');
  });
});

describe('segurança', () => {
  it('a mensagem é idêntica em qualquer motivo, para as duas pessoas', () => {
    const motivos: ((e: Estado) => void)[] = [
      (e) => A.alternarPausa(e, 'A'),
      (e) => A.salvarChecagem(e, 'B', [false, true, false, false, false], AGORA),
      (e) => A.conferirTexto(e, 'A', 'ontem ele me empurrou'),
      (e) => {
        const c = dez(3);
        c[2] = 0; // pergunta 63
        responderTudo(e, 'A', 7, c);
      },
    ];
    const visoes = motivos.map((m) => {
      const e = casal();
      AMBOS.forEach((q) => responderTudo(e, q, 1, dez(3)));
      m(e);
      expect(montarRelatorio(e, AGORA)).toBeNull();
      return JSON.stringify(visaoDoGrupo(e, 1, AGORA));
    });
    expect(new Set(visoes)).toEqual(new Set([JSON.stringify({ situacao: 'indisponivel', rotulo: NAO_DISPONIVEL })]));
  });
  it('só volta com duas checagens sem risco, 7 dias uma da outra', () => {
    const e = casal();
    A.salvarChecagem(e, 'A', [true, false, false, false, false], AGORA);
    A.salvarChecagem(e, 'A', SEM, AGORA + DIA);
    A.salvarChecagem(e, 'A', SEM, AGORA + 2 * DIA);
    expect(emRisco(e.pessoas.A)).toBe(true);
    A.salvarChecagem(e, 'A', SEM, AGORA + 8 * DIA);
    expect(emRisco(e.pessoas.A)).toBe(false);
  });
  it('responder muitas vezes não acumula histórico nem muda a regra da volta', () => {
    const e = casal();
    for (let i = 1; i <= 40; i++) A.salvarChecagem(e, 'A', SEM, AGORA + (i * DIA) / 4);
    expect(e.pessoas.A.checagens).toHaveLength(1);
    const t = AGORA + 20 * DIA;
    A.salvarChecagem(e, 'A', [true, false, false, false, false], t);
    for (let i = 1; i < 29; i++) A.salvarChecagem(e, 'A', SEM, t + (i * DIA) / 4);
    expect(emRisco(e.pessoas.A)).toBe(true);
    expect(e.pessoas.A.checagens.length).toBeLessThanOrEqual(3);
    A.salvarChecagem(e, 'A', SEM, t + 7.25 * DIA);
    expect(emRisco(e.pessoas.A)).toBe(false);
    expect(e.pessoas.A.checagens).toEqual([{ em: t + 7.25 * DIA, risco: false }]);
  });
  it('o servidor recebe só se há risco, nunca quando a checagem foi feita', () => {
    const e = casal();
    A.salvarChecagem(e, 'A', [true, false, false, false, false], AGORA);
    expect(minhasParaEnviar(e.pessoas.A).checagens).toEqual([{ em: 0, risco: true }]);
  });
  it('não guarda as respostas da checagem, só o estado e a data', () => {
    const e = casal();
    A.salvarChecagem(e, 'A', [false, false, true, false, true], AGORA);
    expect(e.pessoas.A.checagens.at(-1)).toEqual({ em: AGORA, risco: true });
  });
  it('o tema de intimidade só abre com vínculo e aceite dos dois', () => {
    const e = casal();
    A.mudarPermissao(e, 'A', 'intimidade', true, AGORA);
    expect(A.temaLiberado(e, 9)).toBe(false);
    A.mudarPermissao(e, 'B', 'intimidade', true, AGORA);
    expect(A.temaLiberado(e, 9)).toBe(true);
    A.mudarPermissao(e, 'B', 'intimidade', false, AGORA);
    expect(A.temaLiberado(e, 9)).toBe(false);
    expect(A.temaLiberado(e, 1)).toBe(true);
    expect(e.aceites.filter((x) => x.texto === 'intimidade')).toHaveLength(3);
  });
  it('tira contatos e o apelido do par do texto livre', () => {
    expect(A.limparTexto(casal(), 'A', 'O Teo mandou de teo@mail.com e do 51 99999-1234. Teoria à parte.')).toBe('O meu par mandou de [contato] e do [contato]. Teoria à parte.');
  });
  it('sim só no item 5 não suspende o casal', () => {
    const e = casal();
    A.salvarChecagem(e, 'A', [false, false, false, false, true], AGORA);
    expect(emRisco(e.pessoas.A)).toBe(false);
  });
  it('reconhece sinais sem confundir conversa comum', () => {
    for (const t of ['Ele me bateu no sábado', 'levei um tapa', 'tenho medo dele', 'ela me ameaçou', 'me forçou a fazer']) expect(lerSinais(t).violencia).toBe(true);
    for (const t of ['quero morrer', 'penso em me matar']) expect(lerSinais(t).vida).toBe(true);
    for (const t of ['Bateu saudade', 'Tenho medo de perder o emprego', 'Eu canso de lembrar tudo', 'Ele me deu um abraço']) expect(lerSinais(t)).toEqual({ violencia: false, vida: false, ofensa: false });
  });
  it('nada da checagem entra no percurso', () => {
    const e = casal();
    const antes = JSON.stringify(e.percurso);
    A.salvarChecagem(e, 'A', [true, true, true, true, true], AGORA);
    A.conferirTexto(e, 'A', 'me bateu');
    expect(JSON.stringify(e.percurso)).toBe(antes);
  });
});

describe('relatório e cobrança', () => {
  it('mostra mudança, combinados e frases liberadas', () => {
    const e = A.casalDeExemplo(AGORA);
    const r = montarRelatorio(e, AGORA)!;
    expect(r.niveis.find((n) => n.grupo === 2)!.frase).toBe('passou de Desalinhando para Alinhados');
    expect(r.tarefas).toHaveLength(2);
    expect(r.importantes).toHaveLength(1);
  });
  it('a cobrança só começa 7 dias depois do primeiro relatório, e só se estiver ligada', () => {
    const e = casal();
    e.casal.relatorios = [AGORA];
    aplicarConfig({ assinatura: { ligada: false } });
    expect(S.precisaAssinar(e, AGORA + 15 * DIA)).toBe(false);
    aplicarConfig({});
    expect(S.precisaAssinar(e, AGORA + 7 * DIA - 1)).toBe(false);
    expect(S.precisaAssinar(e, AGORA + 7 * DIA)).toBe(true);
    e.pessoas.B.semanaExtra = { dias: 7 };
    expect(S.precisaAssinar(e, AGORA + 14 * DIA - 1)).toBe(false);
    expect(S.precisaAssinar(e, AGORA + 14 * DIA)).toBe(true);
  });
  it('apagar remove tudo da pessoa e preserva o que é do par', () => {
    const e = A.casalDeExemplo(AGORA);
    e.pessoas.B.guardados.push({ id: 'x', texto: 'meu', em: AGORA });
    A.apagarTudo(e, 'A');
    const s = JSON.stringify(e);
    for (const t of ['Lua', 'louça', 'canso', 'perto do mar']) expect(s).not.toContain(t);
    expect(e.pessoas.B.guardados).toHaveLength(1);
    expect(Object.keys(e.pessoas.B.grupos).length).toBeGreaterThan(0);
  });
});

describe('momentos e notificações', () => {
  const rotina = rotinaPadrao();
  const base = { base: 'A-1', rotina, porDia: 3, ocupados: [] as number[], momentos: [], temPergunta: true, perguntasNaSemana: 0 };
  it('nunca passa do número escolhido, fica perto do momento e respeita as 2 horas', () => {
    for (const porDia of [2, 3, 4])
      for (let d = 0; d < 200; d++) {
        const ocupados = d % 3 === 0 ? [14] : [];
        const { avisos } = planejarDia({ ...base, base: `x${d}`, porDia, ocupados, diasDesdeInicio: d % 40 });
        const todas = [...ocupados, ...avisos.map((a) => a.hora)].sort((a, b) => a - b);
        expect(todas).toHaveLength(porDia === 4 && ocupados.length ? 4 : porDia);
        todas.slice(1).forEach((h, i) => expect(h - todas[i]).toBeGreaterThanOrEqual(2));
        for (const a of avisos) expect(Math.abs(a.hora - rotina.find((m) => m.id === a.momento)!.hora)).toBeLessThanOrEqual(0.5);
        if (d % 40 >= 14) expect(avisos.filter((a) => a.porque === 'sorteio').length).toBeGreaterThanOrEqual(avisos.length / 2);
        else expect(avisos.every((a) => a.porque === 'sorteio')).toBe(true);
      }
  });
  it('em duas semanas com 3 por dia, cada momento recebe de 10 a 11 perguntas', () => {
    const n: Record<string, number> = {};
    for (let d = 0; d < 14; d++) for (const a of planejarDia({ ...base, diasDesdeInicio: d }).avisos) n[a.momento] = (n[a.momento] ?? 0) + 1;
    expect(Object.values(n)).toHaveLength(4);
    for (const x of Object.values(n)) expect(x >= 10 && x <= 11).toBe(true);
  });
  it('com 3 sem resposta só pergunta, com 7 pausa, e a resposta no app recomeça a conta', () => {
    const sem = (n: number) => Array.from({ length: n }, (_, i) => ({ em: AGORA - i * DIA, valor: 'sem_resposta' as const, origem: 'notificacao' as const }));
    expect(planejarDia({ ...base, diasDesdeInicio: 3, momentos: sem(3) }).avisos).toHaveLength(3);
    expect(planejarDia({ ...base, diasDesdeInicio: 3, momentos: sem(7) })).toEqual({ avisos: [], pausado: true });
    expect(planejarDia({ ...base, diasDesdeInicio: 3, momentos: sem(7), desde: AGORA + 1 }).avisos).toHaveLength(3);
    const x = A.novaPessoa();
    x.avisos.ligados = x.permissoes.momentos = true;
    x.momentos = sem(3);
    expect(conversaSobreAvisos(x, AGORA)).toBe('menos');
    x.momentos = sem(7);
    expect(conversaSobreAvisos(x, AGORA)).toBe('continuar');
    x.avisos.conferido = AGORA + 1;
    expect(conversaSobreAvisos(x, AGORA)).toBeNull();
  });
  it('a frase da notificação é da lista ou da pessoa, e nunca entrega o assunto', () => {
    const x = A.novaPessoa();
    const com = (t: string) => ((x.avisos.pergunta = t), perguntaDoAviso(x));
    expect(perguntaDoAviso(x)).toBe('Como está o tempo aí?');
    for (const t of ['Sol ou nuvem?', 'Já bebeu água?', 'Reclamar ou não?', 'Hora de regar a planta']) expect(com(t)).toBe(t);
    for (const t of ['Está se sentindo amado?', 'E o AMOR?', 'Como vai o relacionamento?', 'Ele te ama?', 'x'.repeat(41), '  ', 'Tomou o remédio?', 'Hoje tem sexo?', 'Ele te agrediu?']) expect(com(t)).toBe('Como está o tempo aí?');
    x.avisos.pergunta = 'E a Lú, tudo bem?';
    expect(perguntaDoAviso(x, 'Lu')).toBe('Como está o tempo aí?');
    expect(perguntaDoAviso(x, 'Teo')).toBe('E a Lú, tudo bem?');
    for (const t of ['Carregou a bateria?', 'Amarelo ou azul?', 'Já separou o lixo?']) expect(com(t)).toBe(t);
  });
  it('recusar as notificações no celular não perde a rotina escolhida', () => {
    const e = casal();
    A.guardarRotina(e, 'A', 4, rotinaPadrao().slice(1), false, AGORA);
    expect(e.pessoas.A.avisos).toMatchObject({ porDia: 4, ligados: false });
    expect(e.pessoas.A.avisos.rotina).toHaveLength(4);
    expect(e.pessoas.A.agenda).toEqual([]);
  });
  it('os horários seguem a quantidade: 3 vezes por dia, 3 horários', () => {
    const e = A.casalDeExemplo(AGORA);
    const ids = () => e.pessoas.A.avisos.rotina.map((m) => m.id);
    expect(A.estadoInicial().pessoas.A.avisos.rotina).toHaveLength(config.avisos.porDia);
    const minha = rotinaPadrao().map((m) => (m.id === 'acordar' ? { ...m, nome: 'No café', hora: 6 } : m));
    for (const [n, quais] of [[2, 'acordar reencontro'], [3, 'acordar reencontro dormir'], [4, 'acordar longe reencontro dormir']] as const) {
      A.guardarRotina(e, 'A', n, minha, false, AGORA);
      expect(ids().join(' ')).toBe(quais);
      expect(e.pessoas.A.avisos.rotina[0]).toMatchObject({ nome: 'No café', hora: 6 });
    }
    // Quem já tinha 4 horários com 3 por dia fica com 3 ao abrir o app.
    e.pessoas.A.avisos.porDia = 3;
    A.completar(e);
    expect(ids()).toHaveLength(3);
    // As respostas do momento que saiu continuam na análise.
    const marca = { em: AGORA, valor: 'sol' as const, origem: 'notificacao' as const, momento: 'longe' };
    expect(rotinaComRespostas([marca], e.pessoas.A.avisos.rotina).map((m) => m.id)).toContain('longe');
    expect(rotinaComRespostas([], e.pessoas.A.avisos.rotina)).toHaveLength(3);
  });
  it('o relógio adia uma vez por 30 minutos, e a volta não conta no limite', () => {
    const e = casal();
    const x = e.pessoas.A;
    x.logada = x.permissoes.momentos = true;
    Object.assign(x.avisos, { ligados: true, desde: AGORA });
    A.atualizarAgenda(e, 'A', AGORA);
    const [primeira, ...resto] = x.agenda.filter((a) => inicioDoDia(a.em) === inicioDoDia(AGORA));
    const toque = primeira.em + 60_000;
    A.responderAviso(e, 'A', primeira.em, 'adiar', toque);
    A.atualizarAgenda(e, 'A', toque);
    const volta = x.agenda.find((a) => a.adiadaDe)!;
    expect(volta).toMatchObject({ em: toque + 30 * 60_000, adiadaDe: primeira.em, momento: primeira.momento });
    expect(x.agenda.filter((a) => !a.adiadaDe && inicioDoDia(a.em) === inicioDoDia(AGORA)).length).toBeLessThanOrEqual(Math.max(resto.length, 2));
    A.responderAviso(e, 'A', volta.em, 'adiar', volta.em + 1);
    expect(x.agenda.some((a) => a.adiadaDe)).toBe(false);
    x.agenda.push(volta);
    A.responderAviso(e, 'A', volta.em, 'pulou', volta.em + 1);
    expect(x.momentos).toHaveLength(1);
    expect(x.momentos[0]).toMatchObject({ valor: 'pulou', adiada: true, enviadoEm: primeira.em });
  });
  it('o que foi adiado com o app fechado entra ao abrir, com a hora do toque', () => {
    const e = casal();
    const x = e.pessoas.A;
    x.logada = x.permissoes.momentos = true;
    Object.assign(x.avisos, { ligados: true, desde: AGORA });
    A.atualizarAgenda(e, 'A', AGORA);
    const primeira = x.agenda.filter((a) => a.tipo === 'momento')[0].em;
    const toque = primeira + 60_000;
    const volta = toque + config.avisos.adiarMinutos * 60_000;
    A.responderAviso(e, 'A', primeira, 'adiar', toque);
    A.atualizarAgenda(e, 'A', toque + 10 * 60_000);
    expect(x.agenda.find((a) => a.adiadaDe)).toMatchObject({ em: volta, adiadaDe: primeira });
    // A mesma resposta chega de novo pela biblioteca, com a hora em que o app abriu: não vale outra vez.
    A.responderAviso(e, 'A', primeira, 'adiar', toque + 20 * 60_000);
    expect(x.agenda.filter((a) => a.adiadaDe)).toHaveLength(1);
    A.responderAviso(e, 'A', volta, 'sol', volta + 1);
    expect(x.momentos.at(-1)).toMatchObject({ valor: 'sol', adiada: true, enviadoEm: primeira });
  });
  it('sem a permissão própria, não pergunta nem guarda sol e nuvem', () => {
    const e = casal();
    Object.assign(e.pessoas.A, { logada: true });
    Object.assign(e.pessoas.A.avisos, { ligados: true, desde: AGORA });
    A.atualizarAgenda(e, 'A', AGORA);
    A.marcarMomento(e, 'A', 'nuvem', 'app', AGORA);
    expect([e.pessoas.A.agenda, e.pessoas.A.momentos]).toEqual([[], []]);
  });
  it('a agenda marca 7 dias, guarda resposta e fecha o que ficou sem resposta', () => {
    const e = casal();
    Object.assign(e.pessoas.A, { logada: true });
    e.pessoas.A.permissoes.momentos = true;
    Object.assign(e.pessoas.A.avisos, { ligados: true, desde: AGORA });
    A.atualizarAgenda(e, 'A', AGORA);
    const agenda = [...e.pessoas.A.agenda];
    expect(agenda).toHaveLength(7); // sem nenhuma resposta, a agenda pausa sozinha
    A.responderAviso(e, 'A', agenda[2].em, 'sol', agenda[2].em + 60_000);
    A.atualizarAgenda(e, 'A', agenda[3].em + 1);
    expect(e.pessoas.A.momentos.filter((m) => m.valor === 'sem_resposta').length).toBe(3);
    expect(e.pessoas.A.momentos.find((m) => m.valor === 'sol')).toMatchObject({ enviadoEm: agenda[2].em, origem: 'notificacao', momento: agenda[2].momento });
    expect(e.pessoas.B.agenda).toEqual([]);
  });
  it('só fala em padrão com 3 respostas em 2 semanas', () => {
    const e = A.casalDeExemplo(AGORA);
    expect(padroes(e.pessoas.A.momentos, rotina)).toContainEqual({ momento: rotina[2], valor: 'nuvem', vezes: 4, de: 5 });
    expect(padroes(e.pessoas.A.momentos.slice(-6).filter((m) => m.valor === 'nuvem'), rotina)).toEqual([]);
    expect(mapaDaSemana(e.pessoas.A.momentos, rotina, AGORA)).toHaveLength(4);
  });
});

describe('descobertas e celebrações', () => {
  it('tem 5 textos em 13 momentos e só repete depois de usar os outros', () => {
    expect(Object.values(DESCOBERTAS).map((l) => l.length)).toEqual(Array(13).fill(5));
    const p = A.novaPessoa();
    const saiu = Array.from({ length: 6 }, () => {
      const x = sortear(p, 'espera')!;
      marcarVisto(p, 'espera', x.i);
      return x.i;
    });
    expect(new Set(saiu.slice(0, 5)).size).toBe(5);
    expect(saiu[5]).not.toBe(saiu[4]);
  });
  it('sem o dado, usa outro texto e nunca mostra chaves', () => {
    for (let a = 0; a < 1; a += 0.05) {
      expect(sortear(A.novaPessoa(), 'relatorio', {}, a)!.i).toBeGreaterThanOrEqual(3);
      expect(sortear(A.novaPessoa(), 'balanco', { temas: '2 temas', total: '7' }, a)!.texto).not.toMatch(/[{}]/);
    }
  });
  it('risco ou relato de sofrimento desliga tudo e não deixa marca guardada', () => {
    const e = casal();
    AMBOS.forEach(esquecerRelato);
    expect(semFesta(e, 'A', Date.now())).toBe(false);
    A.conferirTexto(e, 'A', 'quero morrer');
    expect(semFesta(e, 'A', Date.now())).toBe(true);
    expect(semFesta(e, 'B', Date.now())).toBe(false);
    expect(e.pessoas.A.checagemPendente).toBe(false);
    A.salvarChecagem(e, 'B', [true, false, false, false, false], Date.now());
    expect(semFesta(e, 'B', Date.now())).toBe(true);
    e.pessoas.A.guardados.push({ id: 'x', texto: 'pensei em morrer', em: 0 }, { id: 'y', texto: 'rimos muito', em: 0 });
    expect(lembrancas(e.pessoas.A, 9 * DIA).map((g) => g.id)).toEqual(['y']);
  });
  it('Feito não muda o relatório nem o agradecimento', () => {
    const e = A.casalDeExemplo(AGORA);
    const antes = JSON.stringify(montarRelatorio(e, AGORA));
    const x = e.casal.pedidos[0];
    A.marcarTarefa(e, 'B', x.id, AGORA);
    expect(x.feitaEm).toBe(AGORA);
    A.marcarTarefa(e, 'A', x.id, AGORA);
    expect(x.feitaEm).toBe(AGORA);
    expect(JSON.stringify(montarRelatorio(e, AGORA))).toBe(antes);
    agradecer(e, 'B', x.id, 'Obrigada por isso.', AGORA);
    expect(x.obrigado).toBeUndefined();
    agradecer(e, 'A', x.id, 'Obrigada por isso.', AGORA);
    expect(x.obrigado?.texto).toBe('Obrigada por isso.');
  });
});

describe('ritmo das respostas', () => {
  it('ao terminar, some o tempo e a posição, e a confiança continua a mesma', () => {
    const e = casal();
    responderTudo(e, 'A', 1, dez(3), AGORA, { ms: 1000, posicao: 0 });
    const r = e.pessoas.A.grupos[1].rodadas[0];
    expect(JSON.stringify(r)).not.toMatch(/"ms"|posicao/);
    expect(r.ritmo).toBe(2);
    expect(confianca(1, r)).toBe('rever');
  });
});

describe('publicidade', () => {
  it('começa desligada, exige dados completos e some para quem assina', () => {
    expect(anuncioAtual(false)).toBeNull();
    aplicarConfig({ anuncio: { ligado: true, empresa: 'Loja', texto: 'Oi', link: 'http://x' } });
    expect(anuncioAtual(false)).toBeNull();
    aplicarConfig({ anuncio: { ligado: true, empresa: 'Loja', texto: 'Oi', link: 'https://x' } });
    expect(anuncioAtual(false)?.empresa).toBe('Loja');
    expect(anuncioAtual(true)).toBeNull();
    aplicarConfig({});
  });
});

describe('espera pelo resultado', () => {
  it('quem respondeu vê que a sua parte está pronta, e o par não descobre que o outro terminou', () => {
    const e = casal();
    const ve = (q: Quem) => rotuloPara(e, q, 3, visaoDoGrupo(e, 3, AGORA));
    const antes = ve('B');
    responderTudo(e, 'A', 3, dez(3));
    expect(ve('A')).toBe(SUA_PARTE);
    expect(ve('B')).toBe(antes);
    // Quem ainda deve as próprias perguntas de segurança não lê que terminou.
    const devendo = structuredClone(e);
    devendo.pessoas.A.checagens = [];
    expect(rotuloPara(devendo, 'A', 3, visaoDoGrupo(devendo, 3, AGORA))).toBe('Falta confirmar');
    A.alternarPausa(e, 'B');
    expect(ve('A')).toBe(NAO_DISPONIVEL);
  });
});

describe('contestação', () => {
  const pedido = (id: string, texto: string) => ({ id, grupo: 2, texto, em: AGORA, ate: AGORA + 5 * DIA });
  it('a visão e o pedido ficam só com a pessoa e não mudam o nível nem o relatório', () => {
    const e = A.casalDeExemplo(AGORA);
    const antes = JSON.stringify([e.casal, montarRelatorio(e, AGORA)]);
    A.guardarVisao(e, 'A', 2, 'Teo trabalha à noite este mês', AGORA);
    A.guardarConferencia(e, 'A', pedido('um', 'Isso não é o costume'), AGORA);
    A.guardarConferencia(e, 'A', pedido('dois', 'Outro'), AGORA);
    expect(e.pessoas.A.visoes?.[2].texto).toBe('meu par trabalha à noite este mês');
    expect(JSON.stringify([e.casal, montarRelatorio(e, AGORA)])).toBe(antes);
    expect(JSON.stringify(e.pessoas.B)).not.toContain('costume');
    // Um aceite por envio.
    expect(e.aceites.filter((a) => a.texto === 'contestacao' && a.aceito)).toHaveLength(2);
    // Com resposta, o texto some 30 dias depois dela. Sem resposta, o pedido continua aberto até a pessoa apagar.
    e.pessoas.A.conferencias![0].resposta = { texto: 'Conferi', em: AGORA + DIA };
    A.limparVencidos(e, AGORA + 200 * DIA);
    expect(e.pessoas.A.conferencias!.map((x) => x.id)).toEqual(['dois']);
    A.apagarConferencia(e, 'A', 'dois');
    expect(e.pessoas.A.conferencias).toEqual([]);
    expect(e.pessoas.A.visoes?.[2]).toBeDefined();
  });
  it('o texto que segue não leva apelido nem contato', () => {
    const e = A.casalDeExemplo(AGORA);
    expect(A.limparParaEnviar(e, 'A', `Eu, ${e.pessoas.A.apelido}, e Teo: fale em 11 91234-5678 ou a@b.com`)).toBe('Eu, [meu apelido], e meu par: fale em [contato] ou [contato]');
    const limpo = A.limparParaEnviar(e, 'A', `${e.pessoas.A.apelido} e Teo`);
    expect(A.limparParaEnviar(e, 'A', limpo)).toBe(limpo);
  });
  describe('a conta refeita', () => {
    const doExemplo = () => A.casalDeExemplo(AGORA);
    const comNivel = (e: Estado) => Object.keys(e.casal.niveis).map(Number).filter((g) => e.casal.niveis[g].nivel);
    it('dá o mesmo e não mexe em nada', () => {
      const e = doExemplo();
      const antes = JSON.stringify(e);
      for (const g of comNivel(e)) expect(refazerConta(e, g)).toEqual({ r: 'igual' });
      expect(refazerConta(e, null)).toEqual({ r: 'igual' });
      expect(refazerConta(e, 15).r).toBe(e.casal.niveis[15] ? 'igual' : 'sem_resultado');
      expect(JSON.stringify(e)).toBe(antes);
    });
    it('corrige um nível errado para os dois, também no gráfico', () => {
      const e = doExemplo();
      const g = comNivel(e)[0];
      const certo = e.casal.niveis[g].nivel;
      const errado = certo === 'alinhados' ? 'desalinhados' : 'alinhados';
      e.casal.niveis[g].nivel = errado;
      e.casal.historico.findLast((h) => h.grupo === g)!.nivel = errado;
      expect(refazerConta(e, null)).toEqual({ r: 'mudou', temas: [g] });
      expect(e.casal.niveis[g].nivel).toBe(certo);
      expect(e.casal.historico.findLast((h) => h.grupo === g)!.nivel).toBe(certo);
      expect(refazerConta(e, g)).toEqual({ r: 'igual' });
    });
    it('não deixa perceber que o par mudou uma resposta', () => {
      const e = doExemplo();
      const g = comNivel(e)[0];
      const id = grupo(g).perguntas.find((x) => !x.seguranca)!.id;
      for (const cena of [0, 3, null] as const) {
        A.corrigirResposta(e, 'B', g, id, cena, AGORA);
        expect(refazerConta(e, g)).toEqual({ r: 'igual' });
      }
      // Mesmo depois disso, um erro ainda é achado pelos números do dia do resultado.
      const certo = e.casal.niveis[g].nivel;
      e.casal.niveis[g].conta!.bruto = certo === 'alinhados' ? 'desalinhados' : 'alinhados';
      expect(refazerConta(e, g).r).toBe('igual');
      e.casal.niveis[g].nivel = e.casal.niveis[g].conta!.bruto;
      expect(refazerConta(e, g).r).toBe('mudou');
      expect(e.casal.niveis[g].nivel).toBe(certo);
    });
    it('com o resultado fora do ar, não diz mais nada', () => {
      const e = doExemplo();
      e.casal.pausas = ['B'];
      expect(refazerConta(e, comNivel(e)[0])).toEqual({ r: 'fora' });
    });
  });
  it('uma resposta deixada em branco sai da conta, e o nível espera os dois', () => {
    const e = A.casalDeExemplo(AGORA);
    const nivel = JSON.stringify(e.casal.niveis[1]);
    A.corrigirResposta(e, 'A', 1, 3, null, AGORA);
    expect(e.pessoas.A.grupos[1].rodadas.at(-1)!.respostas[3].cena).toBeNull();
    expect(JSON.stringify(e.casal.niveis[1])).toBe(nivel);
  });
});

describe('plano do período grátis', () => {
  const pronto = () => {
    const e = casal();
    AMBOS.forEach((q) => responderTudo(e, q, 1, dez(3)));
    guardarRelatorio(e, AGORA);
    Object.assign(e.pessoas.A, { logada: true });
    e.pessoas.A.permissoes.momentos = true;
    Object.assign(e.pessoas.A.avisos, { ligados: true, desde: AGORA });
    return e;
  };
  it('começa quando os dois terminam o primeiro tema, sem depender do retrato', () => {
    const e = casal();
    responderTudo(e, 'A', 1, dez(3));
    expect(planoGratis(e, 'A', AGORA)).toBeNull();
    expect(nosDiasGratis(e, AGORA + 90 * DIA)).toBe(true);
    responderTudo(e, 'B', 1, dez(3));
    expect(e.casal.relatorios).toEqual([]);
    expect(inicioDoGratis(e)).toBe(AGORA);
    expect(planoGratis(e, 'A', AGORA)).toMatchObject({ dia: 1, total: 7 });
    expect(nosDiasGratis(e, AGORA + 7 * DIA)).toBe(false);
    // Outro tema, ou apagar o que foi respondido, não muda a data.
    AMBOS.forEach((q) => responderTudo(e, q, 2, dez(3)));
    expect(inicioDoGratis(e)).toBe(AGORA);
  });
  it('valem uma vez por casal: desfazer e conectar de novo não recomeça', () => {
    const e = casal();
    AMBOS.forEach((q) => { e.pessoas[q].semanaExtra = { dias: 7 }; responderTudo(e, q, 1, dez(3)); });
    A.desfazerVinculo(e);
    expect(inicioDoGratis(e)).toBeNull();
    expect(A.ofereceSemana(e, 'A')).toBe(false);
    const volta = AGORA + 30 * DIA;
    S.assinar(e, 'B', 'juntos', 'mes', volta);
    expect(A.conectar(e, 'B', A.criarConvite(e, 'A', volta), volta)).toBe(true);
    AMBOS.forEach((q) => A.confirmarVinculo(e, q, volta));
    expect(inicioDoGratis(e)).toBe(AGORA);
    expect(nosDiasGratis(e, volta)).toBe(false);
    // O que foi pago à espera dos dias grátis começa agora, e não numa data que já passou.
    expect(S.planoDoCasal(e, volta)).toMatchObject({ plano: 'juntos', em: volta });
  });
  it('quem desfaz antes do primeiro tema dos dois não gastou nada, e quem apaga tudo recomeça', () => {
    const e = casal();
    A.desfazerVinculo(e);
    expect(e.casal.comecouAntes).toBeUndefined();
    const f = casal();
    AMBOS.forEach((q) => responderTudo(f, q, 1, dez(3)));
    S.assinar(f, 'A', 'juntos', 'mes', AGORA + 30 * DIA);
    A.apagarTudo(f, 'A');
    expect(f.casal).toMatchObject({ desfeito: true, cancelou: true });
    expect(f.casal.comecouAntes).toBeUndefined();
    expect([f.pessoas.A.gratisAntes, f.pessoas.B.gratisAntes]).toEqual([undefined, true]);
  });
  it('não começa enquanto falta a checagem de um dos dois, para a data não contar isso ao par', () => {
    const e = casal();
    e.pessoas.B.checagens = [];
    AMBOS.forEach((q) => responderTudo(e, q, 1, dez(3)));
    expect(e.casal.comecou).toBeUndefined();
    A.salvarChecagem(e, 'B', [], AGORA + DIA);
    expect(e.casal.comecou).toBe(AGORA + DIA);
  });
  it('conta do primeiro tema dos dois e espera quem se atrasa', () => {
    const e = pronto();
    expect(planoGratis(e, 'A', AGORA)).toMatchObject({ dia: 1, total: 7, atual: undefined });
    expect(planoGratis(e, 'A', AGORA)!.etapas.map((x) => x.id)).toEqual(['tema2', 'bom', 'balanco']);
    expect(planoGratis(e, 'A', AGORA + 7 * DIA)).toBeNull();
    e.pessoas.A.semanaExtra = { dias: 7 };
    expect(planoGratis(e, 'A', AGORA)!.etapas.map((x) => x.id)).toEqual(['tema2', 'bom', 'relatorio', 'tema3', 'balanco']);
    expect(planoGratis(e, 'A', AGORA + 2 * DIA)?.atual).toBe('tema2');
    expect(planoGratis(e, 'A', AGORA + 9 * DIA)?.atual).toBe('tema2');
    responderTudo(e, 'A', 2, dez(3));
    expect(planoGratis(e, 'A', AGORA + 9 * DIA)?.atual).not.toBe('tema2');
    expect(planoGratis(e, 'A', AGORA + 14 * DIA)).toBeNull();
    A.alternarPausa(e, 'B');
    expect(planoGratis(e, 'A', AGORA)).toBeNull();
  });
  it('no máximo 2 avisos do plano sem resposta e o teto escolhido no dia', () => {
    const e = pronto();
    A.atualizarAgenda(e, 'A', AGORA, 14);
    expect(e.pessoas.A.agenda.filter((a) => a.tipo === 'plano')).toHaveLength(2);
    const porDia: Record<string, number> = {};
    for (const a of e.pessoas.A.agenda) porDia[new Date(a.em).toDateString()] = (porDia[new Date(a.em).toDateString()] ?? 0) + 1;
    expect(Math.max(...Object.values(porDia))).toBeLessThanOrEqual(e.pessoas.A.avisos.porDia);
    A.atualizarAgenda(e, 'A', AGORA + 12 * DIA, 7);
    expect(e.pessoas.A.agenda.filter((a) => a.tipo === 'plano')).toHaveLength(0);
  });
});

describe('todo toque na tela', () => {
  const t = (tela: string, extra = {}) => ({ tela, tipo: 'botao' as const, segundos: 3.4, ...extra });
  it('guarda só tela, tipo, ordem, segundos, semana e versão', () => {
    const e = casal();
    expect(registrarToque(e, 'A', t('Perguntas'), AGORA)).toBe(true);
    expect(registrarToque(e, 'A', t('Inicio'), AGORA)).toBe(true);
    expect(Object.keys(e.percurso.A.toques[1]).sort()).toEqual(['ordem', 'segundos', 'semana', 'tela', 'tipo', 'versao']);
    expect(e.percurso.A.toques.map((x) => x.ordem)).toEqual([1, 2]);
  });
  it('não guarda segurança, perguntas sigilosas nem resultado fora do ar', () => {
    const e = casal();
    for (const x of [t('Checagem'), t('Contatos'), t('Perguntas', { sigilosa: true })]) expect(registrarToque(e, 'A', x, AGORA)).toBe(false);
    registrarToque(e, 'A', t('Perguntas'), AGORA - 7 * DIA);
    registrarToque(e, 'A', t('Perguntas'), AGORA);
    A.alternarPausa(e, 'B');
    expect(semanaParaApagar(e, 'A', AGORA)).toBe(true);
    // A semana some inteira, em qualquer tela: uma falta só nas telas do casal contaria o que aconteceu.
    expect(registrarToque(e, 'A', t('Perguntas'), AGORA)).toBe(false);
    expect(e.percurso.A.toques).toHaveLength(1);
    A.registrarUso(e, 'A', 'cinco', 'perguntas_revistas', AGORA);
    expect(semanaParaApagar(e, 'A', AGORA)).toBe(false);
  });
  it('pular o tema da intimidade e refazer o tema 1 não deixam rastro próprio', () => {
    const e = casal();
    e.percurso.A.eventos = [];
    e.pessoas.A.grupos = {};
    A.concluirRodada(e, 'A', 9, AGORA, true);
    expect(e.percurso.A.eventos).toEqual([]);
    A.preencherExemplo(e, 'A', 1, 'alinhados', AGORA);
    A.preencherExemplo(e, 'A', 1, 'alinhados', AGORA + DIA);
    expect(e.percurso.A.eventos.map((x) => `${x.etapa} ${x.evento}`)).toEqual(['grupo_1 inicio', 'grupo_1 fim', 'grupos inicio', 'grupos fim']);
  });
  it('exige a permissão de quem toca e, nas telas do casal, a dos dois', () => {
    const e = casal();
    A.mudarPermissao(e, 'B', 'percurso', false, AGORA);
    expect(registrarToque(e, 'B', t('Perguntas'), AGORA)).toBe(false);
    expect(registrarToque(e, 'A', t('Grupo'), AGORA)).toBe(false);
    expect(registrarToque(e, 'A', t('Perguntas'), AGORA)).toBe(true);
  });
  it('quando um retira a permissão, as telas do casal somem do registro dos dois', () => {
    const e = casal();
    for (const x of ['Perguntas', 'Relatorio', 'Voce']) registrarToque(e, 'A', t(x), AGORA);
    abrirTela(e, 'A', 'Historia', AGORA);
    A.mudarPermissao(e, 'B', 'percurso', false, AGORA);
    expect(e.percurso.A.toques.map((x) => [x.tela, x.ordem])).toEqual([['Perguntas', 1], ['Voce', 2]]);
    // Toques sem última tela contariam que algo foi apagado.
    expect(e.percurso.A.ultima?.tela).toBe('Voce');
  });
  it('guarda só a última tela aberta, e as telas sem registro não trocam o valor', () => {
    const e = casal();
    abrirTela(e, 'A', 'Inicio', AGORA);
    abrirTela(e, 'A', 'Relatorio', AGORA);
    expect(e.percurso.A.ultima).toEqual({ tela: 'Relatorio', semana: inicioDaSemana(AGORA), versao: '0.1.0' });
    for (const x of ['Checagem', 'Contatos', 'Entrada']) expect(abrirTela(e, 'A', x, AGORA)).toBe(false);
    expect(e.percurso.A.ultima!.tela).toBe('Relatorio');
    A.alternarPausa(e, 'B');
    expect(semanaParaApagar(e, 'A', AGORA)).toBe(true);
    abrirTela(e, 'A', 'Voce', AGORA);
    expect(e.percurso.A.ultima).toBeUndefined();
    A.alternarPausa(e, 'B');
    abrirTela(e, 'A', 'Voce', AGORA);
    A.limparVencidos(e, AGORA + 30 * DIA);
    expect(e.percurso.A.ultima).toBeUndefined();
  });
  it('semana apagada com outra antes: a última tela volta ao último toque que sobrou', () => {
    const e = casal();
    registrarToque(e, 'A', t('Perguntas'), AGORA - 7 * DIA);
    abrirTela(e, 'A', 'Voce', AGORA);
    A.alternarPausa(e, 'B');
    apagarSuspensos(e, AGORA);
    expect(e.percurso.A.ultima).toEqual({ tela: 'Perguntas', semana: inicioDaSemana(AGORA - 7 * DIA), versao: '0.1.0' });
  });
  it('sem par, risco nas cinco perguntas ou em um tema apaga a semana e para o registro', () => {
    for (const como of ['cinco', 'tema'] as const) {
      const e = A.estadoInicial();
      A.entrar(e, 'A', { estatisticas: false, percurso: true }, AGORA);
      registrarToque(e, 'A', t('Perguntas'), AGORA);
      abrirTela(e, 'A', 'Perguntas', AGORA);
      if (como === 'cinco') A.salvarChecagem(e, 'A', [true, false, false, false, false], AGORA);
      else e.pessoas.A.checagemPendente = true;
      apagarSuspensos(e, AGORA);
      expect(temPercurso(e.percurso.A)).toBe(false);
      expect(registrarToque(e, 'A', t('Voce'), AGORA)).toBe(false);
      expect(abrirTela(e, 'A', 'Inicio', AGORA)).toBe(false);
      expect(temPercurso(e.percurso.A)).toBe(false);
    }
  });
  it('a semana dos dois some na hora em que o resultado sai do ar', () => {
    const e = casal();
    for (const q of ['A', 'B'] as const) registrarToque(e, q, t('Voce'), AGORA);
    A.salvarChecagem(e, 'A', [true, false, false, false, false], AGORA);
    apagarSuspensos(e, AGORA);
    expect([e.percurso.A, e.percurso.B].some(temPercurso)).toBe(false);
  });
  it('sem par e com servidor, pede uma vez só que a semana já enviada seja apagada', () => {
    const e = A.estadoInicial();
    A.entrar(e, 'A', { estatisticas: false, percurso: true }, AGORA);
    config.servidor = 'https://exemplo';
    try {
      tirarPercurso(e.percurso.A);
      e.pessoas.A.checagemPendente = true;
      apagarSuspensos(e, AGORA);
      expect(tirarPercurso(e.percurso.A)).toEqual({ toques: [], eventos: [], telas: [], apagar: inicioDaSemana(AGORA) });
      apagarSuspensos(e, AGORA);
      expect(temPercurso(e.percurso.A)).toBe(false);
    } finally {
      config.servidor = '';
    }
  });
  it('com servidor, o aparelho não depende do aceite do par, e o que sai não fica nele', () => {
    const e = casal();
    A.mudarPermissao(e, 'B', 'percurso', false, AGORA);
    config.servidor = 'https://exemplo';
    try {
      expect(registrarToque(e, 'A', t('Grupo'), AGORA)).toBe(true);
      abrirTela(e, 'A', 'Voce', AGORA);
      abrirTela(e, 'A', 'Inicio', AGORA);
    } finally {
      config.servidor = '';
    }
    const envio = tirarPercurso(e.percurso.A);
    expect(envio.telas.map((x) => x.tela)).toEqual(['Voce', 'Inicio']);
    expect(temPercurso(e.percurso.A)).toBe(false);
  });
  it('some em até 30 dias, ou na hora se a permissão sair', () => {
    const e = casal();
    registrarToque(e, 'A', t('Perguntas'), AGORA);
    A.limparVencidos(e, AGORA + 30 * DIA);
    expect(e.percurso.A.toques).toEqual([]);
    registrarToque(e, 'A', t('Perguntas'), AGORA);
    A.mudarPermissao(e, 'A', 'percurso', false, AGORA);
    expect(e.percurso.A).toMatchObject({ toques: [], eventos: [] });
  });
});

it('recalcular sem vínculo não publica nada', () => {
  const e = A.estadoInicial();
  recalcular(e, 1, AGORA);
  expect(e.casal.niveis).toEqual({});
});

describe('lembretes', () => {
  const H = 3_600_000;
  const comOpcao = () => {
    const e = casal();
    AMBOS.forEach((q) => A.aceitarMarcarParaOutro(e, q, true, AGORA));
    return e;
  };

  it('o semanal passa para a próxima semana, sem contar falhas', () => {
    const e = casal();
    A.criarLembrete(e, 'A', 'x', AGORA + H, 'ouvir', true);
    const l = e.pessoas.A.lembretes[0];
    A.concluirLembrete(e, 'A', l.id, AGORA);
    expect(l.quando).toBe(A.semanasAdiante(AGORA + H, AGORA, 1));
    expect(l.feito).toBeUndefined();
    A.atualizarAgenda(e, 'A', AGORA + 30 * DIA);
    expect(l.quando).toBeGreaterThan(AGORA + 30 * DIA);
    expect(l.quando).toBeLessThanOrEqual(AGORA + 37 * DIA);
    A.criarLembrete(e, 'A', 'y', AGORA + H);
    A.concluirLembrete(e, 'A', e.pessoas.A.lembretes[1].id, AGORA);
    expect(e.pessoas.A.lembretes[1].feito).toBe(true);
  });

  it('pedido do par só vai ao calendário com autorização, e nenhum vai em suspensão', () => {
    const e = comOpcao();
    for (const autoriza of [false, true]) {
      A.pedir(e, 'A', 'x', 'lembrete', AGORA, AGORA + DIA, autoriza);
      A.responderPedido(e, 'B', e.casal.pedidos.at(-1)!.id, 'aceito', AGORA);
      expect(A.podeIrAoCalendario(e, e.pessoas.B.lembretes.at(-1)!)).toBe(autoriza);
    }
    A.criarLembrete(e, 'B', 'meu', AGORA + DIA);
    expect(A.podeIrAoCalendario(e, e.pessoas.B.lembretes.at(-1)!)).toBe(true);
    A.alternarPausa(e, 'A');
    for (const l of e.pessoas.B.lembretes) expect(A.podeIrAoCalendario(e, l)).toBe(false);
  });

  it('marcar para o outro exige os dois aceites, e desligar limpa os dois lados', () => {
    const e = casal();
    const pedir = () => A.pedir(e, 'A', 'x', 'lembrete', AGORA, AGORA + DIA);
    A.aceitarMarcarParaOutro(e, 'A', true, AGORA);
    pedir();
    expect(e.casal.pedidos).toHaveLength(0);
    A.aceitarMarcarParaOutro(e, 'B', true, AGORA);
    pedir();
    A.responderPedido(e, 'B', e.casal.pedidos[0].id, 'aceito', AGORA);
    pedir();
    A.criarLembrete(e, 'B', 'meu', AGORA + DIA);
    A.aceitarMarcarParaOutro(e, 'B', false, AGORA);
    expect(e.casal.pedidos).toHaveLength(0);
    expect(e.pessoas.B.lembretes.map((l) => l.texto)).toEqual(['meu']);
    A.aceitarMarcarParaOutro(e, 'B', true, AGORA);
    A.alternarPausa(e, 'A');
    pedir();
    expect(e.casal.pedidos).toHaveLength(0);
  });

  it('só quem pediu cancela, e o lembrete sai do app do par', () => {
    const e = comOpcao();
    A.pedir(e, 'A', 'x', 'lembrete', AGORA, AGORA + DIA);
    const { id } = e.casal.pedidos[0];
    A.responderPedido(e, 'B', id, 'aceito', AGORA);
    A.cancelarPedido(e, 'B', id);
    expect(e.pessoas.B.lembretes).toHaveLength(1);
    A.cancelarPedido(e, 'A', id);
    expect(e.pessoas.B.lembretes).toHaveLength(0);
    expect(e.casal.pedidos).toHaveLength(0);
  });

  it('depois do prazo saem lembretes, pedidos sem acordo e o ritmo de tema pela metade', () => {
    const e = comOpcao();
    A.criarLembrete(e, 'A', 'x', AGORA + H);
    A.criarLembrete(e, 'A', 'toda semana', AGORA + H, undefined, true);
    A.pedir(e, 'A', 'combinado', 'tarefa', AGORA);
    A.responderPedido(e, 'B', e.casal.pedidos[0].id, 'aceito', AGORA);
    A.pedir(e, 'A', 'sem resposta', 'tarefa', AGORA);
    A.pedir(e, 'A', 'lembrete', 'lembrete', AGORA, AGORA + H);
    A.responder(e, 'A', 2, GRUPOS[1].perguntas[0].id, { cena: 3, tipo: 'cena', posicao: 1, ms: 900 }, AGORA);
    const resposta = Object.values(e.pessoas.A.grupos[2].rodadas[0].respostas)[0];
    A.limparVencidos(e, AGORA + 29 * DIA);
    expect([e.pessoas.A.lembretes.length, e.casal.pedidos.length, resposta.ms]).toEqual([2, 3, 900]);
    A.limparVencidos(e, AGORA + 31 * DIA);
    expect(e.pessoas.A.lembretes.map((l) => l.texto)).toEqual(['toda semana']);
    expect(e.casal.pedidos.map((x) => x.texto)).toEqual(['combinado']);
    expect([resposta.ms, resposta.posicao, resposta.cena]).toEqual([undefined, undefined, 3]);
  });

  it('os textos mostram cuidado, nunca falta de memória', () => {
    const textos = [T.TITULO_LEMBRETE, ...Object.values(T.CALENDARIO), ...Object.values(T.LEMBRAR).map((x) => (typeof x === 'string' ? x : x('Teo'))), ...T.GESTOS.flatMap((g) => [g.nome, g.convite])].join(' ');
    expect(textos).not.toMatch(/esque[cç]|atrasad|pendente/i);
  });

  it('cada item pode ser apagado sozinho: combinado por qualquer um, o resto só por quem escreveu', () => {
    const e = casal();
    A.pedir(e, 'A', 'x', 'tarefa', AGORA);
    A.responderPedido(e, 'B', e.casal.pedidos[0].id, 'aceito', AGORA);
    A.podeLevar(e, 'A', 'frase', 1, AGORA);
    A.apagarItem(e, 'B', 'frase', e.casal.frases[0].id);
    expect(e.casal.frases).toHaveLength(1);
    A.apagarItem(e, 'A', 'frase', e.casal.frases[0].id);
    A.apagarItem(e, 'B', 'combinado', e.casal.pedidos[0].id);
    expect([e.casal.frases.length, e.casal.pedidos.length, e.casal.ativo]).toEqual([0, 0, true]);
  });
});

describe('widget', () => {
  const toque = (valor: 'sol' | 'nuvem', em: number) => ({ id: `${em}`, valor, em });
  const doWidget = (e: Estado) => e.pessoas.A.momentos.filter((m) => m.origem === 'widget').map((m) => [m.valor, m.em - AGORA]);

  it('sem aceite, nenhum toque entra', () => {
    const e = casal();
    A.guardarToquesDoWidget(e, 'A', [toque('sol', AGORA)], AGORA);
    expect(e.pessoas.A.momentos).toEqual([]);
  });

  it('segundo toque em até 1 minuto corrige, e ler de novo não repete', () => {
    const e = casal();
    A.mudarPermissao(e, 'A', 'momentos', true, AGORA);
    const lote = [toque('nuvem', AGORA + 60_000), toque('sol', AGORA), toque('sol', AGORA + 61_000), toque('sol', AGORA + 2 * DIA)];
    for (let i = 0; i < 2; i++) A.guardarToquesDoWidget(e, 'A', lote, AGORA + DIA);
    expect(doWidget(e)).toEqual([['nuvem', 0], ['sol', 61_000]]);
  });

  it('o toque no widget não gasta o limite do dia', () => {
    const e = casal();
    A.mudarPermissao(e, 'A', 'momentos', true, AGORA);
    e.pessoas.A.logada = true;
    A.guardarRotina(e, 'A', 3, rotinaPadrao(), true, AGORA);
    const antes = JSON.stringify(e.pessoas.A.agenda);
    A.guardarToquesDoWidget(e, 'A', [toque('sol', AGORA)], AGORA);
    A.atualizarAgenda(e, 'A', AGORA);
    expect(JSON.stringify(e.pessoas.A.agenda)).toBe(antes);
  });

  it('os textos e o código dos dois aparelhos combinam com o app', () => {
    const ler = (x: string) => readFileSync(new URL(`../../${x}`, import.meta.url), 'utf8');
    const android = ler('modules/widget-sol-nuvem/android/src/main/res/values/widget.xml');
    const iphone = ler('targets/widget/SolNuvem.swift');
    for (const x of [android, iphone]) for (const t of [T.WIDGET.nome, T.WIDGET.descricao, T.WIDGET.anotado, T.WIDGET.comecar, config.avisos.perguntas[0]]) expect(x).toContain(t);
    expect(ler('modules/widget-sol-nuvem/ios/Caderno.swift')).toBe(ler('targets/widget/Caderno.swift'));
    const [comum, novo] = ['xml', 'xml-v36'].map((x) => ler(`modules/widget-sol-nuvem/android/src/main/res/${x}/widget_sol_nuvem.xml`).replace(/<!--.*?-->/s, ''));
    expect(novo).toBe(comum.replace('home_screen', 'home_screen|not_keyguard'));
  });
});

describe('semana extra pelo convite', () => {
  const caminho = (chegada: number) => {
    const e = A.estadoInicial();
    A.entrar(e, 'A', { estatisticas: false, percurso: false }, AGORA);
    e.pessoas.A.apelido = 'Lua';
    const c = A.criarConvite(e, 'A', AGORA);
    A.copiarConvite(e, 'A', AGORA);
    expect(A.conectar(e, 'A', c, AGORA)).toBe(false);
    expect(A.conectar(e, 'B', c, AGORA + 20_000)).toBe(true);
    A.entrar(e, 'B', { estatisticas: false, percurso: false }, chegada);
    A.chegarNaPergunta(e, 'B', chegada);
    expect(e.pessoas.B.semanaExtra).toBeUndefined();
    e.pessoas.B.apelido = 'Teo';
    A.chegarNaPergunta(e, 'B', chegada);
    return e;
  };
  it('em até 1 minuto os dois ganham 7 dias; depois disso, nada muda', () => {
    const e = caminho(AGORA + 60_000);
    AMBOS.forEach((q) => expect(e.pessoas[q].semanaExtra).toEqual({ dias: 7 }));
    expect(diasGratis(e)).toBe(14);
    expect(diasGratis(caminho(AGORA + 60_001))).toBe(7);
  });
  it('copiar de novo ou criar outro link não recomeça, e o par nunca vê o prazo', () => {
    const e = A.estadoInicial();
    A.criarConvite(e, 'A', AGORA);
    A.copiarConvite(e, 'A', AGORA);
    A.criarConvite(e, 'A', AGORA + 30_000);
    A.copiarConvite(e, 'A', AGORA + 30_000);
    expect(A.restaDoMinuto(e, 'A', AGORA + 30_000)).toBe(30_000);
    expect(A.restaDoMinuto(e, 'B', AGORA + 30_000)).toBeNull();
  });
  it('a oferta some com risco e pode ser desligada', () => {
    const e = A.estadoInicial();
    A.salvarChecagem(e, 'A', [true, false, false, false, false], AGORA);
    expect(A.ofereceSemana(e, 'A')).toBe(false);
    aplicarConfig({ convite: { semana: { ligada: false } } });
    expect(A.ofereceSemana(e, 'B')).toBe(false);
  });
  it('conectar não permite os níveis; retirar apaga as respostas e mantém os dias', () => {
    const e = caminho(AGORA + 50_000);
    expect(e.casal.confirmou).toEqual({ A: false, B: false });
    A.confirmarConexao(e, 'A');
    expect(e.casal.ativo).toBe(false);
    expect(A.conferirUso(e, 'B', AGORA + 59_000)).toBe(false);
    expect(A.conferirUso(e, 'B', AGORA + 60_000)).toBe(true);
    A.responder(e, 'B', 1, 1, { cena: 3, tipo: 'cena', posicao: 0, ms: 9000 }, AGORA + 61_000);
    A.decidirUso(e, 'B', false, AGORA + 62_000);
    expect(e.pessoas.B).toMatchObject({ grupos: {}, entrou: false, semanaExtra: { dias: 7 } });
  });
  it('quem recebe o link errado é tirado sem ver nada do casal', () => {
    const e = caminho(AGORA + 50_000);
    A.cancelarConvite(e, AGORA + 55_000);
    expect(e.casal.conectou).toEqual({ A: false, B: false });
    // Só quem entrou vê a saída, e um convite novo a encerra.
    expect(e.casal.recusado).toEqual({ quem: 'B', em: AGORA + 55_000 });
    A.juntarNaPrevia(e, AGORA + 56_000);
    expect(e.casal.conectou).toEqual({ A: false, B: false });
    expect(A.conferirUso(e, 'A', AGORA + DIA)).toBe(false);
  });
});

describe('planos', () => {
  const pronto = () => {
    const e = casal();
    e.casal.relatorios = [AGORA - 8 * DIA];
    return e;
  };
  it('mostra o valor cobrado de uma vez, com as quantidades aprovadas', () => {
    expect(S.planos().map((x) => [S.precoDe(x.id, 'mes'), S.precoDe(x.id, 'ano'), x.retratosPorSemana])).toEqual([
      ['R$ 19,90 por mês', 'R$ 142,90 por ano', 1],
      ['R$ 34,90 por mês', 'R$ 250,90 por ano', 2],
      ['R$ 49,90 por mês', 'R$ 358,90 por ano', 7],
    ]);
  });
  it('um assina, os dois usam, e o mensal segue até cancelar', () => {
    const e = pronto();
    expect(S.precisaAssinar(e, AGORA)).toBe(true);
    S.assinar(e, 'B', 'juntos', 'mes', AGORA);
    expect(S.precisaAssinar(e, AGORA + 400 * DIA)).toBe(false);
    A.desfazerVinculo(e);
    // Desfazer o vínculo encerra a assinatura junto.
    expect(S.planoDoCasal(e, AGORA)).toBeNull();
  });
  it('o anual termina sozinho e avisa só quem pagou, 30 e 7 dias antes', () => {
    const e = pronto();
    S.assinar(e, 'A', 'essencial', 'ano', AGORA);
    const fim = AGORA + 365 * DIA;
    expect(S.avisoDoAnual(e, 'A', fim - 31 * DIA)).toBeNull();
    expect(S.avisoDoAnual(e, 'A', fim - 30 * DIA)?.qual).toBe(30);
    expect(S.avisoDoAnual(e, 'B', fim - 30 * DIA)).toBeNull();
    e.pessoas.A.assinatura!.avisoVisto = 30;
    expect(S.avisoDoAnual(e, 'A', fim - 20 * DIA)).toBeNull();
    expect(S.avisoDoAnual(e, 'A', fim - 7 * DIA)?.qual).toBe(7);
    const outro = structuredClone(e);
    S.assinar(outro, 'A', 'essencial', 'ano', fim - 7 * DIA);
    expect(S.planoDoCasal(outro, fim + 364 * DIA)).not.toBeNull();
    // "Quero mais um ano" não paga nada: o aviso continua até o pagamento, que soma um ano ao fim do atual.
    const quer = structuredClone(e);
    S.responderAnual(quer, 'A', 'mais_um_ano');
    expect(S.avisoDoAnual(quer, 'A', fim - 5 * DIA)?.qual).toBe(7);
    S.assinar(quer, 'A', 'essencial', 'ano', fim - 5 * DIA);
    expect(S.avisoDoAnual(quer, 'A', fim - 4 * DIA)).toBeNull();
    expect(S.planoDoCasal(quer, fim)?.fim).toBe(fim + 365 * DIA);
    // Pago antes de vencer, o novo ano sai com 5% a menos. Outro plano, ou o mesmo depois de vencer, custa o preço cheio.
    expect(S.planos().map((p) => S.precoDeRenovar(p.id))).toEqual([135.75, 238.35, 340.95]);
    expect(S.menosNoAno()).toBe(40);
    expect(Object.values(S.contaDeRenovar('completo')).map(S.reais)).toEqual(['R$ 598,80', 'R$ 358,90', 'R$ 340,95', 'R$ 257,85', 'R$ 28,42']);
    expect(quer.pessoas.A.assinatura!.paga).toBe(135.75);
    const tarde = structuredClone(e);
    S.assinar(tarde, 'A', 'essencial', 'ano', fim + DIA);
    expect(tarde.pessoas.A.assinatura!.paga).toBeUndefined();
    // Na troca, os dias pagos com desconto valem o que custaram.
    const meio = fim + 165 * DIA;
    expect(S.trocaPara(quer, 'A', 'completo', 'ano', meio)).toMatchObject({ como: 'inteiro', mais: Math.ceil((135.75 * 200) / 365 / 358.9 * 365) });
    S.responderAnual(e, 'A', 'nao');
    expect(S.avisoDoAnual(e, 'A', fim - DIA)).toBeNull();
    expect(S.planoDoCasal(e, fim)).toBeNull();
    expect(S.precisaAssinar(e, fim)).toBe(true);
  });
});
