import {
  checkFields,
  describeRoll,
  type CompiledTemplate,
  type RollEntry,
  type RollSeal,
} from '@tabula/domain';
import type { HostPlayer } from '@tabula/sync';
import { CheckIcon, DicesIcon, LockIcon, XIcon } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useServices } from '@/app/services-context';
import type { GmSeals } from '@/app/seal-state';
import { Seal } from '@/components/sheet/compact';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLiveSession } from './use-live-session';

/** Selo de cera da rolagem lacrada: o hexágono do sistema com o cadeado (ou o resultado). */
export function SealMark({
  className,
  children,
}: {
  className?: string | undefined;
  children?: ReactNode;
}) {
  return (
    <Seal className={cn('h-6 w-[26px] font-mono text-[11px] font-semibold', className)}>
      {children ?? <LockIcon aria-hidden className="size-3" strokeWidth={2.4} />}
    </Seal>
  );
}

/** Etiqueta "LACRADA", na cor do sistema. */
export function SealedTag({ className }: { className?: string | undefined }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 border border-(--sistema-texto,var(--foreground)) px-1.5 font-mono text-[10px] tracking-[0.1em] text-(--sistema-texto,var(--foreground)) uppercase',
        className,
      )}
    >
      <LockIcon aria-hidden className="size-2.5" strokeWidth={2.4} />
      Lacrada
    </span>
  );
}

/** Interruptor (visual) dos lacres: a trilha com a bolinha. */
function Track({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'relative h-[18px] w-[34px] shrink-0 rounded-full transition-colors',
        on ? 'bg-(--sistema,var(--primary))' : 'bg-muted-foreground/40',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 size-3.5 rounded-full bg-white transition-all',
          on ? 'right-0.5' : 'left-0.5',
        )}
      />
    </span>
  );
}

/** Liga e desliga os dados lacrados da mesa (na barra da sessão do Mestre). */
export function SealModeSwitch({ campaignId, on }: { campaignId: string; on: boolean }) {
  const { session } = useServices();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      title="Com os dados lacrados, cada jogador vê só o próprio resultado até você revelar."
      onClick={() => {
        const result = session.setSealMode(campaignId, !on);
        if (!result.ok) toast.error(result.error.message);
      }}
      className={cn(
        'focus-visible:ring-ring flex h-8 items-center gap-2.5 rounded-sm border px-2.5 text-sm outline-none focus-visible:ring-2',
        on
          ? 'bg-secondary border-(--sistema-texto,var(--foreground)) text-(--sistema-texto,var(--foreground))'
          : 'text-muted-foreground hover:text-foreground',
      )}
    >
      <Track on={on} />
      <span className="flex items-center gap-1.5">
        <LockIcon aria-hidden className="size-3.5" /> Dados lacrados
      </span>
    </button>
  );
}

/** Nome de um jogador na mesa: o do personagem, se a ficha já chegou. */
const nameOf = (player: HostPlayer) => player.sheet?.name ?? player.displayName;

/** Passou ou falhou contra a DT (no sistema em que o menor é melhor, ao contrário). */
export function verdict(total: number, dc: number | undefined, lowerIsBetter: boolean) {
  if (dc === undefined) return null;
  return lowerIsBetter ? total <= dc : total >= dc;
}

/**
 * Pedir rolagem: o teste da ficha, quem rola, a DT (só o Mestre vê) e se vai lacrada. Pode
 * abrir já com um jogador escolhido (pelo card dele).
 */
