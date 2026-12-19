import type { StoryNote, StoryOutline } from '@tabula/domain';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { StoryNoteView } from './StoryNoteView';

export interface OpenNote {
  id: string;
  /** Recém-criada: começa pelo título. */
  fresh: boolean;
}

/** A nota de um cartão, por cima do quadro ou do canvas. */
export function StoryNoteDialog({
  campaignId,
  notes,
  outline,
  open,
  onOpen,
}: {
  campaignId: string;
  notes: readonly StoryNote[];
  outline: StoryOutline;
  open: OpenNote | null;
  onOpen: (note: OpenNote | null) => void;
}) {
  const note = open ? notes.find((n) => n.id === open.id) : undefined;
  return (
    <Dialog open={note !== undefined} onOpenChange={(next) => !next && onOpen(null)}>
      {note && open && (
        <DialogContent
          className="max-h-[85dvh] overflow-y-auto pt-12 sm:max-w-3xl"
          onOpenAutoFocus={(event) => !open.fresh && event.preventDefault()}
          // O primeiro Esc fecha a lista de sugestões do texto, não a nota.
          onEscapeKeyDown={(event) => {
            if (document.querySelector('.cm-tooltip-autocomplete')) event.preventDefault();
          }}
        >
          <DialogHeader className="sr-only">
            <DialogTitle>{note.title}</DialogTitle>
            <DialogDescription>Nota da história</DialogDescription>
          </DialogHeader>
          <StoryNoteView
            key={note.id}
            campaignId={campaignId}
            note={note}
            notes={notes}
            outline={outline}
            fresh={open.fresh}
            onOpen={(id, fresh = false) => onOpen({ id, fresh })}
            onDeleted={() => onOpen(null)}
          />
        </DialogContent>
      )}
    </Dialog>
  );
}
