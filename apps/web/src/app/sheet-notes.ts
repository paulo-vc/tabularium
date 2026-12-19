import {
  err,
  notesForGm,
  ok,
  renameLinks,
  SHEET_NOTE_LIMIT,
  STORY_BODY_LIMIT,
  storyTitleProblem,
  type Issue,
  type Result,
  type SheetNote,
  type SheetRepository,
} from '@tabula/domain';
import type { Clock, IdGenerator } from './sheets';

const invalid = (message: string): Result<never, Issue> =>
  err({ code: 'anotacao-invalida', path: ['notes'], message });

export interface NewSheetNote {
  title?: string;
  /** Sem `title`: o título provisório, numerado se já existir ("Nova pista 2"). */
  fresh?: string;
  category?: string;
}

/** Anotações da ficha, ligadas por `[[Título]]`. Privadas até quem joga mostrar ao Mestre. */
export class SheetNoteService {
  constructor(
    private readonly sheets: SheetRepository,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  /** Anotação nova, privada. */
  async create(
    sheetId: string,
    { title, fresh = 'Nova anotação', category }: NewSheetNote = {},
  ): Promise<Result<SheetNote, Issue>> {
    const now = this.clock.now();
    const id = this.ids.newId();
    let problem: string | null = null;
    const created: SheetNote[] = [];
    await this.change(sheetId, (notes) => {
      if (notes.length >= SHEET_NOTE_LIMIT) {
        problem = `A ficha pode ter até ${SHEET_NOTE_LIMIT} anotações.`;
        return null;
      }
      let name = title?.trim() ?? fresh;
      if (title === undefined) {
        for (let n = 2; storyTitleProblem(notes, name); n++) name = `${fresh} ${n}`;
      }
      problem = storyTitleProblem(notes, name);
      if (problem) return null;
      created.push({
        id,
        title: name,
        ...(category ? { category } : {}),
        body: '',
        shared: false,
        createdAt: now,
        updatedAt: now,
      });
      return [...notes, ...created];
    });
    return created[0] ? ok(created[0]) : invalid(problem ?? 'Ficha não encontrada.');
  }

  /** Muda o título e acompanha as ligações das outras anotações. */
  async rename(sheetId: string, noteId: string, title: string): Promise<Result<void, Issue>> {
    const name = title.trim();
    let problem: string | null = null;
    await this.change(sheetId, (notes) => {
      const note = notes.find((n) => n.id === noteId);
      if (!note || note.title === name) return null;
      problem = storyTitleProblem(notes, name, noteId);
      if (problem) return null;
      return notes.map((n) => {
        const linked = renameLinks(n.body, note.title, name);
        const body = linked.length <= STORY_BODY_LIMIT ? linked : n.body;
        return n.id === noteId ? this.touch({ ...n, title: name, body }) : { ...n, body };
      });
    });
    return problem ? invalid(problem) : ok(undefined);
  }

  /** Muda o texto ou o tipo; um tipo vazio o tira. */
  async update(
    sheetId: string,
    noteId: string,
    changes: { body?: string; category?: string },
  ): Promise<void> {
    await this.change(sheetId, (notes) =>
      notes.map((note) => {
        if (note.id !== noteId) return note;
        const { category: current, ...rest } = note;
        const category = (changes.category ?? current)?.trim();
        return this.touch({
          ...rest,
          ...(category ? { category } : {}),
          body: (changes.body ?? note.body).slice(0, STORY_BODY_LIMIT),
        });
      }),
    );
  }

  /** Mostra ao Mestre, ou volta a esconder. */
  async share(sheetId: string, noteId: string, shared: boolean): Promise<Result<void, Issue>> {
    let fits = true;
    await this.change(sheetId, (notes) => {
      const next = notes.map((note) => (note.id === noteId ? { ...note, shared } : note));
      // Mostrar esta não pode tirar outra da vista do Mestre.
      fits = !shared || notesForGm(next).length === next.filter((note) => note.shared).length;
      return fits ? next : null;
    });
    return fits
      ? ok(undefined)
      : invalid('Não cabe mais texto nas anotações mostradas ao Mestre. Esconda alguma antes.');
  }

  async delete(sheetId: string, noteId: string): Promise<void> {
    await this.change(sheetId, (notes) => notes.filter((note) => note.id !== noteId));
  }

  private change(
    sheetId: string,
    change: (notes: SheetNote[]) => SheetNote[] | null,
  ): Promise<boolean> {
    return this.sheets.change(sheetId, (sheet) => {
      const notes = change(sheet.notes ?? []);
      return notes && { notes, updatedAt: this.clock.now() };
    });
  }

  private touch(note: SheetNote): SheetNote {
    return { ...note, updatedAt: Math.max(this.clock.now(), note.updatedAt) };
  }
}
