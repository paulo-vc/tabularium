import { checkExpression, type RollResult } from '@tabula/domain';
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { RollContext } from '../roll-context';
import { signed } from './book';
import { RollsContext, type DamageRoll, type Rolls } from './context';
import { Icon } from './icons';
import type { Look } from './look';
import { IconButton } from './parts';

/** No crítico, os dados dobram; `extra` são os da raça ou da classe. */
export function criticalDice(expression: string, extra = 0): string {
  let added = extra;
  return expression.replace(/(\d*)d(\d+)/g, (_, count: string, die: string) => {
    const dice = (Number(count) || 1) * 2 + added;
    added = 0;
    return `${dice}d${die}`;
  });
}

interface CheckCard {
  kind: 'teste';
  id: number;
  label: string;
  bonus: number;
  /** Um ou dois d20. */
  dice: number[];
  mode: 'normal' | 'vantagem' | 'desvantagem';
  damages: DamageRoll[];
  crit: number;
  why?: string | undefined;
}
interface TotalCard {
  kind: 'total';
  id: number;
  label: string;
  total: number;
  detail: string;
}
type Card = CheckCard | TotalCard;

const facesOf = (result: RollResult) =>
  result.terms.flatMap((term) =>
    term.kind === 'dados' ? term.results.map(({ value }) => value) : [],
  );
const kept = ({ dice, mode }: CheckCard) =>
  mode === 'vantagem'
    ? Math.max(...dice)
    : mode === 'desvantagem'
      ? Math.min(...dice)
      : (dice[0] ?? 0);

/** Rola na mesa e mostra o resultado no pé da folha, com o dano e a vantagem à mão. */
export function RollCards({
  on,
  look,
  children,
}: {
  on: boolean;
  look: Look;
  children: ReactNode;
}) {
  const roller = useContext(RollContext);
  const [card, setCard] = useState<Card | null>(null);
  const id = useRef(0);
  const active = on && roller !== null;
  useEffect(() => {
    if (!card) return;
    const timer = setTimeout(() => setCard(null), 14_000);
    return () => clearTimeout(timer);
  }, [card]);

  const rolls = useMemo<Rolls>(
    () => ({
      on: active,
      check: (label, bonus, { disadvantage, why, damages = [], crit = 20 } = {}) => {
        if (!roller || !active) return;
        const wanted = roller.mode;
        const mode = !disadvantage ? wanted : wanted === 'vantagem' ? 'normal' : 'desvantagem';
        roller.roll(label, checkExpression('1d20', bonus, mode), (result) =>
          setCard({
            kind: 'teste',
            id: (id.current += 1),
            label,
            bonus,
            dice: facesOf(result),
            mode,
            damages,
            crit,
            why,
          }),
        );
        roller.setMode('normal');
      },
      roll: (label, expression, { critical = false, extraDice, type, then } = {}) => {
        if (!roller) return;
        const dice = critical ? criticalDice(expression, extraDice) : expression;
        const finish = (total: number, detail: string) => {
          setCard({ kind: 'total', id: (id.current += 1), label, total, detail });
          then?.(total);
        };
        // "1" ou "3": dano fixo, sem dado para rolar.
        if (/^\d+$/.test(dice)) {
          finish(Number(dice), type ?? '');
          return;
        }
        roller.roll(label, dice, (result) => {
          const faces = facesOf(result).join(', ');
          finish(Math.max(0, result.total), [`${dice} (${faces})`, type].filter(Boolean).join(' '));
        });
      },
    }),
    [active, roller],
  );
  /** Vantagem depois de rolar: entra mais um d20, e só um. */
  const change = (now: CheckCard, mode: 'vantagem' | 'desvantagem') => {
    if (now.mode === mode) return setCard({ ...now, mode: 'normal' });
    if (now.dice.length > 1) return setCard({ ...now, mode });
    roller?.roll(`${now.label}, ${mode}`, '1d20', (result) =>
      setCard({ ...now, dice: [...now.dice, ...facesOf(result)], mode }),
    );
  };
  return (
    <RollsContext value={rolls}>
      {children}
      {card &&
        createPortal(
          <div className="dnd dark" {...look}>
            <div className="rc" role="status" data-vinte={isTop(card) || undefined}>
              <div className="n">
                <Icon name="d20" size={66} />
                <b key={card.kind === 'teste' ? `${card.id}${card.mode}` : card.id} className="fc">
                  {card.kind === 'teste' ? kept(card) + card.bonus : card.total}
                </b>
              </div>
              <div className="min-w-0 flex-1">
                <b>{card.label}</b>
                {card.kind === 'total' ? (
                  <div className="dim text-[.92rem] break-words">{card.detail}</div>
                ) : (
                  <CheckDetails card={card} rolls={rolls} onMode={(mode) => change(card, mode)} />
                )}
              </div>
              <span className="-mt-1 -mr-1 self-start">
                <IconButton icon="x" label="Fechar resultado" onClick={() => setCard(null)} />
              </span>
            </div>
          </div>,
          document.body,
        )}
    </RollsContext>
  );
}
const isTop = (card: Card) =>
  card.kind === 'teste' &&
  (kept(card) === 20 || (kept(card) >= card.crit && card.damages.length > 0));

function CheckDetails({
  card,
  rolls,
  onMode,
}: {
  card: CheckCard;
  rolls: Rolls;
  onMode: (mode: 'vantagem' | 'desvantagem') => void;
}) {
  const face = kept(card);
  const critical = face >= card.crit && card.damages.length > 0;
  const luck =
    face === 20 ? '. Vinte natural!' : face === 1 ? '. Um natural.' : critical ? '. Crítico!' : '';
  return (
    <>
      <div className="dim text-[.92rem]">
        d20:{' '}
        {card.mode !== 'normal' && card.dice.length > 1
          ? `${card.dice.join(' e ')}, fica ${face}`
          : face}
        {card.bonus !== 0 && `, ${signed(card.bonus)}`}
        {luck}
      </div>
      {card.why && <div className="ac text-[.9rem]">{card.why}</div>}
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {card.damages.map(({ name = 'Dano', expression, type, extraDice }) => {
          const label = critical ? `${name} crítico` : name;
          return (
            <button
              key={name}
              type="button"
              className="b p s"
              onClick={() =>
                rolls.roll(`${card.label}: ${label.toLowerCase()}`, expression, {
                  critical,
                  extraDice,
                  type,
                })
              }
            >
              {label}
            </button>
          );
        })}
        {(['vantagem', 'desvantagem'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            className={`b s ${card.mode === mode ? 'sel' : ''}`}
            aria-pressed={card.mode === mode}
            onClick={() => onMode(mode)}
          >
            {mode === 'vantagem' ? 'Vantagem' : 'Desvantagem'}
          </button>
        ))}
      </div>
    </>
  );
}
