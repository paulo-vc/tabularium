import {
  spendActions,
  type CreatureAttack,
  type SheetValues,
  type TurnSpent,
} from '@tabula/domain';
import { DND_TEMPLATE_ID } from '@/components/sheet/dnd/template-id';
import { PATHFINDER_TEMPLATE_ID } from '@/components/sheet/pathfinder/rules';
import { DISCARDS, SACRAMENTO_TEMPLATE_ID } from '@/components/sheet/sacramento/template-id';
import { VACUO_TEMPLATE_ID } from '@/components/sheet/vacuo/rules';

/** O que cabe num turno, nos sistemas que contam ações. */
export interface TurnKit {
  /** O nome de cada ação, na ordem. */
  actions: readonly string[];
  /** Só as primeiras servem para atacar, quando nem todas servem. */
  strikes?: number;
  /** A iniciativa, quando é a mesma para todos e não sai da ficha. */
  initiative?: string;
  /** A iniciativa sai de um baralho, e não de dados. */
  cards?: {
    /** Quantas a ficha puxa, para ficar com uma. */
    count: (values: SheetValues) => Promise<number>;
    /** O que se ganha ao gastar cada carta e agir por último. */
    rewards: Readonly<Record<string, string>>;
  };
  /** O sistema dá uma reação por rodada. */
  reaction: boolean;
  /** Quantas ações as condições tiram ("Lento 1"). */
  lost?: (effects: readonly string[]) => number;
  /** O que o próximo ataque perde pelos que já foram feitos no turno. */
  penalty?: (attack: CreatureAttack, made: number) => number;
}

const KITS: Readonly<Record<string, TurnKit>> = {
  [PATHFINDER_TEMPLATE_ID]: {
    actions: ['Ação 1', 'Ação 2', 'Ação 3'],
    reaction: true,
    lost: (effects) =>
      effects.reduce((sum, effect) => {
        const match = /^(?:lent[oa]|atordoad[oa])\s*(\d*)/i.exec(effect.trim());
        return match ? sum + Number(match[1] || 1) : sum;
      }, 0),
    penalty: ({ notes = '' }, made) =>
      made === 0 ? 0 : -Math.min(2, made) * (/(^|[^\p{L}])ágil/iu.test(notes) ? 4 : 5),
  },
  [DND_TEMPLATE_ID]: { actions: ['Ação', 'Ação bônus'], strikes: 1, reaction: true },
  [VACUO_TEMPLATE_ID]: {
    actions: ['Ação lenta', 'Ação rápida'],
    strikes: 1,
    // Uma carta de 1 a 10.
    initiative: '1d10',
    reaction: false,
  },
  [SACRAMENTO_TEMPLATE_ID]: {
    actions: ['Ação', 'Movimento'],
    strikes: 1,
    cards: {
      count: async (values) =>
        (await import('@/components/sheet/sacramento/card-count')).cardCount(values),
      rewards: DISCARDS,
    },
    reaction: false,
  },
};
export const turnKitOf = (templateId: string | undefined): TurnKit | undefined =>
  templateId === undefined ? undefined : KITS[templateId];

/** Um ataque de uma criatura: a rolagem com a penalidade e o que ele gasta do turno. */
export function strikeWith(
  kit: TurnKit,
  attack: CreatureAttack,
  roll: string,
  turn: TurnSpent,
  /** Está na vez. Fora dela, o ataque é a reação e sai sem penalidade. */
  active: boolean,
): { roll: string; spend: (now: TurnSpent) => TurnSpent } {
  if (!active || attack.type === 'reacao') {
    return { roll, spend: (now) => (kit.reaction ? { ...now, reaction: true } : now) };
  }
  const penalty = kit.penalty?.(attack, turn.attacks) ?? 0;
  return {
    roll: penalty === 0 ? roll : `${roll}${penalty}`,
    spend: (now) => ({
      ...spendActions(now, 1, kit.strikes ?? kit.actions.length),
      attacks: now.attacks + 1,
    }),
  };
}
