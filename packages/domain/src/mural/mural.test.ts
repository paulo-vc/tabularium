import { describe, expect, it } from 'vitest';
import {
  allowedMuralChanges,
  isEmptyMural,
  mergeMural,
  muralChanges,
  removeMuralCard,
  setMuralThread,
} from './merge';
import {
  EMPTY_MURAL,
  MURAL_CARD_LIMIT,
  MuralSchema,
  type Mural,
  type MuralCard,
  type MuralThread,
} from './schema';

const card = (id: string, changes: Partial<MuralCard> = {}): MuralCard => ({
  id,
  kind: 'pista',
  title: `Cartão ${id}`,
  text: '',
  author: { id: 'ana', name: 'Ana' },
  createdAt: 1,
  editedAt: 1,
  spot: { x: 0, y: 0 },
  movedAt: 1,
  ...changes,
});
const mural = (changes: Partial<Mural>): Mural => ({ ...EMPTY_MURAL, ...changes });
const thread = (a: string, b: string, at: number, rest: Partial<MuralThread> = {}) => ({
  a,
  b,
  at,
  ...rest,
});
const sorted = (m: Mural) => ({
  cards: [...m.cards].sort((x, y) => x.id.localeCompare(y.id)),
  threads: [...m.threads].sort((x, y) => `${x.a}${x.b}`.localeCompare(`${y.a}${y.b}`)),
  removed: [...m.removed].sort(),
});

describe('juntar cópias do mural', () => {
  it('quem arrasta e quem escreve ao mesmo tempo não desfazem um ao outro', () => {
    const base = mural({ cards: [card('c1')] });
    const moved = mural({ cards: [card('c1', { spot: { x: 90, y: 40 }, movedAt: 5 })] });
    const edited = mural({ cards: [card('c1', { text: 'Vão para a mata.', editedAt: 4 })] });
    const both = mergeMural(mergeMural(base, moved), edited);
    expect(both.cards).toEqual([
      card('c1', {
        spot: { x: 90, y: 40 },
        movedAt: 5,
        text: 'Vão para a mata.',
        editedAt: 4,
      }),
    ]);
  });

  it('termina igual em qualquer ordem, inclusive com horários empatados', () => {
    const versions = [
      mural({ cards: [card('c1', { title: 'A', editedAt: 3 }), card('c2')] }),
      mural({ cards: [card('c1', { title: 'B', editedAt: 3, spot: { x: 7, y: 7 }, movedAt: 2 })] }),
      mural({ cards: [card('c3')], removed: ['c2'] }),
      mural({ threads: [thread('c1', 'c3', 4, { label: 'irmãos' })] }),
      mural({ threads: [thread('c1', 'c3', 4, { cut: true }), thread('c1', 'c2', 9)] }),
    ];
    const join = (list: Mural[]) => sorted(list.reduce(mergeMural, EMPTY_MURAL));
    const expected = join(versions);
    expect(join([...versions].reverse())).toEqual(expected);
    expect(join([2, 4, 0, 3, 1].map((i) => versions[i] as Mural))).toEqual(expected);
    expect(expected.cards.map((c) => c.id)).toEqual(['c1', 'c3']);
    expect(expected.threads).toEqual([thread('c1', 'c3', 4, { cut: true })]);
  });

  it('um cartão tirado não volta da cópia de quem estava fora', () => {
    const old = mural({ cards: [card('c1'), card('c2')], threads: [thread('c1', 'c2', 1)] });
    const after = removeMuralCard(old, 'c1', 'ana', 'mestre');
    expect(after).toEqual(mural({ cards: [card('c2')], removed: ['c1'] }));
    const back = mural({
      cards: [card('c1', { editedAt: 99 })],
      threads: [thread('c1', 'c2', 99)],
    });
    expect(mergeMural(after, back)).toBe(after);
  });

  it('só o que há de novo viaja', () => {
    const before = mural({ cards: [card('c1'), card('c2')] });
    expect(mergeMural(before, before)).toBe(before);
    expect(isEmptyMural(muralChanges(before, before))).toBe(true);
    const after = mergeMural(before, mural({ cards: [card('c2', { text: 'Novo', editedAt: 2 })] }));
    const changes = muralChanges(before, after);
    expect(changes.cards.map((c) => c.id)).toEqual(['c2']);
    expect(mergeMural(before, changes)).toEqual(after);
    // Quem já tem o mais novo não recebe o antigo.
    expect(isEmptyMural(muralChanges(after, before))).toBe(true);
  });

  it('não passa do limite de cartões', () => {
    const full = mural({
      cards: Array.from({ length: MURAL_CARD_LIMIT }, (_, i) => card(`c${i}`)),
    });
    expect(mergeMural(full, mural({ cards: [card('mais')] }))).toBe(full);
  });
});

describe('o que um jogador pode mudar', () => {
  const table = mural({
    cards: [card('dela'), card('dele', { author: { id: 'bruno', name: 'Bruno' } })],
  });
  const ana = { id: 'ana', name: 'Ana' };

  it('arrasta qualquer cartão, mas só escreve nos dele', () => {
    const allowed = allowedMuralChanges(
      table,
      mural({
        cards: [
          card('dela', { text: 'Meu texto', editedAt: 5 }),
          card('dele', { text: 'Invasão', editedAt: 5, spot: { x: 10, y: 10 }, movedAt: 5 }),
        ],
        removed: ['dele', 'dela', 'inexistente'],
      }),
      ana,
    );
    expect(allowed.cards[0]?.text).toBe('Meu texto');
    expect(allowed.cards[1]).toMatchObject({ text: '', spot: { x: 10, y: 10 } });
    expect(allowed.cards[1]?.author.id).toBe('bruno');
    expect(allowed.removed).toEqual(['dela']);
  });

  it('não coloca cartão em nome de outra pessoa nem liga o que não existe', () => {
    const allowed = allowedMuralChanges(
      table,
      mural({
        cards: [
          card('falso', { author: { id: 'bruno', name: 'Bruno' } }),
          card('novo', { author: { id: 'ana', name: 'Mestre' } }),
        ],
        threads: [thread('dela', 'novo', 1), thread('dela', 'falso', 1)],
      }),
      ana,
    );
    expect(allowed.cards.map((c) => [c.id, c.author.name])).toEqual([['novo', 'Ana']]);
    expect(allowed.threads).toEqual([thread('dela', 'novo', 1)]);
  });
});

describe('fios', () => {
  it('há um fio por par, em qualquer sentido, e cortar vale para todos', () => {
    const base = mural({ cards: [card('a'), card('b')] });
    const tied = setMuralThread(base, 'b', 'a', { label: ' irmãos ' }, 10);
    expect(tied.threads).toEqual([thread('a', 'b', 10, { label: 'irmãos' })]);
    // Um relógio atrasado não impede a mudança de valer.
    const cut = setMuralThread(tied, 'a', 'b', null, 2);
    expect(cut.threads).toEqual([thread('a', 'b', 11, { cut: true })]);
    expect(mergeMural(cut, tied)).toBe(cut);
    expect(MuralSchema.safeParse(cut).success).toBe(true);
    expect(setMuralThread(base, 'a', 'a', {}, 1)).toBe(base);
    expect(setMuralThread(base, 'a', 'sumiu', {}, 1)).toBe(base);
  });
});
