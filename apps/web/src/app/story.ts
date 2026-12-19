import {
  DEFAULT_STORY_COLUMNS,
  err,
  moveStoryNote,
  notesInColumn,
  ok,
  renameLinks,
  sameTitle,
  setStoryThread,
  STORY_CANVAS_REACH,
  STORY_CHAPTER_LIMIT,
  STORY_BODY_LIMIT,
  STORY_COLUMN_LIMIT,
  storyTitleProblem,
  type Issue,
  type Result,
  type StoryChapter,
  type StoryColumn,
  type StoryList,
  type StoryNote,
  type StoryOutline,
  type StoryRepository,
} from '@tabula/domain';
import type { Clock, IdGenerator } from './sheets';

const invalid = (message: string): Result<never, Issue> =>
  err({ code: 'historia-invalida', path: [], message });

export interface NewStoryNote {
  title?: string;
  /** Sem `title`: o título provisório, numerado se já existir ("Nova pista 2"). */
  fresh?: string;
  category?: string;
  body?: string;
  image?: string;
  /** No fim desta coluna do quadro. */
  column?: string;
  /** No fim deste capítulo. */
  chapter?: string;
  /** Neste ponto do canvas. */
  spot?: { x: number; y: number };
}

/**
 * História da campanha, do lado do Mestre: notas ligadas por `[[Título]]`, organizadas em
 * capítulos, nas colunas do quadro e no canvas. Nada daqui vai para a mesa.
 */
