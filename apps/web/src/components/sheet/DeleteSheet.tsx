import { Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { useLocation } from 'wouter';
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
import { isPhoneApp } from '@/lib/open-external';

interface SheetToDelete {
  id: string;
  name: string;
}

/** Confirma e apaga a ficha deste aparelho. De dentro dela, volta à lista. */
export function DeleteSheetDialog({
  sheet,
  open,
  onOpenChange,
}: {
  sheet: SheetToDelete;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { sheets } = useServices();
  const [path, navigate] = useLocation();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir "{sheet.name}"?</AlertDialogTitle>
          <AlertDialogDescription>
            A ficha será apagada deste dispositivo.
            {!isPhoneApp() && ' Exporte antes se quiser guardar uma cópia.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={async () => {
              await sheets.delete(sheet.id);
              if (path.startsWith(`/fichas/${sheet.id}`)) navigate('/fichas');
            }}
          >
            Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Excluir nas telas sem o menu da ficha (sistema ausente, atualização pendente, one-shot). */
export function DeleteSheetButton({
  sheet,
  iconOnly = false,
}: {
  sheet: SheetToDelete;
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {iconOnly ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Excluir ficha"
          title="Excluir ficha"
          onClick={() => setOpen(true)}
        >
          <Trash2Icon />
        </Button>
      ) : (
        <Button variant="outline" onClick={() => setOpen(true)}>
          <Trash2Icon /> Excluir ficha
        </Button>
      )}
      <DeleteSheetDialog sheet={sheet} open={open} onOpenChange={setOpen} />
    </>
  );
}
