import { emTexto, type Ficha } from '@tabula/oblivio';
import { SHEET_MAX, splitSheet, type Changes } from '../saved-sheet';
import { commonValues } from './character';

/** O que gravar de uma ficha. `null` se ela não couber. O retrato fica à parte, no app. */
export function changesOf(sheet: Ficha): Changes | null {
  const saved = emTexto({ ...sheet, portrait: '' });
  if (saved.length > SHEET_MAX) return null;
  // Os números por último: é deles que o aviso "o Mestre alterou sua ficha" fala.
  return { ...splitSheet(saved), ...commonValues(sheet) };
}

export const TOO_BIG = {
  description: 'Tire a foto de fundo ou as fotos dos itens. A última mudança não foi guardada.',
};
