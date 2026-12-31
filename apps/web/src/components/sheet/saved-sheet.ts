import type { FieldValue, SheetValues } from '@tabula/domain';

/*
 * As folhas que têm um formato só delas moram inteiras em campos de texto ("folha", "folha_2"…).
 * Os números que a mesa usa ficam também nos campos comuns do sistema.
 */
export type Changes = Record<string, FieldValue>;
const TEXT_MAX = 10_000;
export const PARTS = 30;
export const SHEET_FIELDS = Array.from({ length: PARTS }, (_, index) =>
  index ? `folha_${index + 1}` : 'folha',
);
export const SHEET_MAX = TEXT_MAX * PARTS;

export function splitSheet(saved: string): Changes {
  let rest = saved;
  return Object.fromEntries(
    SHEET_FIELDS.map((id) => {
      // Sem cortar um emoji ao meio.
      const cut = /[\ud800-\udbff]/.test(rest.charAt(TEXT_MAX - 1)) ? TEXT_MAX - 1 : TEXT_MAX;
      const part = rest.slice(0, cut);
      rest = rest.slice(cut);
      return [id, part];
    }),
  );
}

export const textOf = (values: SheetValues, id: string): string => {
  const value = values[id];
  return typeof value === 'string' ? value : '';
};
export const savedSheet = (values: SheetValues): string =>
  SHEET_FIELDS.map((id) => textOf(values, id)).join('');

export const changesFrom = (values: SheetValues, next: Changes): [string, FieldValue][] =>
  Object.entries(next).filter(
    ([id, value]) => JSON.stringify(values[id] ?? '') !== JSON.stringify(value),
  );
