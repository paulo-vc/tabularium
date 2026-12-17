import {
  inviteFor,
  isOnline,
  friendName,
  sortFriends,
  tableOf,
  type Campaign,
} from '@tabula/domain';
import { friendTableId, shortInviteCode } from '@tabula/sync';
import { UserPlusIcon } from 'lucide-react';
import { encodeInvite } from '@/app/invite-link';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { copyText } from '@/lib/copy';
import { publicAppUrl } from '@/lib/public-url';
import { FriendPerson } from './FriendPerson';
import { InviteFriendButton } from './InviteFriendButton';
import { useFriendList, useNow } from './use-friends';

/** "Convidar jogadores": chama os amigos dentro do app e dá o código e o link para os outros. */
export function InviteButton({ campaign }: { campaign: Campaign }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {/* Campanha antiga ainda sem a chave do Mestre: o app a cria ao abrir (`ensureGmKeys`). */}
        <Button variant="outline" disabled={campaign.gmKey === undefined}>
          <UserPlusIcon /> Convidar jogadores
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="cantoneiras max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto rounded-md p-6 sm:max-w-[31.25rem]"
      >
        <DialogHeader>
          <DialogTitle className="text-2xl tracking-normal normal-case">
            Convidar jogadores
          </DialogTitle>
        </DialogHeader>
        <InviteOptions campaign={campaign} />
      </DialogContent>
    </Dialog>
  );
}

function InviteOptions({ campaign }: { campaign: Campaign }) {
  const { campaigns } = useServices();
  const now = useNow();
  const friends = sortFriends(
    (useFriendList() ?? []).filter((friend) => friend.status === 'amigo'),
    now,
  );
  const invite = inviteFor(campaign);
  const short = shortInviteCode(invite);
  const baseUrl = publicAppUrl();
  return (
    <>
      {friends.length > 0 && (
        <section className="space-y-1">
          <h3 className="text-muted-foreground font-sans text-[0.9375rem] font-semibold tracking-normal normal-case">
            Amigos
          </h3>
          <ul className="divide-y">
            {friends.map((friend) => {
              const online = isOnline(friend, now);
              const here = tableOf(friend, now)?.id === friendTableId(campaign.id);
              return (
                <li key={friend.code} className="flex min-h-15 items-center gap-3 py-2">
                  <FriendPerson
                    name={friendName(friend)}
                    online={online}
                    detail={
                      here ? 'Na mesa' : online ? 'No app agora' : 'Recebe quando abrir o app'
                    }
                  />
                  <InviteFriendButton friend={friend} campaigns={[campaign]} now={now} />
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <section className="space-y-2">
        {friends.length > 0 && (
          <h3 className="text-muted-foreground font-sans text-[0.9375rem] font-semibold tracking-normal normal-case">
            Outras pessoas
          </h3>
        )}
        {short && (
          <div className="flex flex-wrap gap-2">
            <output
              aria-label="Código do convite"
              className="bg-background flex min-h-10 min-w-0 flex-1 items-center rounded-sm border px-3 font-mono text-[0.9375rem] font-semibold whitespace-nowrap select-all"
            >
              {short}
            </output>
            <Button
              variant="outline"
              className="h-10 px-3.5 max-sm:w-full"
              onClick={() => void copyText(short, 'Código')}
            >
              Copiar código
            </Button>
          </div>
        )}
        {baseUrl ? (
          <Button
            variant="outline"
            className="h-10 w-full"
            onClick={() => void copyText(campaigns.inviteLink(campaign, baseUrl), 'Link')}
          >
            Copiar link
          </Button>
        ) : (
          <Button
            variant="outline"
            className="h-10 w-full"
            title="Vale mesmo com a sessão fechada"
            onClick={() => void copyText(encodeInvite(invite), 'Convite')}
          >
            Copiar convite completo
          </Button>
        )}
      </section>
    </>
  );
}
