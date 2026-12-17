import { describe, expect, it } from 'vitest';
import {
  FriendSchema,
  isOnline,
  lastSeenText,
  PRESENCE_FRESH_MS,
  sortFriends,
  tableOf,
  type Friend,
} from './schema';

const now = new Date(2026, 11, 17, 15, 0).getTime();
const HOUR = 60 * 60_000;

const friend = (name: string, ago?: number, more: Partial<Friend> = {}): Friend => ({
  code: '7K2M-QX4D-9HTR-W3VB-A6NC',
  status: 'amigo',
  name,
  since: 0,
  requestId: 'p1',
  ...(ago !== undefined && { presence: { at: now - ago, online: true } }),
  ...more,
});

describe('amigos', () => {
  it('o código segue o alfabeto sem letras que se confundem', () => {
    expect(FriendSchema.safeParse(friend('Ana')).success).toBe(true);
    for (const code of ['7K2M-QX4D-9HTR-W3VB', '7K2M-QX4D-9HTR-W3VB-A6NI', 'x']) {
      expect(FriendSchema.safeParse({ ...friend('Ana'), code }).success).toBe(false);
    }
  });

  it('está no app só com notícia recente', () => {
    expect(isOnline(friend('Ana', 60_000), now)).toBe(true);
    expect(isOnline(friend('Ana', PRESENCE_FRESH_MS), now)).toBe(false);
    expect(isOnline(friend('Ana'), now)).toBe(false);
    const left = friend('Ana', 0, { presence: { at: now, online: false } });
    expect(isOnline(left, now)).toBe(false);
  });

  it('a mesa some quando a pessoa sai do app', () => {
    const table = { id: 'A'.repeat(22), name: 'Mesa de Sábado' };
    const at = (ago: number) =>
      friend('Ana', 0, { presence: { at: now - ago, online: true, table } });
    expect(tableOf(at(0), now)).toEqual(table);
    expect(tableOf(at(HOUR), now)).toBeUndefined();
  });

  it('quem está no app vem primeiro; depois, por nome (ou apelido)', () => {
    const list = [
      friend('Caio'),
      friend('Zeca', 0),
      friend('Bia', 0),
      friend('Téo', 0, { nickname: 'Abu' }),
      friend('Ana'),
    ];
    expect(sortFriends(list, now).map((f) => f.name)).toEqual([
      'Téo',
      'Bia',
      'Zeca',
      'Ana',
      'Caio',
    ]);
  });

  it.each([
    [10_000, 'Visto há 1 min'],
    [20 * 60_000, 'Visto há 20 min'],
    [3 * HOUR, 'Visto há 3 h'],
    [20 * HOUR, 'Visto ontem'],
    [3 * 24 * HOUR, 'Visto há 3 dias'],
    [15 * 24 * HOUR, 'Visto há 2 semanas'],
    [90 * 24 * HOUR, 'Visto há 3 meses'],
  ])('há %d ms: %s', (ago, text) => {
    expect(lastSeenText(friend('Ana', ago), now)).toBe(text);
  });
});
