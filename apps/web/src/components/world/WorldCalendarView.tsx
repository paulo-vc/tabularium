import {
  daysInMonth,
  eventsOn,
  sameDay,
  shiftMonth,
  weekdayOf,
  WORLD_LIMITS,
  worldDateText,
  worldMonthText,
  type WorldCalendar,
  type WorldDate,
  type WorldEvent,
} from '@tabula/domain';
import {
  ArrowLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeIcon,
  EyeOffIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Link } from 'wouter';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { campaignPath } from '@/lib/campaign-path';
import { cn } from '@/lib/utils';
import { useWorldCalendar } from './use-world';
import { NewWorldCalendar } from './WorldDate';
import { WorldCalendarDialog } from './WorldCalendarDialog';

/** O mês do mundo, com o que acontece em cada dia. O Mestre muda; o jogador só lê. */
export function WorldCalendarView({ campaignId, gm }: { campaignId: string; gm: boolean }) {
  const { world } = useServices();
  const calendar = useWorldCalendar(campaignId);
  // Sem um dia escolhido, a tela acompanha a data do mundo.
  const [chosen, setChosen] = useState<WorldDate | null>(null);
  if (calendar === undefined) return null;
  const back = (
    <Button variant="ghost" size="icon" asChild>
      <Link href={campaignPath(campaignId)} aria-label="Voltar à Mesa">
        <ArrowLeftIcon />
      </Link>
    </Button>
  );
  if (calendar === null) {
    return (
      <div className="flex items-center gap-3">
        {back}
        {gm ? (
          <NewWorldCalendar campaignId={campaignId} />
        ) : (
          <p className="text-muted-foreground">Esta campanha não tem calendário do mundo.</p>
        )}
      </div>
    );
  }
  // O dia escolhido pode ter saído numa mudança dos meses.
  const day = chosen && chosen.day <= daysInMonth(calendar, chosen) ? chosen : calendar.today;
  return (
    <div className="@container space-y-4">
      <div className="flex min-h-11 items-center gap-2">
        {back}
        <h2 className="font-heading min-w-0 flex-1 truncate text-2xl font-semibold">
          {worldDateText(calendar, calendar.today)}
        </h2>
        {gm && (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setChosen(null);
                void world.passDay(campaignId);
              }}
            >
              Passar 1 dia
            </Button>
            <WorldCalendarDialog
              campaignId={campaignId}
              calendar={calendar}
              trigger={
                <Button variant="ghost" size="icon" aria-label="Editar calendário">
                  <PencilIcon />
                </Button>
              }
            />
          </>
        )}
      </div>
      <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1fr)_17rem]">
        <Month calendar={calendar} day={day} onChoose={setChosen} />
        <Day key={worldDateText(calendar, day)} {...{ campaignId, calendar, day, gm }} />
      </div>
    </div>
  );
}

