import { SESSION_DATE_LIMIT, upcomingSessions, type Campaign } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarPlusIcon } from 'lucide-react';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import { SessionDateDialog } from './SessionDateDialog';
import { SessionRow } from './SessionRow';
import { useNow } from './use-agenda';

/** As próximas sessões, na Mesa. O jogador só vê o quadro quando há alguma marcada. */
export function CampaignSchedule({ campaign, gm }: { campaign: Campaign; gm: boolean }) {
  const service = useServices().schedule;
  const now = useNow();
  const schedule = useLiveQuery(
    async () => (await service.get(campaign.id)) ?? null,
    [service, campaign.id],
  );
  if (schedule === undefined) return null;
  const sessions = upcomingSessions(schedule?.sessions ?? [], now);
  if (!gm && sessions.length === 0) return null;
  return (
    <section aria-label="Próximas sessões" className="bg-card rounded-xl border px-4 py-1">
      <div className="flex min-h-12 items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-semibold tracking-wide uppercase">
          {sessions.length > 0 ? 'Próximas sessões' : 'Sem sessão marcada'}
        </h2>
        {gm && sessions.length < SESSION_DATE_LIMIT && (
          <SessionDateDialog
            campaignId={campaign.id}
            schedule={schedule ?? undefined}
            trigger={
              <Button variant="outline" size="sm">
                <CalendarPlusIcon /> Marcar sessão
              </Button>
            }
          />
        )}
      </div>
      {schedule && sessions.length > 0 && (
        <ul className="divide-y border-t">
          {sessions.map((session) => (
            <SessionRow
              key={session.id}
              campaign={campaign}
              schedule={schedule}
              session={session}
              gm={gm}
              now={now}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
