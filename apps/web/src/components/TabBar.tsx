import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface TabItem<T extends string> {
  id: T;
  label: ReactNode;
  /** Classes da aba (ex.: só em telas estreitas). */
  className?: string;
}

/**
 * Barra de abas acessível (setas trocam de aba). O painel da aba ativa fica a cargo de quem
 * usa a barra.
 */
export function TabBar<T extends string>({
  label,
  tabs,
  active,
  onChange,
  variant = 'linha',
}: {
  label: string;
  tabs: readonly TabItem<T>[];
  active: T;
  onChange: (id: T) => void;
  /** `pilulas`: abas dentro de uma aba. */
  variant?: 'linha' | 'pilulas';
}) {
  const base = useId();
  const bar = useRef<HTMLDivElement>(null);
  // No celular a barra rola: a aba aberta fica sempre à vista (e mostra que há mais ao lado).
  useEffect(() => {
    const box = bar.current;
    const tab = box?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!box || !tab || box.scrollWidth <= box.clientWidth) return;
    box.scrollLeft = tab.offsetLeft - box.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2;
  }, [active]);
  const index = tabs.findIndex((tab) => tab.id === active);
  return (
    <div
      ref={bar}
      role="tablist"
      aria-label={label}
      className={cn(
        'flex gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none]',
        variant === 'linha' ? 'border-b' : 'gap-2',
      )}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        const step = event.key === 'ArrowRight' ? 1 : -1;
        const next = tabs[(index + step + tabs.length) % tabs.length];
        if (!next) return;
        onChange(next.id);
        document.getElementById(`${base}-${next.id}`)?.focus();
      }}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          id={`${base}-${tab.id}`}
          type="button"
          role="tab"
          aria-selected={tab.id === active}
          tabIndex={tab.id === active ? 0 : -1}
          className={cn(
            'flex shrink-0 items-center gap-1.5 text-sm font-medium whitespace-nowrap',
            variant === 'linha'
              ? '-mb-px border-b-2 px-3 py-2'
              : 'rounded-md border px-3 py-1.5 pointer-coarse:py-2.5',
            tab.id === active
              ? variant === 'linha'
                ? 'border-primary text-foreground'
                : 'border-foreground/40 bg-accent text-foreground'
              : cn(
                  'text-muted-foreground hover:text-foreground',
                  variant === 'linha' && 'border-transparent',
                ),
            tab.className,
          )}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
