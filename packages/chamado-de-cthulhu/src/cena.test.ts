import { describe, expect, it } from 'vitest';
import { entraNaCena, mudaCena, nivelNaCena, ordemDaMesa, passaVez, rolaIniciativa } from './cena';
import { leMesa } from './guarda';
import type { Mesa, NaCena } from './tipos';

const um = (id: string, des: number, tirou?: number): NaCena => ({
  id,
  n: id,
  des,
  tirou,
  pv: 10,
  pm: 0,
  ob: '',
});
const mesa = (ini: 'des' | 'teste', ...ps: NaCena[]): Mesa => ({ ps, ini, vez: 0, rod: 0, qd: [] });
const nomes = (m: Mesa) => ordemDaMesa(m).map(({ id }) => id);
const dePe = ({ pv }: NaCena) => pv > 0;

describe('a ordem da cena', () => {
  const gente = [um('lento', 40, 5), um('médio', 60, 25), um('rápido', 80, 97), um('novo', 90)];

  it('por DES, age antes quem tem mais', () => {
    expect(nomes(mesa('des', ...gente))).toEqual(['novo', 'rápido', 'médio', 'lento']);
  });

  it('por teste, vale o nível de sucesso, e quem não rolou fica no fim', () => {
    expect(gente.map(nivelNaCena)).toEqual([4, 3, 1, null]);
    expect(nomes(mesa('teste', ...gente))).toEqual(['lento', 'médio', 'rápido', 'novo']);
  });

  it('no mesmo nível, desempata pela DES', () => {
    expect(nomes(mesa('teste', um('a', 50, 40), um('b', 70, 60)))).toEqual(['b', 'a']);
  });

  it('começar rola só para quem falta', () => {
    const aberta = passaVez(mesa('teste', um('a', 50, 40), um('b', 70)), dePe);
    expect(aberta).toMatchObject({ rod: 1, vez: 0, ps: [{ tirou: 40 }, {}] });
    expect(aberta.ps[1]?.tirou).toBeGreaterThan(0);
  });

  it('chegar, sair ou rolar de novo não troca de quem é a vez', () => {
    const correndo = { ...mesa('des', um('a', 50), um('b', 70)), vez: 1, rod: 2 };
    const daVez = (m: Mesa) => ordemDaMesa(m)[m.vez]?.id;
    expect(daVez(entraNaCena(correndo, um('c', 99)))).toBe('a');
    expect(daVez(mudaCena(correndo, (ps) => ps.slice(0, 1)))).toBe('a');
    expect(daVez(rolaIniciativa({ ...correndo, ini: 'teste' }, true))).toBe('a');
  });

  it('volta igual do arquivo, e uma mesa antiga segue por DES', () => {
    const lida = leMesa(JSON.parse(JSON.stringify(mesa('teste', um('a', 50, 40)))));
    expect(lida).toMatchObject({ ini: 'teste', ps: [{ tirou: 40 }] });
    expect(leMesa({ ps: [{ n: 'x', des: 5 }] }).ini).toBe('des');
  });
});
