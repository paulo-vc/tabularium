import { EllipsisVerticalIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CARD_WIDTH, type Point } from '@/lib/canvas-view';
import { cn } from '@/lib/utils';
import type { BoardCard } from './Thread';

/** Quanto cada seta do teclado anda com o cartão. */
const NUDGE = 20;
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-NUDGE, 0],
  ArrowRight: [NUDGE, 0],
  ArrowUp: [0, -NUDGE],
  ArrowDown: [0, NUDGE],
};

/** Cartão de papel preso por um alfinete. O fio é puxado pelo alfinete. */
export function PinCard({
  card,
  paper,
  moving,
  source,
  found,
  openLabel,
  options,
  onClick,
  onOpen,
  onPin,
  onLink,
  onMove,
  children,
}: {
  card: BoardCard;
  paper: string | undefined;
  moving: boolean;
  /** O fio está saindo deste cartão. */
  source: boolean;
  /** Quem abriu o quadro veio por este cartão. */
  found: boolean;
  openLabel: string;
  options: ReactNode;
  onClick: () => void;
  onOpen: () => void;
  onPin: () => void;
  onLink: () => void;
  onMove: ((spot: Point) => void) | undefined;
  children: ReactNode;
}) {
  return (
    <li
      data-nota={card.id}
      data-papel={paper}
      className={cn(
        'canvas-cartao',
        moving && 'z-10',
        source && 'canvas-cartao-origem',
        found && 'canvas-cartao-achado',
      )}
      style={{ left: card.spot.x, top: card.spot.y, width: CARD_WIDTH }}
    >
      <button
        type="button"
        data-cartao={card.id}
        aria-label={card.title}
        aria-keyshortcuts={onMove && 'ArrowLeft ArrowRight ArrowUp ArrowDown'}
        className="block w-full cursor-[inherit] px-3 pt-3.5 pb-3 text-left outline-none"
        onClick={onClick}
        onKeyDown={(event) => {
          const step = ARROWS[event.key];
          if (!step || !onMove) return;
          event.preventDefault();
          onMove({ x: card.spot.x + step[0], y: card.spot.y + step[1] });
        }}
      >
        {children}
      </button>
      {onMove ? (
        <button
          type="button"
          data-alfinete={card.id}
          aria-label={`Puxar um fio de ${card.title}`}
          title="Puxar um fio"
          className="canvas-alfinete"
          onClick={onPin}
        />
      ) : (
        <span aria-hidden className="canvas-alfinete pointer-events-none" />
      )}
      {onMove && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              data-fixo
              aria-label={`Opções de ${card.title}`}
              className="canvas-opcoes absolute top-1.5 right-1 grid size-7 cursor-pointer place-items-center rounded-sm"
            >
              <EllipsisVerticalIcon className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent data-fixo align="end" className="w-56">
            <DropdownMenuItem onSelect={onOpen}>{openLabel}</DropdownMenuItem>
            <DropdownMenuItem onSelect={onLink}>Ligar com fio</DropdownMenuItem>
            {options && (
              <>
                <DropdownMenuSeparator />
                {options}
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </li>
  );
}
