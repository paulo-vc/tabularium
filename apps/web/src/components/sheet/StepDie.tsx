import type { FieldOf } from '@tabula/domain';
import { MinusIcon, PlusIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Polígono (viewBox 32×32) para cada dado padrão: triângulo, quadrado, losango, pipa, pentágono, hexágono. */
const POLYGON: Record<number, { points: string; textY: number }> = {
  4: { points: '16,3 29,28 3,28', textY: 21 },
  6: { points: '5,5 27,5 27,27 5,27', textY: 16.5 },
  8: { points: '16,2 30,16 16,30 2,16', textY: 16.5 },
  10: { points: '16,2 29,13 21,30 11,30 3,13', textY: 17 },
  12: { points: '16,2 29,12 24,29 8,29 3,12', textY: 17.5 },
  20: { points: '16,2 28,9 28,23 16,30 4,23 4,9', textY: 16.5 },
};

/**
 * Selo com a forma geométrica do dado (`d4`..`d20`). Com `accent`, usa o preenchimento e a
 * tinta do sistema (atributos e perícias treinadas); sem `accent`, fica em contorno discreto
 * (perícia no dado base).
 */
export function DieShape({
  sides,
  accent = false,
  size = 'md',
  className,
}: {
  sides: number;
  accent?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const poly = POLYGON[sides];
  const dims =
    size === 'xs' ? 'size-5' : size === 'sm' ? 'size-7' : size === 'lg' ? 'size-11' : 'size-8';
  const fontSize = sides >= 10 ? 11.5 : 13;
  return (
    <svg aria-hidden viewBox="0 0 32 32" className={cn(dims, 'shrink-0 select-none', className)}>
      {poly ? (
        <polygon
          points={poly.points}
          className={
            accent
              ? 'fill-(--sistema,var(--primary)) stroke-(--sistema,var(--primary))'
              : 'fill-muted/70 stroke-border'
          }
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      ) : (
        <circle
          cx="16"
          cy="16"
          r="13"
          className={
            accent
              ? 'fill-(--sistema,var(--primary)) stroke-(--sistema,var(--primary))'
              : 'fill-muted/70 stroke-border'
          }
          strokeWidth="1.75"
        />
      )}
      <text
        x="16"
        y={poly ? poly.textY : 16.5}
        textAnchor="middle"
        dominantBaseline="central"
        className={cn(
          'font-mono font-bold',
          accent ? 'fill-(--sistema-tinta,var(--primary-foreground))' : 'fill-foreground',
        )}
        fontSize={fontSize}
      >
        {sides}
      </text>
    </svg>
  );
}

/**
 * Seletor de dado de passo (`− [d8] +`): sobe ou desce entre as opções da escolha (`d4`..`d12`)
 * com alvos confortáveis no PC e no toque.
 */
export function StepDieControl({
  field,
  value,
  onChange,
  label,
  compact = false,
  tile = false,
  accent,
}: {
  field: FieldOf<'select'>;
  value: string;
  onChange: (next: string) => void;
  label?: string | undefined;
  compact?: boolean | undefined;
  /** Versão justa para caber em 3 colunas num bloco de atributo (PC e celular). */
  tile?: boolean | undefined;
  /** Força destaque (ex.: atributo). Sem isso, destaca quando passou da primeira opção (treinada). */
  accent?: boolean | undefined;
}) {
  const index = Math.max(
    0,
    field.options.findIndex((option) => option.value === value),
  );
  const current = field.options[index] ?? field.options[0];
  const sides = current?.number ?? 4;
  const highlighted = accent ?? index > 0;
  const name = label ?? field.label;

  const step = (delta: -1 | 1) => {
    const next = field.options[index + delta];
    if (next) onChange(next.value);
  };

  const buttonClass = cn(
    'border-border bg-background/80 text-muted-foreground hover:border-foreground/40 hover:text-foreground inline-flex shrink-0 items-center justify-center rounded border transition-colors disabled:pointer-events-none disabled:opacity-30',
    tile
      ? 'size-5 pointer-coarse:size-7'
      : compact
        ? 'size-6 pointer-coarse:size-9'
        : 'size-7 pointer-coarse:size-10',
  );

  return (
    <div
      role="group"
      aria-label={`${name}: ${current?.label ?? `d${sides}`}`}
      className={cn('inline-flex items-center', tile ? 'gap-0.5' : 'gap-1')}
    >
      <button
        type="button"
        className={buttonClass}
        aria-label={`Diminuir ${name}`}
        disabled={index <= 0}
        onClick={() => step(-1)}
      >
        <MinusIcon className="size-3" />
      </button>
      <span
        className="inline-flex items-center justify-center"
        title={current?.label ?? `d${sides}`}
      >
        <DieShape sides={sides} accent={highlighted} size={tile ? 'md' : compact ? 'sm' : 'lg'} />
        <span className="sr-only">{current?.label ?? `d${sides}`}</span>
      </span>
      <button
        type="button"
        className={buttonClass}
        aria-label={`Aumentar ${name}`}
        disabled={index >= field.options.length - 1}
        onClick={() => step(1)}
      >
        <PlusIcon className="size-3" />
      </button>
    </div>
  );
}
