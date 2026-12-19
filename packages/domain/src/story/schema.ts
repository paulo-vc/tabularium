import { z } from 'zod';
import { findCodexPage, sameTitle } from '../codex/schema';
import { IdSchema, LabelSchema, TimestampSchema } from '../schema/primitives';

/** Tamanho máximo do texto de uma nota. */
export const STORY_BODY_LIMIT = 20_000;
/** Quantas colunas o quadro pode ter. */
export const STORY_COLUMN_LIMIT = 12;

/**
 * Nota da história, do Mestre: uma cena, uma pessoa, um lugar, uma ideia. Nunca sai do
 * aparelho dele. O texto usa a formatação do códice, e `[[Título]]` liga uma nota a outra.
 *
 * Um cartão do quadro é a própria nota, com `place`; sem `place`, ela só aparece em Notas.
 * Os campos têm os nomes de uma página do códice, para usar a mesma busca e o mesmo leitor.
 */
export const StoryNoteSchema = z.object({
  id: IdSchema,
  title: LabelSchema,
  /** Agrupa as notas na lista (ex.: "Cena", "Pessoa"). */
  category: z.string().trim().max(40).optional(),
  body: z.string().max(STORY_BODY_LIMIT),
  place: z.object({ column: IdSchema, order: z.number().int().nonnegative() }).optional(),
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});
export type StoryNote = z.infer<typeof StoryNoteSchema>;

export const StoryColumnSchema = z.object({ id: IdSchema, name: z.string().trim().min(1).max(40) });
export type StoryColumn = z.infer<typeof StoryColumnSchema>;
export const StoryColumnsSchema = z.array(StoryColumnSchema).min(1).max(STORY_COLUMN_LIMIT);

/** As colunas de um quadro em que ninguém mexeu. */
export const DEFAULT_STORY_COLUMNS: readonly StoryColumn[] = [
  { id: 'ideias', name: 'Ideias' },
  { id: 'preparar', name: 'Preparar' },
  { id: 'em-jogo', name: 'Em jogo' },
  { id: 'feito', name: 'Feito' },
];

/** Os cartões de uma coluna, na ordem. */
export const notesInColumn = (notes: readonly StoryNote[], column: string): StoryNote[] =>
  notes
    .filter((note) => note.place?.column === column)
    .sort(
      (a, b) =>
        (a.place?.order ?? 0) - (b.place?.order ?? 0) ||
        a.createdAt - b.createdAt ||
        a.id.localeCompare(b.id),
    );

/**
 * Leva uma nota para uma posição de uma coluna (contada sem ela), ou a tira do quadro com
 * `column: null`. @returns só as notas que mudaram.
 */
export function moveStoryNote(
  notes: readonly StoryNote[],
  noteId: string,
  column: string | null,
  index = Infinity,
): StoryNote[] {
  const note = notes.find((n) => n.id === noteId);
  if (!note) return [];
  if (column === null) {
    if (!note.place) return [];
    const { place: _place, ...rest } = note;
    return [rest];
  }
  const cards = notesInColumn(notes, column).filter((n) => n.id !== noteId);
  cards.splice(Math.max(0, Math.min(index, cards.length)), 0, note);
  return cards.flatMap((card, order) =>
    card.place?.column === column && card.place.order === order
      ? []
      : [{ ...card, place: { column, order } }],
  );
}

const LINK = /\[\[([^\]|]{1,100})(\|[^\]]{1,100})?\]\]/g;

/** Os títulos que um texto cita com `[[Título]]`. */
export const linkedTitles = (body: string): string[] =>
  [...body.matchAll(LINK)].map((match) => (match[1] ?? '').trim());

/** As notas que citam esta. */
export const notesLinkingTo = (notes: readonly StoryNote[], target: StoryNote): StoryNote[] =>
  notes.filter(
    (note) =>
      note.id !== target.id &&
      linkedTitles(note.body).some((title) => sameTitle(title, target.title)),
  );

/** Troca o título citado nas ligações de um texto, mantendo o texto próprio delas. */
export const renameLinks = (body: string, from: string, to: string): string =>
  body.replace(LINK, (link, title: string, label: string | undefined) =>
    sameTitle(title, from) ? `[[${to}${label ?? ''}]]` : link,
  );

/** O que impede uma nota de ter este título, ou `null`. */
export function storyTitleProblem(
  notes: readonly StoryNote[],
  title: string,
  noteId?: string,
): string | null {
  const wanted = title.trim();
  if (!wanted) return 'Dê um título à nota.';
  if (wanted.length > 100) return 'O título pode ter até 100 caracteres.';
  // Estes caracteres quebrariam a ligação `[[Título]]`.
  if (/[[\]|]/.test(wanted)) return 'O título não pode ter [, ] ou |.';
  const others = notes.filter((note) => note.id !== noteId);
  return findCodexPage(others, wanted) ? `Já existe uma nota chamada "${wanted}".` : null;
}
