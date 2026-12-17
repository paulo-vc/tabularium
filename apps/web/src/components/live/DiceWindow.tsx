import { MAX_VISUAL_DICE, type DieShape } from '@tabula/domain';
import { XIcon } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { useMediaQuery } from '@/components/use-media-query';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import type { DiceStageOptions } from '@/lib/dice3d/stage';
import { cn } from '@/lib/utils';
import { onChatOpen, openRollHistory } from './ChatDock';
import { ResultCard, TableResult } from './DiceResults';
import { DieIcon } from './DieIcon';
import { Track } from './SealPanels';
import { useDiceSettings, useDiceTable } from './use-dice-table';
import { useLiveSession } from './use-live-session';

const SHAPES: readonly DieShape[] = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20'];
/** Fora de ficha e campanha, o friso da mesa fica cor de osso. */
const NEUTRAL = '#c9c1b3';
const PLACE = 'tabula:mesa-de-dados';
/** Distância mínima da janela às bordas da tela (px). */
const EDGE = 8;

async function loadStage(canvas: HTMLCanvasElement, options: DiceStageOptions) {
  // Sem WebGL, nem carrega a biblioteca 3D.
  if (typeof WebGL2RenderingContext === 'undefined') return null;
  const { createDiceStage } = await import('@/lib/dice3d/stage');
  return createDiceStage(canvas, options);
}

/** Abre a mesa de dados. Some com os dados 3D desligados. */
export function DiceButton({ children, ...props }: ComponentProps<typeof Button>) {
  const { diceTable } = useServices();
  const { enabled } = useDiceSettings();
  if (!enabled) return null;
  return (
    <Button type="button" variant="outline" onClick={() => diceTable.open()} {...props}>
      <DieIcon shape="d20" className="size-4" />
      {children ?? 'Dados'}
    </Button>
  );
}

/**
 * A janela dos dados: uma mesinha em 3D onde caem as rolagens. A pessoa põe os dados e rola,
 * ou arrasta e solta para jogar com a mão. Abre sozinha quando se rola pela ficha e, se
 * ninguém mexer, fecha depois. Com ela fechada, as rolagens da mesa vêm em cartões no alto.
 */
export function DiceWindow() {
  const { session, diceTable } = useServices();
  const { open, results } = useDiceTable();
  const settings = useDiceSettings();
  const inSession = useLiveSession().kind !== 'nenhuma';
  const chatOpen = useChatOpen();

  useEffect(() => diceTable.configure(settings), [diceTable, settings]);
  useEffect(() => {
    const stopOwn = session.onOwnRoll((entry) => diceTable.receive(entry, true));
    const stopTable = session.onRoll((entry) => diceTable.receive(entry, false));
    return () => {
      stopOwn();
      stopTable();
    };
  }, [session, diceTable]);

  return (
    <>
      <Panel chatOpen={chatOpen} inSession={inSession} />
      {!open && results.length > 0 && (
        <ol
          aria-label="Últimas rolagens"
          className={cn(
            'pointer-events-none fixed top-16 right-4 z-[44] flex w-[min(20rem,calc(100vw-2rem))] flex-col items-end gap-1.5 transition-[right] duration-300',
            chatOpen && 'sm:right-[calc(min(26rem,100vw-2rem)+2rem)]',
          )}
        >
          {results.map((entry) => (
            <ResultCard
              key={entry.id}
              entry={entry}
              onOpen={inSession ? openRollHistory : undefined}
            />
          ))}
        </ol>
      )}
    </>
  );
}

function useChatOpen(): boolean {
  const [chatOpen, setChatOpen] = useState(false);
  useEffect(() => onChatOpen(setChatOpen), []);
  return chatOpen;
}

