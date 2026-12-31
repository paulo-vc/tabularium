import { z } from 'zod';
import { IdSchema } from '../schema/primitives';

/*
 * O duelo ao vivo, para sistemas que o resolvem nas cartas: duas de cada um, cinco na mesa e uma
 * aposta que se cobre, se aumenta ou se larga. Quem guarda as cartas é o Mestre; a mesa só
 * recebe o que pode ver.
 */

export const CARD_VALUES = [
  'A',
  'K',
  'Q',
  'J',
  '10',
  '9',
  '8',
  '7',
  '6',
  '5',
  '4',
  '3',
  '2',
] as const;
export const CARD_SUITS = ['♠', '♥', '♦', '♣'] as const;
export const DECK: readonly string[] = CARD_SUITS.flatMap((suit) =>
  CARD_VALUES.map((value) => value + suit),
);
export const CardSchema = z.string().refine((card) => DECK.includes(card), 'Carta desconhecida');

/** Uma carta que ainda não saiu. */
export function drawCard(taken: readonly string[], random = Math.random): string {
  const left = DECK.filter((card) => !taken.includes(card));
  return left[Math.floor(random() * left.length)] ?? 'A♠';
}

const NameSchema = z.string().max(100);
const BetSchema = z.number().int().min(0).max(999);
const PairSchema = z.tuple([CardSchema, CardSchema]);
const SideSchema = z.union([z.literal(0), z.literal(1)]);
export type DuelSide = z.infer<typeof SideSchema>;
/** Aposta; revelado, com alguém atingido; desistiu, à espera do outro; e como ele decidiu. */
const PhaseSchema = z.enum(['aposta', 'revelado', 'desistiu', 'atirou', 'poupou']);

const table = {
  id: IdSchema,
  table: z.array(CardSchema).length(5),
  bet: BetSchema,
  /** De quem é a vez de falar. */
  turn: SideSchema,
  phase: PhaseSchema,
  folded: SideSchema.nullable(),
};
const DuelistSchema = z.object({
  /** A ficha do jogador; sem ela, quem joga é o Mestre. */
  sheetId: IdSchema.nullable(),
  name: NameSchema,
  /** Quanto pode apostar. */
  life: BetSchema,
  cards: PairSchema,
});
export type Duelist = z.infer<typeof DuelistSchema>;
export const LiveDuelSchema = z.object({
  ...table,
  sides: z.tuple([DuelistSchema, DuelistSchema]),
});
export type LiveDuel = z.infer<typeof LiveDuelSchema>;

const SeenDuelistSchema = z.object({
  sheetId: IdSchema.nullable(),
  name: NameSchema,
  /** Vazias enquanto estão viradas para quem olha. */
  cards: PairSchema.nullable(),
  /** Só a de quem olha. */
  life: BetSchema.nullable(),
});
export const DuelViewSchema = z.object({
  ...table,
  sides: z.tuple([SeenDuelistSchema, SeenDuelistSchema]),
});
/** O duelo como uma pessoa o vê. */
export type DuelView = z.infer<typeof DuelViewSchema>;

export const DuelActionSchema = z.discriminatedUnion('kind', [
  /** Pede um duelo ao Mestre. */
  z.object({ kind: z.literal('chamar') }),
  z.object({ kind: z.literal('apostar'), bet: BetSchema }),
  z.object({ kind: z.literal('cobrir') }),
  z.object({ kind: z.literal('desistir') }),
  /** Troca uma carta da própria mão. */
  z.object({ kind: z.literal('trocar'), index: SideSchema }),
  /** O que faz com quem desistiu. */
  z.object({ kind: z.literal('atirar') }),
  z.object({ kind: z.literal('poupar') }),
]);
export type DuelAction = z.infer<typeof DuelActionSchema>;

/** Dá as cartas. O primeiro fala primeiro. */
export function dealDuel(
  id: string,
  sides: readonly [Omit<Duelist, 'cards'>, Omit<Duelist, 'cards'>],
  random = Math.random,
): LiveDuel {
  const cards: string[] = [];
  while (cards.length < 9) cards.push(drawCard(cards, random));
  const [a = '', b = '', c = '', d = '', ...rest] = cards;
  return {
    id,
    sides: [
      { ...sides[0], cards: [a, b] },
      { ...sides[1], cards: [c, d] },
    ],
    table: rest,
    bet: 0,
    turn: 0,
    phase: 'aposta',
    folded: null,
  };
}

export const otherSide = (side: DuelSide): DuelSide => (side === 0 ? 1 : 0);
export const sideOf = (duel: DuelView, sheetId: string): DuelSide | null =>
  duel.sides[0].sheetId === sheetId ? 0 : duel.sides[1].sheetId === sheetId ? 1 : null;

/** Joga por um dos lados. Fora da vez ou da hora, devolve o mesmo duelo. */
export function playDuel(
  duel: LiveDuel,
  side: DuelSide,
  action: DuelAction,
  random = Math.random,
): LiveDuel {
  if (action.kind === 'atirar' || action.kind === 'poupar') {
    return duel.phase === 'desistiu' && duel.folded === otherSide(side)
      ? { ...duel, phase: action.kind === 'atirar' ? 'atirou' : 'poupou' }
      : duel;
  }
  if (duel.phase !== 'aposta') return duel;
  if (action.kind === 'trocar') {
    const taken = [...duel.table, ...duel.sides[0].cards, ...duel.sides[1].cards];
    const [a, b] = duel.sides[side].cards;
    const card = drawCard(taken, random);
    const mine = {
      ...duel.sides[side],
      cards: (action.index === 0 ? [card, b] : [a, card]) as [string, string],
    };
    return { ...duel, sides: side === 0 ? [mine, duel.sides[1]] : [duel.sides[0], mine] };
  }
  if (duel.turn !== side) return duel;
  switch (action.kind) {
    case 'apostar':
      return action.bet > duel.bet && action.bet <= duel.sides[side].life
        ? { ...duel, bet: action.bet, turn: otherSide(side) }
        : duel;
    case 'cobrir':
      return duel.bet > 0 ? { ...duel, phase: 'revelado' } : duel;
    case 'desistir':
      return { ...duel, phase: 'desistiu', folded: side };
    case 'chamar':
      return duel;
  }
}

/** O que cada um vê: as próprias cartas, e as do outro só depois de reveladas. */
export function duelView(duel: LiveDuel, sheetId: string | null): DuelView {
  const seen = ({ life, cards, ...one }: Duelist) => ({
    ...one,
    cards: duel.phase === 'revelado' || one.sheetId === sheetId ? cards : null,
    life: one.sheetId === sheetId ? life : null,
  });
  return { ...duel, sides: [seen(duel.sides[0]), seen(duel.sides[1])] };
}
