import { z } from 'zod';
import { CardSchema } from '../duel/duel';

/** Ações por turno que um sistema pode ter. */
export const TURN_SLOTS = 8;

/** O que alguém já gastou no turno dele. */
export const TurnSpentSchema = z.object({
  /** As ações gastas, pela posição (0 é a primeira). */
  spent: z
    .array(
      z
        .number()
        .int()
        .min(0)
        .max(TURN_SLOTS - 1),
    )
    .max(TURN_SLOTS),
  reaction: z.boolean(),
  /** Ataques feitos, nos sistemas em que o seguinte sai pior. */
  attacks: z.number().int().min(0).max(99),
  /** A ficha já resolveu o que acontece no começo e no fim do turno (condições, escudo). */
  started: z.boolean().optional(),
  ended: z.boolean().optional(),
});
export type TurnSpent = z.infer<typeof TurnSpentSchema>;

export const FRESH_TURN: TurnSpent = { spent: [], reaction: false, attacks: 0 };

/** Gasta as primeiras `count` ações livres, de `total`. */
export function spendActions(turn: TurnSpent, count: number, total: number): TurnSpent {
  const free = Array.from({ length: total }, (_, slot) => slot).filter(
    (slot) => !turn.spent.includes(slot),
  );
  return { ...turn, spent: [...turn.spent, ...free.slice(0, Math.max(0, count))] };
}
/** Gasta uma ação, ou a devolve. */
export const toggleAction = (turn: TurnSpent, slot: number): TurnSpent => ({
  ...turn,
  spent: turn.spent.includes(slot)
    ? turn.spent.filter((one) => one !== slot)
    : [...turn.spent, slot],
});

/** O que o jogador manda ao Mestre no combate: as ações dele, a carta, ou que terminou a vez. */
export const TurnActionSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('gasto'), turn: TurnSpentSchema }),
  /** A carta da iniciativa; `spent`, gasta por um bônus. */
  z.object({ kind: z.literal('carta'), card: CardSchema, spent: z.boolean() }),
  z.object({ kind: z.literal('passar'), round: z.number().int().min(1) }),
]);
export type TurnAction = z.infer<typeof TurnActionSchema>;
