import { useId, type ReactNode } from 'react';
import emblems from './emblemas.json';

const Glyph = ({ size, children }: { size: number; children: ReactNode }) => (
  <svg
    aria-hidden
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

const PATHS = {
  espada: 'M19 3l-9 9M14 3h5v5M7 14l3 3M5 16l3 3M4 20l2-2',
  brasao: 'M12 2l7 3v6c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V5zM12 8v8M8.500 11.500h7',
  arvore: 'M12 2l5 7h-3l5 7H5l5-7H7zM12 16v6',
  mente:
    'M9 3a5 5 0 00-5 5 4 4 0 000 8 5 5 0 005 5h1V3zM15 3a5 5 0 015 5 4 4 0 010 8 5 5 0 01-5 5h-1V3z',
  bolsa: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2',
  brilho:
    'M10 3l1.800 5.200L17 10l-5.200 1.800L10 17l-1.800-5.200L3 10l5.200-1.800zM18 14l.9 2.600 2.600.9-2.600.9L18 21l-.9-2.600-2.600-.9 2.600-.9z',
  pena: 'M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4',
  livro: 'M4 3h6a2 2 0 012 2v16a2 2 0 00-2-2H4zM20 3h-6a2 2 0 00-2 2v16a2 2 0 012-2h6z',
  fortitude:
    'M5 20V9l3-2 4 2 4-2 3 2v11zM5 9V5M9.500 7.500V4M14.500 7.500V4M19 9V5M10 20v-4a2 2 0 014 0v4',
  reflexos: 'M13 3L5 13.500h6L10 21l8.500-11h-6z',
  vontade:
    'M12 3c-4 3-6 6.500-6 10a6 6 0 0012 0c0-3.500-2-7-6-10zM12 10c-1.500 1.500-2.200 3-2.200 4.200a2.200 2.200 0 004.400 0c0-1.200-.7-2.700-2.200-4.200z',
  percepcao:
    'M1.600 12S5.400 4.800 12 4.800 22.400 12 22.400 12 18.600 19.200 12 19.200 1.600 12 1.600 12zM8.800 12a3.200 3.200 0 106.400 0 3.200 3.200 0 10-6.400 0',
  abrir: 'M9 6l6 6-6 6',
  fechar: 'M6 9l6 6 6-6',
  mais: 'M5 12h.01M12 12h.01M19 12h.01',
  // Os medalhões dos talentos e das escolhas.
  ancestralidade:
    'M12 21v-8M12 13l-3.500-3M12 15l3.500-3M12 11V7M12 3.500a3.500 3.500 0 013.300 2.300A3.500 3.500 0 0118 12a3.500 3.500 0 01-3 3.400H9A3.500 3.500 0 016 12a3.500 3.500 0 012.700-6.200A3.500 3.500 0 0112 3.500zM8 21h8',
  antecedente:
    'M7 4h11a2 2 0 010 4h-1v10a2 2 0 01-2 2H6a2 2 0 010-4h1zM7 16V4a2 2 0 00-2 2v1M10 8h4M10 11h4M10 14h2',
  classe:
    'M12 3v14M10 17h4M12 17v4M12 3l1 2h-2zM10 9C7 8 4.500 9 3 11c2 .5 4 .3 7-.5M10 12c-2.500 0-4.500 1-5.500 2.500 2 .3 3.500 0 5.500-.8M14 9c3-1 5.500 0 7 2-2 .5-4 .3-7-.5M14 12c2.500 0 4.500 1 5.500 2.500-2 .3-3.500 0-5.500-.8',
  geral:
    'M9 12a3 3 0 106 0 3 3 0 10-6 0M12 2.500l1.300 2.600 2.800-.9.5 2.900 2.900.5-.9 2.800 2.600 1.300-2.600 1.300.9 2.800-2.900.5-.5 2.900-2.800-.9L12 21.500l-1.300-2.600-2.800.9-.5-2.900-2.900-.5.9-2.800L2.500 12l2.600-1.300-.9-2.800 2.900-.5.5-2.900 2.800.9z',
  pericia:
    'M6 20v-3.500C4.200 15 3.500 13 3.500 11A8 8 0 0119.500 9.500l1.500 3.500h-2v3a2 2 0 01-2 2h-2v2M9.500 10.500a2 2 0 104 0 2 2 0 10-4 0M11.500 6.500V8M11.500 13v1.500M7.500 10.500H9M14 10.500h1.500',
} as const;
export type IconName = keyof typeof PATHS;
export const Icon = ({ name, size = 20 }: { name: IconName; size?: number }) => (
  <Glyph size={size}>
    <path d={PATHS[name]} />
  </Glyph>
);

/** O custo em ações: os losangos, a seta da reação ou o losango vazio da ação livre. */
export function ActionGlyph({ cost, size = 15 }: { cost: string; size?: number }) {
  if (cost === 'r') {
    return (
      <Glyph size={size + 1}>
        <path strokeWidth="2.200" d="M18 7a8 8 0 10.500 9M14 6l4 1-1 4" />
      </Glyph>
    );
  }
  if (cost === 'l') {
    return (
      <Glyph size={size}>
        <path d="M7 12l5-5 5 5-5 5z" />
      </Glyph>
    );
  }
  const count = Number(/^[123]/.exec(cost)?.[0] ?? 0);
  if (count === 0) return null;
  return (
    <svg
      aria-hidden
      width={(size * (4 + count * 10)) / 14}
      height={size}
      viewBox={`0 5 ${4 + count * 10} 14`}
      fill="currentColor"
    >
      {Array.from({ length: count }, (_, index) => (
        <path key={index} d={`M${2 + index * 10} 12l5-5 5 5-5 5z`} />
      ))}
    </svg>
  );
}

/** O medalhão de uma escolha: cheio depois que ela foi feita. */
export const Medal = ({
  name,
  filled = false,
  size = 38,
}: {
  name: IconName;
  filled?: boolean;
  size?: number;
}) => (
  <span className="medal" data-cheio={filled} style={{ width: size, height: size }}>
    <Icon name={name} size={size * 0.6} />
  </span>
);

const emblemOf = (id: string) =>
  (emblems as Record<string, { cor: string; d: string } | undefined>)[id];
const STAR =
  'M12 4l2.200 5.300 5.800.4-4.400 3.700 1.400 5.600-5-3-5 3 1.400-5.600L4 9.700l5.800-.4z';

/** O emblema da classe num círculo. */
export function ClassSigil({ id, size = 38 }: { id: string; size?: number }) {
  const emblem = emblemOf(id);
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 48 48" className="shrink-0">
      <circle
        cx="24"
        cy="24"
        r="22.5"
        fill={emblem ? `color-mix(in srgb, ${emblem.cor} 62%, #0d0f0d)` : 'var(--field)'}
        stroke="var(--accent)"
        strokeWidth="1.5"
      />
      {emblem ? (
        <path d={emblem.d} transform="translate(9 9) scale(.0586)" fill="#f3ead2" />
      ) : (
        <path
          d={STAR}
          transform="translate(12 12)"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.6"
        />
      )}
    </svg>
  );
}
/** A carta da classe: fica no lugar do retrato que falta. */
export function ClassCard({ id }: { id: string }) {
  const emblem = emblemOf(id);
  const color = emblem?.cor ?? '#4d574f';
  // Cada carta com o seu: o degradê de uma carta escondida não pinta as outras.
  const fill = `pf-carta-${useId().replace(/\W/g, '')}`;
  return (
    <svg aria-hidden viewBox="0 0 200 260" preserveAspectRatio="xMidYMid slice" className="carta">
      <defs>
        <radialGradient id={fill} cx="50%" cy="42%" r="75%">
          <stop offset="0" stopColor={color} />
          <stop offset=".55" stopColor={`color-mix(in srgb, ${color} 52%, #0b0d0b)`} />
          <stop offset="1" stopColor="#0b0d0b" />
        </radialGradient>
      </defs>
      <rect width="200" height="260" fill={`url(#${fill})`} />
      <g stroke="#e9d9a8" fill="none">
        {Array.from({ length: 24 }, (_, index) => (
          <path
            key={index}
            d="M100 14V-120"
            opacity=".09"
            strokeWidth="5"
            transform={`rotate(${index * 15} 100 112)`}
          />
        ))}
        <circle cx="100" cy="112" r="76" strokeWidth="1.5" opacity=".55" />
        <circle cx="100" cy="112" r="70" strokeWidth=".7" opacity=".4" />
        <path
          d="M10 34V10H34M166 10H190V34M190 226V250H166M34 250H10V226"
          strokeWidth="2.5"
          opacity=".8"
        />
        <path
          d="M40 222H86L100 210L114 222H160M100 234L92 226L100 218L108 226Z"
          strokeWidth="1.6"
          opacity=".7"
        />
      </g>
      {emblem ? (
        <path d={emblem.d} transform="translate(46 58) scale(.211)" fill="#f6eed8" />
      ) : (
        <path d={STAR} transform="translate(52 64) scale(4)" fill="none" stroke="#f6eed8" />
      )}
    </svg>
  );
}
