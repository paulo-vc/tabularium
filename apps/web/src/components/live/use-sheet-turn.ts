import { canPlayCard, cardsOnTable, FRESH_TURN, turnOf, type TurnSpent } from '@tabula/domain';
import { useEffect, useRef } from 'react';
import { useServices } from '@/app/services-context';
import { useLiveSession } from './use-live-session';

/** O lugar de uma ficha no combate da mesa. */
export interface SheetTurn {
  phase: 'preparando' | 'combate';
  round: number;
  /** É a vez desta ficha. */
  active: boolean;
  /** O lugar dela no combate. */
  id: string;
  /** A carta da iniciativa que a mesa tem dela, e se foi gasta. */
  card: string | undefined;
  cardSpent: boolean;
  /** As cartas dos outros. */
  taken: readonly string[];
  /** Ainda dá para trocar a carta, ou gastá-la. */
  canPlay: (spending: boolean) => boolean;
  /** De quem é a vez, ou "Mestre" quando ele não mostra. */
  who: string;
  turn: TurnSpent;
  /** Esta ficha é de quem está neste aparelho (e não a de um jogador, aberta pelo Mestre). */
  own: boolean;
  /** Ainda falta a iniciativa, e quem joga pode rolar. */
  canRoll: boolean;
  change: (change: (turn: TurnSpent) => TurnSpent) => void;
  pass: () => void;
}

/** O turno desta ficha no combate da mesa, ou `null` se ela não está num combate. */
export function useSheetTurn(sheetId: string): SheetTurn | null {
  const { session } = useServices();
  const live = useLiveSession();
  if (live.kind === 'nenhuma' || !live.initiative) return null;
  const { phase, round, activeId } = live.initiative;
  const find = () => {
    if (live.kind === 'jogador') {
      const mine = live.initiative?.combatants.find(({ id }) => id === sheetId);
      return (
        mine &&
        live.sheetId === sheetId && {
          id: mine.id,
          initiative: mine.initiative,
          turn: mine.turn ?? FRESH_TURN,
          own: true,
        }
      );
    }
    const tracker = live.initiative;
    if (!tracker) return undefined;
    const same = tracker.combatants.filter(
      ({ id, npcSheetId }) => id === sheetId || npcSheetId === sheetId,
    );
    // Um NPC pode estar mais de uma vez no combate: vale o que age agora.
    const one = same.find(({ id }) => id === activeId) ?? same[0];
    return (
      one && {
        id: one.id,
        initiative: one.initiative,
        turn: turnOf(tracker, one),
        own: one.kind === 'npc',
      }
    );
  };
  const me = find();
  if (!me) return null;
  const tracker = live.initiative;
  const mine = tracker.combatants.find(({ id }) => id === me.id);
  const who = live.initiative.combatants.find(({ id }) => id === activeId)?.name;
  return {
    phase,
    round,
    id: me.id,
    card: mine?.card,
    cardSpent: mine?.cardSpent === true,
    taken: cardsOnTable({ combatants: tracker.combatants.filter(({ id }) => id !== me.id) }),
    // A ficha de um jogador, aberta pelo Mestre, só acompanha.
    canPlay: (spending) =>
      (live.kind === 'jogador' || me.own) && canPlayCard(tracker, me.id, spending),
    active: phase === 'combate' && activeId === me.id,
    who: who ?? 'Mestre',
    turn: me.turn,
    own: me.own,
    canRoll: live.kind === 'jogador' && (phase === 'preparando' || me.initiative === 0),
    change: (change) => session.changeTurn(me.id, change),
    pass: () => session.passTurn(me.id),
  };
}

/**
 * O que a ficha resolve sozinha quando a vez dela começa e termina (condições, escudo). Só no
 * aparelho de quem joga com ela, e uma vez por turno.
 */
export function useTurnEdges(table: SheetTurn | null, onStart: () => void, onEnd: () => void) {
  const started = useRef(0);
  const ended = useRef(false);
  useEffect(() => {
    if (!table?.own || table.phase === 'preparando') {
      started.current = 0;
      return;
    }
    const { active, round, turn } = table;
    if (active) {
      ended.current = false;
      if (turn.started || started.current === round) return;
      started.current = round;
      onStart();
    } else if (turn.started && !turn.ended && !ended.current) {
      ended.current = true;
      onEnd();
    }
  });
}
