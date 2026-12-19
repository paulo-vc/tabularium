import type { DocumentContent } from '@tabula/domain';
import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { DocumentThumb } from './DocumentPaper';
import { TEMPLATE_INFO } from './document-templates';

export const DocumentCards = ({ label, children }: { label: string; children: ReactNode }) => (
  <ul
    aria-label={label}
    className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9.5rem),1fr))] gap-3"
  >
    {children}
  </ul>
);

/** O cartão de um documento: abre num endereço (`href`) ou ali mesmo (`onOpen`). */
export function DocumentCard({
  document,
  status,
  ...open
}: {
  document: DocumentContent;
  status?: ReactNode;
} & ({ href: string } | { onOpen: () => void })) {
  const face = (
    <>
      <DocumentThumb document={document} className="h-32 w-full rounded-t-md border-b sm:h-36" />
      <span className="flex w-full min-w-0 flex-1 flex-col gap-1 p-2.5">
        <span className="line-clamp-2 text-sm leading-snug font-semibold wrap-anywhere">
          {document.title}
        </span>
        <span className="text-muted-foreground mt-auto flex flex-wrap justify-between gap-x-2 text-xs">
          <span>{TEMPLATE_INFO[document.template].label}</span>
          {status}
        </span>
      </span>
    </>
  );
  const className =
    'bg-card hover:border-foreground/40 flex h-full w-full flex-col rounded-md border text-left transition-colors';
  return (
    <li>
      {'href' in open ? (
        <Link href={open.href} className={className}>
          {face}
        </Link>
      ) : (
        <button type="button" className={className} onClick={open.onOpen}>
          {face}
        </button>
      )}
    </li>
  );
}
