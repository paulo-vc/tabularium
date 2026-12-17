import {
  describeRoll,
  diceToShow,
  faceText,
  rollOutcome,
  type RollEntry,
  type RollResult,
} from '@tabula/domain';
import { EyeOffIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Texto preto ou branco, o que se lê melhor sobre a cor (#rrggbb). */
function readableOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const luminance = 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
  return luminance > 0.5 ? '#111111' : '#ffffff';
}

/** Dados que se comparam (dualidade): o resultado em destaque, na cor do dado que venceu. */
function Outcome({ result, className }: { result: RollResult; className?: string }) {
  const outcome = rollOutcome(result);
  if (!outcome) return null;
  const { label, color } = outcome;
  return (
    <span
      className={cn('rounded-sm border px-2 text-xs font-semibold', className)}
      style={color ? { backgroundColor: color, borderColor: color, color: readableOn(color) } : {}}
    >
      {label}
    </span>
  );
}

const Secret = () => (
  <EyeOffIcon aria-label="Secreta" className="text-muted-foreground size-4 shrink-0" />
);

/** "2d20kh1": diz quais dados valem. */
function keptText(result: RollResult): string | undefined {
  for (const term of result.terms) {
    if (term.kind !== 'dados' || !term.keep || term.keep.count >= term.count) continue;
    const { mode, count } = term.keep;
    const which = mode === 'maiores' ? 'maior' : 'menor';
    return count === 1 ? `fica o ${which}` : `ficam os ${count} ${which}es`;
  }
  return undefined;
}

/** "[11, 2] + 7", com os dados descartados riscados. */
function Breakdown({ result }: { result: RollResult }) {
  return result.terms.map((term, index) => (
    <span key={index}>
      {index > 0 ? (term.sign < 0 ? ' − ' : ' + ') : term.sign < 0 && '−'}
      {term.kind === 'constante' ? (
        term.value
      ) : (
        <>
          [
          {term.results.map((die, i) => (
            <span key={i}>
              {i > 0 && ', '}
              {die.dropped ? (
                <s>{faceText(term, die.value)}</s>
              ) : (
                <span className="text-foreground font-semibold">{faceText(term, die.value)}</span>
              )}
            </span>
          ))}
          ]
        </>
      )}
    </span>
  ));
}

const author = (entry: RollEntry, own: boolean) => (own ? '' : entry.authorName);

/** Um resultado na mesa de dados: o último por inteiro, os de antes numa linha. */
export function TableResult({
  entry,
  own,
  latest,
  onOpen,
}: {
  entry: RollEntry;
  own: boolean;
  latest: boolean;
  onOpen?: (() => void) | undefined;
}) {
  const { result } = entry;
  const { hidden } = diceToShow(result);
  const kept = keptText(result);
  const title = [author(entry, own), entry.label].filter(Boolean).join(' · ') || 'Rolagem livre';
  return (
    <Row
      onOpen={onOpen}
      className={cn('flex w-full items-center gap-3 px-3.5', latest ? 'min-h-15 py-1.5' : 'py-1')}
    >
      <span className="min-w-0 flex-1 text-left">
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <span className={cn('truncate', latest ? 'font-semibold' : 'text-muted-foreground')}>
            {title}
          </span>
          <span className="sr-only">: {result.total} </span>
          {latest && kept && (
            <span className="font-mono text-xs text-(--sistema-texto,var(--muted-foreground))">
              {kept}
            </span>
          )}
          {latest && <Outcome result={result} />}
        </span>
        {latest && (
          <span className="text-muted-foreground block font-mono text-[13px] break-words">
            <Breakdown result={result} />
            {hidden > 0 && ` · ${hidden} fora da mesa`}
          </span>
        )}
      </span>
      {entry.secret && <Secret />}
      <span
        aria-hidden
        className={cn(
          'font-mono tabular-nums',
          latest ? 'text-[34px] leading-none font-semibold' : 'text-muted-foreground',
        )}
      >
        {result.total}
      </span>
    </Row>
  );
}

/** Com a mesa fechada: a rolagem de outra pessoa, num cartão no alto da tela. */
export function ResultCard({
  entry,
  onOpen,
}: {
  entry: RollEntry;
  onOpen?: (() => void) | undefined;
}) {
  const { hidden } = diceToShow(entry.result);
  // Na ordem do texto: "Ana · Furtividade: 17" e a conta; na tela, o total fica à direita.
  return (
    // No celular, só o mais recente (os outros cobririam a tela).
    <li role="status" className="pointer-events-auto w-full max-sm:[&:nth-child(n+2)]:hidden">
      <Row
        onOpen={onOpen}
        className="bg-background/95 animate-in fade-in slide-in-from-right-4 grid w-full grid-cols-[1fr_auto] gap-x-3 rounded-md border px-3 py-2 shadow-lg duration-300"
      >
        <span className="min-w-0 truncate text-left text-sm">
          <span className="font-medium">{entry.authorName}</span>
          {entry.label && <span className="text-muted-foreground"> · {entry.label}</span>}
          <span className="sr-only">: </span>
        </span>
        <Outcome result={entry.result} className="col-start-1 justify-self-start" />
        <span className="row-span-3 flex items-center gap-1.5 self-center font-mono text-2xl font-semibold tabular-nums">
          {entry.secret && <Secret />}
          {entry.result.total}
        </span>
        <span className="text-muted-foreground min-w-0 truncate text-left font-mono text-xs">
          <span className="sr-only"> </span>
          {describeRoll(entry.result, false)}
          {hidden > 0 && ` · ${hidden} fora da mesa`}
        </span>
      </Row>
    </li>
  );
}

/** Na sessão, tocar num resultado abre o histórico de rolagens. */
function Row({
  onOpen,
  className,
  children,
}: {
  onOpen?: (() => void) | undefined;
  className: string;
  children: ReactNode;
}) {
  if (!onOpen) return <div className={className}>{children}</div>;
  return (
    <button
      type="button"
      title="Ver o histórico de rolagens"
      className={cn(className, 'hover:bg-secondary focus-visible:ring-ring focus-visible:ring-2')}
      onClick={onOpen}
    >
      {children}
    </button>
  );
}
