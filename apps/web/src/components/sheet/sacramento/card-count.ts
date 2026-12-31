import type { SheetValues } from '@tabula/domain';
import { libraryOf } from './book';
import { homebrewText, readCharacter, readHomebrew } from './character';
import { sheetOf } from './rules';

/** Quantas cartas a ficha puxa na iniciativa, para ficar com uma. */
export const cardCount = (values: SheetValues) =>
  Math.min(3, sheetOf(readCharacter(values), libraryOf(readHomebrew(homebrewText(values)))).cards);
