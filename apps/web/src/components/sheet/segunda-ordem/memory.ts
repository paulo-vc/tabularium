import type { SheetValues } from '@tabula/domain';
import type { Ficha } from '@tabula/segunda-ordem';
import { savedSheet } from '../saved-sheet';
import { vitalsOf } from './character';
import type { Kit } from './kit';

/**
 * A última folha lida ou guardada. Enquanto os campos não mudam por fora, ela continua o mesmo
 * objeto: a imagem fica na qualidade original, e o que a pessoa está escrevendo não se mexe.
 */
export class SheetMemory {
  private known: { text: string; vitals: string; sheet: Ficha } | null = null;
  /** A imagem que já está guardada como retrato. */
  private picture = '';

  constructor(private readonly kit: Pick<Kit, 'doTexto' | 'leFicha'>) {}

  /** `blank` monta a folha pelos campos comuns, quando ainda não há uma guardada. */
  read(values: SheetValues, portrait: string, blank: () => object | null = () => null) {
    const text = savedSheet(values);
    const now = vitalsOf(values);
    const vitals = JSON.stringify(now);
    const last = this.known;
    if (last?.text === text) {
      if (last.vitals !== vitals) {
        this.known = { text, vitals, sheet: { ...last.sheet, ...now } };
      }
      return this.known?.sheet ?? null;
    }
    const sheet = text ? this.kit.doTexto(text, portrait, now) : this.kit.leFicha(blank());
    // Chegou pela metade (os campos vêm um a um): fica a última que deu para ler.
    if (!sheet) return text ? (last?.sheet ?? null) : null;
    this.known = { text, vitals, sheet };
    this.picture = sheet.img.u;
    return sheet;
  }

  /** A imagem mudou desde o último retrato guardado? A nova passa a ser a guardada. */
  changePicture(image: string): boolean {
    if (image === this.picture) return false;
    this.picture = image;
    return true;
  }

  keep(values: SheetValues, sheet: Ficha) {
    this.known = { text: savedSheet(values), vitals: JSON.stringify(vitalsOf(values)), sheet };
  }
}
