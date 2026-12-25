import { type RollEntry, type Tracker } from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import { chosenScene, obsRoll, obsTurns } from './obs';

const combatant = (id: string, extra: object = {}) => ({
  id,
  name: id,
  initiative: 10,
  kind: 'npc' as const,
  hidden: false,
  ...extra,
});
const combat = (combatants: ReturnType<typeof combatant>[], activeId: string): Tracker =>
  ({ phase: 'combate', round: 1, activeId, combatants }) as Tracker;

const ROLL = {
  id: 'r1',
  at: 1,
  authorId: 'ana',
  authorName: 'Ana',
  label: 'Percepção',
  secret: false,
  result: { expression: '1d20+5', total: 19, terms: [] },
} as unknown as RollEntry;

describe('cena do OBS', () => {
  it('a ordem do combate não leva ocultos nem PV de criatura', () => {
    const tracker = combat(
      [
        combatant('Faroleiro', { hp: { current: 62, max: 95 } }),
        combatant('Emboscada', { hidden: true }),
      ],
      'Emboscada',
    );
    expect(obsTurns(tracker)).toEqual([
      { id: 'Faroleiro', name: 'Faroleiro', initiative: 10, active: false },
    ]);
    expect(JSON.stringify(obsTurns(tracker))).not.toContain('62');
    expect(obsTurns({ ...tracker, phase: 'preparando' })).toEqual([]);
    expect(obsTurns(null)).toEqual([]);
  });

  it('num combate grande, quem está na vez continua à vista', () => {
    const many = Array.from({ length: 20 }, (_, index) => combatant(`c${index}`));
    for (const active of [0, 1, 9, 19]) {
      const turns = obsTurns(combat(many, `c${active}`));
      expect(turns).toHaveLength(8);
      expect(turns.find((turn) => turn.active)?.id).toBe(`c${active}`);
    }
  });

  it('a rolagem secreta ou lacrada não aparece', () => {
    expect(obsRoll(ROLL, 'Tomé')).toEqual({
      id: 'r1',
      title: 'Tomé, Percepção',
      total: 19,
      expression: '1d20+5',
    });
    expect(obsRoll({ ...ROLL, label: '' })?.title).toBe('Ana');
    expect(obsRoll({ ...ROLL, secret: true })).toBeNull();
    expect(obsRoll({ ...ROLL, sealed: 'lacrada' })).toBeNull();
    expect(obsRoll({ ...ROLL, sealed: 'revelada' })).not.toBeNull();
  });

  it('o que o Mestre desligou nem é mandado à janela', () => {
    const scene = { group: [{ id: 'a', name: 'Ilda' }], turns: [], roll: obsRoll(ROLL) };
    const settings = { group: false, turns: true, roll: false, background: '#00ff00' };
    expect(chosenScene(scene, settings)).toEqual({
      background: '#00ff00',
      group: [],
      turns: [],
      roll: null,
    });
  });
});
