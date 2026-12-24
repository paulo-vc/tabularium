import { monthName } from '@tabula/domain';
import { ArrowLeftIcon, CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'wouter';
import { SessionRow } from '@/components/schedule/SessionRow';
import { useAgenda, useNow, type AgendaEntry } from '@/components/schedule/use-agenda';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const;
const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

/** A agenda: as sessões de todas as campanhas, como Mestre ou jogador, num calendário só. */
export function AgendaPage() {
  const now = useNow();
  const entries = useAgenda(now);
  const [day, setDay] = useState<string | null>(null);
  if (!entries) return null;
  const onDay = entries.filter(({ session }) => dayKey(new Date(session.at)) === day);
  // O dia escolhido pode ter ficado sem sessões.
  const shown = onDay.length > 0 ? onDay : entries;
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/campanhas" aria-label="Voltar às campanhas">
            <ArrowLeftIcon />
          </Link>
        </Button>
        <h1 className="text-2xl font-bold tracking-tight">Agenda</h1>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <Month
          entries={entries}
          now={now}
          selected={onDay.length > 0 ? day : null}
          onSelect={setDay}
        />
        {entries.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-16 text-center">
            <CalendarDaysIcon className="text-muted-foreground size-10" />
            <p className="text-muted-foreground text-balance">
              Nenhuma sessão marcada. O Mestre marca na Mesa da campanha.
            </p>
          </div>
        ) : (
          <ul aria-label="Sessões marcadas" className="bg-card divide-y rounded-xl border px-4">
            {shown.map((entry) => (
              <SessionRow key={`${entry.campaign.id} ${entry.session.id}`} {...entry} now={now} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Month({
  entries,
  now,
  selected,
  onSelect,
}: {
  entries: readonly AgendaEntry[];
  now: number;
  selected: string | null;
  onSelect: (day: string | null) => void;
}) {
  const today = new Date(now);
  // Meses a partir do atual; abre no da próxima sessão.
  const [offset, setOffset] = useState(() => {
    const next = new Date(entries[0]?.session.at ?? now);
    return (next.getFullYear() - today.getFullYear()) * 12 + next.getMonth() - today.getMonth();
  });
  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const title = `${monthName(first.getMonth())} de ${first.getFullYear()}`;
  return (
    <section aria-label={`Calendário de ${title}`} className="bg-card rounded-xl border p-3">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Mês anterior"
          onClick={() => setOffset(offset - 1)}
        >
          <ChevronLeftIcon />
        </Button>
        <h2 className="text-base font-semibold" aria-live="polite">
          {title}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Próximo mês"
          onClick={() => setOffset(offset + 1)}
        >
          <ChevronRightIcon />
        </Button>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} aria-hidden className="text-muted-foreground py-1 text-xs">
            {weekday}
          </span>
        ))}
        {Array.from({ length: days }, (_, index) => {
          const date = new Date(first.getFullYear(), first.getMonth(), index + 1);
          const key = dayKey(date);
          const here = entries.filter(({ session }) => dayKey(new Date(session.at)) === key);
          const className = cn(
            'grid h-11 content-center justify-items-center gap-1 rounded-sm text-sm tabular-nums',
            key === dayKey(today) && 'ring-foreground/40 ring-1',
          );
          const style = index === 0 ? { gridColumnStart: date.getDay() + 1 } : undefined;
          if (here.length === 0) {
            return (
              <span key={key} className={cn(className, 'text-muted-foreground')} style={style}>
                {index + 1}
              </span>
            );
          }
          return (
            <button
              key={key}
              type="button"
              aria-pressed={selected === key}
              aria-label={`Dia ${index + 1}: ${here.map((e) => e.campaign.name).join(', ')}`}
              className={cn(
                className,
                'focus-visible:ring-ring font-semibold outline-none focus-visible:ring-2',
                selected === key ? 'bg-accent' : 'bg-secondary hover:bg-accent',
              )}
              style={style}
              onClick={() => onSelect(selected === key ? null : key)}
            >
              {index + 1}
              <span className="flex gap-0.5">
                {here.slice(0, 4).map((entry) => (
                  <span
                    key={`${entry.campaign.id} ${entry.session.id}`}
                    className="h-1 w-2.5 rounded-full"
                    style={{ backgroundColor: entry.color }}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
