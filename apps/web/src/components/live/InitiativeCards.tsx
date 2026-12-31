import {
  canPlayCard,
  CARD_SUITS,
  cardInitiative,
  cardName,
  cardRank,
  cardsOnTable,
  DECK,
  drawCard,
  type Combatant,
  type PublicTracker,
  type SheetValues,
  type Tracker,
} from '@tabula/domain';
import { useState } from 'react';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { TurnKit } from './turn-kit';

type Cards = NonNullable<TurnKit['cards']>;
/** Uma carta que ainda dá para trocar por um bônus. */
export const rewardOf = (cards: Cards, card: string | undefined) =>
  card ? cards.rewards[card.slice(0, -1)] : undefined;

/** Tira `count` cartas que ninguém tem, da maior para a menor. */
export function drawCards(taken: readonly string[], count: number): string[] {
  const drawn: string[] = [];
  while (drawn.length < count) drawn.push(drawCard([...taken, ...drawn]));
  return drawn.sort((a, b) => cardRank(b) - cardRank(a));
}
/** Uma criatura que entra no combate já tira a dela. */
export const dealtCard = (taken: readonly string[], count = 1) => {
  const [card = ''] = drawCards(taken, count);
  return cardInitiative(card);
};

/** A carta, pequena, no lugar do número da iniciativa. */
export function CardTag({
  one,
  className,
}: {
  one: { initiative: number; card?: string | undefined; cardSpent?: boolean | undefined };
  className?: string;
}) {
  if (!one.card)
    return (
      <span className={cn('text-center tabular-nums', className)}>
        {one.initiative === 0 ? '?' : one.initiative}
      </span>
    );
  const name = one.cardSpent ? `Age por último, gastou ${cardName(one.card)}` : cardName(one.card);
  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      className={cn(
        'inline-flex h-8 w-9 shrink-0 items-center justify-center rounded-sm border border-[#1c130c] bg-[#f4e9cd] text-sm font-bold tracking-tighter text-[#17100b]',
        /[♥♦]/.test(one.card) && 'text-[#a3231b]',
        one.cardSpent && 'line-through opacity-50',
        className,
      )}
    >
      {one.card}
      {'\uFE0E'}
    </span>
  );
}

/** A carta de cada um, para o Mestre: vê, troca ou marca a do baralho de verdade. */
export function MasterCard({ one, tracker }: { one: Combatant; tracker: Tracker }) {
  const { session } = useServices();
  const taken = cardsOnTable(tracker).filter((card) => card !== one.card);
  return (
    <span className="relative inline-flex">
      <CardTag one={one} />
      <select
        aria-label={`Carta de ${one.name}`}
        title="Trocar a carta"
        value={one.card ?? ''}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
        onChange={(event) => {
          const { value } = event.target;
          session.playCard(one.id, value === 'puxar' ? drawCard(taken) : value);
        }}
      >
        {!one.card && <option value="">Sem carta</option>}
        <option value="puxar">Puxar outra</option>
        {CARD_SUITS.map((suit) => (
          <optgroup key={suit} label={suit}>
            {DECK.filter((card) => card.endsWith(suit)).map((card) => (
              <option key={card} value={card} disabled={taken.includes(card)}>
                {cardName(card)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </span>
  );
}

/** Gastar a carta de alguém pelo bônus, e o que já foi gasto. */
export function SpendCard({
  one,
  tracker,
  cards,
  buttonClass,
}: {
  one: Combatant;
  tracker: Tracker;
  cards: Cards;
  /** A classe do botão, onde a tela tem os próprios. */
  buttonClass?: string;
}) {
  const { session } = useServices();
  const reward = !one.cardSpent && rewardOf(cards, one.card);
  return (
    <>
      {reward && one.card && canPlayCard(tracker, one.id, true) && (
        <button
          type="button"
          className={
            buttonClass ?? 'hover:bg-accent rounded-md border px-1.5 py-0.5 text-left text-xs'
          }
          aria-label={`Gastar a carta de ${one.name}: ${reward}, e age por último`}
          title="Gasta a carta pelo bônus e age por último"
          onClick={() => one.card && session.playCard(one.id, one.card, true)}
        >
          Gastar: {reward}
        </button>
      )}
      {one.cardSpent && (
        <span className="text-xs opacity-80">Último. {rewardOf(cards, one.card)}</span>
      )}
    </>
  );
}

/** A iniciativa do jogador fora da ficha: puxa, escolhe e, se quiser, gasta a carta. */
export function PlayerCards({
  tracker,
  id,
  cards,
  values,
}: {
  tracker: PublicTracker;
  /** O lugar dele no combate. */
  id: string;
  cards: Cards;
  /** A ficha dele: umas habilidades dão mais cartas. */
  values: SheetValues | undefined;
}) {
  const { session } = useServices();
  const [hand, setHand] = useState<readonly string[]>([]);
  const me = tracker.combatants.find((one) => one.id === id);
  if (!me) return null;
  const free = canPlayCard(tracker, id);
  const reward = !me.cardSpent && rewardOf(cards, me.card);
  const spend = reward && canPlayCard(tracker, id, true);
  const pull = async () => {
    const taken = cardsOnTable(tracker).filter((card) => card !== me.card);
    const drawn = drawCards(taken, values ? await cards.count(values) : 1);
    setHand(drawn.length > 1 ? drawn : []);
    if (drawn.length === 1 && drawn[0]) session.playCard(id, drawn[0]);
  };
  if (!free && !spend) return null;
  return (
    <div className="space-y-2">
      {free && hand.length > 0 && !hand.some((card) => card === me.card) && (
        <div role="group" aria-label="Escolha a sua carta" className="flex flex-wrap gap-2">
          {hand.map((card) => (
            <Button key={card} variant="outline" onClick={() => session.playCard(id, card)}>
              Ficar com {cardName(card)}
            </Button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {free && !me.card && hand.length === 0 && (
          <Button onClick={() => void pull()}>Puxar carta de iniciativa</Button>
        )}
        {spend && me.card && (
          <Button
            variant="outline"
            className="h-auto min-h-9 whitespace-normal"
            onClick={() => me.card && session.playCard(id, me.card, true)}
          >
            Gastar {cardName(me.card)}: {reward}, e agir por último
          </Button>
        )}
      </div>
    </div>
  );
}
