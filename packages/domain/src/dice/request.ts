import { z } from 'zod';
import { IdSchema, LabelSchema, LIMITS } from '../schema/primitives';
import { checkDiceCount, stepDiceSides } from '../sheet/check';
import type { DerivedValues } from '../sheet/compute';
import type { SheetValues } from '../sheet/schema';
import type { CompiledTemplate } from '../template/compile';
import { checkExpression, parseDice, stepDiceExpression } from './dice';

/**
 * Rolagem pedida pelo Mestre: um teste da ficha ("Furtividade") que cada jogador escolhido
 * rola no próprio aparelho. A DT, se houver, fica só com o Mestre (não viaja).
 */
export const RollRequestSchema = z.object({
  id: IdSchema,
  at: z.number().int().nonnegative(),
  /** O teste, como aparece para a mesa: "Furtividade". */
  label: z.string().min(1).max(120),
  /** Campo do sistema que o jogador rola (o teste da ficha dele). */
  fieldId: IdSchema.optional(),
  /** Lacrada: cada um vê só o próprio resultado até o Mestre revelar. */
  sealed: z.boolean(),
  /** Quem rola (IDs dos jogadores). */
  to: z.array(IdSchema).min(1).max(LIMITS.members),
});
export type RollRequest = z.infer<typeof RollRequestSchema>;

/**
 * Rolagem lacrada: o que a mesa sabe dela antes da revelação. O resultado não viaja, só o
 * compromisso (`commitment`, SHA-256 do resultado com um segredo de quem rolou). Na revelação,
 * quem rolou manda o resultado e o segredo, e o Mestre confere que batem com o lacre: ninguém
 * vê antes, e quem rolou não consegue trocar o resultado depois.
 */
export const RollSealSchema = z.object({
  /** O mesmo ID da rolagem que vai aparecer no registro depois da revelação. */
  id: IdSchema,
  at: z.number().int().nonnegative(),
  authorId: IdSchema,
  authorName: LabelSchema,
  label: z.string().max(120),
  /** O pedido do Mestre que esta rolagem responde, se for o caso. */
  requestId: IdSchema.optional(),
  /** SHA-256, em hexadecimal. */
  commitment: z.string().regex(/^[0-9a-f]{64}$/),
});
export type RollSeal = z.infer<typeof RollSealSchema>;

/** Um teste que o Mestre pode pedir: um campo do sistema que a ficha rola. */
export interface CheckField {
  id: string;
  label: string;
}

/**
 * Os testes do sistema, na ordem da ficha: modificadores com sinal (perícias, atributos de
 * D&D) e números que são a quantidade de dados (atributos da Ordem Paranormal).
 */
export function checkFields(compiled: CompiledTemplate): CheckField[] {
  return compiled.template.fields
    .filter(
      (field) =>
        (field.type === 'computed' &&
          (field.signed === true || field.rollDiceFrom !== undefined)) ||
        (field.type === 'number' && field.rollsDice === true) ||
        (field.type === 'select' && field.display === 'dado' && field.rollsDice === true),
    )
    .map((field) => ({ id: field.id, label: field.label }));
}

/**
 * A rolagem do teste de um campo nesta ficha, como o botão da ficha faria ("1d20+5",
 * "3d20kh1", "1d8+1d6"). `null` se o campo não é um teste ou o valor não pode ser calculado agora.
 */
export function checkExpressionFor(
  compiled: CompiledTemplate,
  values: SheetValues,
  derived: DerivedValues,
  fieldId: string,
): string | null {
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
  if (field?.type === 'computed' && field.signed === true) {
    const result = derived.computed[fieldId];
    modifier = result?.ok ? result.value : null;
  } else if (field?.type === 'number' && field.rollsDice === true) {
    modifier = 0;
  }
  if (modifier === null || !Number.isFinite(modifier)) return null;
  const expression = checkExpression(
    compiled.template.checkDice ?? '1d20',
    Math.trunc(modifier),
    'normal',
    checkDiceCount(compiled, values, derived, fieldId),
    compiled.template.lowerIsBetter === true,
  );
  return parseDice(expression, compiled.template.dice).ok ? expression : null;
}
