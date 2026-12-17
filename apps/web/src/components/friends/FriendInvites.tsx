import { friendName, tableOf, type Friend, type FriendInvite } from '@tabula/domain';
import { friendTableId } from '@tabula/sync';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'wouter';
import { encodeInvite, INVITE_ROUTE } from '@/app/invite-link';
import { useServices } from '@/app/services-context';
import { useLiveSession } from '@/components/live/use-live-session';
import { systemTheme } from '@/components/use-system-accent';
import { Button } from '@/components/ui/button';
import { Initials } from './FriendPerson';
import { pendingInvite, useFriendList, useNow } from './use-friends';

/** Convites dos amigos para a mesa, no alto do Início. */
export function FriendInvites() {
  const now = useNow();
  const live = useLiveSession();
  const liveId = live.kind === 'nenhuma' ? undefined : live.campaignId;
  const invites = (useFriendList() ?? []).flatMap((friend) => {
    const received = pendingInvite(friend, now);
    return received && received.invite.campaignId !== liveId ? [{ friend, received }] : [];
  });
  return invites.map(({ friend, received }) => (
    <FriendInviteCard key={friend.code} friend={friend} received={received} now={now} />
  ));
}

function FriendInviteCard({
  friend,
  received: { invite },
  now,
}: {
  friend: Friend;
  received: FriendInvite;
  now: number;
}) {
  const { friends, catalog, campaignRepository } = useServices();
  const template = useLiveQuery(
    async () => (await catalog.list()).find((t) => t.id === invite.templateRef.id),
    [catalog, invite.templateRef.id],
  );
  const joined = useLiveQuery(
    async () => Boolean(await campaignRepository.get(invite.campaignId)),
    [campaignRepository, invite.campaignId],
  );
  const table = tableOf(friend, now);
  const players = table?.id === friendTableId(invite.campaignId) ? table.players : undefined;
  const answer = () => void friends.answerInvite(friend.code);
  return (
    <section
      aria-label={`Convite de ${friendName(friend)}`}
      className="cantoneiras bg-card border-foreground flex flex-wrap items-center gap-x-6 gap-y-4 rounded-md border p-5"
    >
      <div className="flex min-w-0 flex-1 basis-64 flex-wrap items-center gap-x-3.5 gap-y-3">
        <Initials name={friendName(friend)} className="size-12 text-lg" />
        <div className="min-w-0 flex-1">
          <p className="text-muted-foreground text-sm">{friendName(friend)} convidou você</p>
          <h2 className="font-heading truncate text-2xl leading-tight font-semibold">
            {invite.name}
          </h2>
        </div>
        <p className="text-muted-foreground flex basis-full items-center gap-2 text-sm">
          <span
            {...systemTheme(template)}
            aria-hidden
            className="selo-hex size-3 shrink-0 bg-(--sistema,var(--traco))"
          />
          {invite.templateName}
          {players ? ` · ${players} na mesa` : ''}
        </p>
      </div>
      <div className="flex gap-2 max-sm:w-full">
        <Button variant="outline" size="lg" className="px-4 max-sm:flex-2" onClick={answer}>
          Agora não
        </Button>
        <Button size="lg" className="px-8 max-sm:flex-3" asChild>
          {joined ? (
            <Link href={`/campanhas/${invite.campaignId}`} onClick={answer}>
              Entrar
            </Link>
          ) : (
            <Link href={`${INVITE_ROUTE}${encodeInvite(invite)}`}>Entrar</Link>
          )}
        </Button>
      </div>
    </section>
  );
}
