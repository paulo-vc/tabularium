import { doTexto, type Ficha } from '@tabula/oblivio';
import type { SheetValues } from '@tabula/domain';
import { savedSheet } from '../saved-sheet';
import { vitalsOf } from './character';

/**
 * A última ficha lida ou escrita. Só lê o texto de novo quando ele muda por fora: assim, quem está
 * escrevendo não perde o lugar.
 */
export class SheetMemory {
  private known: { text: string; vitals: string; sheet: Ficha } | null = null;
  /** A imagem que já está guardada como retrato. */
  private picture = '';

  read(values: SheetValues, portrait: string): Ficha | null {
    const text = savedSheet(values);
    if (!text) return null;
    const now = vitalsOf(values);
    const vitals = JSON.stringify(now);
    const last = this.known;
    if (last?.text === text && last.vitals === vitals) return last.sheet;
    const read = last?.text === text ? last.sheet : doTexto(text, portrait);
    // Chegou pela metade (os campos vêm um a um): fica a última que deu para ler.
    if (!read) return last?.sheet ?? null;
    const sheet = { ...read, ...now };
    if (last?.text !== text) this.picture = sheet.portrait;
    this.known = { text, vitals, sheet };
    return sheet;
  }

  keep(values: SheetValues, sheet: Ficha) {
    this.known = { text: savedSheet(values), vitals: JSON.stringify(vitalsOf(values)), sheet };
  }

  /** A imagem mudou desde o último retrato guardado? A nova passa a ser a guardada. */
  changePicture(image: string): boolean {
    if (image === this.picture) return false;
    this.picture = image;
    return true;
  }
}
