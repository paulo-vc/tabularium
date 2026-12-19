import {
  storyCanvasLinks,
  type Issue,
  type Result,
  type StoryCanvasLink,
  type StoryNote,
  type StoryOutline,
} from '@tabula/domain';
import {
  CableIcon,
  ImageIcon,
  Maximize2Icon,
  Minimize2Icon,
  PinIcon,
  PlusIcon,
  ScanIcon,
  ZoomInIcon,
  ZoomOutIcon,
  type LucideIcon,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { toast } from 'sonner';
import type { NewStoryNote } from '@/app/story';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import {
  CARD_WIDTH,
  fitView,
  freeSpot,
  threadPath,
  toCanvas,
  zoomAt,
  type Point,
  type View,
} from './canvas-view';
import { CanvasCard, type PinnedNote } from './CanvasCard';
import { CanvasThread, ThreadEditor } from './CanvasThread';
import { STORY_KINDS, storyKind } from './story-kinds';
import { StoryImageDialog } from './StoryImage';
import { StoryNoteDialog, type OpenNote } from './StoryNoteDialog';

/** Quanto o ponteiro anda até o toque virar arrasto. */
const DRAG_DISTANCE = 5;

/** O gesto em curso. Fica fora do estado: muda a cada movimento do ponteiro. */
type Gesture =
  | { kind: 'fundo'; view: View; from: Point }
  | { kind: 'cartao'; id: string; from: Point; spot: Point; moved: boolean }
  | { kind: 'fio'; id: string; from: Point; moved: boolean }
  | { kind: 'pinca'; view: View; distance: number; middle: Point };

const between = (a: Point, b: Point) => ({
  distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
  middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
});

const joins = (link: StoryCanvasLink, a: string, b: string) =>
  (link.from === a && link.to === b) || (link.from === b && link.to === a);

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
  const frame = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const pointers = useRef(new Map<number, Point>());
  // O clique que termina um arrasto não abre a nota.
  const dragged = useRef(false);
  const [view, setView] = useState<View | null>(null);
  // Onde o cartão está durante o arrasto, e até o banco devolver a mudança.
  const [moving, setMoving] = useState<{
    of: readonly StoryNote[];
    id: string;
    spot: Point;
  } | null>(null);
  const [open, setOpen] = useState<OpenNote | null>(null);
  /** Ligando com fio: esperando o primeiro cartão (`from: null`) ou o segundo. */
  const [linking, setLinking] = useState<{ from: string | null; at?: Point } | null>(null);
  const [selected, setSelected] = useState<[string, string] | null>(null);
  const [choosingImage, setChoosingImage] = useState(false);
  const [full, setFull] = useState(false);

  const movingId = moving?.of === notes ? moving.id : undefined;
  const pinned = useMemo(
    () =>
      notes
        .filter((note): note is PinnedNote => note.spot !== undefined)
        .map((note) =>
          moving?.of === notes && moving.id === note.id ? { ...note, spot: moving.spot } : note,
        ),
    [notes, moving],
  );
  const links = useMemo(() => storyCanvasLinks(notes), [notes]);
  const loose = notes.filter((note) => !note.spot);
  const byId = (id: string | null | undefined) => pinned.find((note) => note.id === id);
  const shown = view ?? { x: 0, y: 0, zoom: 1 };

  const size = () => {
    const box = frame.current?.getBoundingClientRect();
    return { width: box?.width || 800, height: box?.height || 500 };
  };
  const fit = () => {
    const { width, height } = size();
    const spots = pinned.map((note) => note.spot);
    setView(fitView(spots, width, height));
  };
  const firstFit = useRef(fit);
  useLayoutEffect(() => firstFit.current(), []);

  /** A posição do ponteiro dentro da moldura. */
  const local = useCallback((event: { clientX: number; clientY: number }): Point => {
    const box = frame.current?.getBoundingClientRect();
    return { x: event.clientX - (box?.left ?? 0), y: event.clientY - (box?.top ?? 0) };
  }, []);

  // A roda amplia no ponto do mouse. O `onWheel` do React não pode impedir a rolagem da página.
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const step = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      const factor = Math.exp(-Math.max(-120, Math.min(120, step)) * 0.0018);
      const at = local(event);
      setView((current) => current && zoomAt(current, at, factor));
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [local]);

  // Ao mudar de tamanho (janela, tela cheia), o que estava no meio continua no meio.
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    let { width, height } = element.getBoundingClientRect();
    const observer = new ResizeObserver(() => {
      const now = element.getBoundingClientRect();
      const dx = (now.width - width) / 2;
      const dy = (now.height - height) / 2;
      ({ width, height } = now);
      if (dx || dy) {
        setView((current) => current && { ...current, x: current.x + dx, y: current.y + dy });
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!linking && !full && !selected) return;
    const onKey = (event: KeyboardEvent) => {
      // Uma janela ou um menu aberto por cima fica com o Esc.
      if (event.key !== 'Escape' || event.defaultPrevented || open || choosingImage) return;
      if (linking) setLinking(null);
      else if (selected) setSelected(null);
      else setFull(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [linking, full, selected, open, choosingImage]);

  const zoomBy = (factor: number) => {
    const { width, height } = size();
    setView((current) => current && zoomAt(current, { x: width / 2, y: height / 2 }, factor));
  };

  const created = (result: Result<StoryNote, Issue>) => {
    if (result.ok) return result.value;
    toast.error('Não foi possível criar o cartão', { description: result.error.message });
    return null;
  };
  /** O centro do que se vê, ou um lugar livre perto dele. */
  const emptySpot = () => {
    const { width, height } = size();
    const center = toCanvas(shown, { x: width / 2, y: height / 2 });
    return freeSpot(
      pinned.map((note) => note.spot),
      { x: center.x - CARD_WIDTH / 2, y: center.y - 60 },
    );
  };
  const addCard = async (input: NewStoryNote) => {
    const note = created(await story.create(campaignId, { spot: emptySpot(), ...input }));
    if (note) setOpen({ id: note.id, writing: true });
  };

  const tie = (from: string, to: string) => {
    setLinking(null);
    if (from === to) return;
    const tied = links.some((link) => link.kind === 'fio' && joins(link, from, to));
    if (!tied) void story.thread(campaignId, from, to, {});
    setSelected([from, to]);
  };
  const onCardClick = (id: string) => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    if (!linking) setOpen({ id, writing: false });
    else if (linking.from === null) setLinking({ from: id });
    else tie(linking.from, id);
  };
  const onPinClick = (id: string) => {
    if (linking || dragged.current) onCardClick(id);
    else setLinking({ from: id });
  };

  const onPointerDown = (event: ReactPointerEvent) => {
    const target = event.target as HTMLElement;
    if (event.button !== 0 || target.closest('[data-fixo]')) return;
    const at = local(event);
    pointers.current.set(event.pointerId, at);
    dragged.current = false;
    const [first, second] = [...pointers.current.values()];
    if (first && second) {
      gesture.current = { kind: 'pinca', view: shown, ...between(first, second) };
      dragged.current = true;
      setMoving(null);
      return;
    }
    const handle = target.closest<HTMLElement>('[data-alfinete], [data-cartao]');
    const pin = handle?.dataset['alfinete'];
    const note = byId(pin ?? handle?.dataset['cartao']);
    // Quem recebe o ponteiro é o próprio botão: assim o clique continua sendo dele.
    (handle ?? event.currentTarget).setPointerCapture?.(event.pointerId);
    if (!note) {
      setSelected(null);
      gesture.current = { kind: 'fundo', view: shown, from: at };
    } else if (pin) {
      gesture.current = { kind: 'fio', id: note.id, from: at, moved: false };
    } else {
      gesture.current = { kind: 'cartao', id: note.id, from: at, spot: note.spot, moved: false };
    }
  };

  const onPointerMove = (event: ReactPointerEvent) => {
    if (!pointers.current.has(event.pointerId)) return;
    const at = local(event);
    pointers.current.set(event.pointerId, at);
    const current = gesture.current;
    if (!current) return;
    if (current.kind === 'pinca') {
      const [first, second] = [...pointers.current.values()];
      if (!first || !second) return;
      const now = between(first, second);
      const next = zoomAt(current.view, current.middle, now.distance / current.distance);
      setView({
        ...next,
        x: next.x + now.middle.x - current.middle.x,
        y: next.y + now.middle.y - current.middle.y,
      });
      return;
    }
    const dx = at.x - current.from.x;
    const dy = at.y - current.from.y;
    if (current.kind === 'fundo') {
      setView({ ...current.view, x: current.view.x + dx, y: current.view.y + dy });
      return;
    }
    if (!current.moved && Math.hypot(dx, dy) < DRAG_DISTANCE) return;
    current.moved = true;
    dragged.current = true;
    if (current.kind === 'fio') {
      setLinking({ from: current.id, at: toCanvas(shown, at) });
      return;
    }
    const spot = {
      x: Math.round(current.spot.x + dx / shown.zoom),
      y: Math.round(current.spot.y + dy / shown.zoom),
    };
    setMoving({ of: notes, id: current.id, spot });
  };

  const onPointerUp = (event: ReactPointerEvent) => {
    if (!pointers.current.delete(event.pointerId)) return;
    const current = gesture.current;
    gesture.current = null;
    if (!current || current.kind === 'fundo' || current.kind === 'pinca' || !current.moved) return;
    // Se o navegador descartar o clique depois do arrasto, o próximo toque vale.
    setTimeout(() => {
      dragged.current = false;
    });
    if (event.type === 'pointercancel') {
      setMoving(null);
      setLinking(null);
    } else if (current.kind === 'cartao') {
      if (moving?.id === current.id) void story.place(campaignId, current.id, moving.spot);
    } else {
      const under = document
        .elementsFromPoint(event.clientX, event.clientY)
        .map((element) => element.closest<HTMLElement>('[data-nota]')?.dataset['nota'])
        .find(Boolean);
      tie(current.id, under ?? current.id);
    }
  };

  const source = byId(linking?.from);
  const chosen = selected && links.find((link) => link.kind === 'fio' && joins(link, ...selected));

  return (
    <section
      aria-label="Canvas da história"
      className={cn(
        'flex flex-col',
        full
          ? 'bg-background fixed inset-0 z-40'
          : 'h-[calc(100dvh-16.5rem)] min-h-[24rem] overflow-hidden rounded-lg border max-md:h-[calc(100dvh-22rem)]',
      )}
    >
      <div className="bg-card flex flex-wrap items-center gap-1.5 border-b p-2">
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
              <DropdownMenuItem key={name} onSelect={() => void addCard({ category: name, fresh })}>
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
                    onSelect={() => void story.place(campaignId, note.id, emptySpot())}
                  >
                    <Icon /> <span className="truncate">{note.title}</span>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Button
          size="sm"
          variant={linking ? 'default' : 'outline'}
          aria-pressed={linking !== null}
          disabled={pinned.length < 2}
          onClick={() => setLinking(linking ? null : { from: null })}
        >
          <CableIcon /> Ligar com fio
        </Button>
        <div className="ml-auto flex items-center gap-0.5">
          {/* No celular, a pinça amplia. */}
          <div className="flex items-center gap-0.5 max-sm:hidden">
            <IconButton label="Afastar" icon={ZoomOutIcon} onClick={() => zoomBy(1 / 1.25)} />
            <span className="text-muted-foreground w-10 text-center font-mono text-xs">
              {Math.round(shown.zoom * 100)}%
            </span>
            <IconButton label="Aproximar" icon={ZoomInIcon} onClick={() => zoomBy(1.25)} />
          </div>
          <IconButton label="Ver tudo" icon={ScanIcon} onClick={fit} />
          <IconButton
            label={full ? 'Sair da tela cheia' : 'Tela cheia'}
            icon={full ? Minimize2Icon : Maximize2Icon}
            onClick={() => setFull(!full)}
          />
        </div>
      </div>

      <div
        ref={frame}
        className={cn(
          'canvas-mesa relative min-h-0 flex-1 touch-none overflow-hidden select-none',
          linking ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing',
        )}
        style={{
          backgroundPosition: `${shown.x}px ${shown.y}px`,
          backgroundSize: `${24 * shown.zoom}px ${24 * shown.zoom}px`,
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={(event) => {
          if ((event.target as HTMLElement).closest('[data-fixo], [data-nota]')) return;
          const { x, y } = toCanvas(shown, local(event));
          void addCard({ spot: { x: x - CARD_WIDTH / 2, y: y - 10 } });
        }}
      >
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{ transform: `translate(${shown.x}px, ${shown.y}px) scale(${shown.zoom})` }}
        >
          {/* Os fios passam por trás dos cartões, para não riscar o texto. */}
          <svg className="pointer-events-none absolute top-0 left-0 size-px overflow-visible">
            {links.map((link) => (
              <CanvasThread
                key={`${link.from} ${link.to}`}
                link={link}
                from={byId(link.from)}
                to={byId(link.to)}
                selected={chosen === link}
                onSelect={() => setSelected([link.from, link.to])}
              />
            ))}
            {source && linking?.at && (
              <path
                d={`M${source.spot.x + CARD_WIDTH / 2} ${source.spot.y} L${linking.at.x} ${linking.at.y}`}
                className="canvas-fio"
                strokeDasharray="6 5"
              />
            )}
          </svg>
          <ul aria-label="Cartões do canvas">
            {pinned.map((note) => (
              <CanvasCard
                key={note.id}
                campaignId={campaignId}
                note={note}
                moving={movingId === note.id}
                source={linking?.from === note.id}
                onClick={() => onCardClick(note.id)}
                onPin={() => onPinClick(note.id)}
                onLink={() => setLinking({ from: note.id })}
                onMove={(spot) => void story.place(campaignId, note.id, spot)}
              />
            ))}
          </ul>
          {links.map((link) => {
            const from = byId(link.from);
            const to = byId(link.to);
            if (!link.label || !from || !to || chosen === link) return null;
            const { middle } = threadPath(from.spot, to.spot);
            return (
              <button
                key={`${link.from} ${link.to}`}
                type="button"
                data-fixo
                // O fio já leva ao mesmo lugar pelo teclado.
                tabIndex={-1}
                className="canvas-etiqueta"
                style={{ left: middle.x, top: middle.y }}
                onClick={() => setSelected([link.from, link.to])}
              >
                {link.label}
              </button>
            );
          })}
          {chosen && (
            <ThreadEditor
              key={`${chosen.from} ${chosen.to}`}
              link={chosen}
              from={byId(chosen.from)}
              to={byId(chosen.to)}
              zoom={shown.zoom}
              onSave={(label) => void story.thread(campaignId, chosen.from, chosen.to, { label })}
              onCut={() => {
                setSelected(null);
                void story.thread(campaignId, chosen.from, chosen.to, null);
              }}
              onClose={() => setSelected(null)}
            />
          )}
        </div>

        {pinned.length === 0 && (
          <div className="pointer-events-none absolute inset-0 grid place-content-center justify-items-center gap-1 p-6 text-center text-sm">
            <p className="font-heading text-xl tracking-wide uppercase">Canvas vazio</p>
            <p className="max-w-sm opacity-75">
              Toque duas vezes em qualquer lugar para prender um cartão, ou use os botões acima. Só
              você vê.
            </p>
          </div>
        )}
        {linking && (
          <p
            role="status"
            data-fixo
            className="bg-popover text-popover-foreground absolute bottom-3 left-1/2 w-max max-w-[90%] -translate-x-1/2 rounded-md border px-3 py-1.5 text-center text-sm shadow-lg"
          >
            {source
              ? `Agora toque no cartão que se liga a "${source.title}".`
              : 'Toque no primeiro cartão.'}
          </p>
        )}
      </div>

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
              .create(campaignId, { fresh: image.title, image: image.id, spot: emptySpot() })
              .then(created)
          }
        />
      )}
    </section>
  );
}

function IconButton({
  label,
  icon: Icon,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}) {
  return (
    <Button size="icon-sm" variant="ghost" aria-label={label} title={label} onClick={onClick}>
      <Icon />
    </Button>
  );
}
