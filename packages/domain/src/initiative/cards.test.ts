import { describe, expect, it } from 'vitest';
import { cardName, cardRank } from './cards';
import {
  canPlayCard,
  dealCard,
  nextTurn,
  publicView,
  PublicTrackerSchema,
  startCombat,
  TrackerSchema,
  turnOrder,
  updateCombatant,
} from './tracker';

const table = (cards: Record<string, string>) =>
  Object.entries(cards).reduce(
    (tracker, [id, card]) => (card ? dealCard(tracker, id, card) : tracker),
    startCombat(Object.keys(cards).map((id) => ({ id, name: id, userId: `u-${id}` }))),
  );
const ids = (tracker: ReturnType<typeof table>) =>
  turnOrder(tracker.combatants).map(({ id }) => id);

describe('a iniciativa por cartas', () => {
  it('vai do 2 ao ás, com nome', () => {
    expect(['2♠', '10♥', 'J♦', 'Q♣', 'K♠', 'A♥'].map(cardRank)).toEqual([2, 10, 11, 12, 13, 14]);
    expect(cardName('Q♦')).toBe('Dama de Ouros');
    expect(cardName('7♣')).toBe('7 de Paus');
  });

  it('a maior age antes; no mesmo valor, o naipe decide; sem carta, no fim', () => {
    const tracker = table({ nada: '', paus: 'K♣', dois: '2♠', espadas: 'K♠', as: 'A♦' });
    expect(ids(tracker)).toEqual(['as', 'espadas', 'paus', 'dois', 'nada']);
    expect(TrackerSchema.safeParse(tracker).success).toBe(true);
    const seen = publicView(tracker);
    expect(PublicTrackerSchema.parse(seen).combatants[1]?.card).toBe('K♣');
  });

  it('gastar a carta manda para depois do 2, e só antes de agir', () => {
    let tracker = table({ ana: 'K♠', bia: '9♥', caio: 'J♦' });
    expect(canPlayCard(tracker, 'ana', true)).toBe(true);
    tracker = nextTurn(tracker);
    expect(tracker.activeId).toBe('ana');
    // Quem está na vez já começou; o valete ainda não.
    expect(canPlayCard(tracker, 'ana', true)).toBe(false);
    expect(canPlayCard(tracker, 'caio')).toBe(false);
    expect(canPlayCard(tracker, 'caio', true)).toBe(true);
    tracker = dealCard(tracker, 'caio', 'J♦', true);
    expect(ids(tracker)).toEqual(['ana', 'bia', 'caio']);
    expect(canPlayCard(tracker, 'caio', true)).toBe(false);
  });

  it('um número escrito à mão tira a carta', () => {
    const [one] = updateCombatant(table({ ana: 'K♠' }), 'ana', { initiative: 5 }).combatants;
    expect(one?.initiative).toBe(5);
    expect(one?.card).toBeUndefined();
  });
});
