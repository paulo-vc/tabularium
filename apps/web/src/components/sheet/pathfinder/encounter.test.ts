import type { Creature } from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import {
  adjustCreature,
  adjustedLevel,
  budget,
  creatureLevel,
  creatureTraits,
  creatureXp,
  drawEncounter,
  THREATS,
  threatOf,
} from './encounter';

const goblin: Creature = {
  id: 'pf2-goblin',
  name: 'Goblin',
  kind: 'Nível −1 · Pequeno · humanoide, goblin',
  hp: 6,
  initiative: '+2',
  stats: [
    { label: 'Nível', value: '−1' },
    { label: 'CA', value: '16 (18 com escudo)' },
    { label: 'Vontade', value: '−1' },
    { label: 'FOR', value: '+0' },
  ],
  attacks: [
    {
      id: 'h1',
      name: 'Corta-cão',
      roll: '1d20+7',
      damage: '1d6',
      notes: 'Corpo a corpo. 2º ataque +3, 3º −1. Vontade CD 14.',
    },
  ],
  text: '**Sentidos:** faro 9 m.\n\n**Perícias:** Acrobatismo +5, Natureza −1.',
};

describe('encontro', () => {
  it('lê nível e traços', () => {
    expect(creatureLevel(goblin)).toBe(-1);
    expect(creatureTraits(goblin)).toEqual(['humanoide', 'goblin']);
  });
  it('XP pela diferença de nível, e a ameaça pelo tamanho do grupo', () => {
    expect([-5, -4, 0, 2, 4, 7].map((level) => creatureXp(level + 5, 5))).toEqual([
      0, 10, 40, 80, 160, 160,
    ]);
    expect(THREATS.map((threat) => budget(threat, 5))).toEqual([50, 80, 100, 150, 200]);
    expect(threatOf(0, 4)).toBe('Vazio');
    expect(threatOf(80, 4)).toBe('Moderada');
    expect(threatOf(90, 4)).toBe('Severa');
    expect(threatOf(170, 4)).toBe('Além da extrema');
  });
  it('elite soma 2 em testes, CA, CD e dano', () => {
    const elite = adjustCreature(goblin, 'elite');
    expect(elite).toMatchObject({
      name: 'Goblin elite',
      kind: 'Nível 1 · Pequeno · humanoide, goblin',
      hp: 16,
      initiative: '+4',
      stats: [{ value: '1' }, { value: '18 (18 com escudo)' }, { value: '+1' }, { value: '+0' }],
      attacks: [
        {
          roll: '1d20+9',
          damage: '1d6+2',
          notes: 'Corpo a corpo. 2º ataque +5, 3º +1. Vontade CD 16.',
        },
      ],
      text: '**Sentidos:** faro 9 m.\n\n**Perícias:** Acrobatismo +7, Natureza +1.',
    });
    expect(adjustCreature(goblin, 'normal')).toBe(goblin);
  });
  it('fraco tira 2, e os PV nunca passam de 1 para baixo', () => {
    expect(adjustCreature(goblin, 'fraco')).toMatchObject({
      hp: 1,
      attacks: [{ roll: '1d20+5', damage: '1d6-2' }],
    });
    expect([adjustedLevel(1, 'fraco'), adjustedLevel(5, 'fraco')]).toEqual([-1, 4]);
  });
  it('sorteia um encontro da ameaça pedida, só com criaturas perto do grupo', () => {
    const pool = [-1, 1, 2, 3, 5, 12].map((level) => ({ level, traits: ['fera'] }));
    for (const threat of ['Baixa', 'Moderada', 'Severa', 'Extrema']) {
      const drawn = drawEncounter(pool, { threat, players: 4, level: 3 });
      const xp = drawn.reduce((sum, { one, count }) => sum + creatureXp(one.level, 3) * count, 0);
      expect(threatOf(xp, 4)).toBe(threat);
      expect(drawn.every(({ one }) => one.level < 8)).toBe(true);
    }
    expect(drawEncounter(pool, { threat: 'Baixa', players: 4, level: 20 })).toEqual([]);
  });
});
