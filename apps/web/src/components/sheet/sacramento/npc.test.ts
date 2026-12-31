import { CreatureSchema, parseDice } from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import sacramento from '../../../../../../packages/templates/community/sacramento.json';
import {
  dangerOf,
  drawEncounter,
  FAMES,
  generateNpc,
  KIND_IDS,
  readNpc,
  rebuild,
  ROLES,
  writeNpc,
} from './npc';

const wish = { id: 'novo', level: 3, kind: '', role: '', name: '' };

describe('NPCs de Sacramento', () => {
  it('gera de toda fama, tipo e papel, e o que gera se lê de volta igual', () => {
    for (const level of FAMES)
      for (const kind of KIND_IDS)
        for (const { id: role } of ROLES) {
          const npc = generateNpc({ ...wish, level, kind, role });
          const creature = writeNpc(npc);
          expect(CreatureSchema.safeParse(creature).success).toBe(true);
          expect(npc.attacks.length + npc.abilities.length).toBeGreaterThan(0);
          for (const { roll } of creature.attacks) if (roll) expect(parseDice(roll).ok).toBe(true);
          const { source: _a, ...read } = readNpc(creature);
          const { source: _b, ...made } = npc;
          expect(read).toEqual(made);
        }
  });

  it('subir a fama refaz os números e deixa os textos', () => {
    const npc = { ...generateNpc({ ...wish, level: 1, role: 'casca' }), story: 'Minha' };
    const next = rebuild(npc, 5);
    expect(Number(next.hp)).toBeGreaterThan(Number(npc.hp));
    expect(next).toMatchObject({ story: 'Minha', name: npc.name });
  });

  it('os prontos do sistema passam pela área sem mudar', () => {
    for (const creature of sacramento.bestiary) {
      const read = CreatureSchema.parse(creature);
      expect(writeNpc(readNpc(read))).toEqual(read);
    }
  });

  it('o encontro sorteado tem o perigo pedido', () => {
    const pool = sacramento.bestiary.map((one) => {
      const creature = CreatureSchema.parse(one);
      return { level: readNpc(creature).fame, kind: creature.kind ?? '' };
    });
    const drawn = drawEncounter(pool, 'Tiroteio', 4);
    expect(drawn.length).toBeGreaterThan(0);
    expect(dangerOf(0, 4)).toBe('Sossego');
  });
});
