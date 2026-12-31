import { rankOf, suitOf, SUITS } from './book';

/** O duelo: duas cartas de cada um, cinco na mesa, e a melhor mão atira primeiro. */

export const PRESENCES: Readonly<
  Record<string, { name: string; stands: string; won: string; lost: string }>
> = {
  '♠': {
    name: 'Açougueiro',
    stands: 'a Morte',
    won: 'O tiro é letal: o perdedor faz Teste de Morte e só o 6 salva.',
    lost: 'Seu tiro ainda acerta: o vencedor fica com 1 de Vida e tem −1 em Violência no próximo combate.',
  },
  '♥': {
    name: 'Enfermeira',
    stands: 'a Proteção',
    won: '+1 de Defesa no próximo combate, podendo chegar a 8 com cobertura.',
    lost: 'O tiro não mata, qualquer que seja a aposta. Se apostou Atributo, entregue 1 ponto a menos (mínimo 1).',
  },
  '♦': {
    name: 'Fiandeira',
    stands: 'o Passado',
    won: 'Troque os pontos de dois Antecedentes do rival, menos Violência.',
    lost: 'Troque os pontos de dois dos seus Antecedentes.',
  },
  '♣': {
    name: 'Faroleiro',
    stands: 'a Jornada',
    won: 'Risque um passo da sua Trilha como cumprido.',
    lost: 'Some um passo à sua Trilha.',
  },
};
export const HANDS = [
  'Carta alta',
  'Par',
  'Dois pares',
  'Trinca',
  'Sequência',
  'Flush',
  'Full house',
  'Quadra',
  'Straight flush',
  'Royal flush',
] as const;

export interface Hand {
  /** A mão (em `HANDS`) e as cartas que desempatam, da mais forte para a mais fraca. */
  score: number[];
  cards: string[];
}
function scoreOf(cards: readonly string[]): number[] {
  const ranks = cards.map(rankOf).sort((a, b) => b - a);
  const times = new Map<number, number>();
  for (const rank of ranks) times.set(rank, (times.get(rank) ?? 0) + 1);
  const groups = [...times].sort(([a, m], [b, n]) => n - m || b - a);
  const [first = 0, second = 0] = groups.map(([, count]) => count);
  const flush = new Set(cards.map(suitOf)).size === 1;
  const [high = 0] = ranks;
  // O ás também abre a sequência: A 2 3 4 5.
  const low = ranks.join() === '14,5,4,3,2';
  const straight = groups.length === 5 && (high - (ranks[4] ?? 0) === 4 || low);
  const hand =
    flush && straight
      ? high === 14 && !low
        ? 9
        : 8
      : first === 4
        ? 7
        : first === 3 && second === 2
          ? 6
          : flush
            ? 5
            : straight
              ? 4
              : first === 3
                ? 3
                : first === 2
                  ? second === 2
                    ? 2
                    : 1
                  : 0;
  return [hand, ...(low ? [5] : groups.map(([rank]) => rank))];
}
/** Positivo se a primeira ganha, zero se empata. */
export function compare(a: Hand, b: Hand): number {
  for (let at = 0; at < Math.max(a.score.length, b.score.length); at += 1) {
    const difference = (a.score[at] ?? 0) - (b.score[at] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}
/** A melhor mão de cinco entre as sete cartas. */
export function bestHand(cards: readonly string[]): Hand {
  let best: Hand = { score: [], cards: [] };
  for (let i = 0; i < cards.length; i += 1) {
    for (let j = i + 1; j < cards.length; j += 1) {
      const five = cards.filter((_, at) => at !== i && at !== j);
      const hand = { score: scoreOf(five), cards: five };
      if (compare(hand, best) > 0) best = hand;
    }
  }
  return best;
}
/** O naipe que aparece três vezes na mão e chama uma Presença. */
export const presenceOf = ({ cards }: Hand) =>
  SUITS.map(([suit]) => suit).find(
    (suit) => cards.filter((card) => suitOf(card) === suit).length > 2,
  );

export const PLACES = ['mine', 'rival', 'table'] as const;
export type Place = (typeof PLACES)[number];
export interface DuelState extends Record<Place, string[]> {
  /** Entre jogadores, os naipes chamam as Presenças. */
  player: boolean;
  bet: number;
  phase: 'aposta' | 'revelado' | 'desistiu' | 'fim';
  /** Como acabou. */
  end: string;
}
