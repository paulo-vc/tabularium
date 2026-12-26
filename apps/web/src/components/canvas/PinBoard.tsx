import {
  CableIcon,
  Maximize2Icon,
  Minimize2Icon,
  ScanIcon,
  ZoomInIcon,
  ZoomOutIcon,
  type LucideIcon,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { Button } from '@/components/ui/button';
import {
  CARD_WIDTH,
  centerView,
  fitView,
  freeSpot,
  threadPath,
  toCanvas,
  zoomAt,
  type Point,
  type View,
} from '@/lib/canvas-view';
import { cn } from '@/lib/utils';
import { PinCard } from './PinCard';
import { Thread, ThreadEditor, type BoardCard, type BoardLink } from './Thread';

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

const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
const joins = (link: BoardLink, a: string, b: string) =>
  (link.from === a && link.to === b) || (link.from === b && link.to === a);

export interface PinBoardHandle {
  /** O centro do que se vê, ou um lugar livre perto dele. */
  emptySpot: () => Point;
}

/**
 * Quadro de investigação: cartões soltos, presos por alfinetes, e fios que ligam um ao outro.
 * Arrasta, amplia com a roda ou a pinça e vai a tela cheia. O canvas da história e o mural usam
 * este mesmo quadro; cada um diz o que há nos cartões e onde as mudanças ficam.
 */
export function PinBoard<T extends BoardCard>({
  ref,
  label,
  listLabel,
  cards,
  links,
  tools,
  empty,
  busy,
  className,
  focus,
  face,
  paper,
  openLabel = 'Abrir',
  options,
  onOpen,
  onMove,
  onThread,
  onAdd,
}: {
  ref?: Ref<PinBoardHandle>;
  label: string;
  listLabel: string;
  cards: readonly T[];
  links: readonly BoardLink[];
  /** Os botões à esquerda da barra. */
  tools?: ReactNode;
  /** O que aparece sem nenhum cartão. */
  empty: ReactNode;
  /** Há uma janela por cima: o Esc é dela. */
  busy: boolean;
  /** A altura do quadro, fora da tela cheia. */
  className?: string;
  /** Abre com este cartão no meio, marcado até o primeiro toque. */
  focus?: string | undefined;
  face: (card: T) => ReactNode;
  /** O tipo de papel do cartão. */
  paper?: (card: T) => string | undefined;
  openLabel?: string;
  /** O que mais há no menu do cartão, além de abrir e ligar. */
  options?: (card: T) => ReactNode;
  onOpen: (id: string) => void;
  /** Sem isto, o quadro é só para ver: arrastar move a vista, e os cartões não mudam. */
  onMove?: (id: string, spot: Point) => void;
  /** Põe ou muda o fio entre dois cartões; `null` o corta. */
  onThread?: (from: string, to: string, thread: { label?: string } | null) => void;
  /** Toque duplo num lugar vazio. */
  onAdd?: (spot: Point) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const pointers = useRef(new Map<number, Point>());
  // O clique que termina um arrasto não abre o cartão.
  const dragged = useRef(false);
  const [view, setView] = useState<View | null>(null);
  // Onde o cartão está durante o arrasto, e até a mudança voltar do banco. `from` é onde ele
  // estava: se o cartão sai de lá (a mudança chegou, ou outra pessoa o moveu), vale o novo lugar.
  const [moving, setMoving] = useState<{ id: string; from: Point; spot: Point } | null>(null);
  /** Ligando com fio: esperando o primeiro cartão (`from: null`) ou o segundo. */
  const [linking, setLinking] = useState<{ from: string | null; at?: Point } | null>(null);
  const [selected, setSelected] = useState<[string, string] | null>(null);
  const [full, setFull] = useState(false);
  const [found, setFound] = useState(focus);

  const held = moving && cards.find((card) => card.id === moving.id);
  const stale = moving !== null && !(held && same(held.spot, moving.from));
  if (stale) setMoving(null);
  const pinned =
    moving && !stale
      ? cards.map((card) => (card.id === moving.id ? { ...card, spot: moving.spot } : card))
      : cards;
  const byId = (id: string | null | undefined) => pinned.find((card) => card.id === id);
  const shown = view ?? { x: 0, y: 0, zoom: 1 };
  // O cartão de onde o fio saía pode ter sido tirado por outra pessoa.
  if (linking?.from && !byId(linking.from)) setLinking(null);

  const size = () => {
    const box = frame.current?.getBoundingClientRect();
    return { width: box?.width || 800, height: box?.height || 500 };
  };
  const fit = () => {
    const { width, height } = size();
    setView(
      fitView(
        pinned.map((card) => card.spot),
        width,
        height,
      ),
    );
  };
  const firstFit = useRef(() => {
    const card = byId(found);
    const { width, height } = size();
    if (card) setView(centerView(card.spot, width, height));
    else fit();
  });
  useLayoutEffect(() => firstFit.current(), []);

  useImperativeHandle(ref, () => ({
    emptySpot: () => {
      const { width, height } = size();
      const center = toCanvas(shown, { x: width / 2, y: height / 2 });
      return freeSpot(
        pinned.map((card) => card.spot),
        { x: center.x - CARD_WIDTH / 2, y: center.y - 60 },
      );
    },
  }));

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
      if (event.key !== 'Escape' || event.defaultPrevented || busy) return;
      if (linking) setLinking(null);
      else if (selected) setSelected(null);
      else setFull(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [linking, full, selected, busy]);

  const zoomBy = (factor: number) => {
    const { width, height } = size();
    setView((current) => current && zoomAt(current, { x: width / 2, y: height / 2 }, factor));
  };

  const tie = (from: string, to: string) => {
    setLinking(null);
    if (from === to) return;
    const tied = links.some((link) => link.kind === 'fio' && joins(link, from, to));
    if (!tied) onThread?.(from, to, {});
    setSelected([from, to]);
  };
  const onCardClick = (id: string) => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    if (!linking) onOpen(id);
    else if (linking.from === null) setLinking({ from: id });
    else tie(linking.from, id);
  };
  const onPinClick = (id: string) => {
    if (linking || dragged.current) onCardClick(id);
    else setLinking({ from: id });
  };

  const onPointerDown = (event: ReactPointerEvent) => {
    const target = event.target as HTMLElement;
    if (event.button !== 0 || !frame.current?.contains(target) || target.closest('[data-fixo]')) {
      return;
    }
    const at = local(event);
    setFound(undefined);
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
    const card = byId(pin ?? handle?.dataset['cartao']);
    // Quem recebe o ponteiro é o próprio botão: assim o clique continua sendo dele.
    (handle ?? event.currentTarget).setPointerCapture?.(event.pointerId);
    if (!card || !onMove) {
      setSelected(null);
      gesture.current = { kind: 'fundo', view: shown, from: at };
    } else if (pin) {
      gesture.current = { kind: 'fio', id: card.id, from: at, moved: false };
    } else {
      gesture.current = { kind: 'cartao', id: card.id, from: at, spot: card.spot, moved: false };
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
      // Só para ver, o arrasto pode começar num cartão: soltar não o abre.
      if (Math.hypot(dx, dy) >= DRAG_DISTANCE) dragged.current = true;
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
    const card = cards.find(({ id }) => id === current.id);
    if (!card) return;
    const spot = {
      x: Math.round(current.spot.x + dx / shown.zoom),
      y: Math.round(current.spot.y + dy / shown.zoom),
    };
    setMoving({ id: card.id, from: card.spot, spot });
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
      if (moving?.id === current.id) onMove?.(current.id, moving.spot);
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
      aria-label={label}
      className={cn(
        'flex flex-col',
        full
          ? 'bg-background fixed inset-0 z-40'
          : cn('min-h-[24rem] overflow-hidden rounded-lg border', className),
      )}
    >
      <div className="bg-card flex flex-wrap items-center gap-1.5 border-b p-2">
        {tools}
        {onThread && (
          <Button
            size="sm"
            variant={linking ? 'default' : 'outline'}
            aria-pressed={linking !== null}
            disabled={pinned.length < 2}
            onClick={() => setLinking(linking ? null : { from: null })}
          >
            <CableIcon /> Ligar com fio
          </Button>
        )}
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
          {onMove && (
            <IconButton
              label={full ? 'Sair da tela cheia' : 'Tela cheia'}
              icon={full ? Minimize2Icon : Maximize2Icon}
              onClick={() => setFull(!full)}
            />
          )}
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
          onAdd?.({ x: x - CARD_WIDTH / 2, y: y - 10 });
        }}
      >
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{ transform: `translate(${shown.x}px, ${shown.y}px) scale(${shown.zoom})` }}
        >
          {/* Os fios passam por trás dos cartões, para não riscar o texto. */}
          <svg className="pointer-events-none absolute top-0 left-0 size-px overflow-visible">
            {links.map((link) => (
              <Thread
                key={`${link.from} ${link.to}`}
                link={link}
                from={byId(link.from)}
                to={byId(link.to)}
                selected={chosen === link}
                onSelect={() => onThread && setSelected([link.from, link.to])}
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
          <ul aria-label={listLabel}>
            {pinned.map((card) => (
              <PinCard
                key={card.id}
                card={card}
                paper={paper?.(card)}
                moving={!stale && moving?.id === card.id}
                source={linking?.from === card.id}
                found={found === card.id}
                openLabel={openLabel}
                options={options?.(card)}
                onClick={() => onCardClick(card.id)}
                onOpen={() => onOpen(card.id)}
                onPin={() => onPinClick(card.id)}
                onLink={() => setLinking({ from: card.id })}
                onMove={onMove && ((spot) => onMove(card.id, spot))}
              >
                {face(card)}
              </PinCard>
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
                onClick={() => onThread && setSelected([link.from, link.to])}
              >
                {link.label}
              </button>
            );
          })}
          {chosen && onThread && (
            <ThreadEditor
              key={`${chosen.from} ${chosen.to}`}
              link={chosen}
              from={byId(chosen.from)}
              to={byId(chosen.to)}
              zoom={shown.zoom}
              onSave={(text) => onThread(chosen.from, chosen.to, { label: text })}
              onCut={() => {
                setSelected(null);
                onThread(chosen.from, chosen.to, null);
              }}
              onClose={() => setSelected(null)}
            />
          )}
        </div>

        {pinned.length === 0 && (
          <div className="pointer-events-none absolute inset-0 grid place-content-center justify-items-center gap-1 p-6 text-center text-sm">
            {empty}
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
