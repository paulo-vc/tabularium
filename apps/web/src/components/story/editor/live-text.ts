import { StateField, type EditorState, type Extension, type Range } from '@codemirror/state';
import { Decoration, EditorView, type DecorationSet } from '@codemirror/view';
import {
  CODEX_CALLOUT,
  CODEX_EMBED,
  CODEX_RULE,
  codexDepth,
  findCodexPage,
  scanInline,
  type CodexToken,
} from '@tabula/domain';
import { callout } from '@/components/codex/callouts';
import { editorFocused, editorLibrary } from './library';
import { calloutMark, checkMark, itemMark, textBlock } from './widgets';

const hidden = Decoration.replace({});
const isTableRow = (text: string) => /^\s*\|.*\|\s*$/.test(text);
const isTableRule = (text: string) => /^\s*\|(\s*:?-{2,}:?\s*\|)+\s*$/.test(text);

function decorate(state: EditorState): DecorationSet {
  const { doc } = state;
  const library = state.facet(editorLibrary);
  const focused = state.field(editorFocused);
  const ranges: Range<Decoration>[] = [];
  /** O cursor está neste trecho: as marcas aparecem. */
  const editing = (from: number, to: number) =>
    focused && state.selection.ranges.some((range) => range.from <= to && range.to >= from);
  const hide = (from: number, to: number) => {
    if (to > from) ranges.push(hidden.range(from, to));
  };
  const lineClass = (from: number, className: string, attributes: Record<string, string> = {}) =>
    ranges.push(Decoration.line({ class: className, attributes }).range(from));

  const inline = (tokens: readonly CodexToken[], start: number) => {
    for (const token of tokens) {
      const from = start + token.from;
      const to = start + token.to;
      const open = editing(from, to);
      const state = open ? { 'data-aberta': '' } : {};
      switch (token.kind) {
        case 'texto':
          break;
        case 'codigo':
          ranges.push(Decoration.mark({ class: 'texto-codigo' }).range(from, to));
          if (!open) {
            hide(from, from + 1);
            hide(to - 1, to);
          }
          break;
        case 'tag': {
          const attributes = { 'data-tag': token.name, ...state };
          ranges.push(Decoration.mark({ class: 'texto-tag', attributes }).range(from, to));
          break;
        }
        case 'link': {
          const exists = findCodexPage(library.pages, token.title) !== undefined;
          ranges.push(
            Decoration.mark({
              class: exists ? 'nota-ligacao' : 'nota-ligacao nota-ligacao-falta',
              attributes: {
                'data-ligacao': token.title,
                ...state,
                ...(exists ? {} : { title: `Criar "${token.title}"` }),
              },
            }).range(from, to),
          );
          if (!open) {
            hide(from, start + token.labelFrom);
            hide(to - 2, to);
          }
          break;
        }
        default:
          ranges.push(Decoration.mark({ class: `nota-${token.kind}` }).range(from, to));
          if (!open) {
            hide(from, from + token.size);
            hide(to - token.size, to);
          }
          inline(token.children, start);
      }
    }
  };

  /** O quadro (`> [!tipo]`) em que a linha está; `''`: uma citação comum. */
  let quote: string | null = null;
  for (let number = 1; number <= doc.lines; number++) {
    const { text, from, to } = doc.line(number);
    const open = editing(from, to);

    if (isTableRow(text) && number < doc.lines && isTableRule(doc.line(number + 1).text)) {
      let last = number + 1;
      while (last < doc.lines && isTableRow(doc.line(last + 1).text)) last++;
      const end = doc.line(last).to;
      if (editing(from, end)) {
        for (let row = number; row <= last; row++) lineClass(doc.line(row).from, 'nota-tabela');
      } else {
        ranges.push(textBlock(doc.sliceString(from, end), library).range(from, end));
      }
      number = last;
      quote = null;
      continue;
    }
    if (!open && (CODEX_EMBED.test(text) || CODEX_RULE.test(text))) {
      if (CODEX_EMBED.test(text)) ranges.push(textBlock(text, library).range(from, to));
      else {
        lineClass(from, 'nota-regra');
        hide(from, to);
      }
      quote = null;
      continue;
    }

    // As marcas do começo da linha, e onde o texto dela começa.
    let content = 0;
    const quoted = /^\s*>\s?/.exec(text);
    const heading = /^(#{1,3})\s+/.exec(text);
    const item = /^(\s*)([-*]|\d{1,3}[.)])\s+(\[[ xX]\]\s+)?/.exec(text);
    if (!quoted) quote = null;
    if (quoted) {
      const head = CODEX_CALLOUT.exec(text);
      const first = quote === null;
      quote ??= head?.[1] ?? '';
      const last = number === doc.lines || !/^\s*>/.test(doc.line(number + 1).text);
      if (quote) {
        const edges = `${first ? ' nota-quadro-inicio' : ''}${last ? ' nota-quadro-fim' : ''}`;
        lineClass(from, `nota-quadro${edges}`, { 'data-tom': callout(quote).tone });
      } else lineClass(from, 'nota-citacao');
      const title = head?.[2] ?? '';
      content = first && head ? text.length - title.length : quoted[0].length;
      if (!open && first && head) {
        ranges.push(calloutMark(quote, !title.trim()).range(from, from + content));
      } else if (!open) hide(from, from + content);
    } else if (heading) {
      content = heading[0].length;
      lineClass(from, `nota-titulo nota-titulo-${heading[1]?.length ?? 1}`);
      if (!open) hide(from, from + content);
    } else if (item) {
      content = item[0].length;
      const mark = from + (item[1] ?? '').length;
      const task = item[3]?.trim();
      const done = task !== undefined && task !== '[ ]';
      lineClass(from, done ? 'nota-linha-item nota-feita' : 'nota-linha-item', {
        style: `--recuo: ${codexDepth(item[1] ?? '')}`,
      });
      if (!editing(from, from + content - 1)) {
        hide(from, mark);
        if (task) ranges.push(checkMark(done).range(mark, from + content));
        else if (/[-*]/.test(item[2] ?? '')) ranges.push(itemMark.range(mark, from + content));
      }
    }
    inline(scanInline(text, content), from);
  }
  return Decoration.set(ranges, true);
}

const decorations = StateField.define<DecorationSet>({
  create: decorate,
  update: (value, transaction) =>
    transaction.docChanged ||
    transaction.selection ||
    transaction.reconfigured ||
    transaction.effects.length > 0
      ? decorate(transaction.state)
      : value,
  provide: (field) => EditorView.decorations.from(field),
});

/**
 * O texto já formatado enquanto se escreve: as marcas (`**`, `[[`, `##`…) somem e voltam só no
 * trecho onde está o cursor. O documento continua sendo o texto puro.
 */
export const liveText: Extension = [editorFocused, decorations];