export function RequestRollDialog({
  campaignId,
  compiled,
  players,
  open,
  preset,
  onOpenChange,
  theme,
}: {
  campaignId: string;
  compiled: CompiledTemplate | undefined;
  players: readonly HostPlayer[];
  open: boolean;
  /** Tema do sistema (o diálogo abre fora da página, sem herdar a cor dele). */
  theme?: Record<string, string> | undefined;
  /** Jogadores já marcados (IDs). Sem isso, todos os conectados. */
  preset?: readonly string[] | undefined;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mesa sm:max-w-[30rem]" {...theme}>
        {open && (
          <RequestRollForm
            campaignId={campaignId}
            compiled={compiled}
            players={players}
            preset={preset}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function RequestRollForm({
  campaignId,
  compiled,
  players,
  preset,
  onDone,
}: {
  campaignId: string;
  compiled: CompiledTemplate | undefined;
  players: readonly HostPlayer[];
  preset?: readonly string[] | undefined;
  onDone: () => void;
}) {
  const { session } = useServices();
  const base = useId();
  const checks = compiled ? checkFields(compiled) : [];
  const [fieldId, setFieldId] = useState(checks[0]?.id ?? '');
  const [label, setLabel] = useState('');
  const [to, setTo] = useState<string[]>(
    () => preset?.slice() ?? players.filter((p) => p.online).map((p) => p.userId),
  );
  const [gm, setGm] = useState(false);
  const [dc, setDc] = useState('');
  const [sealed, setSealed] = useState(true);
  const everyone = players.length > 0 && players.every((p) => to.includes(p.userId));
  const toggle = (userId: string) =>
    setTo((current) =>
      current.includes(userId) ? current.filter((id) => id !== userId) : [...current, userId],
    );
  const check = checks.find((c) => c.id === fieldId);
  const testLabel = check?.label ?? label.trim();
  const count = to.length;
  const dcValue = dc.trim() === '' ? undefined : Number.parseInt(dc, 10);

  const submit = () => {
    const result = session.requestRoll(campaignId, {
      label: testLabel,
      fieldId: check?.id,
      to,
      sealed,
      gm,
      lowerIsBetter: compiled?.template.lowerIsBetter === true,
      dc: dcValue !== undefined && Number.isFinite(dcValue) ? dcValue : undefined,
    });
    if (!result.ok) {
      toast.error('Não foi possível pedir a rolagem', { description: result.error.message });
      return;
    }
    onDone();
  };

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Pedir rolagem</DialogTitle>
        <DialogDescription className="sr-only">
          Escolha o teste, quem rola e se a rolagem vai lacrada.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-1.5">
        <Label htmlFor={`${base}-teste`}>Teste</Label>
        {checks.length > 0 ? (
          <Select value={fieldId} onValueChange={setFieldId}>
            <SelectTrigger id={`${base}-teste`} className="w-full">
              <SelectValue placeholder="Escolha o teste" />
            </SelectTrigger>
            <SelectContent>
              {checks.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Input
            id={`${base}-teste`}
            value={label}
            maxLength={120}
            placeholder="Ex.: Percepção"
            onChange={(event) => setLabel(event.target.value)}
          />
        )}
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Quem rola</legend>
        <div className="flex flex-wrap gap-2">
          <Chip on={everyone} onClick={() => setTo(everyone ? [] : players.map((p) => p.userId))}>
            Todos
          </Chip>
          {players.map((player) => (
            <Chip
              key={player.userId}
              on={to.includes(player.userId)}
              onClick={() => toggle(player.userId)}
            >
              {nameOf(player)}
            </Chip>
          ))}
          <Chip on={gm} onClick={() => setGm((value) => !value)}>
            Mestre
          </Chip>
        </div>
        <p className="text-muted-foreground text-xs">
          Marcar &quot;Mestre&quot; põe a sua rolagem no mesmo pedido, para uma disputa.
        </p>
      </fieldset>

      <div className="w-40 space-y-1.5">
        <Label htmlFor={`${base}-dt`}>
          DT <span className="text-muted-foreground font-normal">· opcional</span>
        </Label>
        <Input
          id={`${base}-dt`}
          inputMode="numeric"
          value={dc}
          maxLength={4}
          className="font-mono"
          onChange={(event) => setDc(event.target.value.replace(/[^\d-]/g, ''))}
        />
      </div>

      <div
        className={cn(
          'flex items-start gap-3 rounded-sm border p-3.5',
          sealed && 'bg-secondary border-(--sistema-texto,var(--foreground))',
        )}
      >
        <SealMark className="h-[34px] w-9 text-sm" />
        <div className="min-w-0 flex-1">
          <p id={`${base}-lacrada`} className="font-semibold">
            Lacrada
          </p>
          <p className="text-muted-foreground mt-1 text-sm leading-snug">
            Cada um vê só o próprio resultado. Você e a mesa veem quando você revelar.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={sealed}
          aria-labelledby={`${base}-lacrada`}
          onClick={() => setSealed((value) => !value)}
          className="focus-visible:ring-ring grid h-11 w-[52px] shrink-0 place-items-center rounded-sm outline-none focus-visible:ring-2"
        >
          <Track on={sealed} />
        </button>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={!testLabel || (count === 0 && !gm)}>
          {count === 0
            ? 'Pedir só a você'
            : `Pedir a ${count} ${count === 1 ? 'jogador' : 'jogadores'}`}
        </Button>
      </DialogFooter>
    </form>
  );
}

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'focus-visible:ring-ring flex h-10 items-center gap-1.5 rounded-sm border px-3 text-sm outline-none focus-visible:ring-2',
        on ? 'bg-secondary border-foreground font-semibold' : 'text-muted-foreground',
      )}
    >
      {on && <CheckIcon aria-hidden className="size-3.5" strokeWidth={3} />}
      {children}
    </button>
  );
}

