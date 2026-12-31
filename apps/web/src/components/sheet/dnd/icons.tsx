import iconsFile from './livro/icones.json';
import type { CSSProperties } from 'react';

/** Desenhos do game-icons.net (CC BY 3.0). */
export type IconName = keyof typeof iconsFile.named;
export type SpellKind = keyof typeof iconsFile.kinds;
export const SPELL_KINDS = iconsFile.kinds;

export function Icon({
  name,
  size = 20,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 512 512"
      width={size}
      height={size}
      aria-hidden
      className={`flex-none ${className ?? ''}`}
    >
      <path fill="currentColor" d={iconsFile.named[name]} />
    </svg>
  );
}
export const isIcon = (name: string): name is IconName => name in iconsFile.named;

/** O selo redondo com a cor do que a magia faz. */
export function SpellBadge({ kind, size = 22 }: { kind: SpellKind; size?: number }) {
  const { name, color, path } = SPELL_KINDS[kind] ?? SPELL_KINDS.utilidade;
  return (
    <span
      className="smk"
      style={{ '--sc': color, width: size * 1.7, height: size * 1.7 } as CSSProperties}
      title={name}
    >
      <svg viewBox="0 0 512 512" width={size} height={size} aria-hidden>
        <path fill="currentColor" d={path} />
      </svg>
    </span>
  );
}

const STROKES = {
  x: 'M5 5l14 14M19 5L5 19',
  mais: 'M12 5v14M5 12h14',
  menos: 'M5 12h14',
  lapis: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',
  lixo: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  volta: 'M9 7L4 12l5 5M4 12h11a5 5 0 010 10h-2',
  menu: 'M4 7h16M4 12h16M4 17h16',
  cima: 'M6 15l6-6 6 6',
  baixo: 'M6 9l6 6 6-6',
  busca: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5L20 20',
  ok: 'M5 13l4 4L19 7',
  cor: 'M12 3a9 9 0 100 18c2 0 2-2 1-3s0-3 2-3h3a3 3 0 003-3c0-5-4-9-9-9z',
} as const;
export type StrokeName = keyof typeof STROKES;
export function Stroke({ name, size = 20 }: { name: StrokeName; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="flex-none"
    >
      <path d={STROKES[name]} />
    </svg>
  );
}
