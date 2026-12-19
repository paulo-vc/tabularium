import { z } from 'zod';
import { IdSchema, LabelSchema, TimestampSchema } from '../schema/primitives';
import { STORY_BODY_LIMIT } from '../story/schema';
import type { FieldDef } from '../template/schema';

/** Quantas anotações uma ficha pode ter. */
export const SHEET_NOTE_LIMIT = 300;
/**
 * Quanto texto a ficha manda ao Mestre em anotações. A ficha inteira precisa caber numa mensagem
 * da sessão, junto com o retrato e os valores.
 */
export const SHARED_NOTES_CHARS = 100_000;

/**
 * Anotação da ficha, de quem joga: uma pista, uma pessoa, um lugar. Começa privada; só com
 * `shared` ela vai para o Mestre.
 *
 * Tem os campos de uma nota da história, para usar a mesma busca, as mesmas ligações
 * (`[[Título]]`) e o mesmo editor.
 */
export const SheetNoteSchema = z.object({
  id: IdSchema,
  title: LabelSchema,
  category: z.string().trim().max(40).optional(),
  body: z.string().max(STORY_BODY_LIMIT),
  /** O Mestre vê. */
  shared: z.boolean(),
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});
export type SheetNote = z.infer<typeof SheetNoteSchema>;

/**
 * As anotações que vão para o Mestre, da mais antiga para a mais nova: as mostradas a ele, até
 * onde couberem.
 */
export function notesForGm(notes: readonly SheetNote[] | undefined): SheetNote[] {
  let room = SHARED_NOTES_CHARS;
  return (notes ?? [])
    .filter((note) => note.shared)
    .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
    .filter((note) => {
      const size = note.title.length + note.body.length;
      if (size > room) return false;
      room -= size;
      return true;
    });
}

/**
 * O campo de texto "Anotações" que os sistemas traziam antes de toda ficha ter a parte de
 * anotações. O que houver nele vira uma anotação ao abrir a ficha.
 */
export const isNotesField = (field: FieldDef): boolean =>
  field.type === 'longtext' && field.key === 'anotacoes' && field.visibility !== 'gm';
