// @ts-expect-error: o app não usa os tipos do Node, só este teste sorteia com eles.
import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { DADOS } from '../content/dados';
import { GRUPOS } from '../content/grupos';
import * as A from './acoes';
import { chegaAte, codigoVale, copiaCompleta, copiaVale, eEmail, mascarado, terminarCopia } from './copia';
import { criarFecho, emBase64, novaSenha } from './fechado';
import { conferirLinha } from './linha';
import { montarPdf } from './pdf';
import type { Copia } from './tipos';

const AGORA = new Date(2026, 11, 26, 15).getTime();
const acaso = (n: number) => new Uint8Array(randomBytes(n));
const intimo = GRUPOS.find((g) => g.opcional)!;
const comum = GRUPOS.find((g) => !g.opcional)!;

function casal() {
  const e = A.casalDeExemplo(AGORA);
  const p = e.pessoas.A;
  p.checagens = [{ em: AGORA, risco: true }];
  p.cinco[intimo.id] = { em: AGORA, rodada: AGORA, passo: 5, fila: [], cenas: {}, textos: { 5: 'CONCLUSAOINTIMA' }, escreveu: false };
  p.conferencias = [{ id: 'CONTESTEI', grupo: comum.id, texto: 'CONTESTEI', em: AGORA, ate: AGORA }, { id: 'CONTESTEIINTIMO', grupo: intimo.id, texto: 'CONTESTEIINTIMO', em: AGORA, ate: AGORA }];
  p.guardados = [{ id: 'g', texto: 'MEUTEXTO', em: AGORA, de: intimo.id }];
  p.lembretes.push({ id: 'l', texto: 'LEMBRETEDOPAR', quando: AGORA, origem: 'par' });
  p.copia = { em: AGORA, contato: 'eu@exemplo.com', situacao: 'enviando', senha: 'SENHADOARQUIVO' };
  e.pessoas.B.apelido = 'APELIDODOPAR';
  e.pessoas.B.guardados = [{ id: 'x', texto: 'TEXTODOPAR', em: AGORA }];
  const cenas = Object.fromEntries(intimo.perguntas.map((k) => [k.id, { cena: 0 as const, tipo: 'cena' as const, versao: 1 }]));
  p.grupos[intimo.id] = { versao: 1, rodadas: [{ inicio: AGORA, fim: AGORA, respostas: cenas, revistas: {} }] } as unknown as (typeof p.grupos)[number];
  e.aceites.push({ codigo: e.percurso.A.codigo, texto: 'checagem', aceito: true, versao: 'v', em: AGORA }, { codigo: e.percurso.A.codigo, texto: 'estatisticas', aceito: false, versao: 'v', em: AGORA });
  return e;
}

