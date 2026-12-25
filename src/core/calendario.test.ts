import { describe, expect, it } from 'vitest';
import { inicioDoMes, outroMes, semanasDoMes, temasNoDia } from './calendario';

const dia = (d: number, h = 12) => new Date(2026, 11, d, h).getTime();

describe('calendário do mês', () => {
  it('começa na segunda, tem todos os dias e deixa vazio o que é de outro mês', () => {
    const s = semanasDoMes(dia(25));
    expect(s.every((l) => l.length === 7)).toBe(true);
    expect(s[0].map((x) => x && new Date(x).getDate())).toEqual([null, 1, 2, 3, 4, 5, 6]);
    expect(s.flat().filter(Boolean)).toHaveLength(31);
    expect(semanasDoMes(new Date(2027, 1, 10).getTime())).toHaveLength(4);
  });
  it('vai e volta de mês na virada do ano', () => {
    expect(outroMes(inicioDoMes(dia(25)), 1)).toBe(new Date(2027, 0, 1).getTime());
    expect(outroMes(new Date(2027, 0, 1).getTime(), -1)).toBe(inicioDoMes(dia(25)));
  });
  it('conta os temas pela posição do fim do dia e diz quais ganharam retrato nele', () => {
    const temas = [
      { grupo: 1, nome: 'Um', medicoes: [{ em: dia(2), passo: 'desalinhados' as const }, { em: dia(10, 23), passo: 'alinhando' as const }] },
      { grupo: 2, nome: 'Dois', medicoes: [{ em: dia(5), passo: 'alinhados' as const }] },
      { grupo: 3, nome: 'Três', medicoes: [] },
    ];
    expect(temasNoDia(temas, dia(1))).toBeNull();
    expect(temasNoDia(temas, dia(9))).toMatchObject({ total: 2, novos: [], niveis: { desalinhados: 1, alinhados: 1, alinhando: 0 } });
    expect(temasNoDia(temas, dia(10, 1))!.novos).toEqual([{ grupo: 1, nome: 'Um', antes: 'desalinhados', hoje: 'alinhando' }]);
    expect(temasNoDia(temas, dia(5))!.novos).toEqual([{ grupo: 2, nome: 'Dois', antes: undefined, hoje: 'alinhados' }]);
  });
});
