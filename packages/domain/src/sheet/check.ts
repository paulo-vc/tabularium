import { supportsRollMode } from '../dice/dice';
import type { CompiledTemplate } from '../template/compile';
import type { DerivedValues } from './compute';
import type { SheetValues } from './schema';

/**
 * Quantos dados o teste de um campo rola (`checkDiceFrom`): o valor do campo de origem na
 * ficha, ou `undefined` (um dado só, como de costume).
 */
export function checkDiceCount(
  compiled: CompiledTemplate,
  values: SheetValues,
  derived: DerivedValues,
  fieldId: string,
): number | undefined {
  const field = compiled.fieldsById.get(fieldId);
  // Um número que rola dados (o atributo da Ordem Paranormal): o próprio valor.
  if (field?.type === 'number' && field.rollsDice) {
    const value = values[field.id] ?? field.default ?? 0;
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  }
  if (field?.type !== 'computed' || field.checkDiceFrom === undefined) return undefined;
  const source = compiled.fieldsById.get(field.checkDiceFrom);
  if (source?.type === 'computed') {
    const result = derived.computed[source.id];
    return result?.ok ? result.value : undefined;
  }
  if (source?.type === 'number') {
    const value = values[source.id] ?? source.default ?? 0;
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  }
  return undefined;
}

/** Número de faces representado por um campo de dado de passo (escolha, número ou calculado). */
function fieldDieSides(
  compiled: CompiledTemplate,
  values: SheetValues,
  derived: DerivedValues,
  fieldId: string,
): number | undefined {
  const field = compiled.fieldsById.get(fieldId);
  if (!field) return undefined;
  if (field.type === 'select' && !field.multiple) {
    const raw = values[field.id] ?? field.default;
    // Sem escolha ainda, o dado de passo vale o primeiro, que é o que a ficha mostra.
    const option =
      field.options.find((item) => item.value === raw) ??
      (field.display === 'dado' ? field.options[0] : undefined);
    const faces = option?.number;
    return faces !== undefined && Number.isInteger(faces) && faces >= 2 ? faces : undefined;
  }
  if (field.type === 'number') {
    const raw = values[field.id] ?? field.default;
    return typeof raw === 'number' && Number.isInteger(raw) && raw >= 2 ? raw : undefined;
  }
  if (field.type === 'computed') {
    const result = derived.computed[field.id];
    return result?.ok && Number.isInteger(result.value) && result.value >= 2
      ? result.value
      : undefined;
  }
  return undefined;
}

/**
 * Faces dos dados de passo de um campo: um dado para `select` com `display: "dado"`, ou a lista
 * de dados em `rollDiceFrom` (ex.: `[8, 6]` para atributo d8 + perícia d6).
 */
export function stepDiceSides(
  compiled: CompiledTemplate,
  values: SheetValues,
  derived: DerivedValues,
  fieldId: string,
): number[] | undefined {
  const field = compiled.fieldsById.get(fieldId);
  if (!field) return undefined;
  if (field.type === 'select' && field.display === 'dado') {
    const faces = fieldDieSides(compiled, values, derived, field.id);
    return faces === undefined ? undefined : [faces];
  }
  if (field.type !== 'computed' || field.rollDiceFrom === undefined) return undefined;
  const sides: number[] = [];
  for (const sourceId of field.rollDiceFrom) {
    const faces = fieldDieSides(compiled, values, derived, sourceId);
    if (faces === undefined) return undefined;
    sides.push(faces);
  }
  return sides.length > 0 ? sides : undefined;
}

/** O sistema usa dados de passo (ex.: Ordem Paranormal 2, Savage Worlds)? */
export function usesStepDice(compiled: CompiledTemplate): boolean {
  return compiled.template.fields.some(
    (field) =>
      (field.type === 'select' && field.display === 'dado') ||
      (field.type === 'computed' && field.rollDiceFrom !== undefined),
  );
}

/**
 * A escolha antes de rolar é só por passo (−1 / +1)? Não é, se o sistema também tem testes de um
 * dado só (1d20): aí valem vantagem e desvantagem, e só os dados de passo mudam de passo.
 */
export function rollsOnlyStepDice(compiled: CompiledTemplate): boolean {
  if (!usesStepDice(compiled)) return false;
  if (!supportsRollMode(compiled.template.checkDice ?? '1d20')) return true;
  return !compiled.template.fields.some(
    (field) =>
      (field.type === 'computed' && field.signed === true && field.rollDiceFrom === undefined) ||
      (field.type === 'number' && field.rollsDice === true) ||
      (field.type === 'list' && field.attack !== undefined && field.attack.roll === undefined),
  );
}
