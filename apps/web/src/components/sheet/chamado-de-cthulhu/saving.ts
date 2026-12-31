import { emTexto, type Criado, type Ficha } from '@tabula/chamado-de-cthulhu';
import { SHEET_MAX, splitSheet, type Changes } from '../saved-sheet';
import { commonValues } from './character';

/** O que gravar de uma ficha. `null` se ela não couber. O retrato fica à parte, no app. */
export function changesOf(sheet: Ficha, made: Criado): Changes | null {
  const saved = emTexto({ ...sheet, img: '' }, made);
  if (saved.length > SHEET_MAX) return null;
  // Os números por último: é deles que o aviso "o Mestre alterou sua ficha" fala.
  return { ...splitSheet(saved), ...commonValues(sheet, made) };
}

export const TOO_BIG = {
  description:
    'Tire fotos do quadro ou a imagem de fundo do tema. A última mudança não foi guardada.',
};