export class StoryService {
  constructor(
    private readonly story: StoryRepository,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  /** Em ordem alfabética. */
  async list(campaignId: string): Promise<StoryNote[]> {
    const notes = await this.story.list(campaignId);
    return notes.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR', { numeric: true }));
  }

  /** Nota nova. Sem título, ganha um provisório. */
  async create(
    campaignId: string,
    { title, fresh = 'Nova nota', column, chapter, spot, ...details }: NewStoryNote = {},
  ): Promise<Result<StoryNote, Issue>> {
    const id = this.ids.newId();
    const now = this.clock.now();
    let problem: string | null = null;
    const changed = await this.story.change(campaignId, (notes) => {
      const base =
        fresh
          .replace(/[[\]|]/g, ' ')
          .trim()
          .slice(0, 90) || 'Nova nota';
      let name = title?.trim() ?? base;
      if (title === undefined) {
        for (let n = 2; storyTitleProblem(notes, name); n++) name = `${base} ${n}`;
      }
      problem = storyTitleProblem(notes, name);
      if (problem) return [];
      let note: StoryNote = {
        id,
        title: name,
        body: '',
        ...details,
        ...(spot ? { spot: onCanvas(spot) } : {}),
        createdAt: now,
        updatedAt: now,
      };
      // No fim da lista, só a nota nova muda.
      if (column !== undefined) {
        note = { ...note, place: { column, order: notesInColumn(notes, column).length } };
      }
      if (chapter !== undefined) {
        const order = notesInColumn(notes, chapter, 'chapter').length;
        note = { ...note, chapter: { column: chapter, order } };
      }
      return [note];
    });
    const created = changed.find((note) => note.id === id);
    return created ? ok(created) : invalid(problem ?? 'Não foi possível criar a nota.');
  }

  /** Muda o título e acompanha as ligações das outras notas. */
  async rename(campaignId: string, noteId: string, title: string): Promise<Result<void, Issue>> {
    const name = title.trim();
    let problem: string | null = null;
    await this.story.change(campaignId, (notes) => {
      const note = notes.find((n) => n.id === noteId);
      if (!note || note.title === name) return [];
      problem = storyTitleProblem(notes, name, noteId);
      if (problem) return [];
      return notes.flatMap((n) => {
        const body = renameLinks(n.body, note.title, name);
        if (n.id === noteId) return [this.touch({ ...n, title: name, body: fits(body, n.body) })];
        return body !== n.body && body.length <= STORY_BODY_LIMIT ? [{ ...n, body }] : [];
      });
    });
    return problem ? invalid(problem) : ok(undefined);
  }

  async update(
    campaignId: string,
    noteId: string,
    changes: { body?: string; category?: string },
  ): Promise<void> {
    await this.story.change(campaignId, (notes) => {
      const note = notes.find((n) => n.id === noteId);
      if (!note) return [];
      const { category: current, ...rest } = note;
      const category = (changes.category ?? current)?.trim();
      return [
        this.touch({
          ...rest,
          ...(category ? { category } : {}),
          body: (changes.body ?? note.body).slice(0, STORY_BODY_LIMIT),
        }),
      ];
    });
  }

  /** Leva o cartão para uma coluna (no fim, sem `index`); `null` tira a nota do quadro. */
  async move(
    campaignId: string,
    noteId: string,
    column: string | null,
    index?: number,
  ): Promise<void> {
    await this.story.change(campaignId, (notes) => moveStoryNote(notes, noteId, column, index));
  }

  /** Leva a nota para um capítulo (no fim, sem `index`); `null` a deixa fora dos capítulos. */
  async moveToChapter(
    campaignId: string,
    noteId: string,
    chapter: string | null,
    index?: number,
  ): Promise<void> {
    await this.story.change(campaignId, (notes) =>
      moveStoryNote(notes, noteId, chapter, index, 'chapter'),
    );
  }

  /** Põe o cartão num ponto do canvas; `null` o tira de lá (a nota e os fios ficam). */
  async place(
    campaignId: string,
    noteId: string,
    spot: { x: number; y: number } | null,
  ): Promise<void> {
    await this.story.change(campaignId, (notes) =>
      notes
        .filter((note) => note.id === noteId)
        .map(({ spot: _spot, ...note }) => (spot ? { ...note, spot: onCanvas(spot) } : note)),
    );
  }

  /** Liga duas notas com um fio, muda o que está escrito nele ou, com `null`, o tira. */
  async thread(
    campaignId: string,
    from: string,
    to: string,
    thread: { label?: string } | null,
  ): Promise<void> {
    await this.story.change(campaignId, (notes) => setStoryThread(notes, from, to, thread));
  }

  /** A imagem da galeria que ilustra a nota; `null` a tira. */
  async illustrate(campaignId: string, noteId: string, image: string | null): Promise<void> {
    await this.story.change(campaignId, (notes) =>
      notes
        .filter((note) => note.id === noteId)
        .map(({ image: _image, ...note }) => (image ? { ...note, image } : note)),
    );
  }

  async delete(campaignId: string, noteId: string): Promise<void> {
    await this.story.delete(campaignId, noteId);
  }

  async columns(campaignId: string): Promise<StoryColumn[]> {
    return (await this.outline(campaignId)).columns;
  }

  async outline(campaignId: string): Promise<StoryOutline> {
    return (
      (await this.story.getOutline(campaignId)) ?? {
        columns: [...DEFAULT_STORY_COLUMNS],
        chapters: [],
      }
    );
  }

  async addChapter(campaignId: string, name: string): Promise<Result<void, Issue>> {
    return this.changeChapters(campaignId, (chapters) => [
      ...chapters,
      { id: this.ids.newId(), name: name.trim() },
    ]);
  }

  async renameChapter(
    campaignId: string,
    chapterId: string,
    name: string,
  ): Promise<Result<void, Issue>> {
    return this.changeChapters(campaignId, (chapters) =>
      chapters.map((c) => (c.id === chapterId ? { ...c, name: name.trim() } : c)),
    );
  }

  async moveChapter(
    campaignId: string,
    chapterId: string,
    step: -1 | 1,
  ): Promise<Result<void, Issue>> {
    return this.changeChapters(campaignId, (chapters) => shifted(chapters, chapterId, step));
  }

  /** Apaga o capítulo. As notas dele ficam fora dos capítulos. */
  async deleteChapter(campaignId: string, chapterId: string): Promise<Result<void, Issue>> {
    const result = await this.changeChapters(campaignId, (chapters) =>
      chapters.filter((c) => c.id !== chapterId),
    );
    if (result.ok) await this.emptyList(campaignId, chapterId, 'chapter');
    return result;
  }

  async addColumn(campaignId: string, name: string): Promise<Result<void, Issue>> {
    return this.changeColumns(campaignId, (columns) => [
      ...columns,
      { id: this.ids.newId(), name: name.trim() },
    ]);
  }

  async renameColumn(
    campaignId: string,
    columnId: string,
    name: string,
  ): Promise<Result<void, Issue>> {
    return this.changeColumns(campaignId, (columns) =>
      columns.map((c) => (c.id === columnId ? { ...c, name: name.trim() } : c)),
    );
  }

  async moveColumn(
    campaignId: string,
    columnId: string,
    step: -1 | 1,
  ): Promise<Result<void, Issue>> {
    return this.changeColumns(campaignId, (columns) => shifted(columns, columnId, step));
  }

  /** Apaga a coluna. As notas dela saem do quadro, mas continuam em Notas. */
  async deleteColumn(campaignId: string, columnId: string): Promise<Result<void, Issue>> {
    const result = await this.changeColumns(campaignId, (columns) =>
      columns.filter((c) => c.id !== columnId),
    );
    if (result.ok) await this.emptyList(campaignId, columnId, 'place');
    return result;
  }

  /** Tira da coluna (ou do capítulo) todas as notas. */
  private async emptyList(campaignId: string, id: string, list: StoryList): Promise<void> {
    await this.story.change(campaignId, (notes) =>
      notes
        .filter((note) => note[list]?.column === id)
        .flatMap((note) => moveStoryNote(notes, note.id, null, undefined, list)),
    );
  }

  private async changeChapters(
    campaignId: string,
    change: (chapters: StoryChapter[]) => StoryChapter[],
  ): Promise<Result<void, Issue>> {
    const outline = await this.outline(campaignId);
    const chapters = change(outline.chapters);
    if (chapters.length > STORY_CHAPTER_LIMIT) {
      return invalid(`A história pode ter até ${STORY_CHAPTER_LIMIT} capítulos.`);
    }
    if (chapters.some((c) => !c.name || c.name.length > 100)) {
      return invalid('O nome do capítulo precisa ter de 1 a 100 caracteres.');
    }
    await this.story.saveOutline(campaignId, { ...outline, chapters });
    return ok(undefined);
  }

  private async changeColumns(
    campaignId: string,
    change: (columns: StoryColumn[]) => StoryColumn[],
  ): Promise<Result<void, Issue>> {
    const outline = await this.outline(campaignId);
    const columns = change(outline.columns);
    if (columns.length === 0) return invalid('O quadro precisa de pelo menos uma coluna.');
    if (columns.length > STORY_COLUMN_LIMIT) {
      return invalid(`O quadro pode ter até ${STORY_COLUMN_LIMIT} colunas.`);
    }
    if (columns.some((c) => !c.name || c.name.length > 40)) {
      return invalid('O nome da coluna precisa ter de 1 a 40 caracteres.');
    }
    if (columns.some((c, i) => columns.some((d, j) => j < i && sameTitle(c.name, d.name)))) {
      return invalid('Já existe uma coluna com esse nome.');
    }
    await this.story.saveOutline(campaignId, { ...outline, columns });
    return ok(undefined);
  }

  private touch(note: StoryNote): StoryNote {
    return { ...note, updatedAt: Math.max(this.clock.now(), note.updatedAt) };
  }
}

/** O texto novo, se couber numa nota; senão, o de antes. */
const fits = (body: string, before: string) => (body.length <= STORY_BODY_LIMIT ? body : before);

/** O item uma posição antes ou depois, se houver lugar. */
function shifted<T extends { id: string }>(items: readonly T[], id: string, step: -1 | 1): T[] {
  const from = items.findIndex((item) => item.id === id);
  const to = from + step;
  const next = [...items];
  const [item] = from >= 0 && to >= 0 && to < next.length ? next.splice(from, 1) : [];
  if (item) next.splice(to, 0, item);
  return next;
}

const onCanvas = ({ x, y }: { x: number; y: number }) => ({ x: coordinate(x), y: coordinate(y) });
const coordinate = (value: number) =>
  Math.round(Math.max(-STORY_CANVAS_REACH, Math.min(STORY_CANVAS_REACH, value)));