describe('cópia completa dos dados', () => {
  it('traz tudo da pessoa e nada do par, da senha nem do e-mail', () => {
    for (const reservados of [false, true]) {
      const t = JSON.stringify(copiaCompleta(casal(), 'A', AGORA, { reservados }));
      for (const x of ['MEUTEXTO', 'CONTESTEI', 'Suas respostas', 'Sua conta', 'O que você aceitou']) expect(t).toContain(x);
      for (const x of ['APELIDODOPAR', 'TEXTODOPAR', 'LEMBRETEDOPAR', 'SENHADOARQUIVO', 'eu@exemplo.com']) expect(t).not.toContain(x);
    }
  });
  it('intimidade e segurança só entram com a caixa marcada, também nos registros e no que vem do servidor', () => {
    const e = casal();
    const seguras = comum.perguntas.filter((k) => k.seguranca);
    const servidor = { respostas: e.pessoas.A.grupos, niveis: { [intimo.id]: 'NIVELINTIMO' }, frases: [{ grupo: intimo.id, texto: 'FRASEINTIMA' }], aceites: [{ texto: 'intimidade', aceito: true, versao: 'v', em: AGORA }] };
    const sem = copiaCompleta(e, 'A', AGORA, { servidor });
    const com = copiaCompleta(e, 'A', AGORA, { servidor, reservados: true });
    const [t, u] = [JSON.stringify(sem), JSON.stringify(com)];
    for (const x of ['CONCLUSAOINTIMA', 'CONTESTEIINTIMO', 'NIVELINTIMO', 'FRASEINTIMA', DADOS.copia.seguranca.sinal, 'checagens', 'checagemPendente', intimo.nome, ...seguras.map((k) => k.tela)]) expect(t).not.toContain(x);
    for (const x of ['CONCLUSAOINTIMA', 'CONTESTEIINTIMO', 'NIVELINTIMO', 'FRASEINTIMA', DADOS.copia.seguranca.sinal]) expect(u).toContain(x);
    const ids = (r: typeof sem) => Object.values(r.registros.noAparelho.grupos).flatMap((g) => g.rodadas.flatMap((x) => Object.keys(x.respostas).map(Number)));
    const daSeguranca = new Set(GRUPOS.flatMap((g) => g.perguntas.filter((k) => k.seguranca).map((k) => k.id)));
    expect(ids(sem).some((x) => daSeguranca.has(x))).toBe(false);
    expect(ids(com).some((x) => daSeguranca.has(x))).toBe(true);
    // Montar a cópia não mexe no que está guardado.
    expect(e.pessoas.A.grupos[intimo.id]).toBeDefined();
  });
  it('o arquivo sai fechado: nem o texto nem o anexo ficam legíveis', () => {
    const folha = { titulo: 'TITULOSECRETO', sob: 's', dias: 'd', numeros: [], recado: 'r', rodape: 'p', blocos: [{ tipo: 'secao' as const, texto: 'SECAOSECRETA' }] };
    const legivel = (b: Uint8Array) => new TextDecoder('latin1').decode(b);
    const anexo = { nome: 'registros.json', dados: new TextEncoder().encode('ANEXOSECRETO') };
    const aberto = legivel(montarPdf(folha, undefined, { anexo }));
    const fechado = legivel(montarPdf(folha, undefined, { anexo, fecho: criarFecho('abc', acaso) }));
    for (const x of ['TITULOSECRETO', 'SECAOSECRETA', 'ANEXOSECRETO']) { expect(aberto).toContain(x); expect(fechado).not.toContain(x); }
    expect(fechado).toMatch(/\/Encrypt \d+ 0 R/);
  });
  it('a senha é sorteada, sem letras que se confundem, e o arquivo viaja inteiro', () => {
    const l = Array.from({ length: 200 }, () => novaSenha(acaso));
    expect(new Set(l).size).toBe(200);
    for (const x of l) expect(x).toMatch(/^[abcdefghjkmnp-z2-9]{12}$/);
    for (const n of [0, 1, 2, 3, 100]) { const b = acaso(n); expect(emBase64(b)).toBe(btoa(String.fromCharCode(...b))); }
  });
  it('a hora conta da confirmação, o código vence, e o e-mail inteiro sai depois do envio', () => {
    const c: Copia = { em: AGORA, contato: 'fulana@exemplo.com', situacao: 'codigo' };
    expect(codigoVale(c, AGORA + 9 * 60_000)).toBe(true);
    expect(codigoVale(c, AGORA + 10 * 60_000)).toBe(false);
    expect(codigoVale({ ...c, erros: 5 }, AGORA)).toBe(false);
    expect(chegaAte({ ...c, confirmada: AGORA + 60_000 })).toBe(AGORA + 61 * 60_000);
    terminarCopia(c, 'enviada', AGORA);
    expect(c).toMatchObject({ situacao: 'enviada', contato: 'f•••@exemplo.com' });
    expect(mascarado(c.contato)).toBe('f•••@exemplo.com');
    // A senha fica no app por 7 dias depois do envio e sai junto com o pedido.
    expect([copiaVale(c, AGORA + 7 * 86_400_000 - 1), copiaVale(c, AGORA + 7 * 86_400_000)]).toEqual([true, false]);
    const e = casal();
    e.pessoas.A.copia = { ...c, senha: 'SENHADOARQUIVO' };
    A.limparVencidos(e, AGORA + 6 * 86_400_000);
    expect(e.pessoas.A.copia).toBeDefined();
    A.limparVencidos(e, AGORA + 7 * 86_400_000);
    expect(JSON.stringify(e.pessoas.A)).not.toContain('SENHADOARQUIVO');
    expect([eEmail('a@b.co'), eEmail('a b@c.co'), eEmail('a@b')]).toEqual([true, false, false]);
  });
  it('os textos não cruzam a linha, e os e-mails não dizem do que se trata', () => {
    const C = DADOS.copia;
    expect(conferirLinha(JSON.stringify([C, C.mandamos('x'), C.pedido('1h', '2h', 'x'), C.enviada('x'), C.dias(7)]))).toEqual({ ok: true });
    expect(JSON.stringify([C.email, C.email.textoCodigo('123456', 10), C.recado])).not.toMatch(/casal|relaç|resposta|dados|cópia/i);
  });
});
