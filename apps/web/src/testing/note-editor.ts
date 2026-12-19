import { EditorView } from '@codemirror/view';
import { act } from '@testing-library/react';

/** O editor por trás do campo "Texto" de uma nota. */
export function noteEditor(field: HTMLElement): EditorView {
  const view = EditorView.findFromDOM(field);
  if (!view) throw new Error('Este campo não é um editor de notas');
  return view;
}

/** Escreve no fim da nota, ou no lugar de tudo. O jsdom não digita num `contenteditable`. */
export function writeNote(field: HTMLElement, text: string, from?: number): void {
  const view = noteEditor(field);
  const end = view.state.doc.length;
  act(() =>
    view.dispatch({
      changes: { from: from ?? end, to: end, insert: text },
      selection: { anchor: (from ?? end) + text.length },
      userEvent: 'input.type',
    }),
  );
}
