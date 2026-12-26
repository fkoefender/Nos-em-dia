import type { DoCalendario } from '../core/datas';
import { diaDe } from '../core/inicioJuntos';

export const temCalendario = true;

/** Na prévia não existe calendário do celular. */
export async function porNoCalendario(_quando: number): Promise<string> {
  return 'No app do celular, este botão abre o seu calendário já preenchido.';
}

export const temLeitura = true;
/** Eventos inventados, com alguns que o app precisa deixar de fora. */
export async function lerCalendario(): Promise<DoCalendario[] | 'negado'> {
  const em = (dias: number) => diaDe(Date.now() + dias * 86_400_000);
  return [
    { nome: 'Dentista', dia: em(3), todoAno: false },
    { nome: 'Aniversário da mãe do Teo', dia: em(19), todoAno: true },
    { nome: 'Reunião da equipe', dia: em(2), todoAno: false },
    { nome: 'Casamento da Bia e do Rafa', dia: em(54), todoAno: false },
    { nome: 'Dia em que nos conhecemos', dia: em(88), todoAno: true },
    { nome: 'Aniversário do Teo', dia: em(140), todoAno: true },
  ];
}
