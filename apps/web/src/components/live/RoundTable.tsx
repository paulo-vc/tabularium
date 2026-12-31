import {
  computeDerived,
  conditionallyHidden,
  defaultValue,
  type CompiledTemplate,
  type FieldOf,
  type ResourceValue,
  type Tracker,
} from '@tabula/domain';
import type { HostPlayer } from '@tabula/sync';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { graveConditions } from '@/components/Carimbo';
import { barColor, vitalFields } from '@/components/sheet/SheetVitals';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SealMark, type SeatMark } from './SealPanels';

/** Estado de um lugar da mesa, do mais urgente ao mais calmo. */
export type SeatState = 'offline' | 'caiu' | 'na-vez' | 'mudou' | 'conectado';

/** Quanto tempo o lugar fica marcado como "ficha mudou" depois de uma alteração. */
const CHANGED_MS = 8000;

/** Área de desenho (o lugar se ajusta à largura, nessa proporção). */
const W = 600;
const H = 500;
const CX = 300;
const CY = 240;
const RX = 230;
const RY = 170;

/**
 * Onde fica cada jogador em volta da mesa: espalhados por igual numa elipse, começando no
 * alto à esquerda (com um só, no alto).
 */
export function seatPositions(count: number): { x: number; y: number }[] {
  const start = count === 1 ? -90 : -90 - 180 / count;
  return Array.from({ length: count }, (_, index) => {
    const angle = ((start + (360 * index) / count) * Math.PI) / 180;
    return { x: CX + RX * Math.cos(angle), y: CY + RY * Math.sin(angle) };
  });
}

/** Lugar fixo pelo nome do personagem: quem reconecta não troca de cadeira. */
export function seatOrder(players: readonly HostPlayer[]): HostPlayer[] {
  return [...players].sort((a, b) =>
    (a.sheet?.name ?? a.displayName).localeCompare(b.sheet?.name ?? b.displayName, 'pt-BR'),
  );
}

/** Iniciais do personagem (ou do jogador): duas letras, para o medalhão. */
export function initials(name: string): string {
  const [first = '', ...rest] = name.trim().split(/\s+/).filter(Boolean);
  if (!first) return '?';
  const last = rest.at(-1);
  return (first.charAt(0) + (last ? last.charAt(0) : first.charAt(1))).toUpperCase();
}

/**
 * Lugares cuja ficha chegou alterada há pouco (não conta a primeira chegada). A comparação é
 * feita na renderização, contra a lista anterior; a marca some depois de `CHANGED_MS` sem
 * novas mudanças.
 */
function useRecentlyChanged(players: readonly HostPlayer[]): ReadonlySet<string> {
  const [previous, setPrevious] = useState(players);
  const [changed, setChanged] = useState<ReadonlySet<string>>(() => new Set());
  if (previous !== players) {
    setPrevious(players);
    const before = new Map(previous.map((p) => [p.sheetId, p.sheet?.values]));
    const fresh = players
      .filter((p) => {
        const old = before.get(p.sheetId);
        return old !== undefined && p.sheet !== null && old !== p.sheet.values;
      })
      .map((p) => p.sheetId);
    if (fresh.length > 0) setChanged((old) => new Set([...old, ...fresh]));
  }
  useEffect(() => {
    if (changed.size === 0) return;
    const timer = setTimeout(() => setChanged(new Set()), CHANGED_MS);
    return () => clearTimeout(timer);
  }, [changed]);
  return changed;
}

interface Seat {
  player: HostPlayer;
  name: string;
  state: SeatState;
  /** O que aparece embaixo do nome (ex.: "NA VEZ", "INCONSCIENTE"). */
  tag: string;
  hp: { field: FieldOf<'resource'>; current: number; max: number | undefined } | null;
}

/**
 * Zerou, caiu. Menos no recurso que nasce em zero e não tem máximo na definição: esse conta
 * para cima (o Estresse), e zero é o melhor que ele pode estar.
 */
