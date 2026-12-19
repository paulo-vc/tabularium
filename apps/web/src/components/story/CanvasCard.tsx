import type { StoryNote } from '@tabula/domain';
import { EllipsisVerticalIcon } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { CARD_WIDTH, type Point } from './canvas-view';
import { storyKind } from './story-kinds';
import { StoryImage } from './StoryImage';

/** Uma nota que está no canvas. */
export type PinnedNote = StoryNote & { spot: Point };

/** Quanto cada seta do teclado anda com o cartão. */
const NUDGE = 20;
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-NUDGE, 0],
  ArrowRight: [NUDGE, 0],
  ArrowUp: [0, -NUDGE],
  ArrowDown: [0, NUDGE],
};

/** O começo da nota, sem os títulos e as marcas de formatação. */
const excerpt = (body: string) =>
  body
    .replace(/^#+ .*$/gm, '')
    .replace(
      /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
      (_, title: string, label?: string) => label ?? title,
    )
    .replace(/[*>|]|^- /gm, '')
    .replace(/\n{2,}/g, '\n')
    .trim()
    .slice(0, 160);

/** Cartão de papel preso por um alfinete. O fio é puxado pelo alfinete. */
export function CanvasCard({
  campaignId,
  note,
  moving,
  source,
  onClick,
  onPin,
  onLink,
  onMove,
}: {
  campaignId: string;
  note: PinnedNote;
  moving: boolean;
  /** O fio está saindo deste cartão. */
  source: boolean;
  onClick: () => void;
  onPin: () => void;
  onLink: () => void;
  /** `null`: sai do canvas. */
  onMove: (spot: Point | null) => void;
}) {
  const { icon: Icon, color } = storyKind(note.category);
  const text = excerpt(note.body);
  return (
    <li
      data-nota={note.id}
      className={cn('canvas-cartao', moving && 'z-10', source && 'canvas-cartao-origem')}
      style={{ left: note.spot.x, top: note.spot.y, width: CARD_WIDTH }}
    >
      <button
        type="button"
        data-cartao={note.id}
        aria-label={note.title}
        aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"
        className="block w-full cursor-[inherit] px-3 pt-3.5 pb-3 text-left outline-none"
        onClick={onClick}
        onKeyDown={(event) => {
          const step = ARROWS[event.key];
          if (!step) return;
          event.preventDefault();
          onMove({ x: note.spot.x + step[0], y: note.spot.y + step[1] });
        }}
      >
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
      </button>
      <button
        type="button"
        data-alfinete={note.id}
        aria-label={`Puxar um fio de ${note.title}`}
        title="Puxar um fio"
        className="canvas-alfinete"
        onClick={onPin}
      />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            data-fixo
            aria-label={`Opções de ${note.title}`}
            className="canvas-opcoes absolute top-1.5 right-1 grid size-7 cursor-pointer place-items-center rounded-sm"
          >
            <EllipsisVerticalIcon className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onSelect={onClick}>Abrir a nota</DropdownMenuItem>
          <DropdownMenuItem onSelect={onLink}>Ligar com fio</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => onMove(null)}>
            Tirar do canvas (a nota fica)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
