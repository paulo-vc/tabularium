import type { DieShape } from '@tabula/domain';
import type { ReactNode } from 'react';

/** A silhueta de cada dado, com as arestas da frente. */
const DRAWINGS: Record<DieShape, ReactNode> = {
  d4: <path d="M12 3 21.5 20h-19zM12 3v17" />,
  d6: (
    <>
      <rect x="4" y="4" width="16" height="16" />
      <path d="M8.5 8.5h.01M12 12h.01M15.5 15.5h.01" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  d8: <path d="M12 2.5 20.5 12 12 21.5 3.5 12zM3.5 12l8.5 3.5 8.5-3.5M12 2.5v13" />,
  d10: (
    <path d="m12 2.5 9 8.5-9 10.5L3 11zM12 2.5l-4.5 10 4.5 3 4.5-3zM3 11l4.5 1.5M21 11l-4.5 1.5M12 15.5v6" />
  ),
  d12: (
    <path d="m12 2.5 6 2 3.5 5v5l-3.5 5-6 2-6-2-3.5-5v-5L6 4.5zM12 7l5 3.7-1.9 5.8H8.9L7 10.7z" />
  ),
  d20: (
    <path d="m12 2 8.7 5v10L12 22l-8.7-5V7zM12 7l5 8.5H7zM12 2v5M3.3 7 7 15.5 12 22l5-6.5L20.7 7 12 7z" />
  ),
};

export function DieIcon({ shape, className }: { shape: DieShape; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
      className={className}
    >
      {DRAWINGS[shape]}
    </svg>
  );
}
