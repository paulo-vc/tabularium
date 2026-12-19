import { z } from 'zod';
import { findCodexPage, sameTitle } from '../codex/schema';
import { IdSchema, LabelSchema, TimestampSchema } from '../schema/primitives';

/** Tamanho máximo do texto de uma nota. */
export const STORY_BODY_LIMIT = 20_000;
/** Quantas colunas o quadro pode ter. */
export const STORY_COLUMN_LIMIT = 12;
/** Quantos capítulos a história pode ter. */
export const STORY_CHAPTER_LIMIT = 100;
/** Quantos fios podem sair de uma nota. */
export const STORY_THREAD_LIMIT = 50;
/** Até onde um cartão pode ir no canvas, para cada lado do centro. */
export const STORY_CANVAS_REACH = 20_000;

/** O lugar de uma nota numa lista: uma coluna do quadro ou um capítulo. */
const SlotSchema = z.object({ column: IdSchema, order: z.number().int().nonnegative() });
const CoordinateSchema = z.number().int().min(-STORY_CANVAS_REACH).max(STORY_CANVAS_REACH);

/** Fio que liga o cartão de uma nota ao de outra no canvas. Guardado na nota de onde ele sai. */
export const StoryThreadSchema = z.object({
  to: IdSchema,
  /** O que liga as duas (ex.: "irmãos", "mentiu para"). */
  label: z.string().trim().min(1).max(60).optional(),
});
export type StoryThread = z.infer<typeof StoryThreadSchema>;

/**
 * Nota da história, do Mestre: uma cena, uma pessoa, um lugar, uma ideia. Nunca sai do
 * aparelho dele. O texto usa a formatação do códice, e `[[Título]]` liga uma nota a outra.
 *
 * É a mesma nota em todo lugar: `chapter` a põe num capítulo, `place` numa coluna do quadro e
 * `spot` no canvas. Sair de um deles não apaga a nota.
 * Os campos têm os nomes de uma página do códice, para usar a mesma busca e o mesmo leitor.
 */
export const StoryNoteSchema = z.object({
  id: IdSchema,
  title: LabelSchema,
  /** Agrupa as notas na lista (ex.: "Cena", "Pessoa"). */
  category: z.string().trim().max(40).optional(),
  body: z.string().max(STORY_BODY_LIMIT),
  place: SlotSchema.optional(),
  /** O capítulo (`column`) e a posição nele. */
  chapter: SlotSchema.optional(),
  /** Canto superior esquerdo do cartão no canvas. */
  spot: z.object({ x: CoordinateSchema, y: CoordinateSchema }).optional(),
  threads: z.array(StoryThreadSchema).max(STORY_THREAD_LIMIT).optional(),
  /** Imagem da galeria da campanha que ilustra o cartão. */
  image: IdSchema.optional(),
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});
export type StoryNote = z.infer<typeof StoryNoteSchema>;

export const StoryColumnSchema = z.object({ id: IdSchema, name: z.string().trim().min(1).max(40) });
export type StoryColumn = z.infer<typeof StoryColumnSchema>;
export const StoryColumnsSchema = z.array(StoryColumnSchema).min(1).max(STORY_COLUMN_LIMIT);

export const StoryChapterSchema = z.object({
  id: IdSchema,
  name: z.string().trim().min(1).max(100),
});
export type StoryChapter = z.infer<typeof StoryChapterSchema>;
export const StoryChaptersSchema = z.array(StoryChapterSchema).max(STORY_CHAPTER_LIMIT);

/** O que organiza as notas de uma campanha: as colunas do quadro e os capítulos. */
export const StoryOutlineSchema = z.object({
  columns: StoryColumnsSchema,
  chapters: StoryChaptersSchema.default([]),
});
export type StoryOutline = z.infer<typeof StoryOutlineSchema>;

/** As colunas de um quadro em que ninguém mexeu. */
export const DEFAULT_STORY_COLUMNS: readonly StoryColumn[] = [
  { id: 'ideias', name: 'Ideias' },
  { id: 'preparar', name: 'Preparar' },
  { id: 'em-jogo', name: 'Em jogo' },
  { id: 'feito', name: 'Feito' },
];

/** Onde uma nota tem um lugar numa lista: no quadro (`place`) ou num capítulo (`chapter`). */
export type StoryList = 'place' | 'chapter';

