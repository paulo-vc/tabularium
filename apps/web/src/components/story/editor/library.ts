import { Facet, StateEffect, StateField } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import type { CodexPage } from '@tabula/domain';

/** O que o texto alcança: as páginas que pode citar, as tags já usadas e como abrir cada coisa. */
export interface EditorLibrary {
  pages: readonly CodexPage[];
  tags: readonly string[];
  onOpenPage: (page: CodexPage) => void;
  onMissingPage: (title: string) => void;
  onTag: (tag: string) => void;
}

const EMPTY: EditorLibrary = {
  pages: [],
  tags: [],
  onOpenPage: () => {},
  onMissingPage: () => {},
  onTag: () => {},
};
export const editorLibrary = Facet.define<EditorLibrary, EditorLibrary>({
  combine: (values) => values[0] ?? EMPTY,
});

const setFocused = StateEffect.define<boolean>();
/** Sem foco, nenhuma marca aparece: o texto fica pronto para ler. */
export const editorFocused = StateField.define<boolean>({
  create: () => false,
  update: (value, { effects }) =>
    effects.reduce((now, effect) => (effect.is(setFocused) ? effect.value : now), value),
  provide: () => EditorView.focusChangeEffect.of((_, focusing) => setFocused.of(focusing)),
});
