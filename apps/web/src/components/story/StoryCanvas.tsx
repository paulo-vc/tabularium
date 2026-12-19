import {
  storyCanvasLinks,
  storyExcerpt,
  type Issue,
  type Result,
  type StoryNote,
  type StoryOutline,
} from '@tabula/domain';
import { ImageIcon, PinIcon, PlusIcon } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import type { NewStoryNote } from '@/app/story';
import { useServices } from '@/app/services-context';
import { PinBoard, type PinBoardHandle } from '@/components/canvas/PinBoard';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Point } from '@/lib/canvas-view';
import { STORY_KINDS, storyKind } from './story-kinds';
import { StoryImage, StoryImageDialog } from './StoryImage';
import { StoryNoteDialog, type OpenNote } from './StoryNoteDialog';

/** Uma nota que está no canvas. */
type PinnedNote = StoryNote & { spot: Point };

/**
 * Canvas da história: o quadro de investigação do Mestre. Os cartões são as notas, soltos e
 * presos por alfinetes; os fios ligam uma à outra.
 */
export function StoryCanvas({
  campaignId,
  notes,
  outline,
}: {
  campaignId: string;
  notes: readonly StoryNote[];
  outline: StoryOutline;
}) {
  const { story } = useServices();
  const board = useRef<PinBoardHandle>(null);
  const [open, setOpen] = useState<OpenNote | null>(null);
  const [choosingImage, setChoosingImage] = useState(false);
  const pinned = useMemo(
    () => notes.filter((note): note is PinnedNote => note.spot !== undefined),
    [notes],
  );
  const links = useMemo(() => storyCanvasLinks(notes), [notes]);
  const loose = notes.filter((note) => !note.spot);

  const spot = () => board.current?.emptySpot() ?? { x: 0, y: 0 };
  const created = (result: Result<StoryNote, Issue>) => {
    if (result.ok) return result.value;
    toast.error('Não foi possível criar o cartão', { description: result.error.message });
    return null;
  };
  const addCard = async (input: NewStoryNote) => {
    const note = created(await story.create(campaignId, { spot: spot(), ...input }));
    if (note) setOpen({ id: note.id, fresh: true });
  };

  return (
    <>
      <PinBoard
        ref={board}
        label="Canvas da história"
        listLabel="Cartões do canvas"
        className="h-[calc(100dvh-16.5rem)] max-md:h-[calc(100dvh-22rem)]"
        cards={pinned}
        links={links}
        busy={open !== null || choosingImage}
        openLabel="Abrir a nota"
        onOpen={(id) => setOpen({ id, fresh: false })}
        onMove={(id, to) => void story.place(campaignId, id, to)}
        onThread={(from, to, thread) => void story.thread(campaignId, from, to, thread)}
        onAdd={(at) => void addCard({ spot: at })}
        options={(note) => (
          <DropdownMenuItem onSelect={() => void story.place(campaignId, note.id, null)}>
            Tirar do canvas (a nota fica)
          </DropdownMenuItem>
        )}
        face={(note) => <NoteFace campaignId={campaignId} note={note} />}
        empty={
          <>
            <p className="font-heading text-xl tracking-wide uppercase">Canvas vazio</p>
            <p className="max-w-sm opacity-75">
              Toque duas vezes em qualquer lugar para prender um cartão, ou use os botões acima. Só
              você vê.
            </p>
          </>
        }
        tools={
          <>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm">
                  <PlusIcon /> Cartão
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-44"
                onCloseAutoFocus={(event) => event.preventDefault()}
              >
                {STORY_KINDS.map(({ name, icon: Icon, fresh }) => (
                  <DropdownMenuItem
                    key={name}
                    onSelect={() => void addCard({ category: name, fresh })}
                  >
                    <Icon /> {name}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setChoosingImage(true)}>
                  <ImageIcon /> Imagem
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {loose.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" variant="outline">
                    <PinIcon /> <span className="max-sm:sr-only">Trazer nota</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-80 w-64">
                  {loose.map((note) => {
                    const { icon: Icon } = storyKind(note.category);
                    return (
                      <DropdownMenuItem
                        key={note.id}
                        onSelect={() => void story.place(campaignId, note.id, spot())}
                      >
                        <Icon /> <span className="truncate">{note.title}</span>
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </>
        }
      />

      <StoryNoteDialog
        campaignId={campaignId}
        notes={notes}
        outline={outline}
        open={open}
        onOpen={setOpen}
      />
      {choosingImage && (
        <StoryImageDialog
          campaignId={campaignId}
          onClose={() => setChoosingImage(false)}
          onPick={(image) =>
            void story
              .create(campaignId, { fresh: image.title, image: image.id, spot: spot() })
              .then(created)
          }
        />
      )}
    </>
  );
}

function NoteFace({ campaignId, note }: { campaignId: string; note: StoryNote }) {
  const { icon: Icon, color } = storyKind(note.category);
  const text = storyExcerpt(note.body);
  return (
    <>
      {note.image && (
        <StoryImage
          campaignId={campaignId}
          imageId={note.image}
          className="pointer-events-none mb-2 max-h-40 w-full object-cover"
        />
      )}
      <span
        className="mb-1 flex items-center gap-1 pr-5 text-[0.6875rem] font-semibold tracking-wide uppercase"
        style={{ color }}
      >
        <Icon className="size-3 shrink-0" /> {note.category ?? 'Nota'}
      </span>
      <span className="font-heading block text-lg leading-tight font-semibold wrap-anywhere">
        {note.title}
      </span>
      {text && (
        <span className="canvas-trecho mt-1 line-clamp-4 whitespace-pre-line text-[0.8125rem]">
          {text}
        </span>
      )}
    </>
  );
}
