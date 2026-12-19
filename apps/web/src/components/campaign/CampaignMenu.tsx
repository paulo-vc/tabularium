import { EllipsisIcon, type LucideIcon } from 'lucide-react';
import { useId } from 'react';
import { createPortal } from 'react-dom';
import { useSectionSlot } from '@/components/section-slot';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export interface CampaignSection<T extends string> {
  id: T;
  label: string;
  icon: LucideIcon;
  /** Algo acontece ali agora: quantos (número) ou só um ponto. */
  live?: number | boolean;
  /** No computador, já está sempre à vista ao lado: só vira item em telas estreitas. */
  narrow?: boolean;
  /** Na barra do celular, fica dentro de "Mais". */
  more?: boolean;
}

/**
 * Menu da campanha, do Mestre. Ocupa a navegação do app: no computador, o trilho lateral, com
 * ícone e nome; no celular, a barra inferior, com o que se usa durante o jogo e o resto em "Mais".
 */
export function CampaignMenu<T extends string>({
  sections,
  active,
  onChange,
}: {
  sections: readonly CampaignSection<T>[];
  active: T;
  onChange: (id: T) => void;
}) {
  const base = useId();
  const { element, layout } = useSectionSlot();
  if (!element) return null;
  const bar = layout === 'barra';
  const tabs = bar ? sections.filter((section) => !section.more) : sections;
  const more = bar ? sections.filter((section) => section.more) : [];
  const inMore = more.find((section) => section.id === active);
  const focusable = inMore ? tabs[0]?.id : active;

  const item = (selected: boolean) =>
    cn(
      'relative flex min-w-0 flex-col items-center justify-center gap-1 font-medium transition-colors',
      bar
        ? 'h-14 flex-1 text-[0.6875rem]'
        : 'hover:text-foreground hover:bg-secondary/60 min-h-14 w-full rounded-sm text-xs',
      selected ? 'text-foreground' : 'text-muted-foreground',
      selected &&
        (bar
          ? 'before:bg-foreground before:absolute before:inset-x-3 before:top-0 before:h-0.5'
          : 'bg-secondary'),
    );

  return createPortal(
    <>
      <div
        role="tablist"
        aria-label="Partes da campanha"
        aria-orientation={bar ? 'horizontal' : 'vertical'}
        className={cn('flex', bar ? 'min-w-0 flex-4' : 'flex-col gap-1')}
        onKeyDown={(event) => {
          const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
          if (!step) return;
          event.preventDefault();
          // Só os itens à vista: os de tela estreita somem no computador.
          const shown = tabs.filter(
            (tab) => document.getElementById(`${base}-${tab.id}`)?.offsetParent !== null,
          );
          const at = shown.findIndex((tab) => tab.id === active);
          const next = shown[(at + step + shown.length) % shown.length];
          if (!next) return;
          onChange(next.id);
          document.getElementById(`${base}-${next.id}`)?.focus();
        }}
      >
        {tabs.map((section) => (
          <button
            key={section.id}
            id={`${base}-${section.id}`}
            type="button"
            role="tab"
            aria-selected={section.id === active}
            tabIndex={section.id === focusable ? 0 : -1}
            className={cn(item(section.id === active), section.narrow && 'lg:hidden')}
            onClick={() => onChange(section.id)}
          >
            <SectionFace section={section} />
          </button>
        ))}
      </div>
      {more.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={inMore ? `Mais: ${inMore.label}` : 'Mais'}
              className={item(inMore !== undefined)}
            >
              <SectionFace
                section={{
                  ...(inMore ?? { label: 'Mais', icon: EllipsisIcon }),
                  live: more.some((section) => section.live),
                }}
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top" className="w-48">
            {more.map((section) => (
              <DropdownMenuItem
                key={section.id}
                className={cn('gap-3 px-3 py-3 text-base', section.id === active && 'bg-accent')}
                onSelect={() => onChange(section.id)}
              >
                <section.icon className="size-5" strokeWidth={1.8} /> {section.label}
                {section.live && <Dot className="ml-auto" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </>,
    element,
  );
}

const Dot = ({ className }: { className?: string }) => (
  <span aria-hidden className={cn('size-2 rounded-full bg-(--sucesso,#2f7a4e)', className)} />
);

function SectionFace({
  section: { label, icon: Icon, live },
}: {
  section: Pick<CampaignSection<string>, 'label' | 'icon' | 'live'>;
}) {
  return (
    <>
      <span className="relative">
        <Icon className="size-5" strokeWidth={1.8} />
        {typeof live === 'number' && live > 0 && (
          <span
            aria-hidden
            className="bg-primary text-primary-foreground absolute -top-1.5 -right-2.5 grid h-4 min-w-4 place-items-center rounded-xs px-0.5 text-[0.625rem] font-semibold"
          >
            {live}
          </span>
        )}
        {live === true && <Dot className="absolute -top-0.5 -right-1.5" />}
      </span>
      <span className="max-w-full truncate">{label}</span>
    </>
  );
}