export function isSpent(hp: Seat['hp']): boolean {
  if (!hp || hp.max === undefined || hp.current > 0) return false;
  return hp.field.max !== undefined || hp.field.default !== 0;
}

/** O primeiro recurso em destaque (em geral, a vida), para a barrinha do lugar. */
export function firstResource(
  compiled: CompiledTemplate | undefined,
  player: HostPlayer,
): Seat['hp'] {
  const sheet = player.sheet;
  if (!compiled || !sheet) return null;
  const hidden = conditionallyHidden(compiled, sheet.values);
  const field = vitalFields(compiled, hidden).find(
    (f): f is FieldOf<'resource'> => f.type === 'resource',
  );
  if (!field) return null;
  const value = (sheet.values[field.id] ?? defaultValue(field)) as ResourceValue;
  let max = value.max;
  if (field.max !== undefined) {
    const computed = computeDerived(compiled, sheet.values, sheet.bonuses).resourceMax[field.id];
    max = computed?.ok ? computed.value : undefined;
  }
  return { field, current: value.current, max };
}

function seatOf(
  player: HostPlayer,
  compiled: CompiledTemplate | undefined,
  tracker: Tracker | null,
  changed: boolean,
): Seat {
  const name = player.sheet?.name ?? player.displayName;
  const hp = firstResource(compiled, player);
  const graves = compiled && player.sheet ? graveConditions(compiled, player.sheet.values) : [];
  const onTurn = tracker?.phase === 'combate' && tracker.activeId === player.sheetId;
  const fell = graves.length > 0 || isSpent(hp);
  const state: SeatState = !player.online
    ? 'offline'
    : fell
      ? 'caiu'
      : onTurn
        ? 'na-vez'
        : changed
          ? 'mudou'
          : 'conectado';
  const tag = {
    offline: 'Offline',
    caiu: graves[0] ?? 'Caiu',
    'na-vez': 'Na vez',
    mudou: 'Ficha mudou',
    conectado: 'Conectado',
  }[state];
  return { player, name, state, tag, hp };
}

/** Fio do centro até o lugar: o estilo diz o estado sem precisar ler. */
const LINE: Record<SeatState, { stroke: string; width: number; dash?: string }> = {
  'na-vez': { stroke: 'var(--sistema, var(--foreground))', width: 2 },
  mudou: { stroke: 'var(--sistema-texto, var(--foreground))', width: 4 },
  conectado: { stroke: 'var(--traco, var(--border))', width: 2 },
  caiu: { stroke: 'var(--traco, var(--border))', width: 2, dash: '6 6' },
  offline: { stroke: 'var(--traco, var(--border))', width: 2, dash: '6 6' },
};

const MEDALLION: Record<SeatState, string> = {
  'na-vez': 'border-solid border-(--sistema,var(--foreground))',
  mudou:
    'border-solid border-(--sistema-texto,var(--foreground)) outline-2 outline-offset-3 outline-(--sistema-texto,var(--foreground))',
  conectado: 'border-solid border-(--traco,var(--border))',
  caiu: 'border-dashed border-(--traco,var(--border)) text-muted-foreground',
  offline: 'border-dashed border-(--traco,var(--border)) text-muted-foreground',
};

/** Com os dados lacrados (ou uma rolagem pedida), o lugar diz como está o lacre do jogador. */
const MARK_LINE: Record<SeatMark['tone'], { stroke: string; width: number; dash?: string }> = {
  lacrada: { stroke: 'var(--sistema-texto, var(--foreground))', width: 2 },
  passou: { stroke: 'var(--sucesso, #2f7a4e)', width: 2 },
  falhou: { stroke: 'var(--destructive)', width: 2 },
  rolou: { stroke: 'var(--foreground)', width: 2 },
  aguardando: { stroke: 'var(--traco, var(--border))', width: 2, dash: '6 6' },
};

