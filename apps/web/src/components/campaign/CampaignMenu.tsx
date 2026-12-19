import { EllipsisIcon, type LucideIcon } from 'lucide-react';
import { createPortal } from 'react-dom';
import { Link } from 'wouter';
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
  href: string;
  /** Algo acontece ali agora: quantos (número) ou só um ponto. */
  live?: number | boolean;
  /** No computador, já está sempre à vista ao lado: só vira item em telas estreitas. */
  narrow?: boolean;
  /** Na barra do celular, fica dentro de "Mais". */
  more?: boolean;
}

/**
 * Menu da campanha, do Mestre. No computador, uma coluna ao lado do menu do app, que continua no
 * lugar; no celular, a barra inferior, com o que se usa durante o jogo e o resto em "Mais".
 */
export function CampaignMenu<T extends string>({
  sections,
  active,
}: {
  sections: readonly CampaignSection<T>[];
  active: T;
}) {
  const { element, layout } = useSectionSlot();
  if (!element) return null;
  const bar = layout === 'barra';
  const shown = bar ? sections.filter((section) => !section.more) : sections;
  const more = bar ? sections.filter((section) => section.more) : [];
  const inMore = more.find((section) => section.id === active);

  const item = (selected: boolean) =>
    cn(
      'relative flex min-w-0 items-center font-medium transition-colors',
      bar
        ? 'h-14 flex-1 flex-col justify-center gap-1 text-[0.6875rem]'
        : 'hover:text-foreground hover:bg-secondary/60 min-h-14 w-full flex-col justify-center gap-1 rounded-sm text-xs xl:min-h-10 xl:flex-row xl:justify-start xl:gap-3 xl:px-2.5 xl:text-[0.9375rem]',
      selected ? 'text-foreground' : 'text-muted-foreground',
      selected &&
        (bar
          ? 'before:bg-foreground before:absolute before:inset-x-3 before:top-0 before:h-0.5'
          : 'bg-secondary xl:font-semibold'),
    );

  return createPortal(
    <>
      {shown.map((section) => (
        <Link
          key={section.id}
          href={section.href}
          aria-current={section.id === active ? 'page' : undefined}
          className={cn(item(section.id === active), section.narrow && 'lg:hidden')}
        >
          <SectionFace section={section} />
        </Link>
      ))}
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
                asChild
              >
                <Link href={section.href}>
                  <section.icon className="size-5" strokeWidth={1.8} /> {section.label}
                  {section.live && <Dot className="ml-auto" />}
                </Link>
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
        <Icon aria-hidden className="size-5" strokeWidth={1.8} />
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
