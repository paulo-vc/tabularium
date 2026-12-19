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
  writing: boolean;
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
          className="max-h-[85dvh] overflow-y-auto pt-12 sm:max-w-2xl"
          onOpenAutoFocus={(event) => event.preventDefault()}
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
            writing={open.writing}
            onWriting={(writing) => onOpen({ id: note.id, writing })}
            onOpen={(id, writing = false) => onOpen({ id, writing })}
            onDeleted={() => onOpen(null)}
          />
        </DialogContent>
      )}
    </Dialog>
  );
}
