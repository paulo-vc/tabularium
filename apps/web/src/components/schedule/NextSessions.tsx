import { repliesTo, sessionWhen } from '@tabula/domain';
import { ChevronRightIcon } from 'lucide-react';
import { Link } from 'wouter';
import { capitalized, DayTile } from './SessionRow';
import type { AgendaEntry } from './use-agenda';

const MINE = { vou: 'Você vai', talvez: 'Talvez você vá', nao: 'Você não vai' } as const;

/** Como estão as respostas: quantos vão (Mestre) ou o que a pessoa respondeu. */
function replyText({ gm, schedule, session }: AgendaEntry): string | null {
  const replies = repliesTo(schedule, session);
  if (!gm) return replies[0] ? MINE[replies[0].attendance] : null;
  const going = replies.filter((reply) => reply.attendance === 'vou').length;
  if (replies.length === 0) return 'Sem respostas';
  return going === 1 ? '1 vai' : `${going} vão`;
}

/** As sessões mais próximas, no Início. */
export function NextSessions({ entries, now }: { entries: readonly AgendaEntry[]; now: number }) {
  return (
    <ul className="bg-card divide-y rounded-xl border">
      {entries.map((entry) => {
        const { campaign, session, color } = entry;
        const reply = replyText(entry);
        return (
          <li key={`${campaign.id} ${session.id}`}>
            <Link
              href={`/campanhas/${campaign.id}`}
              className="hover:bg-secondary/50 flex items-center gap-3 px-4 py-3 transition-colors"
            >
              <DayTile at={session.at} color={color} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{campaign.name}</span>
                <span className="text-muted-foreground block text-sm">
                  {capitalized(sessionWhen(session.at, now))}
                </span>
              </span>
              {reply ? (
                <span className="text-muted-foreground text-sm whitespace-nowrap">{reply}</span>
              ) : (
                <span className="text-sm font-semibold whitespace-nowrap">Você vai?</span>
              )}
              <ChevronRightIcon aria-hidden className="text-muted-foreground size-4 shrink-0" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
