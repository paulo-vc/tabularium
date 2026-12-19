import { startCompletion } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { Compartment, EditorState, Prec } from '@codemirror/state';
import { EditorView, keymap, placeholder } from '@codemirror/view';
import { findCodexPage, STORY_BODY_LIMIT } from '@tabula/domain';
import { useEffect, useImperativeHandle, useRef, useState, type Ref, type RefObject } from 'react';
import type { TextMark } from '../text-marks';
import { editorLibrary, type EditorLibrary } from './library';
import { liveText } from './live-text';
import { linkPreview, markText, replaceText, suggestions, writingKeys } from './writing';

export interface StoryEditorHandle {
  focus: () => void;
  mark: (mark: TextMark) => void;
  /** Começa uma ligação com o que está selecionado e mostra o que dá para citar. */
  startLink: () => void;
  /** Põe um bloco numa linha própria, com o cursor nessa posição dele. */
  insertBlock: (text: string, cursor: number) => void;
  replace: (text: string, cursor: number) => void;
  /** Muda o texto inteiro por fora, sem tirar o cursor de onde ele está. */
  rewrite: (change: (text: string) => string) => void;
  goToLine: (line: number) => void;
}

/** A ligação ou a tag tocada. A que está sendo escrita agora só abre com Ctrl. */
const touched = (event: MouseEvent) => {
  const target = event.target instanceof Element ? event.target : null;
  const data = target?.closest<HTMLElement>('[data-ligacao], [data-tag]')?.dataset;
  if (!data || event.button !== 0) return null;
  return 'aberta' in data && !(event.ctrlKey || event.metaKey) ? null : data;
};

interface StoryEditorProps {
  ref?: Ref<StoryEditorHandle>;
  /** Daqui em diante o texto é do editor: trazê-lo de volta apagaria o que se digita rápido. */
  initialText: string;
  label: string;
  /** Mostrado enquanto não há texto. */
  hint: string;
  library: EditorLibrary;
  /** Quem pediu para escrever antes de o editor chegar: ele já começa com o cursor. */
  wanted: RefObject<boolean>;
  onChange: (text: string) => void;
  onBlur: () => void;
}

/**
 * Editor das notas, já com a formatação à vista: não há um modo de ler e outro de escrever. O que
 * ele guarda é texto puro.
 */
export default function StoryEditor({ ref, ...props }: StoryEditorProps) {
  const { library } = props;
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView>(null);
  const [librarySlot] = useState(() => new Compartment());
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    if (!host.current) return;
    const initial = latest.current;
    const editor = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: initial.initialText,
        extensions: [
          librarySlot.of(editorLibrary.of(initial.library)),
          history(),
          suggestions,
          Prec.high(keymap.of(writingKeys)),
          keymap.of([...defaultKeymap, ...historyKeymap]),
          EditorView.lineWrapping,
          placeholder(initial.hint),
          liveText,
          linkPreview,
          EditorState.changeFilter.of(
            ({ newDoc, startState }) =>
              newDoc.length <= STORY_BODY_LIMIT || newDoc.length < startState.doc.length,
          ),
          EditorView.contentAttributes.of({
            'aria-label': initial.label,
            spellcheck: 'true',
            autocapitalize: 'sentences',
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) latest.current.onChange(update.state.doc.toString());
          }),
          EditorView.domEventHandlers({
            blur: () => latest.current.onBlur(),
            mousedown: (event) => {
              if (!touched(event)) return false;
              event.preventDefault();
              return true;
            },
            click: (event) => {
              const data = touched(event);
              if (!data) return false;
              const { pages, onOpenPage, onMissingPage, onTag } = latest.current.library;
              const title = data['ligacao'];
              const page = title === undefined ? undefined : findCodexPage(pages, title);
              if (page) onOpenPage(page);
              else if (title !== undefined) onMissingPage(title);
              else if (data['tag']) onTag(data['tag']);
              return true;
            },
          }),
        ],
      }),
    });
    view.current = editor;
    if (initial.wanted.current) editor.focus();
    return () => {
      view.current = null;
      editor.destroy();
    };
  }, [librarySlot]);

  useEffect(() => {
    view.current?.dispatch({ effects: librarySlot.reconfigure(editorLibrary.of(library)) });
  }, [librarySlot, library]);

  useImperativeHandle(ref, () => {
    const act = (change: (editor: EditorView) => void) => {
      if (!view.current) return;
      change(view.current);
      view.current.focus();
    };
    return {
      focus: () => act(() => {}),
      mark: (mark) => act((editor) => void markText(editor, mark)),
      startLink: () => {
        act((editor) => {
          const { from, to } = editor.state.selection.main;
          const chosen = editor.state.sliceDoc(from, to).replace(/[[\]|\n]/g, ' ');
          editor.dispatch({
            changes: { from, to, insert: `[[${chosen}` },
            selection: { anchor: from + 2 + chosen.length },
            userEvent: 'input',
          });
        });
        if (view.current) startCompletion(view.current);
      },
      insertBlock: (text, cursor) =>
        act((editor) => {
          const line = editor.state.doc.lineAt(editor.state.selection.main.head);
          const gap = line.text.trim() === '' ? '' : '\n\n';
          const from = gap ? line.to : line.from;
          editor.dispatch({
            changes: { from, to: line.to, insert: gap + text },
            selection: { anchor: from + gap.length + cursor },
            scrollIntoView: true,
            userEvent: 'input',
          });
        }),
      replace: (text, cursor) => act((editor) => replaceText(editor, text, cursor)),
      rewrite: (change) => {
        const editor = view.current;
        if (!editor) return;
        const text = change(editor.state.doc.toString());
        replaceText(editor, text, Math.min(editor.state.selection.main.head, text.length));
      },
      goToLine: (number) =>
        act((editor) => {
          const line = editor.state.doc.line(Math.min(number + 1, editor.state.doc.lines));
          editor.dispatch({
            selection: { anchor: line.to },
            effects: EditorView.scrollIntoView(line.from, { y: 'start', yMargin: 80 }),
          });
        }),
    };
  });

  return <div ref={host} className="nota-editor" />;
}
