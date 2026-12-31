import { FRESH_TURN } from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import { PATHFINDER_TEMPLATE_ID } from '@/components/sheet/pathfinder/rules';
import { VACUO_TEMPLATE_ID } from '@/components/sheet/vacuo/rules';
import { strikeWith, turnKitOf } from './turn-kit';

const kit = turnKitOf(PATHFINDER_TEMPLATE_ID);
if (!kit) throw new Error('Sem ações');
const attack = (notes: string) => ({ id: 'a', name: 'Garra', roll: '1d20+9', notes });

describe('ações das criaturas', () => {
  it('cada ataque gasta uma ação e o seguinte sai pior, menos com arma ágil', () => {
    const first = strikeWith(kit, attack('frágil'), '1d20+9', FRESH_TURN, true);
    expect(first.roll).toBe('1d20+9');
    const once = first.spend(FRESH_TURN);
    expect(once).toMatchObject({ spent: [0], attacks: 1 });
    const second = strikeWith(kit, attack('frágil'), '1d20+9', once, true);
    expect(second.roll).toBe('1d20+9-5');
    const twice = second.spend(once);
    expect(strikeWith(kit, attack('ágil, acuidade'), '1d20+9', twice, true).roll).toBe('1d20+9-8');
  });

  it('dois ataques rolados ao mesmo tempo contam os dois', () => {
    const strike = strikeWith(kit, attack(''), '1d20+9', FRESH_TURN, true);
    expect(strike.spend(strike.spend(FRESH_TURN))).toMatchObject({ spent: [0, 1], attacks: 2 });
  });

  it('fora da vez, o ataque é a reação', () => {
    const turn = { ...FRESH_TURN, spent: [0, 1], attacks: 2 };
    const strike = strikeWith(kit, attack(''), '1d20+9', turn, false);
    expect(strike.roll).toBe('1d20+9');
    expect(strike.spend(turn)).toEqual({ ...turn, reaction: true });
  });

  it('Lento e Atordoado tiram ações', () => {
    expect(kit.lost?.(['Lento 1', 'Atordoado 2', 'Caído'])).toBe(3);
    expect(kit.lost?.(['lento'])).toBe(1);
  });

  it('no Alien, atacar gasta só a ação lenta, e fora da vez não gasta nada', () => {
    const alien = turnKitOf(VACUO_TEMPLATE_ID);
    if (!alien) throw new Error('Sem ações');
    const strike = strikeWith(alien, attack(''), '6dBase', FRESH_TURN, true);
    expect(strike.roll).toBe('6dBase');
    expect(strike.spend(strike.spend(FRESH_TURN))).toMatchObject({ spent: [0] });
    const late = strikeWith(alien, attack(''), '6dBase', FRESH_TURN, false);
    expect(late.spend(FRESH_TURN)).toEqual(FRESH_TURN);
  });
});
