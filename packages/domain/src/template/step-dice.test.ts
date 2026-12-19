import { describe, expect, it } from 'vitest';
import { checkExpressionFor, checkFields } from '../dice/request';
import { initiativeExpression } from '../initiative/roll';
import { rollsOnlyStepDice, stepDiceSides, usesStepDice } from '../sheet/check';
import { computeDerived } from '../sheet/compute';
import type { SystemTemplate } from './schema';
import { validateTemplate } from './validate';

const DICE_OPTIONS = [
  { value: 'd4', label: 'd4', number: 4 },
  { value: 'd6', label: 'd6', number: 6 },
  { value: 'd8', label: 'd8', number: 8 },
  { value: 'd10', label: 'd10', number: 10 },
  { value: 'd12', label: 'd12', number: 12 },
];

const STEP_TEMPLATE: SystemTemplate = {
  id: 'teste-passo',
  version: '1.0.0',
  name: 'Teste de passo',
  source: 'local',
  initiative: 'reflexos',
  fields: [
    {
      id: 'fisico',
      key: 'fisico',
      label: 'Físico',
      type: 'select',
      display: 'dado',
      rollsDice: true,
      options: DICE_OPTIONS,
      default: 'd8',
    },
    {
      id: 'luta_dado',
      key: 'luta_dado',
      label: 'Luta — dado',
      type: 'select',
      display: 'dado',
      options: DICE_OPTIONS,
      default: 'd6',
    },
    {
      id: 'luta',
      key: 'luta',
      label: 'Luta',
      type: 'computed',
      formula: '0',
      rollDiceFrom: ['fisico', 'luta_dado'],
    },
    {
      id: 'reflexos_dado',
      key: 'reflexos_dado',
      label: 'Reflexos — dado',
      type: 'select',
      display: 'dado',
      options: DICE_OPTIONS,
      default: 'd4',
    },
    {
      id: 'reflexos',
      key: 'reflexos',
      label: 'Reflexos',
      type: 'computed',
      formula: '0',
      rollDiceFrom: ['fisico', 'reflexos_dado'],
    },
    {
      id: 'armas',
      key: 'armas',
      label: 'Armas',
      type: 'list',
      attack: { roll: 'teste', damage: 'dano' },
      itemFields: [
        { id: 'nome', key: 'nome', label: 'Arma', type: 'text' },
        { id: 'teste', key: 'teste', label: 'Teste', type: 'dice' },
        { id: 'dano', key: 'dano', label: 'Dano', type: 'dice' },
      ],
    },
  ],
  layouts: {
    full: [
      {
        kind: 'section',
        title: 'Ficha',
        columns: 2,
        children: [
          { kind: 'field', fieldId: 'fisico' },
          { kind: 'field', fieldId: 'luta_dado' },
          { kind: 'field', fieldId: 'luta' },
          { kind: 'field', fieldId: 'reflexos_dado' },
          { kind: 'field', fieldId: 'reflexos' },
          { kind: 'field', fieldId: 'armas' },
        ],
      },
    ],
  },
};

describe('dados de passo (step dice)', () => {
  it('valida, calcula expressões de teste, pedido do Mestre e iniciativa', () => {
    const compiled = validateTemplate(STEP_TEMPLATE);
    expect(compiled.ok).toBe(true);
    if (!compiled.ok) return;

    const c = compiled.value;
    expect(usesStepDice(c)).toBe(true);
    expect(checkFields(c).map((f) => f.id)).toEqual(['fisico', 'luta', 'reflexos']);

    const values = { fisico: 'd10', luta_dado: 'd6' };
    const derived = computeDerived(c, values);
    expect(stepDiceSides(c, values, derived, 'fisico')).toEqual([10]);
    expect(stepDiceSides(c, values, derived, 'luta')).toEqual([10, 6]);
    expect(checkExpressionFor(c, values, derived, 'fisico')).toBe('1d10');
    expect(checkExpressionFor(c, values, derived, 'luta')).toBe('1d10+1d6');
    expect(initiativeExpression(c, values, derived)).toBe('1d10+1d4');
  });

  it('sem opção inicial, vale o primeiro dado, que é o que a ficha mostra', () => {
    const compiled = validateTemplate({
      ...STEP_TEMPLATE,
      fields: STEP_TEMPLATE.fields.map((field) => {
        if (field.type !== 'select') return field;
        const { default: _, ...rest } = field;
        return rest;
      }),
    });
    if (!compiled.ok) throw new Error('template inválido');
    const c = compiled.value;
    for (const values of [{}, { fisico: '', luta_dado: '' }]) {
      const derived = computeDerived(c, values);
      expect(stepDiceSides(c, values, derived, 'luta')).toEqual([4, 4]);
    }
  });

  it('com testes comuns de um dado só, a escolha continua sendo vantagem', () => {
    const only = validateTemplate(STEP_TEMPLATE);
    const mixed = validateTemplate({
      ...STEP_TEMPLATE,
      fields: [
        ...STEP_TEMPLATE.fields,
        { id: 'sorte', key: 'sorte', label: 'Sorte', type: 'computed', formula: '2', signed: true },
      ],
    });
    if (!only.ok || !mixed.ok) throw new Error('template inválido');
    expect(rollsOnlyStepDice(only.value)).toBe(true);
    expect(usesStepDice(mixed.value)).toBe(true);
    expect(rollsOnlyStepDice(mixed.value)).toBe(false);
  });

  it('recusa dado de passo sem número de faces ou com múltipla escolha', () => {
    const bad = validateTemplate({
      ...STEP_TEMPLATE,
      fields: [
        {
          id: 'fisico',
          key: 'fisico',
          label: 'Físico',
          type: 'select',
          display: 'dado',
          multiple: true,
          options: [{ value: 'd6', label: 'd6' }],
        },
      ],
      initiative: undefined,
      layouts: { full: [] },
    });
    expect(bad.ok).toBe(false);
    if (bad.ok) return;
    expect(bad.error.some((i) => i.code === 'dado-de-passo-invalido')).toBe(true);
  });

  it('recusa attack sem bonus nem roll e roll que não seja campo dice', () => {
    const noAttackField = validateTemplate({
      ...STEP_TEMPLATE,
      fields: [
        {
          id: 'armas',
          key: 'armas',
          label: 'Armas',
          type: 'list',
          attack: { damage: 'dano' },
          itemFields: [{ id: 'dano', key: 'dano', label: 'Dano', type: 'dice' }],
        },
      ],
      initiative: undefined,
      layouts: { full: [] },
    });
    expect(noAttackField.ok).toBe(false);

    const wrongRollType = validateTemplate({
      ...STEP_TEMPLATE,
      fields: [
        {
          id: 'armas',
          key: 'armas',
          label: 'Armas',
          type: 'list',
          attack: { roll: 'nome' },
          itemFields: [{ id: 'nome', key: 'nome', label: 'Nome', type: 'text' }],
        },
      ],
      initiative: undefined,
      layouts: { full: [] },
    });
    expect(wrongRollType.ok).toBe(false);
    if (wrongRollType.ok) return;
    expect(wrongRollType.error.some((i) => i.code === 'ataque-invalido')).toBe(true);
  });
});
