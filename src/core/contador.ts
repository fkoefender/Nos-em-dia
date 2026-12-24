import { suspenso } from './casal';
import { DIA } from './seguranca';
import { umaVez } from './toques';
import { outra, type EtapaContada, type Estado, type Quem } from './tipos';

const DIAS: [number, EtapaContada][] = [[1, 'dia_1'], [3, 'dia_3'], [7, 'dia_7'], [14, 'dia_14'], [30, 'dia_30']];
const meiaNoite = (em: number) => new Date(em).setHours(0, 0, 0, 0);

/** Cada etapa vale 0 ou 1. Sem código, data, tema ou nível, e só neste aparelho. */
export function contarEtapa(e: Estado, q: Quem, nome: EtapaContada) {
  (e.contador ??= { A: {}, B: {} })[q][nome] = 1;
}

/**
 * Olha o estado e anota as etapas a que a pessoa chegou. Nada sobre segurança, suspensão ou contatos entra aqui:
 * com o resultado fora do ar, o relatório só deixa de somar.
 */
export function acompanharEtapas(e: Estado, q: Quem, agora: number) {
  const p = e.pessoas[q];
  if (!p.entrou) return;
  const feito = (g: number) => !!p.grupos[g]?.rodadas.some((r) => r.fim && !r.pulada);
  const veioPorConvite = e.casal.convite?.de === outra(q) && e.casal.conectou[q];
  const relatorios = e.casal.ativo && !suspenso(e) ? e.casal.relatorios.length : 0;
  const dia = p.desde === undefined ? 0 : Math.round((meiaNoite(agora) - meiaNoite(p.desde)) / DIA);
  const chegou: [boolean, EtapaContada][] = [
    [true, 'entrada'],
    [Object.values(p.grupos).some((g) => g.rodadas.some((r) => Object.keys(r.respostas).length > 0)), 'primeira_resposta'],
    [feito(1), 'tema_1'],
    [veioPorConvite && feito(1), 'par_tema_1'],
    [p.logada, 'login'],
    [relatorios >= 1, 'relatorio_1'],
    [relatorios >= 2, 'relatorio_2'],
    [dia >= 1 && dia <= 6, 'outro_dia'],
    [dia >= 31 && dia <= 60, 'mes_2'],
    ...DIAS.map(([n, nome]): [boolean, EtapaContada] => [dia === n, nome]),
  ];
  for (const [sim, nome] of chegou) if (sim && !e.contador?.[q][nome]) contarEtapa(e, q, nome);
  if (p.logada) umaVez(e, q, 'login', 'criado', agora);
  if (veioPorConvite) umaVez(e, q, 'convite', 'entrou', agora);
}

/** Assinar ou dizer "Agora não". Não guarda qual plano. */
export function decidiuPlano(e: Estado, q: Quem, como: 'assinou' | 'recusou', agora: number) {
  contarEtapa(e, q, 'plano_decidido');
  umaVez(e, q, 'plano', como, agora);
}
