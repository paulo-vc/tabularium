import { CreatureSchema, creatureProblems, type Creature } from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import { SKILLS as DND_SKILLS } from '../dnd/book';
import { dndMonsters } from '../dnd/monster-system';
import { pathfinderMonsters } from '../pathfinder/monster-system';
import { SKILLS as PF_SKILLS } from '../pathfinder/rules';
import { SKILLS as SPACE_SKILLS } from '../vacuo/catalog';
import { vacuoMonsters } from '../vacuo/monster-system';
import {
  generatePerson,
  glyphOfTrade,
  isPerson,
  joinPerson,
  readyPeople,
  splitPerson,
  type People,
} from './person';

const GAMES = [
  ['D&D', dndMonsters(undefined), DND_SKILLS.map(({ name }) => name), '1d20', []],
  ['Pathfinder', pathfinderMonsters(undefined), PF_SKILLS.map(({ name }) => name), '1d20', []],
  [
    'AlienRPG',
    vacuoMonsters(undefined),
    SPACE_SKILLS.map(([, name]) => name),
    '1d6',
    [{ id: 'Base', name: 'Base', faces: Array.from({ length: 6 }, () => ({ label: '' })) }],
  ],
] as const;

describe.each(GAMES)('os NPCs de %s', (_name, system, skills, checkDice, dice) => {
  const people = system.people as People;
  const valid = (creature: Creature) => {
    expect(CreatureSchema.safeParse(creature).error?.issues ?? []).toEqual([]);
    // Os dados do sistema mudam de um para o outro: só interessa se o que o app rola é válido.
    if (dice.length === 0) expect(creatureProblems(creature, checkDice, [])).toEqual([]);
  };

  it('os prontos são sempre os mesmos, valem no bestiário e têm quem são', () => {
    const ready = readyPeople(people);
    expect(ready).toHaveLength(people.cast.stars.length);
    expect(readyPeople(people)).toEqual(ready);
    for (const creature of ready) {
      valid(creature);
      const { person } = splitPerson(creature);
      expect(Object.values(person ?? {}).every(Boolean)).toBe(true);
      expect(system.kindOf(creature)).toBe(people.kind);
    }
  });

  it('cada ofício gera alguém, e o bônus de aliado é de uma perícia do jogo', () => {
    for (const trade of people.cast.trades) {
      const creature = generatePerson(people, { id: 'x', trade: trade.id, level: null, name: '' });
      valid(creature);
      expect(system.levelOf(creature)).toBe(people.levels[trade.strength]);
      expect(splitPerson(creature).person?.trade).toBe(trade.name);
      expect(glyphOfTrade(people, creature)).toBe(trade.glyph);
      const [skill = '?'] = /(?<=^\+1 em ).+(?= enquanto)/.exec(
        splitPerson(creature).person?.ally ?? '',
      ) ?? ['?'];
      expect([...skills, 'Percepção']).toContain(skill);
      expect(system.roles.map(({ id }) => id)).toContain(trade.role);
    }
  });

  it('guardar e ler de volta não perde nada, e dá para deixar de ser NPC', () => {
    const [creature] = readyPeople(people) as [Creature];
    const copy = JSON.parse(JSON.stringify(creature)) as Creature;
    const { person, rest } = splitPerson(copy);
    expect(joinPerson(rest, person)).toEqual(creature);
    expect(rest.text).not.toContain('Segredo');
    expect(isPerson(joinPerson(rest, null))).toBe(false);
  });
});

it('um monstro comum não vira NPC', () => {
  const wolf = { id: 'l', name: 'Lobo', hp: 5, stats: [], attacks: [], text: '## Papel\nBruto' };
  expect(splitPerson(wolf)).toEqual({ person: null, rest: wolf });
});
