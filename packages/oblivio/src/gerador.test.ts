import { describe, expect, it } from 'vitest';
import {
  AMEACAS,
  aspectosDaAmeaca,
  BASE_DO_GRAU,
  GRAUS,
  limiarDe,
  maximoDeHabilidades,
  maximoDeRegioes,
  pontosDoGrau,
  regioesQueRestam,
  TIPOS_DE_AMEACA,
} from './ameacas';
import { geraAmeaca, geraPersona, NIVEIS_DE_PERSONA, type Sorte } from './gerador';
import { doTexto, emTexto, leAmeaca } from './guarda';
import ICONES from './icones';
import { PAPEIS } from './papeis';
import { contas } from './regras';

/** Uma sorte que sempre dá na mesma. */
const semente = (n: number): Sorte => {
  let agora = n + 1;
  return (teto) => {
    agora = (agora * 48271) % 2147483647;
    return agora % teto;
  };
};

describe('o gerador de NPC', () => {
  it('monta uma ficha que segue as regras do guia', () => {
    for (const papel of PAPEIS) {
      for (const [i, [nivel]] of NIVEIS_DE_PERSONA.entries()) {
        for (let vez = 0; vez < 20; vez++) {
          const f = geraPersona({ papel: papel.k, nivel }, semente(vez * 7 + i));
          const c = contas(f);
          expect(c.papel.k).toBe(papel.k);
          expect(c.pontos).toBe(10 + i * 3);
          expect(Object.keys(f.conh)).toHaveLength(Math.min(10, c.especialidades));
          expect(Object.keys(f.habsel)).toHaveLength(1 + i);
          expect(c.distribuido).toBe(c.limite);
          expect(c.usados).toBeLessThanOrEqual(c.espacos);
          expect(f.inv[0]).toMatchObject({ eq: true });
          expect(doTexto(emTexto(f), '')).toEqual(f);
        }
      }
    }
  });
});

describe('a conta das Ameaças', () => {
  it('as prontas gastam os pontos do Nível', () => {
    for (const b of AMEACAS) {
      expect(Object.values(b.a).reduce((soma, n) => soma + n, 0)).toBe(pontosDoGrau(b.g));
      expect(b.lim).toBe(aspectosDaAmeaca(b.g, b.a).lim);
    }
  });
  it('perde uma região a cada Limiar, menos as intrínsecas', () => {
    const b = { lim: 20, reg: 5, intr: 2 };
    expect(limiarDe(b)).toBe(4);
    expect([0, 3, 4, 11, 20].map((pe) => regioesQueRestam(b, pe))).toEqual([5, 5, 4, 3, 2]);
  });
});

describe('o gerador de Ameaça', () => {
  it('gasta os pontos do Nível, segue a conta dos atributos, e a ficha guardada volta igual', () => {
    for (const g of GRAUS) {
      for (const tp of TIPOS_DE_AMEACA) {
        for (let vez = 0; vez < 20; vez++) {
          const b = geraAmeaca({ g, tp }, semente(vez * 13 + g));
          const base = BASE_DO_GRAU[g - 1];
          expect(b).toMatchObject({ g, tp, dif: base.dif });
          expect(Object.values(b.a).reduce((soma, n) => soma + n, 0)).toBe(pontosDoGrau(g));
          expect(b).toMatchObject({ lim: aspectosDaAmeaca(g, b.a).lim });
          expect(b.reg).toBeLessThanOrEqual(maximoDeRegioes(g));
          expect(b.ac.length).toBeLessThanOrEqual(maximoDeHabilidades(g, b.intr) + 1);
          expect(b.ac.some(({ t, d }) => t === 'Ação' && /\dd\d/.test(d))).toBe(true);
          expect(b.ac.every(({ d }) => !d.includes('*'))).toBe(true);
          expect(ICONES[b.ic]).toBeTruthy();
          expect(leAmeaca(b)).toEqual(b);
        }
      }
    }
  });
  it('sem escolher, sorteia o Nível e o tipo', () => {
    const vistos = new Set(Array.from({ length: 200 }, () => geraAmeaca().g));
    expect(vistos.size).toBe(6);
  });
});