/** Uma linha de "quem rolou o quê" no painel do Mestre. */
function Row({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <li
      className={cn(
        'flex min-h-11 items-center gap-2.5 border-b py-1.5 last:border-b-0',
        className,
      )}
    >
      {children}
    </li>
  );
}

function RevealButton({
  name,
  waiting,
  onClick,
}: {
  name: string;
  waiting: boolean;
  onClick: () => void;
}) {
  if (waiting) {
    return (
      <span
        className="text-muted-foreground font-mono text-[11px] tracking-[0.06em] uppercase"
        title={`Revela quando ${name} estiver conectado`}
      >
        Revelando
      </span>
    );
  }
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="h-8"
      aria-label={`Revelar a rolagem de ${name}`}
      onClick={onClick}
    >
      Revelar
    </Button>
  );
}

/** Resultado à vista no painel: o total e, com DT, se passou. */
function Shown({
  entry,
  dc,
  lowerIsBetter,
}: {
  entry: RollEntry;
  dc?: number | undefined;
  lowerIsBetter: boolean;
}) {
  const passed = verdict(entry.result.total, dc, lowerIsBetter);
  return (
    <>
      <span
        className="font-mono text-sm font-semibold tabular-nums"
        title={describeRoll(entry.result)}
      >
        {entry.result.total}
      </span>
      {passed !== null && (
        <span
          className={cn(
            'flex min-w-[5.25rem] items-center justify-end gap-1 font-mono text-[11px] uppercase',
            passed ? 'text-(--sucesso,#2f7a4e)' : 'text-destructive',
          )}
        >
          {passed ? (
            <CheckIcon aria-hidden className="size-3" strokeWidth={3} />
          ) : (
            <XIcon aria-hidden className="size-3" strokeWidth={3} />
          )}
          {passed ? 'Passou' : 'Falhou'}
        </span>
      )}
    </>
  );
}

/**
 * Os dados lacrados do lado do Mestre: a rolagem pedida (quem já rolou, quem está lacrado,
 * quem falta) e os lacres das rolagens livres. Sem nada lacrado ou pedido, não aparece.
 */
export function GameMasterSeals({
  campaignId,
  compiled,
  checkDice,
}: {
  campaignId: string;
  compiled: CompiledTemplate | undefined;
  checkDice: string;
}) {
  const { session } = useServices();
  const live = useLiveSession();
  if (live.kind !== 'mestre' || live.campaignId !== campaignId) return null;
  const { seals, players } = live;
  const lowerIsBetter = compiled?.template.lowerIsBetter === true;
  const request = seals.request;
  const reveal = (ids: readonly string[]) => {
    const result = session.revealSeals(campaignId, ids);
    if (!result.ok) toast.error(result.error.message);
  };
  // Lacres que não são da rolagem pedida agora (os livres e os de pedidos já encerrados).
  const free = seals.open.filter(
    (seal) => seal.requestId === undefined || seal.requestId !== request?.request.id,
  );
  const playerName = (userId: string, fallback: string) => {
    const player = players.find((p) => p.userId === userId);
    return player ? nameOf(player) : fallback;
  };

  return (
    <>
      {request && (
        <RequestPanel
          seals={seals}
          players={players}
          lowerIsBetter={lowerIsBetter}
          checkDice={checkDice}
          onReveal={reveal}
          onRoll={() => {
            void session
              .roll({
                label: request.request.label,
                expression: checkDice,
                requestId: request.request.id,
              })
              .then((result) => {
                if (!result.ok) {
                  toast.error('Não foi possível rolar', { description: result.error.message });
                }
              });
          }}
          onEnd={() => session.endRequest(campaignId)}
        />
      )}
      {free.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Lacres da mesa</h2>
            </CardTitle>
            <CardDescription>Rolagens livres com os dados lacrados ligados.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <ul aria-label="Lacres da mesa">
              {[...free].reverse().map((seal) => {
                const name = playerName(seal.authorId, seal.authorName);
                return (
                  <Row key={seal.id}>
                    <SealMark />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{name}</p>
                      <p className="text-muted-foreground truncate text-xs">
                        {seal.label || 'Rolagem livre'}
                      </p>
                    </div>
                    <RevealButton
                      name={name}
                      waiting={seals.revealing.includes(seal.id)}
                      onClick={() => reveal([seal.id])}
                    />
                  </Row>
                );
              })}
            </ul>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => reveal(free.map((seal) => seal.id))}
            >
              Revelar todos ({free.length})
            </Button>
          </CardContent>
        </Card>
      )}
    </>
  );
}

