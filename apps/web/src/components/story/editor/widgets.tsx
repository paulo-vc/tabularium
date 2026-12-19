import { Decoration, WidgetType, type EditorView } from '@codemirror/view';
import type { CodexPage } from '@tabula/domain';
import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { callout } from '@/components/codex/callouts';
import { CodexText } from '@/components/codex/CodexText';
import type { EditorLibrary } from './library';

const roots = new WeakMap<HTMLElement, Root>();

/** Desenha com React dentro de um elemento do editor, ou atualiza o que já está nele. */
export function renderInto(dom: HTMLElement, node: ReactNode): void {
  const root = roots.get(dom) ?? createRoot(dom);
  roots.set(dom, root);
  // Antes de a tela ser pintada, senão o bloco aparece vazio e o texto pula. Numa microtarefa: o
  // editor pode estar mudando no meio de uma renderização do React.
  queueMicrotask(() => {
    if (roots.get(dom) === root) flushSync(() => root.render(node));
  });
}

export function unmountFrom(dom: HTMLElement): void {
  const root = roots.get(dom);
  roots.delete(dom);
  if (root) queueMicrotask(() => root.unmount());
}

/** Ícone de um quadro e, sem título próprio, o nome do tipo. */
export function calloutFace(type: string, named: boolean): ReactNode {
  const { icon: Icon, label } = callout(type);
  return (
    <>
      <Icon aria-hidden className="size-4 shrink-0" />
      {named && label}
    </>
  );
}

/** O começo de uma página, para espiar sem abrir. */
export const pagePreview = (page: CodexPage, pages: readonly CodexPage[]): ReactNode => (
  <div className="space-y-2">
    <p className="font-heading text-lg leading-tight tracking-wide uppercase">{page.title}</p>
    {page.category && <p className="text-muted-foreground text-xs">{page.category}</p>}
    {page.body.trim() ? (
      <CodexText text={page.body} pages={pages} />
    ) : (
      <p className="text-muted-foreground text-sm">Página em branco.</p>
    )}
  </div>
);

/** Avisa o editor quando a altura de um bloco muda (uma imagem que carrega, por exemplo). */
const observers = new WeakMap<HTMLElement, ResizeObserver>();

/** Um bloco mostrado pronto no lugar do texto dele: uma tabela ou uma página embutida. */
class TextBlockWidget extends WidgetType {
  constructor(
    private readonly text: string,
    private readonly library: EditorLibrary,
  ) {
    super();
  }
  override eq(other: TextBlockWidget) {
    return other.text === this.text && other.library === this.library;
  }
  override toDOM(view: EditorView) {
    const dom = document.createElement('div');
    dom.className = 'nota-bloco';
    this.render(dom);
    const observer = new ResizeObserver(() => view.requestMeasure());
    observer.observe(dom);
    observers.set(dom, observer);
    return dom;
  }
  /** Uma nota gravada troca a biblioteca: o bloco se atualiza no lugar, sem sumir e voltar. */
  override updateDOM(dom: HTMLElement) {
    if (!dom.classList.contains('nota-bloco')) return false;
    this.render(dom);
    return true;
  }
  private render(dom: HTMLElement) {
    const { pages, onOpenPage, onMissingPage, onTag } = this.library;
    renderInto(
      dom,
      <CodexText
        text={this.text}
        pages={pages}
        onOpenPage={onOpenPage}
        onMissingPage={onMissingPage}
        onTag={onTag}
      />,
    );
  }
  override destroy(dom: HTMLElement) {
    observers.get(dom)?.disconnect();
    unmountFrom(dom);
  }
  override ignoreEvent(event: Event) {
    // Um botão de dentro (ligação, tag) funciona; tocar no resto abre o texto para escrever.
    return event.target instanceof Element && event.target.closest('button') !== null;
  }
}

/**
 * Dentro de uma linha, e não como bloco avulso (`block: true`): depois de um desses, o CodeMirror
 * (6.44) perde a quebra de linha ao reler um texto que chega de uma vez, como num ditado.
 */
export const textBlock = (text: string, library: EditorLibrary) =>
  Decoration.replace({ widget: new TextBlockWidget(text, library) });

/** A bolinha de um item ou o ícone de um quadro, no lugar das marcas. */
class MarkWidget extends WidgetType {
  constructor(
    private readonly kind: 'item' | 'quadro',
    private readonly type = '',
    private readonly named = false,
  ) {
    super();
  }
  override eq(other: MarkWidget) {
    return other.kind === this.kind && other.type === this.type && other.named === this.named;
  }
  override toDOM() {
    const dom = document.createElement('span');
    if (this.kind === 'item') {
      dom.className = 'nota-item';
      dom.textContent = '•';
      return dom;
    }
    dom.className = 'nota-quadro-icone';
    renderInto(dom, calloutFace(this.type, this.named));
    return dom;
  }
  override destroy(dom: HTMLElement) {
    unmountFrom(dom);
  }
}
export const itemMark = Decoration.replace({ widget: new MarkWidget('item') });
export const calloutMark = (type: string, named: boolean) =>
  Decoration.replace({ widget: new MarkWidget('quadro', type, named) });

/** A caixa de uma tarefa: marcar muda o `[ ]` do texto. */
class CheckWidget extends WidgetType {
  constructor(private readonly done: boolean) {
    super();
  }
  override eq(other: CheckWidget) {
    return other.done === this.done;
  }
  override toDOM(view: EditorView) {
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = this.done;
    box.className = 'nota-tarefa';
    box.setAttribute('aria-label', 'Feito');
    // Sem levar o cursor para a linha, que mostraria o texto no lugar da caixa.
    box.addEventListener('mousedown', (event) => event.preventDefault());
    box.addEventListener('change', () => {
      const line = view.state.doc.lineAt(view.posAtDOM(box));
      const at = line.text.search(/\[[ xX]\]/);
      if (at < 0) return;
      const from = line.from + at + 1;
      view.dispatch({ changes: { from, to: from + 1, insert: box.checked ? 'x' : ' ' } });
    });
    return box;
  }
  override ignoreEvent() {
    return true;
  }
}
export const checkMark = (done: boolean) => Decoration.replace({ widget: new CheckWidget(done) });