const MARK_MEDALLION: Record<SeatMark['tone'], string> = {
  lacrada: 'border-solid border-(--sistema-texto,var(--foreground))',
  passou: 'border-solid border-(--sucesso,#2f7a4e)',
  falhou: 'border-solid border-destructive',
  rolou: 'border-solid border-foreground',
  aguardando: 'border-dashed border-(--traco,var(--border)) text-muted-foreground',
};

const MARK_TAG: Record<SeatMark['tone'], string> = {
  lacrada: 'text-(--sistema-texto,var(--foreground))',
  passou: 'text-(--sucesso,#2f7a4e)',
  falhou: 'text-destructive',
  rolou: 'text-foreground',
  aguardando: 'text-muted-foreground',
};

/** Marcas do anel em volta da mesa, como num mostrador (maiores a cada 30°). */
function Ticks() {
  return (
    <>
      {Array.from({ length: 72 }, (_, index) => {
        const angle = (index * 5 * Math.PI) / 180;
        const long = index % 6 === 0;
        const outer = 190;
        const inner = long ? 178 : 184;
        return (
          <line
            key={index}
            x1={CX + outer * Math.cos(angle)}
            y1={CY + outer * Math.sin(angle)}
            x2={CX + inner * Math.cos(angle)}
            y2={CY + inner * Math.sin(angle)}
            stroke="var(--border)"
            strokeWidth={1}
          />
        );
      })}
    </>
  );
}

/** Sigilo do Mestre no centro da mesa. */
function GameMasterSeal() {
  return (
    <svg
      aria-hidden
      viewBox="-75 -75 150 150"
      className="size-24"
      fill="none"
      stroke="var(--sistema, var(--foreground))"
      strokeWidth={3}
    >
      <circle r={62} />
      <circle r={54} strokeDasharray="3 7" strokeWidth={2} />
      <polygon points="0,52 45,-26 -45,-26" />
      <polygon points="0,-38 33,19 -33,19" strokeWidth={2} />
      <path d="M0,-70 L0,70 M-60,35 L60,-35" strokeWidth={2} />
    </svg>
  );
}

/**
 * A mesa vista de cima: o Mestre no centro e cada jogador num lugar em volta, ligado a ele
 * por um fio. O fio e o medalhão dizem o estado (na vez, ficha que mudou, caído, offline);
 * tocar num lugar escolhe de quem é o card ao lado.
 */
