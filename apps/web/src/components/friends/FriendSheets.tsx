import { friendName, type Friend, type SentSheet } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { CharacterPortrait } from '@/components/sheet/Portrait';
import { Button } from '@/components/ui/button';
import { useFriendList } from './use-friends';

/** Fichas que os amigos mandaram, no alto do Início. */
export function FriendSheets() {
  return (useFriendList() ?? []).flatMap((friend) =>
    (friend.sheetsIn ?? []).map((sent) => (
      <FriendSheetCard key={sent.id} friend={friend} sent={sent} />
    )),
  );
}

function FriendSheetCard({
  friend,
  sent: { id, sheet, templateName },
}: {
  friend: Friend;
  sent: SentSheet;
}) {
  const { friends, catalog } = useServices();
  const installed = useLiveQuery(
    async () => Boolean(await catalog.get(sheet.templateRef.id)),
    [catalog, sheet.templateRef.id],
  );
  const keep = async () => {
    try {
      await friends.keepSheet(friend.code, id);
      toast.success(`${sheet.name} está nas suas fichas`);
    } catch (error) {
      toast.error('Não foi possível guardar a ficha', { description: String(error) });
    }
  };
  return (
    <section
      aria-label={`Ficha de ${friendName(friend)}: ${sheet.name}`}
      className="cantoneiras bg-card border-foreground flex flex-wrap items-center gap-x-6 gap-y-4 rounded-md border p-5"
    >
      <div className="flex min-w-0 flex-1 basis-64 items-center gap-x-3.5">
        <CharacterPortrait
          portrait={sheet.portrait}
          name={sheet.name}
          className="size-16 text-2xl"
        />
        <div className="min-w-0 flex-1">
          <p className="text-muted-foreground text-sm">{friendName(friend)} enviou uma ficha</p>
          <h2 className="font-heading truncate text-2xl leading-tight font-semibold">
            {sheet.name}
          </h2>
          <p className="text-muted-foreground text-sm">
            {installed === false ? `Para abrir, instale o sistema ${templateName}` : templateName}
          </p>
        </div>
      </div>
      <div className="flex gap-2 max-sm:w-full">
        <Button
          variant="outline"
          size="lg"
          className="px-4 max-sm:flex-1"
          onClick={() => void friends.dismissSheet(friend.code, id)}
        >
          Agora não
        </Button>
        <Button size="lg" className="px-8 max-sm:flex-1" onClick={() => void keep()}>
          Guardar
        </Button>
      </div>
    </section>
  );
}
