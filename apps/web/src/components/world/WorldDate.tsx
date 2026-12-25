import { worldDateText } from '@tabula/domain';
import { CalendarDaysIcon, CalendarPlusIcon } from 'lucide-react';
import { Link } from 'wouter';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import { campaignPath } from '@/lib/campaign-path';
import { useWorldCalendar } from './use-world';
import { WorldCalendarDialog } from './WorldCalendarDialog';

/** A data do mundo, no topo da Mesa. Tocar nela abre o mês. */
export function WorldDateBar({ campaignId, gm }: { campaignId: string; gm: boolean }) {
  const { world } = useServices();
  const calendar = useWorldCalendar(campaignId);
  if (!calendar) return null;
  return (
    <section
      aria-label="Data do mundo"
      className="bg-card flex min-h-13 items-center gap-2 rounded-xl border pr-3"
    >
      <Link
        href={campaignPath(campaignId, 'calendario')}
        className="hover:text-foreground/80 focus-visible:ring-ring flex min-h-13 min-w-0 flex-1 items-center gap-3 rounded-xl pl-4 outline-none focus-visible:ring-2"
      >
        <CalendarDaysIcon className="text-muted-foreground size-5 shrink-0" aria-hidden />
        <span className="font-heading min-w-0 truncate text-xl font-semibold">
          {worldDateText(calendar, calendar.today)}
        </span>
      </Link>
      {gm && (
        <Button variant="outline" size="sm" onClick={() => void world.passDay(campaignId)}>
          Passar 1 dia
        </Button>
      )}
    </section>
  );
}

/** Para o Mestre que ainda não tem um calendário. */
export function NewWorldCalendar({ campaignId }: { campaignId: string }) {
  const calendar = useWorldCalendar(campaignId);
  if (calendar !== null) return null;
  return (
    <WorldCalendarDialog
      campaignId={campaignId}
      calendar={undefined}
      trigger={
        <Button variant="outline">
          <CalendarPlusIcon /> Calendário do mundo
        </Button>
      }
    />
  );
}
