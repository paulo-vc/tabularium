import { useId, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import type { MysteriumDieFinish, UmbralElementId } from './themes';

const DIE_POLY: Record<number, { points: string; facet: string; textY: number }> = {
  4: { points: '16,2 30,28 2,28', facet: '16,2 16,28 2,28', textY: 20.5 },
  6: { points: '4,4 28,4 28,28 4,28', facet: '4,4 28,4 16,16 4,28', textY: 16.5 },
  8: { points: '16,2 30,16 16,30 2,16', facet: '16,2 30,16 16,16', textY: 16.5 },
  10: { points: '16,2 29,13 22,30 10,30 3,13', facet: '16,2 29,13 16,18 3,13', textY: 17 },
  12: { points: '16,2 29,12 24,29 8,29 3,12', facet: '16,2 29,12 16,15 3,12', textY: 17.5 },
  20: { points: '16,2 28,9 28,23 16,30 4,23 4,9', facet: '16,2 28,9 16,16 4,9', textY: 16.5 },
};

const FALLBACK_POLY = { points: '4,4 28,4 28,28 4,28', facet: '4,4 28,4 16,16 4,28', textY: 16.5 };

/** Dado geométrico estilizado no acabamento escolhido (`gema`, `metal` ou `neon`). */
export function MysteriumDie({
  sides,
  accent = true,
  finish = 'gema',
  size = 34,
  className,
}: {
  sides: number;
  accent?: boolean | undefined;
  finish?: Exclude<MysteriumDieFinish, 'auto'> | undefined;
  size?: number | undefined;
  className?: string | undefined;
}) {
  const uid = useId().replace(/:/g, '');
  const poly = DIE_POLY[sides] ?? FALLBACK_POLY;
  const fontSize = sides >= 10 ? 11.5 : 13.5;

  const fillRef = accent ? `url(#mg-${uid})` : '#24211e';
  const strokeColor = accent
    ? finish === 'neon'
      ? 'var(--m-acc)'
      : 'color-mix(in srgb, var(--m-acc) 75%, #ffffff)'
    : '#4a453f';

  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={cn('shrink-0 select-none', className)}
      style={
        accent && finish === 'neon'
          ? { filter: 'drop-shadow(0 0 5px color-mix(in srgb, var(--m-acc) 75%, transparent))' }
          : undefined
      }
    >
      <defs>
        {finish === 'metal' ? (
          <linearGradient id={`mg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="color-mix(in srgb, var(--m-acc) 78%, #ffffff)" />
            <stop offset="50%" stopColor="var(--m-acc)" />
            <stop offset="100%" stopColor="color-mix(in srgb, var(--m-acc) 62%, #000000)" />
          </linearGradient>
        ) : finish === 'neon' ? (
          <radialGradient id={`mg-${uid}`} cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor="color-mix(in srgb, var(--m-acc) 35%, #121110)" />
            <stop offset="100%" stopColor="#121110" />
          </radialGradient>
        ) : (
          // Gema: cor chapada, com uma faceta clara por cima.
          <linearGradient id={`mg-${uid}`}>
            <stop stopColor="var(--m-acc)" />
          </linearGradient>
        )}
      </defs>
      <polygon
        points={poly.points}
        fill={fillRef}
        stroke={strokeColor}
        strokeWidth={finish === 'neon' ? 2 : 1.5}
        strokeLinejoin="round"
      />
      {accent && finish === 'gema' && (
        <polygon points={poly.facet} fill="#ffffff" fillOpacity={0.14} />
      )}
      <text
        x="16"
        y={poly.textY}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={fontSize}
        fontWeight={800}
        className="font-mono"
        fill={accent ? (finish === 'neon' ? 'var(--m-acc)' : 'var(--m-ink, #ffffff)') : '#c9c2b6'}
      >
        {sides}
      </text>
    </svg>
  );
}

/** Símbolo vetorial discreto de cada um dos 7 Elementos do Umbral. */
export function UmbralSigil({
  element,
  size = 14,
  className,
}: {
  element: UmbralElementId;
  size?: number | undefined;
  className?: string | undefined;
}) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('shrink-0', className)}
    >
      {element === 'hemogeia' && (
        <>
          <path d="M12 2.5C8 8 5.5 11.5 5.5 15a6.5 6.5 0 0 0 13 0c0-3.5-2.5-7-6.5-12.5Z" />
          <path d="M12 10v8M9 14h6" />
        </>
      )}
      {element === 'talasso' && (
        <>
          <path d="M2 10c2.5-2.5 5.5-2.5 8 0s5.5 2.5 8 0 2.5-2.5 4 0" />
          <path d="M2 16c2.5-2.5 5.5-2.5 8 0s5.5 2.5 8 0 2.5-2.5 4 0" />
        </>
      )}
      {element === 'entropia' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3a6 6 0 0 1 0 12 3 3 0 0 1 0-6" />
          <circle cx="12" cy="12" r="1.2" fill="currentColor" />
        </>
      )}
      {element === 'abscondito' && (
        <>
          <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
          <circle cx="12" cy="12" r="2.8" />
        </>
      )}
      {element === 'cataclise' && (
        <>
          <polygon points="12,2 14.8,9.2 22,12 14.8,14.8 12,22 9.2,14.8 2,12 9.2,9.2" />
        </>
      )}
      {element === 'vetor' && (
        <>
          <path d="M5 19 19 5" />
          <path d="M10 5h9v9" />
          <path d="M5 11v8h8" />
        </>
      )}
      {element === 'parallax' && (
        <>
          <rect x="4" y="4" width="11" height="11" />
          <rect x="9" y="9" width="11" height="11" />
        </>
      )}
    </svg>
  );
}

/** Emblema de seis pétalas usado como marca d'água no retrato vazio (assinatura Mysterium). */
export function MysteriumEmblem({ className }: { className?: string | undefined }) {
  return (
    <svg aria-hidden viewBox="-65 -78 130 156" className={cn('m-emblema', className)}>
      <g fill="var(--m-acc)">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <path
            key={angle}
            d="M0,0 C8,-16 11,-40 5,-62 C4,-68 8,-70 9,-78 C4,-73 -2,-71 -3,-64 C-9,-42 -6,-16 0,0Z"
            transform={`rotate(${angle})`}
          />
        ))}
        <circle r="5" />
      </g>
    </svg>
  );
}

/** Faixa de seção estilizada conforme o `data-band` do tema. */
export function BandTag({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string | undefined;
}) {
  return (
    <h2 className={cn('m-tag', className)}>
      <span>{children}</span>
    </h2>
  );
}

/** Vértices de um triângulo do círculo ritual. */
const triangle = (turn: number) =>
  [0, 120, 240]
    .map((angle) => {
      const radians = ((angle + turn - 90) * Math.PI) / 180;
      return `${(500 + 372 * Math.cos(radians)).toFixed(1)},${(500 + 372 * Math.sin(radians)).toFixed(1)}`;
    })
    .join(' ');

/**
 * Atrás da folha: um corte na cor do tema, o círculo ritual girando devagar e cinzas subindo.
 * Cada anel é um SVG próprio, para girar como uma camada pronta, sem redesenhar.
 */
export function MysteriumScene() {
  return (
    <div aria-hidden className="m-cena">
      <span className="m-talho" />
      <svg className="m-rito" viewBox="0 0 1000 1000">
        <circle cx="500" cy="500" r="490" />
        <circle cx="500" cy="500" r="470" />
        <circle cx="500" cy="500" r="372" />
        {Array.from({ length: 72 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${i * 5} 500 500)`}
            d={
              i % 6
                ? 'M500 30v9'
                : `M500 34l9 18-9 18-9-18zM491 80h18M500 80v22M${488 + (i % 4) * 3} 92l12 14 12-14`
            }
          />
        ))}
      </svg>
      <svg className="m-rito m-rito-dentro" viewBox="0 0 1000 1000">
        <circle cx="500" cy="500" r="300" />
        <circle cx="500" cy="500" r="292" />
        <polygon points={triangle(0)} />
        <polygon points={triangle(60)} />
        {Array.from({ length: 6 }, (_, i) => (
          <circle key={i} cx="500" cy="128" r="26" transform={`rotate(${i * 60} 500 500)`} />
        ))}
      </svg>
      {Array.from({ length: 16 }, (_, i) => (
        <i
          key={i}
          className="m-cinza"
          style={
            {
              left: `${(i * 37) % 100}%`,
              '--t': `${11 + ((i * 7) % 9)}s`,
              '--d': `${i * -1.7}s`,
              '--x': `${(i % 2 ? -1 : 1) * (3 + (i % 5))}rem`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
