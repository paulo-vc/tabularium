import type { SheetValues } from '@tabula/domain';

/** Um personagem do arquivo de uma ficha avulsa, com a folha inteira. */
export interface ReadCharacter {
  name: string;
  values: SheetValues;
  /** O retrato do arquivo, ainda no tamanho original. */
  image: Blob | null;
}
export interface ReadFile {
  characters: ReadCharacter[];
  creatures: number;
}
