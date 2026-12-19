import { checkExpression, parseDice, stepDiceExpression } from '../dice/dice';
import { checkDiceCount, stepDiceSides } from '../sheet/check';
import type { DerivedValues } from '../sheet/compute';
import type { SheetValues } from '../sheet/schema';
import type { CompiledTemplate } from '../template/compile';

/**
 * Rolagem de iniciativa de uma ficha: o dado dos testes do sistema mais o modificador do
 * campo de iniciativa (ex.: "1d20+2"), ou dados de passo (ex.: "1d8+1d6"). `null` se o sistema
 * não define iniciativa (ex.: Daggerheart) ou se o modificador não pode ser calculado agora.
 */
export function initiativeExpression(
  compiled: CompiledTemplate,
  values: SheetValues,
  derived: DerivedValues,
): string | null {
  const fieldId = compiled.template.initiative;
  if (fieldId === undefined) return null;
  const field = compiled.fieldsById.get(fieldId);
  const stepSides = stepDiceSides(compiled, values, derived, fieldId);
  if (stepSides !== undefined) {
    let modifier = 0;
    if (field?.type === 'computed') {
      const result = derived.computed[fieldId];
      if (!result?.ok || !Number.isFinite(result.value)) return null;
      modifier = Math.trunc(result.value);
    }
    const expression = stepDiceExpression(stepSides, modifier);
    return parseDice(expression, compiled.template.dice).ok ? expression : null;
  }
  let modifier: number | null = null;
  if (field?.type === 'computed') {
    const result = derived.computed[fieldId];
    modifier = result?.ok ? result.value : null;
  } else if (field?.type === 'number') {
    const value = values[fieldId];
    modifier = typeof value === 'number' ? value : (field.default ?? 0);
  }
  if (modifier === null || !Number.isFinite(modifier)) return null;
  // Na Ordem Paranormal, a iniciativa rola tantos d20 quanto a Agilidade.
  const expression = checkExpression(
    compiled.template.checkDice ?? '1d20',
    Math.trunc(modifier),
    'normal',
    checkDiceCount(compiled, values, derived, fieldId),
    compiled.template.lowerIsBetter === true,
  );
  return parseDice(expression, compiled.template.dice).ok ? expression : null;
}

export { parseInitiativeInput, type InitiativeInput } from './input';
