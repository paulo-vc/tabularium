import {
  autocompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from '@codemirror/autocomplete';
import type { Extension } from '@codemirror/state';
import { hoverTooltip, type EditorView, type KeyBinding } from '@codemirror/view';
import { findCodexPage, foldText, sameTitle, scanInline, type CodexToken } from '@tabula/domain';
import { applyMark, type TextMark } from '../text-marks';
import { editorLibrary } from './library';
import { pagePreview, renderInto, unmountFrom } from './widgets';

/** Troca o texto mexendo só no pedaço que mudou: o desfazer continua certo. */
export function replaceText(view: EditorView, next: string, from: number, to = from): void {
  const now = view.state.doc.toString();
  const shorter = Math.min(now.length, next.length);
  let start = 0;
  while (start < shorter && now[start] === next[start]) start++;
  let end = 0;
  while (end < shorter - start && now[now.length - 1 - end] === next[next.length - 1 - end]) end++;
  view.dispatch({
    changes: { from: start, to: now.length - end, insert: next.slice(start, next.length - end) },
    selection: { anchor: from, head: to },
    scrollIntoView: true,
    userEvent: 'input',
  });
}

export function markText(view: EditorView, mark: TextMark): boolean {
  const { from, to } = view.state.selection.main;
  const marked = applyMark(view.state.doc.toString(), from, to, mark);
  replaceText(view, marked.text, marked.from, marked.to);
  return true;
}

const PREFIX = /^(\s*)(?:(>\s?)|([-*])\s+(\[[ xX]\]\s+)?|(\d{1,3})([.)])\s+)/;

/** Enter numa lista, tarefa ou citação começa a próxima linha igual; numa vazia, sai dela. */
function continueBlock(view: EditorView): boolean {
  const { state } = view;
  const { from, to, empty } = state.selection.main;
  const line = state.doc.lineAt(from);
  const match = PREFIX.exec(line.text);
  if (!empty || !match || from < line.from + match[0].length) return false;
  if (line.text.trim() === match[0].trim()) {
    view.dispatch({ changes: { from: line.from, to: line.to }, userEvent: 'input' });
    return true;
  }
  const [, indent = '', quote, bullet, task, number, dot] = match;
  const prefix =
    quote ?? (bullet ? `${bullet} ${task ? '[ ] ' : ''}` : `${Number(number) + 1}${dot} `);
  const insert = `\n${indent}${prefix}`;
  view.dispatch({
    changes: { from, to, insert },
    selection: { anchor: from + insert.length },
    scrollIntoView: true,
    userEvent: 'input',
  });
  return true;
}

/** Tab recua um item de lista. Fora de uma lista, a tecla segue para o próximo campo. */
const shiftItem = (direction: 1 | -1) => (view: EditorView) => {
  const { doc, selection } = view.state;
  const line = doc.lineAt(selection.main.from);
  if (!/^\s*(?:[-*]|\d{1,3}[.)])\s/.test(line.text)) return false;
  const spaces = /^ {0,2}/.exec(line.text)?.[0].length ?? 0;
  view.dispatch({
    changes:
      direction > 0
        ? { from: line.from, insert: '  ' }
        : { from: line.from, to: line.from + spaces },
    userEvent: 'input',
  });
  return true;
};

export const writingKeys: readonly KeyBinding[] = [
  { key: 'Enter', run: continueBlock },
  { key: 'Tab', run: shiftItem(1), shift: shiftItem(-1) },
  { key: 'Mod-b', run: (view) => markText(view, 'negrito') },
  { key: 'Mod-i', run: (view) => markText(view, 'italico') },
];

/** `[[` sugere as páginas que existem, e a nota nova com o nome escrito. */
function linkSuggestions(context: CompletionContext): CompletionResult | null {
  const typed = context.matchBefore(/\[\[[^\]|\n]*/);
  if (!typed) return null;
  const { pages } = context.state.facet(editorLibrary);
  const query = typed.text.slice(2).trim();
  const wanted = foldText(query);
  const starts = (title: string) => Number(foldText(title).startsWith(wanted));
  const option = (title: string, detail?: string): Completion => ({
    label: title,
    ...(detail && { detail }),
    apply: (view, _, from, to) => {
      const closed = view.state.sliceDoc(to, to + 2) === ']]';
      const insert = `${title}]]`;
      view.dispatch({
        changes: { from, to: closed ? to + 2 : to, insert },
        selection: { anchor: from + insert.length },
        userEvent: 'input.complete',
      });
    },
  });
  const options = pages
    .filter((page) => foldText(page.title).includes(wanted))
    .sort((a, b) => starts(b.title) - starts(a.title))
    .slice(0, 40)
    .map((page) => option(page.title, page.category));
  if (query && !pages.some((page) => sameTitle(page.title, query))) {
    options.push(option(query, 'nota nova'));
  }
  return options.length > 0 ? { from: typed.from + 2, options, filter: false } : null;
}

/** `#` sugere as tags já usadas. */
function tagSuggestions(context: CompletionContext): CompletionResult | null {
  const typed = context.matchBefore(/(?:^|[\s(])#[\p{L}\p{N}_/-]*/u);
  if (!typed) return null;
  const from = typed.from + typed.text.indexOf('#');
  const wanted = foldText(context.state.sliceDoc(from + 1, context.pos));
  const options = context.state
    .facet(editorLibrary)
    .tags.filter((tag) => foldText(tag).includes(wanted) && foldText(tag) !== wanted)
    .map((tag): Completion => ({ label: `#${tag}`, apply: `#${tag} ` }));
  return options.length > 0 ? { from, options, filter: false } : null;
}

export const suggestions: Extension = autocompletion({
  override: [linkSuggestions, tagSuggestions],
  icons: false,
});

/** As ligações de uma linha, também as de dentro de um negrito. */
const linksIn = (tokens: readonly CodexToken[]): Extract<CodexToken, { kind: 'link' }>[] =>
  tokens.flatMap((token) =>
    token.kind === 'link' ? [token] : 'children' in token ? linksIn(token.children) : [],
  );

/** Parar o mouse numa ligação mostra a página, sem sair da nota. */
export const linkPreview: Extension = hoverTooltip(
  (view, pos) => {
    const { pages } = view.state.facet(editorLibrary);
    const line = view.state.doc.lineAt(pos);
    const at = pos - line.from;
    const link = linksIn(scanInline(line.text)).find((token) => token.from <= at && token.to >= at);
    const page = link && findCodexPage(pages, link.title);
    if (!link || !page) return null;
    return {
      pos: line.from + link.from,
      end: line.from + link.to,
      above: true,
      create: () => {
        const dom = document.createElement('div');
        dom.className = 'nota-previa';
        renderInto(dom, pagePreview(page, pages));
        return { dom, destroy: () => unmountFrom(dom) };
      },
    };
  },
  { hoverTime: 400 },
);