/** As notas de uma coluna (ou de um capítulo), na ordem. */
export const notesInColumn = (
  notes: readonly StoryNote[],
  column: string,
  list: StoryList = 'place',
): StoryNote[] =>
  notes
    .filter((note) => note[list]?.column === column)
    .sort(
      (a, b) =>
        (a[list]?.order ?? 0) - (b[list]?.order ?? 0) ||
        a.createdAt - b.createdAt ||
        a.id.localeCompare(b.id),
    );

/**
 * Leva uma nota para uma posição de uma coluna ou capítulo (contada sem ela), ou a tira dali
 * com `column: null`. @returns só as notas que mudaram.
 */
export function moveStoryNote(
  notes: readonly StoryNote[],
  noteId: string,
  column: string | null,
  index = Infinity,
  list: StoryList = 'place',
): StoryNote[] {
  const note = notes.find((n) => n.id === noteId);
  if (!note) return [];
  if (column === null) {
    if (!note[list]) return [];
    const { [list]: _slot, ...rest } = note;
    return [rest];
  }
  const cards = notesInColumn(notes, column, list).filter((n) => n.id !== noteId);
  cards.splice(Math.max(0, Math.min(index, cards.length)), 0, note);
  return cards.flatMap((card, order) =>
    card[list]?.column === column && card[list].order === order
      ? []
      : [{ ...card, [list]: { column, order } }],
  );
}

/** Um fio entre dois cartões que estão no canvas. `label` falta nas ligações do texto. */
export interface StoryCanvasLink {
  from: string;
  to: string;
  label?: string | undefined;
  /** `fio`: posto pelo Mestre. `texto`: vem de um `[[Título]]` escrito na nota. */
  kind: 'fio' | 'texto';
}

/**
 * O que liga os cartões do canvas: os fios e, entre cartões sem fio, as ligações do texto. Um
 * par aparece uma vez só, e fios para notas apagadas ou fora do canvas não aparecem.
 */
export function storyCanvasLinks(notes: readonly StoryNote[]): StoryCanvasLink[] {
  const pinned = notes.filter((note) => note.spot);
  const links = new Map<string, StoryCanvasLink>();
  const add = (link: StoryCanvasLink) => {
    const key = [link.from, link.to].sort().join(' ');
    if (link.from !== link.to && !links.has(key)) links.set(key, link);
  };
  for (const note of pinned) {
    for (const { to, label } of note.threads ?? []) {
      if (pinned.some((other) => other.id === to)) add({ from: note.id, to, label, kind: 'fio' });
    }
  }
  for (const note of pinned) {
    for (const title of linkedTitles(note.body)) {
      const target = findCodexPage(pinned, title);
      if (target) add({ from: note.id, to: target.id, kind: 'texto' });
    }
  }
  return [...links.values()];
}

/**
 * Põe ou muda o fio entre duas notas, sem diferenciar de qual ele sai; `null` o tira.
 * @returns só as notas que mudaram.
 */
export function setStoryThread(
  notes: readonly StoryNote[],
  from: string,
  to: string,
  thread: { label?: string } | null,
): StoryNote[] {
  if (from === to || !notes.some((note) => note.id === to)) return [];
  // Um fio que já existe no outro sentido continua saindo de onde saía.
  const reversed = notes.some(
    (note) => note.id === to && note.threads?.some((other) => other.to === from),
  );
  const [source, target] = reversed ? [to, from] : [from, to];
  const note = notes.find((n) => n.id === source);
  if (!note) return [];
  const { threads = [], ...rest } = note;
  const label = thread?.label?.trim();
  const others = threads.filter((other) => other.to !== target);
  // Fios para notas apagadas saem quando a nota muda.
  const next = [
    ...others.filter((other) => notes.some((n) => n.id === other.to)),
    ...(thread ? [{ to: target, ...(label ? { label } : {}) }] : []),
  ];
  if (next.length > STORY_THREAD_LIMIT) return [];
  return [next.length > 0 ? { ...rest, threads: next } : rest];
}

/** Quantas palavras um texto tem, sem contar as marcas de formatação. */
export const wordCount = (body: string): number =>
  // O x de uma tarefa feita não é uma palavra.
  (
    body
      .replace(/^(\s*(?:[-*]|\d{1,3}[.)])\s+)\[[xX]\]/gm, '$1')
      .match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []
  ).length;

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
