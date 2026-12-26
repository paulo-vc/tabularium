import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Uma opção de uma lista em que só uma vale, em linha inteira. */
export function Choice({
  name,
  checked,
  onChoose,
  mark,
  title,
  detail,
  theme,
}: {
  /** O mesmo em todas as opções da lista. */
  name: string;
  checked: boolean;
  onChoose: () => void;
  mark: ReactNode;
  title: string;
  detail?: string | undefined;
  /** Atributos do tema do sistema. */
  theme?: object | undefined;
}) {
  return (
    <label
      {...theme}
      className={cn(
        'bg-card has-focus-visible:ring-ring flex min-h-15 cursor-pointer items-center gap-3 rounded-xs border px-3.5 py-2 has-focus-visible:ring-2',
        checked && 'border-foreground outline-foreground outline -outline-offset-2',
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChoose}
        className="sr-only"
        aria-label={detail ? `${title}, ${detail}` : title}
      />
      {mark}
      <span className="min-w-0">
        <span className="block truncate">{title}</span>
        {detail && <span className="text-muted-foreground block truncate text-sm">{detail}</span>}
      </span>
    </label>
  );
}
