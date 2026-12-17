import { friendName, type Friend } from '@tabula/domain';
import { EllipsisIcon } from 'lucide-react';
import { useState } from 'react';
import { useServices } from '@/app/services-context';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';

/** "…" de um amigo: apelido, remover e bloquear. */
export function FriendMenu({ friend }: { friend: Friend }) {
  const { friends } = useServices();
  const [open, setOpen] = useState<'apelido' | 'remover' | 'bloquear' | null>(null);
  const [nickname, setNickname] = useState('');
  const name = friendName(friend);
  const close = () => setOpen(null);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon-lg" aria-label={`Mais opções de ${name}`}>
            <EllipsisIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem
            onSelect={() => {
              setNickname(name);
              setOpen('apelido');
            }}
          >
            Mudar o apelido
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setOpen('remover')}>Remover amigo</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => setOpen('bloquear')}>
            Bloquear
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={open === 'apelido'} onOpenChange={(next) => !next && close()}>
        <DialogContent aria-describedby={undefined} className="cantoneiras rounded-md p-5">
          <DialogHeader>
            <DialogTitle>Apelido</DialogTitle>
          </DialogHeader>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              // Igual ao nome da pessoa (ou vazio): sem apelido.
              void friends.rename(friend.code, nickname.trim() === friend.name ? '' : nickname);
              close();
            }}
          >
            <Input
              aria-label={`Apelido de ${friend.name ?? name}`}
              value={nickname}
              maxLength={100}
              placeholder={friend.name}
              className="h-10"
              onChange={(event) => setNickname(event.target.value)}
            />
            <Button type="submit" className="h-10 px-4">
              Salvar
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={open === 'remover' || open === 'bloquear'}
        onOpenChange={(next) => !next && close()}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {open === 'bloquear' ? 'Bloquear' : 'Remover'} {name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {open === 'bloquear'
                ? 'Vocês saem da lista um do outro, e os pedidos dessa pessoa não chegam mais.'
                : 'Vocês saem da lista um do outro.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() =>
                void (open === 'bloquear'
                  ? friends.block(friend.code)
                  : friends.remove(friend.code))
              }
            >
              {open === 'bloquear' ? 'Bloquear' : 'Remover'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
