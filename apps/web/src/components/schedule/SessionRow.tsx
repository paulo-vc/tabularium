import {
  ATTENDANCES,
  monthName,
  repliesTo,
  sessionWhen,
  type Attendance,
  type Campaign,
  type Schedule,
  type SessionDate,
} from '@tabula/domain';
import { PencilIcon } from 'lucide-react';
import { Link } from 'wouter';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SaveToCalendar } from './SaveToCalendar';
import { SessionDateDialog } from './SessionDateDialog';
import { ATTENDANCE_LABELS } from './use-agenda';

/** "sábado às 20h" no começo de uma linha: "Sábado às 20h". */
export const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** A folhinha do calendário: o dia e o mês. */
export function DayTile({ at, color }: { at: number; color?: string | undefined }) {
  const date = new Date(at);
  return (
    <span
      aria-hidden
      className="bg-secondary border-t-foreground/40 grid w-12 shrink-0 justify-items-center rounded-sm border-t-3 py-1"
      style={color ? { borderTopColor: color } : undefined}
    >
      <span className="text-xl leading-6 font-semibold tabular-nums">{date.getDate()}</span>
      <span className="text-muted-foreground text-xs leading-4">
        {monthName(date.getMonth()).slice(0, 3)}
      </span>
    </span>
  );
}

const GROUPS: readonly [Attendance, string][] = [
  ['vou', 'Vão'],
  ['talvez', 'Talvez'],
  ['nao', 'Não vão'],
];

/**
 * Uma sessão marcada. O Mestre vê quem vai e muda a data; o jogador diz se vai. `color`: nas
 * listas com várias campanhas, a cor e o nome da campanha.
 */
export function SessionRow({
  campaign,
  schedule,
  session,
  gm,
  now,
  color,
}: {
  campaign: Campaign;
  schedule: Schedule;
  session: SessionDate;
  gm: boolean;
  now: number;
  color?: string;
}) {
  const service = useServices().schedule;
  const replies = repliesTo(schedule, session);
  const when = capitalized(sessionWhen(session.at, now));
  const mine = gm ? undefined : replies[0]?.attendance;
  return (
    <li
      // As respostas do jogador descem no celular; os dois botões do Mestre cabem ao lado.
      className={cn('flex items-center gap-x-4 gap-y-3 py-3', !gm && 'flex-wrap')}
      aria-label={when}
    >
      <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
        <DayTile at={session.at} color={color} />
        <div className="min-w-0">
          {color && (
            <Link
              href={`/campanhas/${campaign.id}`}
              className="block truncate text-base font-medium underline-offset-2 hover:underline"
            >
              {campaign.name}
            </Link>
          )}
          <p className={color ? 'text-muted-foreground text-sm' : 'text-base font-medium'}>
            {when}
          </p>
          {session.note && <p className="text-muted-foreground text-sm">{session.note}</p>}
          {gm && (
            <p className="text-muted-foreground text-sm">
              {replies.length === 0
                ? 'Ninguém respondeu ainda'
                : GROUPS.flatMap(([attendance, label]) => {
                    const names = replies.filter((r) => r.attendance === attendance);
                    return names.length > 0
                      ? [`${label}: ${names.map((r) => r.name).join(', ')}`]
                      : [];
                  }).join(' · ')}
            </p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1">
        {!gm && (
          <div role="group" aria-label="Você vai?" className="flex rounded-md border p-0.5">
            {ATTENDANCES.map((attendance) => (
              <button
                key={attendance}
                type="button"
                aria-pressed={mine === attendance}
                onClick={() => void service.reply(campaign.id, session, attendance)}
                className={cn(
                  'focus-visible:ring-ring min-h-10 rounded-sm px-3 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 sm:min-h-8',
                  mine === attendance
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {ATTENDANCE_LABELS[attendance]}
              </button>
            ))}
          </div>
        )}
        <SaveToCalendar title={campaign.name} session={session} />
        {gm && (
          <SessionDateDialog
            campaignId={campaign.id}
            schedule={schedule}
            session={session}
            trigger={
              <Button variant="ghost" size="icon" aria-label="Mudar a sessão" title="Mudar">
                <PencilIcon />
              </Button>
            }
          />
        )}
      </div>
    </li>
  );
}
