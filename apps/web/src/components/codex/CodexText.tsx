import { findCodexPage, parseCodexText, type CodexInline, type CodexPage } from '@tabula/domain';
import { SquareCheckIcon, SquareIcon } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { callout } from './callouts';

/**
 * Texto com a formatação do códice (títulos, listas, tarefas, tabelas, quadros, links
 * `[[Página]]`…).
 * Vira elementos React, nunca HTML: o texto vem de arquivos de outras pessoas. Um link para
 * uma página que não existe (ou que este leitor não pode ver) fica como texto.
 */
export function CodexText({
  text,
  pages = [],
  onOpenPage,
  onMissingPage,
  onTag,
  depth = 0,
  className,
}: {
  text: string;
  /** Páginas que os links podem abrir. */
  pages?: readonly CodexPage[] | undefined;
  onOpenPage?: ((page: CodexPage) => void) | undefined;
  /** Com isto, um link para uma página que não existe vira um botão para criá-la. */
  onMissingPage?: ((title: string) => void) | undefined;
  /** Com isto, uma #tag vira um botão. */
  onTag?: ((tag: string) => void) | undefined;
  /** Quantas páginas há em volta desta, quando ela está embutida em outra. */
  depth?: number;
  className?: string | undefined;
}) {
  const blocks = useMemo(() => parseCodexText(text), [text]);
  const inline = (parts: CodexInline[]): ReactNode =>
    parts.map((part, index) => {
      switch (part.kind) {
        case 'texto':
          return part.text;
        case 'negrito':
          return (
            <strong key={index} className="text-foreground font-semibold">
              {inline(part.children)}
            </strong>
          );
        case 'italico':
          return <em key={index}>{inline(part.children)}</em>;
        case 'riscado':
          return (
            <s key={index} className="text-muted-foreground">
              {inline(part.children)}
            </s>
          );
        case 'destaque':
          return (
            <mark key={index} className="texto-destaque">
              {inline(part.children)}
            </mark>
          );
        case 'codigo':
          return (
            <code key={index} className="texto-codigo">
              {part.text}
            </code>
          );
        case 'tag':
          return onTag ? (
            <button
              key={index}
              type="button"
              className="texto-tag"
              onClick={() => onTag(part.name)}
            >
              #{part.name}
            </button>
          ) : (
            `#${part.name}`
          );
        case 'link': {
          const target = onOpenPage ? findCodexPage(pages, part.title) : undefined;
          if (!target && onMissingPage) {
            return (
              <button
                key={index}
                type="button"
                className="text-muted-foreground hover:text-foreground underline decoration-dotted underline-offset-2"
                title={`Criar "${part.title}"`}
                onClick={() => onMissingPage(part.title)}
              >
                {part.label}
              </button>
            );
          }
          if (!target || !onOpenPage) return part.label;
          return (
            <button
              key={index}
              type="button"
              className="text-primary underline underline-offset-2 hover:no-underline"
              onClick={() => onOpenPage(target)}
            >
              {part.label}
            </button>
          );
        }
      }
    });
  const lines = (items: CodexInline[][]) =>
    items.map((line, index) => (
      <span key={index}>
        {index > 0 && <br />}
        {inline(line)}
      </span>
    ));

  return (
    <div className={cn('space-y-3 text-sm leading-relaxed wrap-anywhere', className)}>
      {blocks.map((block, index) => {
        switch (block.kind) {
          case 'titulo': {
            const Tag = (['h3', 'h4', 'h5'] as const)[block.level - 1] ?? 'h3';
            return (
              <Tag
                key={index}
                className={cn(
                  'font-heading tracking-wide uppercase',
                  block.level === 1 && 'pt-1 text-lg',
                  block.level === 2 && 'pt-1 text-base',
                  block.level === 3 && 'text-muted-foreground text-sm',
                )}
              >
                {inline(block.content)}
              </Tag>
            );
          }
          case 'paragrafo':
            return <p key={index}>{lines(block.lines)}</p>;
          case 'citacao':
            return (
              <blockquote
                key={index}
                className="border-primary/60 text-muted-foreground border-l-2 pl-3 italic"
              >
                {lines(block.lines)}
              </blockquote>
            );
          case 'quadro': {
            const { icon: Icon, label, tone } = callout(block.type);
            return (
              <div key={index} className="texto-quadro" data-tom={tone}>
                <p className="texto-quadro-titulo">
                  <Icon aria-hidden className="size-4 shrink-0" />
                  <span>{block.title.length > 0 ? inline(block.title) : label}</span>
                </p>
                {block.lines.length > 0 && <div>{lines(block.lines)}</div>}
              </div>
            );
          }
          case 'linha':
            return <hr key={index} />;
          case 'pagina': {
            const target = findCodexPage(pages, block.title);
            // Duas páginas podem se embutir uma na outra: depois de dois níveis, só a ligação.
            if (!target || depth >= 2) {
              return (
                <p key={index}>
                  {inline([{ kind: 'link', title: block.title, label: block.title }])}
                </p>
              );
            }
            return (
              <section key={index} aria-label={target.title} className="texto-pagina">
                <p className="font-heading text-base tracking-wide uppercase">
                  {inline([{ kind: 'link', title: target.title, label: target.title }])}
                </p>
                <CodexText
                  text={target.body}
                  pages={pages}
                  onOpenPage={onOpenPage}
                  onMissingPage={onMissingPage}
                  onTag={onTag}
                  depth={depth + 1}
                />
              </section>
            );
          }
          case 'lista': {
            const List = block.ordered ? 'ol' : 'ul';
            return (
              <List
                key={index}
                className={cn('space-y-1 pl-5', block.ordered ? 'list-decimal' : 'list-disc')}
              >
                {block.items.map((item, itemIndex) => {
                  const done = block.checks[itemIndex] ?? null;
                  return (
                    <li
                      key={itemIndex}
                      className={cn(
                        done !== null && 'list-none',
                        done && 'text-muted-foreground line-through',
                      )}
                      style={{ marginLeft: `${(block.depths[itemIndex] ?? 0) * 1.25}rem` }}
                    >
                      {done !== null && (
                        <span
                          role="img"
                          aria-label={done ? 'Feito' : 'A fazer'}
                          className="float-left -ml-5 pt-0.5"
                        >
                          {done ? (
                            <SquareCheckIcon className="size-4" />
                          ) : (
                            <SquareIcon className="size-4" />
                          )}
                        </span>
                      )}
                      {inline(item)}
                    </li>
                  );
                })}
              </List>
            );
          }
          case 'tabela':
            return (
              <div key={index} className="overflow-x-auto rounded-md border">
                <table className="w-full text-left text-sm wrap-break-word">
                  <thead className="bg-muted/60">
                    <tr>
                      {block.header.map((cell, cellIndex) => (
                        <th key={cellIndex} className="px-2.5 py-1.5 font-medium">
                          {inline(cell)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rowIndex) => (
                      <tr key={rowIndex} className="border-t">
                        {row.map((cell, cellIndex) => (
                          <td key={cellIndex} className="px-2.5 py-1.5 align-top">
                            {inline(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </div>
  );
}
