import { describe, expect, it } from 'vitest';
import { dealDuel, duelView, DuelViewSchema, LiveDuelSchema, playDuel, sideOf } from './duel';

const start = () =>
  dealDuel('duelo', [
    { sheetId: 'ana', name: 'Ana', life: 6 },
    { sheetId: null, name: 'Tião Navalha', life: 4 },
  ]);

describe('duelo ao vivo', () => {
  it('dá nove cartas diferentes', () => {
    const duel = start();
    const cards = [...duel.table, ...duel.sides[0].cards, ...duel.sides[1].cards];
    expect(new Set(cards).size).toBe(9);
    expect(LiveDuelSchema.parse(duel)).toEqual(duel);
  });

  it('a aposta passa a vez, só sobe e não vai além da Vida', () => {
    const duel = start();
    expect(playDuel(duel, 1, { kind: 'apostar', bet: 1 })).toBe(duel);
    expect(playDuel(duel, 0, { kind: 'cobrir' })).toBe(duel);
    expect(playDuel(duel, 0, { kind: 'apostar', bet: 7 })).toBe(duel);
    const bet = playDuel(duel, 0, { kind: 'apostar', bet: 3 });
    expect(bet).toMatchObject({ bet: 3, turn: 1 });
    expect(playDuel(bet, 1, { kind: 'apostar', bet: 3 })).toBe(bet);
    const raised = playDuel(bet, 1, { kind: 'apostar', bet: 4 });
    expect(playDuel(raised, 0, { kind: 'cobrir' }).phase).toBe('revelado');
  });

  it('quem desiste espera a decisão do outro', () => {
    const folded = playDuel(start(), 0, { kind: 'desistir' });
    expect(folded).toMatchObject({ phase: 'desistiu', folded: 0 });
    expect(playDuel(folded, 0, { kind: 'poupar' })).toBe(folded);
    expect(playDuel(folded, 1, { kind: 'atirar' }).phase).toBe('atirou');
  });

  it('trocar uma carta não repete nenhuma e deixa a outra', () => {
    const duel = start();
    const next = playDuel(duel, 1, { kind: 'trocar', index: 0 });
    expect(next.sides[1].cards[1]).toBe(duel.sides[1].cards[1]);
    const cards = [...next.table, ...next.sides[0].cards, ...next.sides[1].cards];
    expect(new Set(cards).size).toBe(9);
    expect(cards).not.toContain(duel.sides[1].cards[0]);
  });

  it('ninguém vê a mão nem a Vida do outro antes da hora', () => {
    const duel = start();
    const mine = duelView(duel, 'ana');
    expect(mine.sides[0].cards).toEqual(duel.sides[0].cards);
    expect(mine.sides[1].cards).toBeNull();
    expect(mine.sides.map(({ life }) => life)).toEqual([6, null]);
    expect(DuelViewSchema.parse(mine)).toEqual(mine);
    expect(duelView(duel, 'bia').sides.map(({ cards }) => cards)).toEqual([null, null]);
    expect(sideOf(mine, 'ana')).toBe(0);
    expect(sideOf(mine, 'bia')).toBeNull();
    // Desistir não mostra as cartas.
    const folded = playDuel(duel, 0, { kind: 'desistir' });
    expect(duelView(folded, 'ana').sides[1].cards).toBeNull();
    const shown = playDuel(playDuel(duel, 0, { kind: 'apostar', bet: 1 }), 1, { kind: 'cobrir' });
    expect(duelView(shown, 'bia').sides[1].cards).toEqual(duel.sides[1].cards);
  });
});