function Panel({ chatOpen, inSession }: { chatOpen: boolean; inSession: boolean }) {
  const { diceTable, sounds } = useServices();
  const { open, phase, table, results, flat, accent } = useDiceTable();
  const { byHand } = useDiceSettings();
  const panel = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const floating = useMediaQuery('(min-width: 768px)');
  const { place, handle } = useDraggable(panel);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    return diceTable.attach({
      canvas: element,
      accent: () => getComputedStyle(element).getPropertyValue('--sistema').trim() || NEUTRAL,
      load: loadStage,
    });
  }, [diceTable]);
  useEffect(() => diceTable.repaint(), [diceTable, accent]);

  const pool = table?.pool ?? [];
  const idle = phase === 'parada';
  const thrown = phase === 'rolando';
  const asked = phase === 'esperando' ? table?.label || 'a rolagem' : undefined;
  const hint = asked
    ? `Arraste e solte para jogar ${asked}`
    : phase === 'na-mao'
      ? 'Solte para jogar'
      : idle && table?.again && results.length === 0 && !flat
        ? 'Arraste os dados e solte para jogar'
        : !table && results.length === 0
          ? 'Toque num dado para pôr na mesa'
          : undefined;

  const roll = async () => {
    const result = await diceTable.roll();
    if (result && !result.ok) {
      toast.error('Não foi possível rolar', { description: result.error.message });
    }
  };

  return (
    <div
      ref={panel}
      hidden={!open}
      data-destaque={accent}
      style={floating ? place : undefined}
      className={cn(
        'mesa fixed inset-x-0 bottom-0 z-[45] md:inset-x-auto md:right-4 md:w-[29.25rem]',
        inSession
          ? 'md:bottom-[calc(4.25rem+var(--barra-polegar,0px))]'
          : 'md:bottom-[calc(1rem+var(--barra-polegar,0px))]',
        chatOpen && 'lg:right-[calc(min(26rem,100vw-2rem)+2rem)]',
      )}
      onPointerDownCapture={() => diceTable.keep()}
      onClickCapture={() => diceTable.keep()}
      onPointerEnter={(event) => event.pointerType === 'mouse' && diceTable.hover(true)}
      onPointerLeave={() => diceTable.hover(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') diceTable.close();
      }}
    >
      <Card
        role="region"
        aria-label="Dados"
        className="max-h-dvh gap-0 overflow-y-auto py-0 pb-[env(safe-area-inset-bottom)] shadow-[0_24px_60px_rgb(0_0_0/0.45)] max-md:rounded-b-none md:max-h-[calc(100dvh-5.25rem)]"
      >
        <div
          className="flex items-center py-2 pr-2 pl-4 select-none md:cursor-grab md:touch-none"
          {...(floating && handle)}
        >
          <CardTitle className="text-xl">
            <h2>Dados</h2>
          </CardTitle>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="ml-2"
            aria-label="Fechar a mesa de dados"
            onClick={() => diceTable.close()}
          >
            <XIcon />
          </Button>
        </div>

        <div className="flex flex-col-reverse items-center gap-x-2 px-3 md:flex-row">
          <div
            role="group"
            aria-label="Pôr dados na mesa"
            className={cn(
              'flex w-full justify-between gap-1.5 px-1 py-2 md:px-0',
              !flat && 'md:w-auto md:flex-col',
            )}
          >
            {SHAPES.map((shape) => {
              const count = (table?.dice ?? []).filter((die) => die.shape === shape).length;
              return (
                <button
                  key={shape}
                  type="button"
                  aria-label={`Pôr um ${shape} na mesa`}
                  disabled={!idle || pool.length >= MAX_VISUAL_DICE}
                  className="bg-secondary/50 hover:border-foreground/40 focus-visible:ring-ring relative grid size-12 place-content-center justify-items-center gap-0.5 rounded-sm border outline-none focus-visible:ring-2 disabled:pointer-events-none"
                  onClick={() => diceTable.add(shape)}
                >
                  <DieIcon shape={shape} className="size-6" />
                  <span className="text-muted-foreground font-mono text-[11px] leading-none">
                    {shape}
                  </span>
                  {count > 0 && (
                    <span className="bg-primary text-primary-foreground absolute -top-1.5 -right-1.5 min-w-5 rounded-sm px-1 text-center font-mono text-xs leading-5 font-semibold">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {/* A mesa é escura nos dois temas: o friso usa a cor do sistema para fundo escuro. */}
          <div className={cn('dark min-w-0 flex-1 max-md:w-full', flat && 'hidden')}>
            <div data-destaque={accent}>
              <canvas
                ref={canvas}
                role="img"
                aria-label="Mesa hexagonal com os dados"
                className={cn(
                  'block aspect-[1.2] max-h-[45dvh] w-full touch-none md:aspect-[1.12]',
                  (phase === 'na-mao' || phase === 'esperando') && 'cursor-grabbing',
                  idle && table?.again && 'cursor-grab',
                )}
              />
            </div>
          </div>
        </div>

        <p className="text-muted-foreground min-h-5 px-4 text-center font-mono text-[13px]">
          {table && `${table.text} · mín ${table.range.min} · máx ${table.range.max}`}
        </p>

        <div className="mx-4 mt-2 min-h-15 rounded-sm border">
          {hint && (
            <p className="text-muted-foreground flex min-h-15 items-center px-3.5">{hint}</p>
          )}
          {thrown && (
            <p className="text-muted-foreground flex min-h-15 items-center px-3.5">
              {table?.label || 'Rolagem livre'}
            </p>
          )}
          {results.length > 0 && (
            <ol
              aria-label="Últimas rolagens"
              aria-live="polite"
              className={cn('divide-y', (hint || thrown) && 'border-t')}
            >
              {results.map((entry, index) => (
                <li key={entry.id}>
                  <TableResult
                    entry={entry}
                    own={diceTable.isOwn(entry)}
                    latest={index === 0 && !hint && !thrown}
                    onOpen={inSession ? openRollHistory : undefined}
                  />
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 px-4 pt-3 pb-4">
          {!flat && (
            <button
              type="button"
              role="switch"
              aria-checked={byHand}
              title="Os dados da ficha esperam você arrastar e soltar."
              className="focus-visible:ring-ring flex h-11 items-center gap-2.5 rounded-sm outline-none focus-visible:ring-2"
              onClick={() => void sounds.update({ diceByHand: !byHand })}
            >
              <Track on={byHand} />
              Jogar com a mão
            </button>
          )}
          <Button
            type="button"
            variant="outline"
            className="ml-auto h-11 px-4"
            disabled={!table || thrown}
            onClick={() => diceTable.clear()}
          >
            Limpar
          </Button>
          <Button
            type="button"
            className="h-11 px-6"
            disabled={!table?.again || thrown || phase === 'na-mao'}
            onClick={() => void roll()}
          >
            Rolar
          </Button>
        </div>
      </Card>
    </div>
  );
}

interface Place {
  left: number;
  top: number;
}

function savedPlace(): Place | null {
  try {
    const { left, top } = JSON.parse(localStorage.getItem(PLACE) ?? 'null') as Place;
    return Number.isFinite(left) && Number.isFinite(top) ? { left, top } : null;
  } catch {
    return null;
  }
}

/** No computador, a janela anda pela tela, puxada pelo título, e volta ao mesmo lugar depois. */
function useDraggable(panel: { current: HTMLDivElement | null }) {
  const [place, setPlace] = useState(savedPlace);
  const grip = useRef<{ x: number; y: number } | null>(null);

  /** Sempre inteira dentro da tela. */
  const inside = useCallback(
    ({ left, top }: Place): Place => {
      const { offsetWidth = 0, offsetHeight = 0 } = panel.current ?? {};
      return {
        left: Math.max(EDGE, Math.min(left, window.innerWidth - offsetWidth - EDGE)),
        top: Math.max(EDGE, Math.min(top, window.innerHeight - offsetHeight - EDGE)),
      };
    },
    [panel],
  );
  useEffect(() => {
    const fit = () => setPlace((current) => current && inside(current));
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [inside]);

  const handle = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if ((event.target as Element).closest('button') || event.button > 0) return;
      const box = panel.current?.getBoundingClientRect();
      if (!box) return;
      grip.current = { x: event.clientX - box.left, y: event.clientY - box.top };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!grip.current) return;
      const { x, y } = grip.current;
      setPlace(inside({ left: event.clientX - x, top: event.clientY - y }));
    },
    onPointerUp: () => {
      if (!grip.current) return;
      grip.current = null;
      if (place) localStorage.setItem(PLACE, JSON.stringify(place));
    },
    onPointerCancel: () => {
      grip.current = null;
    },
  };
  const style: CSSProperties | undefined = place
    ? { left: place.left, top: place.top, right: 'auto', bottom: 'auto' }
    : undefined;
  return { place: style, handle };
}
