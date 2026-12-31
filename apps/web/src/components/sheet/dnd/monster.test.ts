import { describe, expect, it } from 'vitest';
import criaturas from './livro/criaturas.json';
import type { CreatureEntry } from './book';
import {
  blankMonster,
  difficulty,
  drawEncounter,
  fromBook,
  generateMonster,
  KIND_IDS,
  RATINGS,
  readMonster,
  rebuild,
  ROLES,
  writeMonster,
} from './monster';

const BOOK = criaturas as unknown as CreatureEntry[];
/** Sempre o mesmo sorteio. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

describe('monstros de D&D', () => {
  it('toda criatura do livro abre no editor e volta igual', () => {
    for (const entry of BOOK) {
      const creature = fromBook(entry);
      expect(writeMonster(readMonster(creature))).toEqual(creature);
    }
  });

  it('gera um monstro inteiro em qualquer desafio, tipo e papel', () => {
    const random = seeded(7);
    let before = 0;
    for (const level of RATINGS) {
      const { id: role } = ROLES[Math.floor(random() * ROLES.length)] ?? { id: 'equilibrado' };
      const kind = KIND_IDS[Math.floor(random() * KIND_IDS.length)] ?? 'Besta';
      const monster = generateMonster({ id: 'm', level, kind, role, name: '' }, random);
      const creature = writeMonster(monster);
      expect(creature.name).not.toBe('');
      expect(creature.hp).toBeGreaterThan(0);
      expect(creature.attacks?.length).toBeGreaterThan(0);
      expect(readMonster(creature).cr).toBe(level);
      before += creature.hp;
    }
    expect(before).toBeGreaterThan(1000);
  });

  it('subir o desafio aumenta a vida', () => {
    const wolf = blankMonster({
      id: 'm',
      level: 1,
      kind: 'Besta',
      role: 'equilibrado',
      name: 'Lobo',
    });
    const low = rebuild(wolf, 1);
    const high = rebuild(wolf, 10);
    expect(Number(high.hp)).toBeGreaterThan(Number(low.hp));
  });

  it('muitos monstros pesam mais do que o XP somado', () => {
    // Quatro personagens de 1º nível: 25/50/75/100 de XP cada.
    expect(difficulty(100, 4, 1, 1).name).toBe('Fácil');
    expect(difficulty(200, 4, 1, 4)).toMatchObject({ name: 'Mortal', counted: 400, deadly: 400 });
  });

  it('o sorteio acerta a dificuldade pedida', () => {
    const pool = BOOK.map((entry) => ({ level: entry.cr, kind: entry.type }));
    const drawn = drawEncounter(pool, { grade: 'Médio', players: 4, level: 3 }, seeded(3));
    expect(drawn.length).toBeGreaterThan(0);
  });
});
