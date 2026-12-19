import { describe, expect, it } from 'vitest';
import { STORY_BODY_LIMIT } from '../story/schema';
import type { FieldDef } from '../template/schema';
import { isNotesField, notesForGm, SHARED_NOTES_CHARS, type SheetNote } from './notes';

const note = (id: string, changes: Partial<SheetNote> = {}): SheetNote => ({
  id,
  title: id,
  body: '',
  shared: true,
  createdAt: 1,
  updatedAt: 1,
  ...changes,
});

describe('notesForGm', () => {
  it('só as mostradas, da mais antiga para a mais nova', () => {
    const notes = [
      note('nova', { createdAt: 3 }),
      note('privada', { shared: false }),
      note('antiga', { createdAt: 2 }),
    ];
    expect(notesForGm(notes).map((n) => n.id)).toEqual(['antiga', 'nova']);
    expect(notesForGm(undefined)).toEqual([]);
  });

  it('para no limite, e uma menor ainda entra no espaço que sobrou', () => {
    const full = Math.floor(SHARED_NOTES_CHARS / STORY_BODY_LIMIT);
    const notes = Array.from({ length: full + 1 }, (_, i) =>
      note(`n${i}`, { createdAt: i, body: 'a'.repeat(STORY_BODY_LIMIT - 10) }),
    );
    const sent = notesForGm([...notes, note('fim', { createdAt: 99 })]).map((n) => n.id);
    expect(sent).toHaveLength(full + 1);
    expect(sent).not.toContain(`n${full}`);
    expect(sent.at(-1)).toBe('fim');
  });
});

describe('isNotesField', () => {
  const field = (changes: object): FieldDef =>
    ({
      id: 'x',
      key: 'anotacoes',
      label: 'Anotações',
      type: 'longtext',
      ...changes,
    }) as FieldDef;

  it('é o texto longo "anotacoes", se não for segredo do Mestre', () => {
    expect(isNotesField(field({}))).toBe(true);
    expect(isNotesField(field({ key: 'historia' }))).toBe(false);
    expect(isNotesField(field({ type: 'text' }))).toBe(false);
    expect(isNotesField(field({ visibility: 'gm' }))).toBe(false);
  });
});
