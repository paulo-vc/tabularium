import {
  DEFAULT_STORY_COLUMNS,
  err,
  moveStoryNote,
  ok,
  renameLinks,
  sameTitle,
  STORY_BODY_LIMIT,
  STORY_COLUMN_LIMIT,
  storyTitleProblem,
  type Issue,
  type Result,
  type StoryColumn,
  type StoryNote,
  type StoryRepository,
} from '@tabula/domain';
import type { Clock, IdGenerator } from './sheets';

const invalid = (message: string): Result<never, Issue> =>
  err({ code: 'historia-invalida', path: [], message });

/**
 * História da campanha, do lado do Mestre: notas ligadas por `[[Título]]` e o quadro, em que
 * cada cartão é uma nota. Nada daqui vai para a mesa.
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

  /** Nota nova. Sem título, ganha um provisório ("Nova nota 2"). */
  async create(
    campaignId: string,
    { title, column }: { title?: string; column?: string } = {},
  ): Promise<Result<StoryNote, Issue>> {
    const id = this.ids.newId();
    const now = this.clock.now();
    let problem: string | null = null;
    const changed = await this.story.change(campaignId, (notes) => {
      let name = title?.trim() ?? 'Nova nota';
      if (title === undefined) {
        for (let n = 2; storyTitleProblem(notes, name); n++) name = `Nova nota ${n}`;
      }
      problem = storyTitleProblem(notes, name);
      if (problem) return [];
      const note: StoryNote = { id, title: name, body: '', createdAt: now, updatedAt: now };
      return column === undefined ? [note] : moveStoryNote([...notes, note], id, column);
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

  async delete(campaignId: string, noteId: string): Promise<void> {
    await this.story.delete(campaignId, noteId);
  }

  async columns(campaignId: string): Promise<StoryColumn[]> {
    return (await this.story.getColumns(campaignId)) ?? [...DEFAULT_STORY_COLUMNS];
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
    return this.changeColumns(campaignId, (columns) => {
      const from = columns.findIndex((c) => c.id === columnId);
      const to = from + step;
      const next = [...columns];
      const [column] = from >= 0 && to >= 0 && to < next.length ? next.splice(from, 1) : [];
      if (column) next.splice(to, 0, column);
      return next;
    });
  }

  /** Apaga a coluna. As notas dela saem do quadro, mas continuam em Notas. */
  async deleteColumn(campaignId: string, columnId: string): Promise<Result<void, Issue>> {
    const result = await this.changeColumns(campaignId, (columns) =>
      columns.filter((c) => c.id !== columnId),
    );
    if (!result.ok) return result;
    await this.story.change(campaignId, (notes) =>
      notes
        .filter((note) => note.place?.column === columnId)
        .flatMap((note) => moveStoryNote(notes, note.id, null)),
    );
    return result;
  }

  private async changeColumns(
    campaignId: string,
    change: (columns: StoryColumn[]) => StoryColumn[],
  ): Promise<Result<void, Issue>> {
    const columns = change(await this.columns(campaignId));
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
    await this.story.saveColumns(campaignId, columns);
    return ok(undefined);
  }

  private touch(note: StoryNote): StoryNote {
    return { ...note, updatedAt: Math.max(this.clock.now(), note.updatedAt) };
  }
}

/** O texto novo, se couber numa nota; senão, o de antes. */
const fits = (body: string, before: string) => (body.length <= STORY_BODY_LIMIT ? body : before);
