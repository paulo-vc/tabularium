import {
  creatureProblems,
  CreatureSchema,
  SystemTemplateSchema,
  type Creature,
} from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import json from '../../../../../../packages/templates/community/pathfinder-2e.json';
import {
  blankMonster,
  changeKind,
  generateMonster,
  KIND_IDS,
  LEVELS,
  readMonster,
  readyAbility,
  rebuild,
  ROLES,
  writeMonster,
} from './monster';

const template = SystemTemplateSchema.parse(json);
const book = template.bestiary ?? [];
/** Sorteio que se repete. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const wish = { id: 'x', level: 5, kind: '', role: '', name: '' } as const;
const valid = (creature: Creature) => {
  expect(CreatureSchema.safeParse(creature).error?.issues ?? []).toEqual([]);
  expect(creatureProblems(creature, template.checkDice, template.dice)).toEqual([]);
};
const stat = (creature: Creature, label: string) =>
  creature.stats.find((one) => one.label === label)?.value;

describe('criador de monstros', () => {
  it('abre e grava cada criatura do sistema sem perder nada', () => {
    for (const creature of book) {
      const again = writeMonster(readMonster(creature));
      // A ordem das características e dos parágrafos pode mudar; o conteúdo, não.
      const sorted = ({ stats, attacks, text = '', ...rest }: Creature) => ({
        ...rest,
        stats: [...stats].sort((a, b) => a.label.localeCompare(b.label)),
        attacks: [...attacks].sort((a, b) => a.id.localeCompare(b.id)),
        text: text.split(/\n{2,}/).sort(),
      });
      expect(sorted(again)).toEqual(sorted(creature));
    }
  });

  it('abre em campos quase todo ataque do livro, com a penalidade do ágil', () => {
    const attacks = book.flatMap((creature) => readMonster(creature).attacks);
    expect(attacks.filter(({ notes }) => notes !== undefined).length).toBeLessThan(
      attacks.length / 10,
    );
    const [claw] = generateMonster({ ...wish, kind: 'Besta', role: 'bruto' }, () => 0.9).attacks;
    const creature = writeMonster({
      ...blankMonster(wish),
      attacks: [{ ...(claw as NonNullable<typeof claw>), bonus: '+15', traits: 'ágil, acuidade' }],
    });
    expect(creature.attacks[0]?.notes).toContain('2º ataque +11, 3º +7.');
  });

  it('gera criaturas válidas em todos os níveis, tipos e papéis', () => {
    const random = seeded(7);
    for (const level of LEVELS) {
      for (const kind of KIND_IDS) {
        for (const { id: role } of ROLES) {
          const monster = generateMonster({ ...wish, level, kind, role }, random);
          const creature = writeMonster(monster);
          valid(creature);
          expect(readMonster(creature)).toEqual(monster);
        }
      }
    }
  });

  it('segue as tabelas do livro e o papel', () => {
    const at = (role: string) => writeMonster(blankMonster({ ...wish, role }));
    expect(at('equilibrado')).toMatchObject({
      kind: 'Nível 5 · Médio · fera',
      hp: 75,
      attacks: [{ roll: '1d20+15' }],
    });
    expect(stat(at('equilibrado'), 'CA')).toBe('22');
    expect(stat(at('tanque'), 'CA')).toBe('25');
    expect(at('bruto').hp).toBe(94);
    expect(stat(at('bruto'), 'Fortitude')).toBe('+15');
  });

  it('refaz os números no nível novo e deixa o que foi escrito à mão', () => {
    const first = blankMonster({ ...wish, kind: 'Dragão' });
    const monster = {
      ...first,
      abilities: [
        readyAbility('sopro', first, 'frio'),
        { ...readyAbility('aura', first), text: 'Do meu jeito, CD 10.' },
      ],
    };
    const next = rebuild(monster, 10);
    expect(next.stats.CA).toBe('30');
    expect(next.abilities[0]?.text).toBe(
      'Cone de 9 m: 11d6 de frio, Reflexos básico CD 29. Só de novo depois de 1d4 rodadas.',
    );
    expect(next.abilities[0]?.damage).toBe('11d6');
    expect(next.abilities[1]?.text).toBe('Do meu jeito, CD 10.');
  });

  it('trocar o tipo troca só os traços dele', () => {
    const monster = {
      ...blankMonster({ ...wish, kind: 'Ínfero' }),
      traits: 'ínfero, profano, fogo',
    };
    expect(changeKind(monster, 'Fada').traits).toBe('fada, fogo');
  });

  it('entende sinais e passa o que é comprido para o texto', () => {
    const monster = blankMonster(wish);
    const long = Array.from({ length: 12 }, (_, index) => `efeito ${index}`).join(', ');
    const creature = writeMonster({
      ...monster,
      stats: { ...monster.stats, Vontade: '8', DES: '-1', Imunidades: long },
    });
    valid(creature);
    expect(stat(creature, 'Vontade')).toBe('+8');
    expect(stat(creature, 'DES')).toBe('−1');
    expect(readMonster(creature).stats.Imunidades).toBe(long);
  });
});
