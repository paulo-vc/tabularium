import { describe, expect, it } from 'vitest';
import { initials, seatPositions } from './RoundTable';

describe('lugares da mesa redonda', () => {
  it('um jogador fica no alto; dois, um de cada lado', () => {
    const [only] = seatPositions(1);
    expect(only?.x).toBeCloseTo(300);
    expect(only?.y).toBeLessThan(240);
    const [left, right] = seatPositions(2);
    expect(left?.x).toBeLessThan(300);
    expect(right?.x).toBeGreaterThan(300);
    expect(left?.y).toBeCloseTo(240);
  });

  it('quatro jogadores ocupam os quatro cantos, sem repetir lugar', () => {
    const seats = seatPositions(4);
    const corners = seats.map(
      ({ x, y }) => `${x < 300 ? 'esq' : 'dir'}-${y < 240 ? 'cima' : 'baixo'}`,
    );
    expect(new Set(corners).size).toBe(4);
  });

  it('cabem dentro da área de desenho', () => {
    for (const count of [1, 3, 6, 10]) {
      for (const { x, y } of seatPositions(count)) {
        expect(x - 60).toBeGreaterThanOrEqual(0);
        expect(x + 60).toBeLessThanOrEqual(600);
        expect(y - 34).toBeGreaterThanOrEqual(0);
        expect(y + 90).toBeLessThanOrEqual(500);
      }
    }
  });
});

describe('iniciais do medalhão', () => {
  it('primeira e última palavra; com uma palavra, as duas primeiras letras', () => {
    expect(initials('Joana Avelar')).toBe('JA');
    expect(initials('Rui de Matos')).toBe('RM');
    expect(initials('Lia')).toBe('LI');
    expect(initials('  ')).toBe('?');
  });
});
