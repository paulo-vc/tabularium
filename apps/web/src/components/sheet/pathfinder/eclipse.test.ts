import { CreatureSchema, creatureProblems } from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import { fromEclipse } from './monster-system';
import { readMonster } from './monster';

/** Um monstro como a ficha da Eclipse salva. */
const SAVED = {
  sis: 'pf',
  n: 'Serpente de Sangue',
  tam: 'Miúdo',
  tipo: 'Besta',
  tr: 'Animal',
  nv: 3,
  fn: 'agil',
  grupo: 'Pântano',
  ab: [4, 3, 3, -4, 1, -2],
  ca: 19,
  pv: 62,
  sk: 'Atletismo +10, Intimidação +9',
  fort: 12,
  ref: 9,
  von: 12,
  per: 9,
  se: 'visão no escuro',
  de: '12 m, escalada 9 m',
  im: 'fogo',
  ic: 'medo',
  vu: 'prata 5',
  cd: 23,
  atk: [
    { n: 'Mordida', b: 12, f: '1d10+7', t: 'perfurante', r: '1,5 m', x: '', tr: '' },
    { n: 'Cuspe', b: 12, f: '1d8+6', t: 'ácido', r: '18 m', x: 'Agarrar', tr: 'ágil' },
  ],
  hab: [
    { n: 'Chamar Reforços', k: 'acao', ac: 2, x: 'Uma vez por dia, 1d4 aliados.' },
    { n: 'Casca', k: 'passiva', ac: 0, x: 'Não sente frio.' },
  ],
  lore: 'Foi feito para servir.',
  nota: 'Só morre com prata.',
};

describe('fromEclipse', () => {
  it('traz todos os campos', () => {
    const creature = fromEclipse(SAVED);
    expect(CreatureSchema.safeParse(creature).success).toBe(true);
    if (!creature) return;
    expect(creatureProblems(creature, undefined, undefined)).toEqual([]);
    expect(readMonster(creature)).toMatchObject({
      name: 'Serpente de Sangue',
      level: 3,
      size: 'Minúsculo',
      kind: 'Besta',
      role: 'furtivo',
      group: 'Pântano',
      hp: '62',
      dc: '23',
      stats: {
        CA: '19',
        Fortitude: '+12',
        FOR: '+4',
        INT: '−4',
        Imunidades: 'fogo, medo',
        Fraquezas: 'prata 5',
      },
      attacks: [
        { name: 'Mordida', bonus: '+12', damage: '1d10+7', far: false, type: 'perfurante' },
        { name: 'Cuspe', far: true, reach: '18 m', traits: 'ágil', effect: 'Agarrar' },
      ],
      abilities: [{ when: '2' }, { when: 'passiva' }],
      notes: 'Foi feito para servir.',
      secret: 'Só morre com prata.',
    });
  });
  it('recusa o que é de outro jogo', () => {
    expect(fromEclipse({ ...SAVED, sis: 'op' })).toBeNull();
    expect(fromEclipse('texto')).toBeNull();
  });
});