function RequestPanel({
  seals,
  players,
  lowerIsBetter,
  checkDice,
  onReveal,
  onRoll,
  onEnd,
}: {
  seals: GmSeals;
  players: readonly HostPlayer[];
  lowerIsBetter: boolean;
  checkDice: string;
  onReveal: (ids: readonly string[]) => void;
  onRoll: () => void;
  onEnd: () => void;
}) {
  const current = seals.request;
  if (!current) return null;
  const { request, dc, answers, gmEntry } = current;
  const sealedOf = (userId: string): RollSeal | undefined =>
    seals.open.find((seal) => seal.requestId === request.id && seal.authorId === userId);
  // Quem rola: os jogadores do pedido (mesmo os que ainda não chegaram) e, se for o caso, o Mestre.
  const targets = request.to
    .map((userId) => {
      const player = players.find((p) => p.userId === userId);
      return player ? { userId, name: nameOf(player) } : null;
    })
    .filter((t): t is { userId: string; name: string } => t !== null);
  const sealedIds = [
    ...targets.flatMap((t) => sealedOf(t.userId)?.id ?? []),
    ...(gmEntry ? [gmEntry.id] : []),
  ].filter((id) => !seals.revealing.includes(id));
  const total = targets.length + (current.gm ? 1 : 0);
  const rolled =
    targets.filter((t) => answers.some((a) => a.authorId === t.userId) || sealedOf(t.userId))
      .length +
    (current.gm && (gmEntry || answers.some((a) => !players.some((p) => p.userId === a.authorId)))
      ? 1
      : 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Rolagem pedida</h2>
          {request.sealed && <SealedTag className="order-2" />}
        </CardTitle>
        <CardDescription>
          {request.label}
          {dc !== undefined && (
            <>
              {' · '}
              <span className="text-foreground font-mono">DT {dc}</span>
            </>
          )}
          {' · '}
          {rolled} de {total} {rolled === 1 ? 'rolou' : 'rolaram'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <ul aria-label={`Quem rola ${request.label}`}>
          {targets.map((target) => {
            const answer = answers.find((a) => a.authorId === target.userId);
            const seal = sealedOf(target.userId);
            return (
              <Row key={target.userId}>
                <span
                  className={cn(
                    'flex-1 truncate text-sm',
                    !answer && !seal && 'text-muted-foreground',
                  )}
                >
                  {target.name}
                </span>
                {answer ? (
                  <Shown entry={answer} dc={dc} lowerIsBetter={lowerIsBetter} />
                ) : seal ? (
                  <>
                    <SealMark />
                    <span className="text-(--sistema-texto,var(--foreground)) min-w-[3.875rem] font-mono text-[11px] uppercase">
                      Lacrada
                    </span>
                    <RevealButton
                      name={target.name}
                      waiting={seals.revealing.includes(seal.id)}
                      onClick={() => onReveal([seal.id])}
                    />
                  </>
                ) : (
                  <span className="text-muted-foreground min-w-[5.25rem] text-right font-mono text-[11px] uppercase">
                    Aguardando
                  </span>
                )}
              </Row>
            );
          })}
          {current.gm && (
            <GmRow
              current={current}
              players={players}
              lowerIsBetter={lowerIsBetter}
              checkDice={checkDice}
              onReveal={onReveal}
              onRoll={onRoll}
            />
          )}
        </ul>
        <div className="flex gap-2">
          {request.sealed && (
            <Button
              type="button"
              className="flex-1"
              disabled={sealedIds.length === 0}
              onClick={() => onReveal(sealedIds)}
            >
              Revelar todos ({sealedIds.length})
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            className={cn(!request.sealed && 'flex-1')}
            onClick={onEnd}
          >
            Encerrar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/** A rolagem do Mestre no pedido (uma disputa): rolar, ver a sua e revelar junto. */
function GmRow({
  current,
  players,
  lowerIsBetter,
  checkDice,
  onReveal,
  onRoll,
}: {
  current: NonNullable<GmSeals['request']>;
  players: readonly HostPlayer[];
  lowerIsBetter: boolean;
  checkDice: string;
  onReveal: (ids: readonly string[]) => void;
  onRoll: () => void;
}) {
  const shown = current.answers.find((a) => !players.some((p) => p.userId === a.authorId));
  const held = current.gmEntry;
  return (
    <Row>
      <span className="flex-1 truncate text-sm">Mestre</span>
      {shown ? (
        <Shown entry={shown} dc={current.dc} lowerIsBetter={lowerIsBetter} />
      ) : held ? (
        <>
          <SealMark>{held.result.total}</SealMark>
          <span className="text-(--sistema-texto,var(--foreground)) font-mono text-[11px] uppercase">
            Lacrada
          </span>
          <RevealButton name="Mestre" waiting={false} onClick={() => onReveal([held.id])} />
        </>
      ) : (
        <Button type="button" size="sm" variant="outline" className="h-8" onClick={onRoll}>
          <DicesIcon /> Rolar <span className="font-mono">{checkDice}</span>
        </Button>
      )}
    </Row>
  );
}

/** O que o lugar da mesa mostra sobre os lacres e o pedido (ver `RoundTable`). */
export interface SeatMark {
  tag: string;
  tone: 'lacrada' | 'passou' | 'falhou' | 'rolou' | 'aguardando';
}

/** Marcas dos lugares: quem está no pedido (rolou, lacrada, falta) e quem tem lacres. */
export function seatMarks(
  seals: GmSeals,
  players: readonly HostPlayer[],
  lowerIsBetter: boolean,
): Record<string, SeatMark> {
  const marks: Record<string, SeatMark> = {};
  const current = seals.request;
  for (const player of players) {
    const inRequest = current?.request.to.includes(player.userId) === true;
    const answer = inRequest
      ? current?.answers.find((a) => a.authorId === player.userId)
      : undefined;
    const sealed = seals.open.some((seal) => seal.authorId === player.userId);
    if (answer) {
      const passed = verdict(answer.result.total, current?.dc, lowerIsBetter);
      marks[player.sheetId] =
        passed === null
          ? { tag: String(answer.result.total), tone: 'rolou' }
          : {
              tag: `${answer.result.total} · ${passed ? 'Passou' : 'Falhou'}`,
              tone: passed ? 'passou' : 'falhou',
            };
    } else if (sealed) {
      marks[player.sheetId] = { tag: 'Lacrada', tone: 'lacrada' };
    } else if (inRequest) {
      marks[player.sheetId] = { tag: 'Aguardando', tone: 'aguardando' };
    }
  }
  return marks;
}

/** No card do jogador: os lacres dele e o botão de revelar só os dele. */
export function PlayerSealsRow({ campaignId, player }: { campaignId: string; player: HostPlayer }) {
  const { session } = useServices();
  const live = useLiveSession();
  if (live.kind !== 'mestre' || live.campaignId !== campaignId) return null;
  const mine = live.seals.open.filter((seal) => seal.authorId === player.userId);
  if (mine.length === 0) return null;
  const name = nameOf(player);
  const pending = mine.filter((seal) => !live.seals.revealing.includes(seal.id));
  const requestId = live.seals.request?.request.id;
  return (
    <div className="flex items-center gap-3 border-t pt-3">
      <SealMark className="h-[34px] w-9 text-sm" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {mine.length} {mine.length === 1 ? 'lacre' : 'lacres'} de {name}
        </p>
        <p className="text-muted-foreground truncate text-sm">
          {mine
            .map(
              (seal) =>
                `${seal.label || 'Rolagem livre'}${seal.requestId === requestId && requestId ? ' · pedida' : ''}`,
            )
            .join(' · ')}
        </p>
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending.length === 0}
        onClick={() => {
          const result = session.revealSeals(
            campaignId,
            pending.map((seal) => seal.id),
          );
          if (!result.ok) toast.error(result.error.message);
        }}
      >
        Revelar os dele
      </Button>
    </div>
  );
}