export function RoundTable({
  players,
  compiled,
  tracker,
  selectedId,
  onSelect,
  marks = {},
}: {
  players: readonly HostPlayer[];
  compiled: CompiledTemplate | undefined;
  tracker: Tracker | null;
  selectedId: string | null;
  onSelect: (sheetId: string) => void;
  /** Dados lacrados e rolagem pedida: o que cada lugar mostra (por ficha). */
  marks?: Readonly<Record<string, SeatMark>>;
}) {
  const changed = useRecentlyChanged(players);
  const seats = seatOrder(players).map((player) =>
    seatOf(player, compiled, tracker, changed.has(player.sheetId)),
  );
  const positions = seatPositions(seats.length);
  const online = players.filter((p) => p.online).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>A mesa</h2>
          <span className="text-muted-foreground order-2 font-mono text-xs font-normal tracking-normal normal-case">
            {players.length} {players.length === 1 ? 'jogador' : 'jogadores'} · {online}{' '}
            {online === 1 ? 'conectado' : 'conectados'}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          role="group"
          aria-label="Lugares da mesa"
          className="relative mx-auto aspect-[6/5] w-full max-w-[600px]"
        >
          <svg
            aria-hidden
            viewBox={`0 0 ${W} ${H}`}
            className="absolute inset-0 size-full overflow-visible"
          >
            <circle cx={CX} cy={CY} r={196} fill="none" stroke="var(--border)" strokeWidth={1} />
            <circle
              cx={CX}
              cy={CY}
              r={150}
              fill="none"
              stroke="var(--border)"
              strokeWidth={1}
              strokeDasharray="1 6"
            />
            <Ticks />
            {seats.map((seat, index) => {
              const mark = marks[seat.player.sheetId];
              // Fora de jogo (offline, caído) continua valendo; senão, o lacre manda.
              const line =
                mark && seat.state !== 'offline' ? MARK_LINE[mark.tone] : LINE[seat.state];
              const { x, y } = positions[index] ?? { x: CX, y: CY };
              return (
                <line
                  key={seat.player.sheetId}
                  x1={CX}
                  y1={CY}
                  x2={x}
                  y2={y}
                  stroke={line.stroke}
                  strokeWidth={line.width}
                  strokeDasharray={line.dash}
                />
              );
            })}
          </svg>
          <div
            className="absolute flex w-[120px] -translate-x-1/2 flex-col items-center gap-1"
            style={{ left: `${(CX / W) * 100}%`, top: `calc(${(CY / H) * 100}% - 55px)` }}
          >
            <span className="bg-background grid size-[110px] place-items-center rounded-full border">
              <GameMasterSeal />
            </span>
            <span className="text-muted-foreground font-mono text-[11px] tracking-[0.12em]">
              MESTRE
            </span>
          </div>
          {seats.map((seat, index) => {
            const { x, y } = positions[index] ?? { x: CX, y: CY };
            const selected = seat.player.sheetId === selectedId;
            const percent =
              seat.hp && seat.hp.max && seat.hp.max > 0
                ? Math.max(0, Math.min(100, (seat.hp.current / seat.hp.max) * 100))
                : null;
            const dim = seat.state === 'caiu' || seat.state === 'offline';
            const accent = seat.state === 'na-vez' || seat.state === 'mudou';
            const mark = seat.state === 'offline' ? undefined : marks[seat.player.sheetId];
            const tag = mark ? `${mark.tag}` : seat.tag;
            return (
              <button
                key={seat.player.sheetId}
                type="button"
                aria-pressed={selected}
                aria-label={`${seat.name}, ${tag.toLowerCase()}`}
                onClick={() => onSelect(seat.player.sheetId)}
                className="group absolute flex w-[120px] -translate-x-1/2 flex-col items-center gap-1.5 rounded-sm outline-none"
                style={{ left: `${(x / W) * 100}%`, top: `calc(${(y / H) * 100}% - 34px)` }}
              >
                <span
                  className={cn(
                    'font-heading grid size-[68px] place-items-center overflow-hidden rounded-full border-2 text-2xl font-semibold transition-colors group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background',
                    selected ? 'bg-secondary' : 'bg-background group-hover:bg-secondary/60',
                    mark ? MARK_MEDALLION[mark.tone] : MEDALLION[seat.state],
                  )}
                >
                  {seat.player.sheet?.portrait ? (
                    <img
                      src={seat.player.sheet.portrait.src}
                      alt=""
                      className="size-full object-cover object-top"
                    />
                  ) : (
                    initials(seat.name)
                  )}
                </span>
                {mark?.tone === 'lacrada' && (
                  <SealMark className="absolute top-11 left-[calc(50%+12px)] h-7 w-[30px]" />
                )}
                <span
                  className={cn(
                    'max-w-full truncate text-sm font-semibold',
                    dim && 'text-muted-foreground',
                    selected && 'underline decoration-2 underline-offset-4',
                  )}
                >
                  {seat.name}
                </span>
                {percent !== null && seat.hp && (
                  <span aria-hidden className="bg-secondary block h-1 w-[72px]">
                    <span
                      className="block h-1"
                      style={{
                        width: `${percent}%`,
                        background: dim
                          ? 'var(--traco, var(--border))'
                          : barColor(seat.hp.field.color, percent),
                      }}
                    />
                  </span>
                )}
                <span
                  className={cn(
                    'font-mono text-[10px] tracking-[0.1em] uppercase',
                    mark
                      ? MARK_TAG[mark.tone]
                      : accent
                        ? 'text-(--sistema-texto,var(--foreground))'
                        : 'text-muted-foreground',
                  )}
                >
                  {tag}
                </span>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
