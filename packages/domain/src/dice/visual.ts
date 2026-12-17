import { faceValue, rollDice, type DiceExpression, type DieRoller, type RollResult } from './dice';
import type { RollEntry } from './log';

/** Formas de dado que dá para mostrar em 3D. */
export type DieShape = 'd4' | 'd6' | 'd8' | 'd10' | 'd12' | 'd20';

/** Um dado para a animação: a forma, a face (de 1 a n) que fica para cima e o rótulo dela. */
export interface VisualDie {
  shape: DieShape;
  face: number;
  /** `dezenas`: o d10 das dezenas do d100 (faces 00, 10… 90). */
  tens?: true;
  /** Descartado (ex.: o menor em 4d6kh3): aparece apagado. */
  dropped: boolean;
  /** Dado do sistema: o que vai em cada face (da 1 à n) e a cor fixa, se houver. */
  labels?: string[];
  color?: string;
}

/** Mais dados que isso não cabem na mesa (o resto vira "+N"). */
export const MAX_VISUAL_DICE = 12;

const SHAPES: Record<number, DieShape> = {
  4: 'd4',
  6: 'd6',
  8: 'd8',
  10: 'd10',
  12: 'd12',
  20: 'd20',
};

/** Rótulo de uma face. O d10 mostra 0 na face 10; o das dezenas, 00 a 90. */
export function faceLabel(shape: DieShape, face: number, tens = false): string {
  if (shape !== 'd10') return String(face);
  const digit = face % 10;
  return tens ? `${digit}0`.padStart(2, '0') : String(digit);
}

/**
 * Os dados de uma rolagem, como aparecem na mesa. Um d100 vira dois d10 (dezenas e
 * unidades, 00 + 0 = 100). Dados sem forma (d3, d7…) ficam só no resultado escrito.
 */
export function diceToShow(result: RollEntry['result']): { dice: VisualDie[]; hidden: number } {
  const all: VisualDie[] = [];
  let hidden = 0;
  for (const term of result.terms) {
    if (term.kind !== 'dados') continue;
    for (const die of term.results) {
      const shape = SHAPES[term.sides];
      if (shape && term.custom) {
        all.push({
          shape,
          face: die.value,
          dropped: die.dropped,
          labels: term.custom.faces.map((face) => face.label),
          ...(term.custom.color && { color: term.custom.color }),
        });
      } else if (shape) {
        all.push({ shape, face: die.value, dropped: die.dropped });
      } else if (term.sides === 100) {
        const tens = Math.floor(die.value / 10) % 10;
        const units = die.value % 10;
        all.push({ shape: 'd10', face: tens === 0 ? 10 : tens, tens: true, dropped: die.dropped });
        all.push({ shape: 'd10', face: units === 0 ? 10 : units, dropped: die.dropped });
      } else {
        hidden++;
      }
    }
  }
  return {
    dice: all.slice(0, MAX_VISUAL_DICE),
    hidden: hidden + Math.max(0, all.length - MAX_VISUAL_DICE),
  };
}

const highest: DieRoller = (sides) => sides;

/** Os dados de uma expressão antes de rolar, para a pessoa pegar na mão. */
export function diceInHand(expression: DiceExpression): VisualDie[] {
  const { dice } = diceToShow(rollDice(expression, highest));
  return dice.map((die) => ({ ...die, dropped: false }));
}

/** O menor e o maior total que a rolagem pode dar. */
export function rollRange(expression: DiceExpression): { min: number; max: number } {
  let min = 0;
  let max = 0;
  for (const term of expression) {
    let low = term.kind === 'constante' ? term.value : Infinity;
    let high = term.kind === 'constante' ? term.value : -Infinity;
    if (term.kind === 'dados') {
      const count = term.keep?.count ?? term.count;
      if (term.custom) {
        for (let face = 1; face <= term.sides; face++) {
          low = Math.min(low, faceValue(term, face) * count);
          high = Math.max(high, faceValue(term, face) * count);
        }
      } else [low, high] = [count, count * term.sides];
    }
    min += term.sign > 0 ? low : -high;
    max += term.sign > 0 ? high : -low;
  }
  return { min, max };
}

/** Os dados de uma rolagem só de dados comuns somados (de d4 a d20, sem bônus), ou `null`. */
export function plainDice(result: RollResult): DieShape[] | null {
  const shapes: DieShape[] = [];
  for (const term of result.terms) {
    if (term.kind !== 'dados' || term.custom || term.keep || term.sign < 0) return null;
    const shape = SHAPES[term.sides];
    if (!shape) return null;
    for (let i = 0; i < term.count; i++) shapes.push(shape);
  }
  return shapes;
}
