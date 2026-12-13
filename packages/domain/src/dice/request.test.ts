import { describe, expect, it } from 'vitest';
import { computeDerived } from '../sheet/compute';
import { compileTemplate } from '../template/compile';
import type { SystemTemplate } from '../template/schema';
import { checkExpressionFor, checkFields, RollRequestSchema } from './request';

const template: SystemTemplate = {
  id: 'pedido',
  version: '1.0.0',
  name: 'Pedido',
  source: 'local',
  checkDice: '1d20',
  fields: [
    { id: 'agi', key: 'agi', label: 'Agilidade', type: 'number', default: 2, rollsDice: true },
    { id: 'treino', key: 'treino', label: 'Treino', type: 'number', default: 5 },
    {
      id: 'furtividade',
      key: 'furtividade',
      label: 'Furtividade',
      type: 'computed',
      formula: '@treino',
      signed: true,
      checkDiceFrom: 'agi',
    },
    { id: 'pv', key: 'pv', label: 'PV', type: 'computed', formula: '@treino * 2' },
  ],
  layouts: { full: [] },
};

function compiled() {
  const result = compileTemplate(template);
  if (!result.ok) throw new Error('template inválido');
  return result.value;
}

describe('rolagem pedida', () => {
  it('os testes do sistema são os modificadores com sinal e os atributos que rolam dados', () => {
    expect(checkFields(compiled())).toEqual([
      { id: 'agi', label: 'Agilidade' },
      { id: 'furtividade', label: 'Furtividade' },
    ]);
  });

  it('a rolagem do teste sai como a do botão da ficha', () => {
    const c = compiled();
    const values = {};
    const derived = computeDerived(c, values);
    expect(checkExpressionFor(c, values, derived, 'furtividade')).toBe('2d20kh1+5');
    expect(checkExpressionFor(c, values, derived, 'agi')).toBe('2d20kh1');
    expect(checkExpressionFor(c, values, derived, 'pv')).toBeNull();
    expect(checkExpressionFor(c, values, derived, 'inexistente')).toBeNull();
  });

  it('o pedido precisa de alguém para rolar', () => {
    const request = { id: 'p1', at: 1, label: 'Furtividade', sealed: true, to: ['ana'] };
    expect(RollRequestSchema.safeParse(request).success).toBe(true);
    expect(RollRequestSchema.safeParse({ ...request, to: [] }).success).toBe(false);
  });
});
