import type { SheetValues } from '@tabula/domain';

/** O id do sistema: as fichas dele abrem na folha própria. */
export const DND_TEMPLATE_ID = 'masmorras-5e-srd';

export const textOf = (values: SheetValues, id: string): string => {
  const value = values[id];
  return typeof value === 'string' ? value : '';
};
export const numberOf = (values: SheetValues, id: string, fallback = 0): number => {
  const value = values[id];
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
};
