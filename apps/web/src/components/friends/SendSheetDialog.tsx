import { friendName, isOnline, sortFriends, type CharacterSheet } from '@tabula/domain';
import { useId, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Link } from 'wouter';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import { Choice } from '@/components/ui/choice';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useFriendList, useNow } from './use-friends';

/** Manda uma cópia da ficha a um amigo. */
export function SendSheetDialog({
  sheet,
  open,
  onOpenChange,
}: {
  sheet: CharacterSheet;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <SendSheetForm sheet={sheet} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function SendSheetForm({ sheet, onDone }: { sheet: CharacterSheet; onDone: () => void }) {
  const { friends } = useServices();
  const now = useNow();
  const name = useId();
  const people = useFriendList();
  const [picked, setPicked] = useState<string>();
  const list = sortFriends(people?.filter((friend) => friend.status === 'amigo') ?? [], now);
  const chosen = list.find((friend) => friend.code === picked) ?? list[0];
  const waits = (friend: typeof chosen) =>
    friend?.sheetsOut?.some((sent) => sent.sheet.id === sheet.id) === true;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!chosen) return;
    if (waits(chosen)) {
      await friends.cancelSheet(chosen.code, sheet.id);
      onDone();
      return;
    }
    const result = await friends.sendSheet(chosen.code, sheet);
    if (!result.ok) {
      toast.error('Não foi possível enviar', { description: result.error.message });
      return;
    }
    onDone();
    toast(
      isOnline(chosen, now)
        ? `Enviando ${sheet.name} para ${friendName(chosen)}`
        : `${friendName(chosen)} recebe quando vocês dois estiverem com o app aberto`,
    );
  };

  if (!people) return <DialogTitle className="sr-only">Enviar {sheet.name}</DialogTitle>;
  return (
    <form onSubmit={submit} className="grid min-w-0 gap-5">
      <DialogHeader>
        <DialogTitle>Enviar {sheet.name}</DialogTitle>
        <DialogDescription>
          {chosen
            ? 'Vai uma cópia, sem as suas anotações. A sua ficha continua com você.'
            : 'Você ainda não tem amigos no app.'}
        </DialogDescription>
      </DialogHeader>
      {chosen && (
        <fieldset className="min-w-0">
          <legend className="mb-2 text-base font-medium">Amigo</legend>
          <div className="grid gap-2">
            {list.map((friend) => (
              <Choice
                key={friend.code}
                name={name}
                value={friend.code}
                checked={friend === chosen}
                onChoose={setPicked}
              >
                {friendName(friend)}
                <span className="text-muted-foreground block text-sm whitespace-normal">
                  {waits(friend)
                    ? 'Esperando para receber'
                    : isOnline(friend, now)
                      ? 'No app agora'
                      : 'Recebe quando vocês dois estiverem com o app aberto'}
                </span>
              </Choice>
            ))}
          </div>
        </fieldset>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" size="lg" onClick={onDone}>
          {waits(chosen) ? 'Fechar' : 'Cancelar'}
        </Button>
        {chosen ? (
          <Button type="submit" size="lg">
            {waits(chosen) ? 'Cancelar envio' : 'Enviar'}
          </Button>
        ) : (
          <Button size="lg" asChild>
            <Link href="/amigos">Adicionar amigos</Link>
          </Button>
        )}
      </DialogFooter>
    </form>
  );
}
