import type { RollResult } from '@tabula/domain';
import { useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { RollContext } from '../roll-context';
import { RollsContext, type Rolls } from './context';
import type { Look } from './look';
import { Damage } from './parts';
import type { Check } from './rules';

interface Card {
  label: string;
  total: number;
  detail: string;
  /** Até qual número o teste passa. */
  passes?: string;
  damage?: string | undefined;
  why?: string[];
}
const facesOf = (result: RollResult) =>
  result.terms.flatMap((term) =>
    term.kind === 'dados' ? term.results.map(({ value }) => value) : [],
  );
const passText = (total: number, attack: boolean) =>
  attack
    ? `Acerta Defesa até ${Math.max(0, total)}`
    : total >= 7
      ? 'Passa em NA 5, 6 e 7'
      : total === 6
        ? 'Passa em NA 5 e 6'
        : total === 5
          ? 'Passa em NA 5'
          : 'Não passa em NA 5';

/** Rola na mesa e mostra o resultado no pé da folha. */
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
  const active = on && roller !== null;
  useEffect(() => {
    if (!card) return;
    const timer = setTimeout(() => setCard(null), 12_000);
    return () => clearTimeout(timer);
  }, [card]);
  const rolls = useMemo<Rolls>(
    () => ({
      on: active,
      check: ({ label, bonus, best, why }: Check, damage) => {
        if (!roller || !active) return;
        const more = bonus === 0 ? '' : bonus > 0 ? `+${bonus}` : `-${-bonus}`;
        roller.roll(label, `${best ? '2d6kh1' : '1d6'}${more}`, (result) => {
          const faces = facesOf(result);
          setCard({
            label,
            total: result.total,
            detail: `${best ? '2d6' : '1d6'} (${faces.join(' e ')})${more.replace(/[+-]/, (sign) => (sign === '-' ? ' − ' : ' + '))}`,
            passes: passText(result.total, damage !== undefined),
            damage,
            why,
          });
        });
      },
      roll: (label, expression, then) => {
        roller?.roll(label, expression, (result) =>
          setCard({ label, total: result.total, detail: then(result.total) }),
        );
      },
    }),
    [active, roller],
  );
  return (
    <RollsContext value={rolls}>
      {children}
      {card &&
        createPortal(
          <div className="sac" {...look}>
            <div className="rolou" role="status">
              <b className="tot">{card.total}</b>
              <div className="min-w-0 flex-1">
                <h3>{card.label}</h3>
                <p>{card.detail}</p>
                {card.passes && (
                  <p>
                    <b>{card.passes}</b>
                    {card.damage && (
                      <>
                        . Dano: <Damage text={card.damage} />
                      </>
                    )}
                  </p>
                )}
                {card.why && card.why.length > 0 && <small>{card.why.join(', ')}</small>}
              </div>
              <button type="button" aria-label="Fechar resultado" onClick={() => setCard(null)}>
                ×
              </button>
            </div>
          </div>,
          document.body,
        )}
    </RollsContext>
  );
}
