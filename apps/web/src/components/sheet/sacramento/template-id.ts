import type { SheetValues } from '@tabula/domain';

/** O id do sistema: as fichas dele abrem na folha própria. */
export const SACRAMENTO_TEMPLATE_ID = 'sacramento-fan';

export const textOf = (values: SheetValues, id: string): string => {
  const value = values[id];
  return typeof value === 'string' ? value : '';
};
export const numberOf = (values: SheetValues, id: string, fallback = 0): number => {
  const value = values[id];
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
};

/** O lugar de cada Ação e de cada Movimento no turno da mesa, que mostra os dois primeiros. */
export const ACTION_SLOTS = [0, 2, 3, 4] as const;
export const MOVE_SLOTS = [1, 5, 6, 7] as const;

/** O que se ganha ao jogar fora a carta da iniciativa e agir por último. */
export const DISCARDS: Readonly<Record<string, string>> = {
  A: '+1 em Violência',
  K: '+1 Ação de Combate',
  Q: '+1 Movimento',
  J: '+1 de Vida',
};
