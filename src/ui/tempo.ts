const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const dataCurta = (em: number) => {
  const d = new Date(em);
  return `${d.getDate() === 1 ? '1º' : d.getDate()} de ${MESES[d.getMonth()]}`;
};
export const dataComAno = (em: number) => `${dataCurta(em)} de ${new Date(em).getFullYear()}`;
export const diaHora = (em: number) => {
  const d = new Date(em);
  return `${DIAS[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1} às ${d.getHours()}h${d.getMinutes() ? String(d.getMinutes()).padStart(2, '0') : ''}`;
};
export const mesDe = (em: number) => MESES[new Date(em).getMonth()];
/** 7.5 vira 7h30. */
export const horaCurta = (h: number) => `${Math.floor(h)}h${h % 1 ? String(Math.round((h % 1) * 60)).padStart(2, '0') : ''}`;

export const porExtenso = (seg: number) => (seg % 60 ? `${seg} segundos` : seg === 60 ? '1 minuto' : `${seg / 60} minutos`);

export const diaMes = (em: number) => { const d = new Date(em); return `${d.getDate() === 1 ? '1º' : d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`; };
export const periodo = (de: number, ate: number) => `${diaMes(de)} a ${diaMes(ate)}`;
/** "hoje, às 14h05", "ontem, às 20h" ou "22 dez, às 9h". */
export const quandoFoi = (em: number, agora: number) => {
  const d = new Date(em);
  const ontem = new Date(agora);
  ontem.setDate(ontem.getDate() - 1);
  const dia = d.toDateString() === new Date(agora).toDateString() ? 'hoje' : d.toDateString() === ontem.toDateString() ? 'ontem' : diaMes(em);
  return `${dia}, às ${horaCurta(d.getHours() + d.getMinutes() / 60)}`;
};
/** De um dia até hoje. Se ainda não passou uma semana, vai até o fim dela: "24 dez a 31 dez". */
export const semanaOuMais = (de: number, agora: number) => periodo(de, Math.max(agora, new Date(de).setDate(new Date(de).getDate() + 7)));
/** A hora de uma mensagem, como 9:05. */
export const horaDoRelogio = (em: number) => { const d = new Date(em); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
/** Como na roda de data: "sáb 26 dez". */
export const diaDaSemana = (em: number) => `${DIAS[new Date(em).getDay()]} ${diaMes(em)}`;