function Month({
  calendar,
  day: chosen,
  onChoose,
}: {
  calendar: WorldCalendar;
  day: WorldDate;
  onChoose: (day: WorldDate) => void;
}) {
  const { year, month } = chosen;
  const { today } = calendar;
  const title = worldMonthText(calendar, chosen);
  const turn = (by: 1 | -1) => {
    const next = shiftMonth(calendar, chosen, by, WORLD_LIMITS.year);
    const here = next && next.year === today.year && next.month === today.month;
    return {
      disabled: next === null,
      onClick: () => next && onChoose({ ...next, day: here ? today.day : 1 }),
    };
  };
  return (
    <section
      aria-label={`Calendário de ${title}`}
      className="bg-card @container min-w-0 rounded-xl border p-3"
    >
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="icon" aria-label="Mês anterior" {...turn(-1)}>
          <ChevronLeftIcon />
        </Button>
        <h3 className="font-heading text-xl font-semibold" aria-live="polite">
          {title}
        </h3>
        <Button variant="ghost" size="icon" aria-label="Próximo mês" {...turn(1)}>
          <ChevronRightIcon />
        </Button>
      </div>
      <div
        className="mt-2 grid gap-1"
        style={{ gridTemplateColumns: `repeat(${calendar.weekdays.length}, minmax(0, 1fr))` }}
      >
        {calendar.weekdays.map((weekday, index) => (
          <span
            key={index}
            aria-hidden
            className="text-muted-foreground overflow-hidden py-1 text-center text-xs text-clip whitespace-nowrap @lg:text-sm"
          >
            <span className="@lg:hidden">{weekday.slice(0, 3)}</span>
            <span className="hidden @lg:inline">{weekday}</span>
          </span>
        ))}
        {Array.from({ length: daysInMonth(calendar, chosen) }, (_, index) => {
          const date = { year, month, day: index + 1 };
          const column = weekdayOf(calendar, date);
          const events = eventsOn(calendar, date);
          const isToday = sameDay(date, today);
          const label = [`${calendar.weekdays[column]}, dia ${date.day}`, isToday && 'hoje']
            .filter(Boolean)
            .join(', ');
          return (
            <button
              key={date.day}
              type="button"
              aria-pressed={sameDay(date, chosen)}
              aria-current={isToday ? 'date' : undefined}
              aria-label={[label, events.map((event) => event.text).join('; ')]
                .filter(Boolean)
                .join(': ')}
              style={index === 0 ? { gridColumnStart: column + 1 } : undefined}
              className={cn(
                'bg-secondary/50 hover:bg-secondary focus-visible:ring-ring flex h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-sm border border-transparent text-sm tabular-nums outline-none focus-visible:ring-2 @lg:h-18 @lg:items-stretch @lg:justify-start @lg:px-2 @lg:py-1.5 @lg:text-left',
                isToday && 'bg-foreground text-background hover:bg-foreground/90 font-semibold',
                sameDay(date, chosen) && !isToday && 'border-foreground',
              )}
              onClick={() => onChoose(date)}
            >
              <span className="flex items-baseline justify-between">
                {date.day}
                {events.length > 1 && (
                  <span className="hidden text-xs font-normal opacity-70 @lg:inline">
                    {events.length}
                  </span>
                )}
              </span>
              {events[0] && (
                <>
                  <span
                    className={cn(
                      'size-1.5 rounded-full bg-current @lg:hidden',
                      events.every((event) => !event.shared) && 'opacity-50',
                    )}
                  />
                  <span
                    className={cn(
                      'hidden font-sans text-[0.8125rem] leading-tight font-normal wrap-anywhere @lg:line-clamp-2',
                      !events[0].shared && 'opacity-60',
                    )}
                  >
                    {events[0].text}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Day({
  campaignId,
  calendar,
  day,
  gm,
}: {
  campaignId: string;
  calendar: WorldCalendar;
  day: WorldDate;
  gm: boolean;
}) {
  const { world } = useServices();
  const events = eventsOn(calendar, day);
  const title = worldDateText(calendar, day);
  return (
    <section aria-label={title} className="bg-card min-w-0 space-y-3 rounded-xl border p-4">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-xl font-semibold">{title.replace(/, \d+$/, '')}</h3>
        {gm && !sameDay(day, calendar.today) && (
          <Button variant="outline" size="sm" onClick={() => void world.goTo(campaignId, day)}>
            Hoje é este dia
          </Button>
        )}
      </div>
      {events.length > 0 ? (
        <ul className="divide-y border-y">
          {events.map((event) => (
            <EventRow key={event.id} campaignId={campaignId} event={event} gm={gm} />
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-sm">Nada neste dia.</p>
      )}
      {gm && <NewEvent campaignId={campaignId} day={day} />}
    </section>
  );
}

function EventRow({
  campaignId,
  event,
  gm,
}: {
  campaignId: string;
  event: WorldEvent;
  gm: boolean;
}) {
  const { world } = useServices();
  return (
    <li className="py-2.5">
      <p className="wrap-anywhere">{event.text}</p>
      {gm && (
        <div className="-ml-2 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground px-2 font-normal"
            aria-label={`${event.text}: ${event.shared ? 'a mesa vê. Esconder' : 'só o Mestre vê. Mostrar à mesa'}`}
            onClick={() => void world.showEvent(campaignId, event.id, !event.shared)}
          >
            {event.shared ? <EyeIcon /> : <EyeOffIcon />}
            {event.shared ? 'A mesa vê' : 'Só o Mestre vê'}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground"
            aria-label={`Apagar ${event.text}`}
            onClick={() => void world.removeEvent(campaignId, event.id)}
          >
            <Trash2Icon />
          </Button>
        </div>
      )}
    </li>
  );
}

function NewEvent({ campaignId, day }: { campaignId: string; day: WorldDate }) {
  const { world } = useServices();
  const [text, setText] = useState('');
  const [shared, setShared] = useState(true);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = await world.addEvent(campaignId, day, { text: text.trim(), shared });
    if (result.ok) setText('');
    else toast.error(result.error.message);
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="mundo-evento">Acontecimento</Label>
        <Input
          id="mundo-evento"
          value={text}
          autoComplete="off"
          maxLength={WORLD_LIMITS.eventText}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Checkbox
            id="mundo-mesa-ve"
            checked={shared}
            onCheckedChange={(value) => setShared(value === true)}
          />
          <Label htmlFor="mundo-mesa-ve" className="font-normal">
            A mesa vê
          </Label>
        </div>
        <Button type="submit" size="sm" variant="outline" disabled={!text.trim()}>
          <PlusIcon /> Adicionar
        </Button>
      </div>
    </form>
  );
}
