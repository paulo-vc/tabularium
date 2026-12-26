import {
  friendName,
  isOnline,
  lastSeenText,
  sortFriends,
  tableOf,
  type Friend,
} from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckIcon, XIcon } from 'lucide-react';
import { useEffect } from 'react';
import { useServices } from '@/app/services-context';
import { FriendMenu } from '@/components/friends/FriendMenu';
import {
  AddFriend,
  FirstName,
  MyCode,
  Panel,
  PanelDialog,
} from '@/components/friends/FriendPanels';
import { FriendPerson } from '@/components/friends/FriendPerson';
import { InviteFriendButton } from '@/components/friends/InviteFriendButton';
import { useFriendList, useInviteTargets, useNow } from '@/components/friends/use-friends';
import { sinceText } from '@/components/SheetCard';
import { useDisplayName } from '@/components/use-device';
import { useMediaQuery } from '@/components/use-media-query';
import { Button } from '@/components/ui/button';

/**
 * Amigos: quem está no app, chamar para a mesa, pedidos e o código deste aparelho. Abrir esta
 * página pela primeira vez é o que liga os amigos (ver `FriendsService`).
 */
export function FriendsPage() {
  const { friends } = useServices();
  const code = useLiveQuery(() => friends.myCode(), [friends]);
  const savedName = useDisplayName();
  const list = useFriendList();
  const wide = useMediaQuery('(min-width: 1024px)');
  useEffect(() => {
    if (code === null && savedName) void friends.signUp(savedName);
  }, [friends, code, savedName]);

  const having = (status: Friend['status']) => (list ?? []).filter((f) => f.status === status);
  const requests = having('recebido');
  const ready = code && list;
  return (
    <div className="space-y-5">
      <div className="flex min-h-10 items-center gap-2 md:gap-4">
        <h1 className="celular:sr-only text-2xl max-md:mr-auto">Amigos</h1>
        <span aria-hidden className="hachura hidden h-2 flex-1 md:block" />
        {ready && !wide && (
          <>
            <PanelDialog
              title="Seu código"
              trigger={
                <Button variant="outline" className="h-10 px-3.5">
                  Meu código
                </Button>
              }
            >
              {() => <MyCode code={code} />}
            </PanelDialog>
            <PanelDialog
              title="Adicionar amigo"
              trigger={<Button className="h-10 px-3.5">Adicionar</Button>}
            >
              {(close) => <AddFriend onDone={close} />}
            </PanelDialog>
          </>
        )}
      </div>

      {code === null && savedName === '' && <FirstName />}

      {ready && (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
          {!wide && requests.length > 0 && <CompactRequests requests={requests} />}
          <FriendsList
            friends={having('amigo')}
            sent={having('enviado')}
            blocked={having('bloqueado')}
          />
          {wide && (
            <aside className="space-y-3.5">
              {requests.length > 0 && (
                <Panel title={requests.length === 1 ? 'Pedido de amizade' : 'Pedidos de amizade'}>
                  <ul className="space-y-5">
                    {requests.map((friend) => (
                      <Request key={friend.code} friend={friend} />
                    ))}
                  </ul>
                </Panel>
              )}
              <Panel title="Adicionar amigo">
                <AddFriend />
              </Panel>
              <Panel title="Seu código">
                <MyCode code={code} />
              </Panel>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}

/** "Na mesa Operação Cinzas", mas "Na Mesa de Sábado". */
const tableText = (name: string) => (/^mesa\b/i.test(name) ? `Na ${name}` : `Na mesa ${name}`);

function Request({ friend }: { friend: Friend }) {
  const { friends } = useServices();
  const now = useNow();
  return (
    <li className="space-y-3">
      <div className="flex items-center gap-3.5">
        <FriendPerson
          name={friendName(friend)}
          detail={`Pediu ${sinceText(Math.min(friend.since, now), now)}`}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button className="h-10" onClick={() => void friends.accept(friend.code)}>
          Aceitar
        </Button>
        <Button variant="outline" className="h-10" onClick={() => void friends.refuse(friend.code)}>
          Recusar
        </Button>
      </div>
    </li>
  );
}

/** Pedidos no celular: uma linha cada, com ✕ e ✓. */
function CompactRequests({ requests }: { requests: Friend[] }) {
  const { friends } = useServices();
  return (
    <ul aria-label="Pedidos de amizade" className="space-y-2">
      {requests.map((friend) => (
        <li key={friend.code} className="bg-card flex items-center gap-3 rounded-md border p-3">
          <FriendPerson name={friendName(friend)} detail="Quer ser seu amigo" />
          <Button
            variant="outline"
            size="icon"
            className="size-11"
            aria-label={`Recusar ${friendName(friend)}`}
            onClick={() => void friends.refuse(friend.code)}
          >
            <XIcon />
          </Button>
          <Button
            size="icon"
            className="size-11"
            aria-label={`Aceitar ${friendName(friend)}`}
            onClick={() => void friends.accept(friend.code)}
          >
            <CheckIcon />
          </Button>
        </li>
      ))}
    </ul>
  );
}

function FriendsList({
  friends: people,
  sent,
  blocked,
}: {
  friends: Friend[];
  sent: Friend[];
  blocked: Friend[];
}) {
  const { friends } = useServices();
  const now = useNow();
  const campaigns = useInviteTargets();
  const online = people.filter((friend) => isOnline(friend, now)).length;
  const wide = useMediaQuery('(min-width: 1024px)');

  const rows = (
    <>
      {people.length + sent.length === 0 && (
        <p className="text-muted-foreground py-10 text-center text-sm">Nenhum amigo ainda.</p>
      )}
      <ul aria-label="Amigos" className="divide-y max-lg:border-b">
        {sortFriends(people, now).map((friend) => {
          const table = tableOf(friend, now);
          const here = isOnline(friend, now);
          return (
            <li
              key={friend.code}
              className="flex min-h-16 items-center gap-3 py-2.5 first:pt-0 lg:gap-3.5 lg:last:pb-0"
            >
              <FriendPerson
                name={friendName(friend)}
                online={here}
                detail={
                  table
                    ? tableText(table.name)
                    : here
                      ? 'No app agora'
                      : (lastSeenText(friend, now) ?? 'Fora do app')
                }
              />
              <InviteFriendButton friend={friend} campaigns={campaigns} now={now} />
              <FriendMenu friend={friend} />
            </li>
          );
        })}
        {sent.map((friend) => (
          <li
            key={friend.code}
            className="flex min-h-16 items-center gap-3 py-2.5 lg:gap-3.5 lg:last:pb-0"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-sm font-semibold">{friend.code}</p>
              <p className="text-muted-foreground mt-0.5 text-[0.8125rem]">Pedido enviado</p>
            </div>
            <Button
              variant="outline"
              size="lg"
              className="px-3.5"
              onClick={() => void friends.cancel(friend.code)}
            >
              Cancelar
            </Button>
          </li>
        ))}
      </ul>
      {blocked.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="text-muted-foreground hover:text-foreground cursor-pointer">
            Bloqueados ({blocked.length})
          </summary>
          <ul className="mt-2 divide-y">
            {blocked.map((friend) => (
              <li key={friend.code} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 truncate">{friendName(friend)}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void friends.unblock(friend.code)}
                >
                  Desbloquear
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
  if (!wide) return <div>{rows}</div>;
  return (
    <Panel
      title="Amigos"
      aside={
        online > 0 && (
          <span className="text-muted-foreground font-mono text-sm font-normal tracking-normal normal-case">
            {online} no app
          </span>
        )
      }
    >
      {rows}
    </Panel>
  );
}
