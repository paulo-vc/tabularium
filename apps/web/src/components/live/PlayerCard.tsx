import {
  conditionallyHidden,
  computeDerived,
  defaultValue,
  type CompiledTemplate,
  type EvaluationError,
  type Result,
  type FieldDef,
  type FieldValue,
  type ResourceValue,
  type SheetValues,
} from '@tabula/domain';
import type { ConnectionInfo, HostPlayer } from '@tabula/sync';
import { UserMinusIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'wouter';
import { cn } from '@/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatNumber } from '@/components/sheet/format';
import { CharacterPortrait } from '@/components/sheet/Portrait';
import { barColor } from '@/components/sheet/SheetVitals';
import { Carimbo, graveConditions } from '@/components/Carimbo';
import { describeConnection } from './connection';

const okValue = (result: Result<number, EvaluationError> | undefined) =>
  result?.ok ? result.value : undefined;

/** Campos mostrados no card: o `gmSummary` do template ou, sem ele, os recursos. */
function summaryFields(compiled: CompiledTemplate, values: SheetValues): FieldDef[] {
  // Sem os campos que a regra opcional da ficha troca (ex.: PE e Sanidade com Determinação).
  const hidden = conditionallyHidden(compiled, values);
  const ids = compiled.template.layouts.gmSummary;
  const fields = ids?.length
    ? ids.map((id) => compiled.fieldsById.get(id)).filter((f): f is FieldDef => Boolean(f))
    : compiled.template.fields.filter((f) => f.type === 'resource' && !hidden.has(f.id));
  return fields.filter((f) => !hidden.has(f.id)).slice(0, ids?.length ? undefined : 4);
}

export function ResourceSummary({
  field,
  value,
  max,
}: {
  field: FieldDef;
  value: ResourceValue;
  max: number | undefined;
}) {
  const percent = max && max > 0 ? Math.max(0, Math.min(100, (value.current / max) * 100)) : 0;
  return (
    <div className="col-span-2 space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-muted-foreground">{field.label}</span>
        <span className="font-semibold tabular-nums">
          {formatNumber(value.current)}
          {max !== undefined && (
            <span className="text-muted-foreground font-normal"> / {formatNumber(max)}</span>
          )}
          {value.temp ? (
            <span className="text-(--info,#1f6f94)"> +{formatNumber(value.temp)}</span>
          ) : null}
        </span>
      </div>
      <div
        role="meter"
        aria-label={`${field.label}: ${formatNumber(value.current)}${max !== undefined ? ` de ${formatNumber(max)}` : ''}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        className="bg-muted relative h-2.5 overflow-hidden rounded-full"
      >
        {/* Na cor do recurso, como na ficha (Vida vermelha, Sanidade violeta…). */}
        <div
          className="absolute inset-0 origin-left transition-transform motion-reduce:transition-none"
          style={{
            transform: `scaleX(${percent / 100})`,
            background: barColor(field.type === 'resource' ? field.color : undefined, percent),
          }}
        />
      </div>
    </div>
  );
}

function valueText(field: FieldDef, value: FieldValue | undefined): string {
  const current = value ?? defaultValue(field);
  switch (field.type) {
    case 'number':
      return typeof current === 'number' ? formatNumber(current) : '—';
    case 'boolean':
      return current === true ? 'Sim' : 'Não';
    case 'select': {
      const selected: string[] = Array.isArray(current)
        ? (current as string[])
        : typeof current === 'string' && current
          ? [current]
          : [];
      const labels = field.options.filter((o) => selected.includes(o.value)).map((o) => o.label);
      return labels.length ? labels.join(', ') : '—';
    }
    case 'list':
      return `${Array.isArray(current) ? current.length : 0} itens`;
    default:
      return typeof current === 'string' && current ? current : '—';
  }
}

/**
 * Liga por um instante quando `value` muda (não na primeira vez): o fio dourado do card pulsa
 * quando a ficha do jogador chega alterada.
 */
function usePulseOnChange(value: unknown): boolean {
  const [pulsing, setPulsing] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setPulsing(true);
    const timer = setTimeout(() => setPulsing(false), 900);
    return () => clearTimeout(timer);
  }, [value]);
  return pulsing;
}

/** Card de um jogador no painel do Mestre, atualizado em tempo real. */
function RemovePlayer({ player, onRemove }: { player: HostPlayer; onRemove: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <UserMinusIcon /> Tirar da mesa
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Tirar {player.sheet?.name ?? player.displayName} da mesa?
          </AlertDialogTitle>
          <AlertDialogDescription>
            O lugar de {player.displayName} sai da sua mesa. A ficha continua no aparelho de quem
            joga com ela, e volta se essa pessoa entrar de novo.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={onRemove}>Tirar da mesa</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function PlayerCard({
  player,
  compiled,
  campaignId,
  connection,
  actions,
  footer,
  onRemove,
}: {
  player: HostPlayer;
  /** Caminho e latência da conexão com o jogador (quando online e medida). */
  connection?: ConnectionInfo | undefined;
  compiled: CompiledTemplate | undefined;
  /** Com a campanha, o card leva à ficha completa (o Mestre pode alterá-la). */
  campaignId?: string;
  /** Botões ao lado de "Abrir ficha" (ex.: pedir rolagem a este jogador). */
  actions?: ReactNode;
  /** Embaixo do card (ex.: os lacres deste jogador). */
  footer?: ReactNode;
  /** Tira da mesa. Só aparece com o jogador offline. */
  onRemove?: (() => void) | undefined;
}) {
  const values = player.sheet?.values;
  const bonuses = player.sheet?.bonuses;
  const derived = useMemo(
    () => (compiled && values ? computeDerived(compiled, values, bonuses) : undefined),
    [compiled, values, bonuses],
  );
  const pulsing = usePulseOnChange(values);
  const graves = compiled && values ? graveConditions(compiled, values) : [];

  return (
    <Card
      role="article"
      aria-label={`Jogador ${player.displayName}`}
      data-online={player.online}
      className={cn('folio fio relative', pulsing && 'fio-pulsa', !player.online && 'opacity-70')}
    >
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {player.sheet && (
            <CharacterPortrait
              portrait={player.sheet.portrait}
              name={player.sheet.name}
              className="size-9"
            />
          )}
          {player.sheet?.name ?? 'Ficha ainda não recebida'}
          {/* Depois da hachura do título: o Mestre vê de longe quem está fora de jogo. */}
          {graves.map((grave) => (
            <Carimbo key={grave} className="order-2">
              {grave}
            </Carimbo>
          ))}
        </CardTitle>
        <CardDescription className="flex items-center gap-2">
          {player.displayName}
          {/* Um indicador só: o ponto e a palavra juntos. */}
          <span className="flex items-center gap-1.5 text-xs">
            <span
              aria-hidden
              className={cn(
                'size-2 rounded-full',
                player.online ? 'bg-(--sucesso,#2f7a4e)' : 'bg-muted-foreground',
              )}
            />
            {player.online ? 'Online' : 'Offline'}
          </span>
          {player.online && connection && (
            <span className="text-xs" title="Caminho e atraso da conexão com este jogador">
              {describeConnection(connection)}
            </span>
          )}
        </CardDescription>
      </CardHeader>
      {compiled && player.sheet && (
        <CardContent>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            {summaryFields(compiled, values ?? {}).map((field) => {
              const value = player.sheet?.values[field.id];
              if (field.type === 'resource') {
                const resource = (value ?? defaultValue(field)) as ResourceValue;
                const max =
                  field.max === undefined ? resource.max : okValue(derived?.resourceMax[field.id]);
                return <ResourceSummary key={field.id} field={field} value={resource} max={max} />;
              }
              const computed =
                field.type === 'computed' ? okValue(derived?.computed[field.id]) : undefined;
              const text =
                field.type === 'computed'
                  ? computed === undefined
                    ? '—'
                    : formatNumber(computed, field.signed)
                  : valueText(field, value);
              const wide = field.type === 'select' && field.multiple;
              return (
                <div key={field.id} className={cn('min-w-0', wide && 'col-span-2')}>
                  <dt className="text-muted-foreground text-xs">{field.label}</dt>
                  <dd className="truncate font-medium" title={text}>
                    {text}
                  </dd>
                </div>
              );
            })}
          </dl>
          {campaignId && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/campanhas/${campaignId}/jogadores/${player.sheetId}`}>
                  Abrir ficha de {player.sheet.name}
                </Link>
              </Button>
              {actions}
            </div>
          )}
          {footer && <div className="mt-3">{footer}</div>}
        </CardContent>
      )}
      {onRemove && !player.online && (
        <CardContent>
          <RemovePlayer player={player} onRemove={onRemove} />
        </CardContent>
      )}
    </Card>
  );
}
