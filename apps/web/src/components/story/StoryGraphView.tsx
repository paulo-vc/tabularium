import {
  findCodexPage,
  storyGraph,
  storyTags,
  type StoryGraphNode,
  type StoryNote,
  type StoryOutline,
} from '@tabula/domain';
import { HashIcon, ScanIcon } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import { useMediaQuery } from '@/components/use-media-query';
import { cn } from '@/lib/utils';
import { toCanvas, zoomAt, type Point, type View } from '@/lib/canvas-view';
import { fitLayout, settleLayout, stepLayout, type Layout } from './force-layout';
import { storyKind } from './story-kinds';
import { useStoryHub } from './story-hub';
import { StoryNoteDialog, type OpenNote } from './StoryNoteDialog';

/** Quanto o ponteiro anda até o toque virar arrasto. */
const DRAG_DISTANCE = 5;
const UNKNOWN = 'Sem tipo';

type Gesture =
  | { kind: 'fundo'; view: View; from: Point }
  | { kind: 'no'; id: string; from: Point; moved: boolean }
  | { kind: 'pinca'; view: View; distance: number; middle: Point };

const between = (a: Point, b: Point) => ({
  distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
  middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
});
const radius = (node: StoryGraphNode) =>
  node.kind === 'nota' ? 6 + Math.min(10, Math.sqrt(node.degree) * 2.6) : 5;

/**
 * Grafo da história: cada nota é um ponto, e as linhas são as ligações do texto e os fios do
 * canvas. Arruma-se sozinho; passar o mouse numa nota destaca o que se liga a ela.
 */
export function StoryGraphView({
  campaignId,
  notes,
  outline,
}: {
  campaignId: string;
  notes: readonly StoryNote[];
  outline: StoryOutline;
}) {
  const { story } = useServices();
  const { pages, consult, searchTag } = useStoryHub();
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const frame = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const dragged = useRef(false);
  const [tags, setTags] = useState(false);
  const [hiddenKinds, setHiddenKinds] = useState<readonly string[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const [open, setOpen] = useState<OpenNote | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [held, setHeld] = useState<{ id: string; at: Point } | null>(null);

  const kinds = useMemo(
    () => [...new Set(notes.map((note) => note.category?.trim() || UNKNOWN))].sort(),
    [notes],
  );
  const graph = useMemo(
    () =>
      storyGraph(
        notes.filter((note) => !hiddenKinds.includes(note.category?.trim() || UNKNOWN)),
        { tags },
      ),
    [notes, hiddenKinds, tags],
  );

  const [arranged, setArranged] = useState<{ of: typeof graph; layout: Layout }>(() => ({
    of: graph,
    layout: settleLayout(graph),
  }));
  // Mudou uma nota ou um filtro: o que já estava na tela não sai do lugar de uma vez.
  if (arranged.of !== graph) {
    setArranged({ of: graph, layout: settleLayout(graph, arranged.layout) });
  }
  const { layout } = arranged;

  // Enquanto se arrasta uma nota, as outras acompanham.
  useEffect(() => {
    if (!held) return;
    let request = 0;
    const tick = () => {
      setArranged((now) => ({
        of: now.of,
        layout: stepLayout(now.layout, now.of, still ? 0 : 0.5, held),
      }));
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [held, still]);

  const fit = () => {
    const box = frame.current?.getBoundingClientRect();
    setView(fitLayout(layout, box?.width || 800, box?.height || 500));
  };
  const firstFit = useRef(fit);
  useLayoutEffect(() => firstFit.current(), []);
  const shown = view ?? { x: 0, y: 0, zoom: 1 };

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

  const onPointerDown = (event: ReactPointerEvent) => {
    if (event.button !== 0) return;
    const at = local(event);
    pointers.current.set(event.pointerId, at);
    dragged.current = false;
    const [first, second] = [...pointers.current.values()];
    if (first && second) {
      gesture.current = { kind: 'pinca', view: shown, ...between(first, second) };
      dragged.current = true;
      setHeld(null);
      return;
    }
    const handle = (event.target as Element).closest<SVGElement>('[data-no]');
    (handle ?? event.currentTarget).setPointerCapture?.(event.pointerId);
    const id = handle?.dataset['no'];
    gesture.current = id
      ? { kind: 'no', id, from: at, moved: false }
      : { kind: 'fundo', view: shown, from: at };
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
    setHeld({ id: current.id, at: toCanvas(shown, at) });
  };
  const onPointerUp = (event: ReactPointerEvent) => {
    if (!pointers.current.delete(event.pointerId)) return;
    gesture.current = null;
    setHeld(null);
    // Se o navegador descartar o clique depois do arrasto, o próximo toque vale.
    setTimeout(() => {
      dragged.current = false;
    });
  };

  /** O que não é nota pode ser uma página do sistema ou uma criatura: abre, em vez de criar. */
  const consultable = (node: StoryGraphNode) =>
    node.kind === 'falta' ? findCodexPage(pages, node.title) : undefined;
  const choose = (node: StoryGraphNode) => {
    if (dragged.current) return;
    const page = consultable(node);
    if (page) {
      consult(page);
      return;
    }
    if (node.kind === 'nota') setOpen({ id: node.id, fresh: false });
    else if (node.kind === 'tag') searchTag(node.title.slice(1));
    else {
      void story.create(campaignId, { title: node.title }).then((created) => {
        if (created.ok) setOpen({ id: created.value.id, fresh: true });
        else toast.error('Não foi possível criar a nota', { description: created.error.message });
      });
    }
  };

  const near = useMemo(() => {
    if (!focus) return null;
    const ids = new Set([focus]);
    for (const { from, to } of graph.edges) {
      if (from === focus) ids.add(to);
      if (to === focus) ids.add(from);
    }
    return ids;
  }, [focus, graph]);
  const hasTags = useMemo(() => notes.some((note) => storyTags(note.body).length > 0), [notes]);

  return (
    <section
      aria-label="Grafo da história"
      className="flex h-[calc(100dvh-16.5rem)] min-h-[24rem] flex-col overflow-hidden rounded-lg border max-md:h-[calc(100dvh-22rem)]"
    >
      <div className="bg-card flex items-start gap-1.5 border-b p-2">
        <div role="group" aria-label="O que aparece" className="flex flex-wrap gap-1.5">
          {kinds.map((kind) => {
            const visible = !hiddenKinds.includes(kind);
            return (
              <Button
                key={kind}
                size="sm"
                variant="outline"
                aria-pressed={visible}
                className={cn(!visible && 'text-muted-foreground opacity-50')}
                onClick={() =>
                  setHiddenKinds(
                    visible ? [...hiddenKinds, kind] : hiddenKinds.filter((k) => k !== kind),
                  )
                }
              >
                <span
                  aria-hidden
                  className="grafo-amostra"
                  style={{ '--cor': storyKind(kind).color } as CSSProperties}
                />
                {kind}
              </Button>
            );
          })}
          {hasTags && (
            <Button
              size="sm"
              variant="outline"
              aria-pressed={tags}
              className={cn(!tags && 'text-muted-foreground opacity-50')}
              onClick={() => setTags(!tags)}
            >
              <HashIcon /> Tags
            </Button>
          )}
        </div>
        <Button
          size="icon-sm"
          variant="ghost"
          className="ml-auto"
          aria-label="Ver tudo"
          title="Ver tudo"
          onClick={fit}
        >
          <ScanIcon />
        </Button>
      </div>

      <div
        ref={frame}
        className="relative min-h-0 flex-1 cursor-grab touch-none overflow-hidden select-none active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <svg className="size-full">
          <g transform={`translate(${shown.x} ${shown.y}) scale(${shown.zoom})`}>
            {graph.edges.map(({ from, to }) => {
              const a = layout.get(from);
              const b = layout.get(to);
              if (!a || !b) return null;
              return (
                <line
                  key={`${from} ${to}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  className="grafo-linha"
                  data-estado={
                    !focus ? undefined : from === focus || to === focus ? 'perto' : 'longe'
                  }
                />
              );
            })}
            {graph.nodes.map((node) => {
              const at = layout.get(node.id);
              if (!at) return null;
              const size = radius(node);
              const missing = node.kind === 'falta' && !consultable(node);
              return (
                <g
                  key={node.id}
                  data-no={node.id}
                  role="button"
                  tabIndex={0}
                  aria-label={
                    missing
                      ? `Criar ${node.title}`
                      : `${node.title}, ${node.degree === 1 ? '1 ligação' : `${node.degree} ligações`}`
                  }
                  transform={`translate(${at.x} ${at.y})`}
                  className="grafo-no"
                  data-tipo={missing ? 'falta' : node.kind === 'nota' ? 'nota' : 'outro'}
                  data-estado={!near ? undefined : near.has(node.id) ? 'perto' : 'longe'}
                  style={{ '--cor': storyKind(node.category).color } as CSSProperties}
                  onPointerEnter={() => setFocus(node.id)}
                  onPointerLeave={() => setFocus(null)}
                  onFocus={() => setFocus(node.id)}
                  onBlur={() => setFocus(null)}
                  onClick={() => choose(node)}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    choose(node);
                  }}
                >
                  {/* A área de toque é maior que o ponto. */}
                  <circle r={Math.max(18, size + 6)} fill="transparent" />
                  <circle r={size} className="grafo-ponto" />
                  {/* De longe, só os nomes das mais ligadas, para não virar um borrão. */}
                  {(shown.zoom > 0.6 || node.degree > 3 || near?.has(node.id)) && (
                    <text
                      y={size + 14 / Math.max(0.7, shown.zoom)}
                      fontSize={12 / Math.max(0.7, shown.zoom)}
                    >
                      {node.title}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
        {notes.length === 0 && (
          <div className="pointer-events-none absolute inset-0 grid place-content-center justify-items-center gap-1 p-6 text-center text-sm">
            <p className="font-heading text-xl tracking-wide uppercase">Grafo vazio</p>
            <p className="text-muted-foreground max-w-sm">
              Cada nota da história vira um ponto aqui, ligado às que ela cita.
            </p>
          </div>
        )}
      </div>
      <StoryNoteDialog
        campaignId={campaignId}
        notes={notes}
        outline={outline}
        open={open}
        onOpen={setOpen}
      />
    </section>
  );
}
