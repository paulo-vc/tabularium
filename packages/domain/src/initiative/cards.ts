import { CARD_SUITS, CARD_VALUES } from '../duel/duel';

/** Quem gasta a carta age depois de todos: abaixo do 2, a menor. */
export const LAST_CARD = 1;

/** Do 2 ao 14, o ás, que é o maior. */
export function cardRank(card: string): number {
  return 14 - CARD_VALUES.findIndex((value) => value === card.slice(0, -1));
}
/** Primeiro o valor; no mesmo valor, o naipe: espadas, copas, ouros e paus. */
export function compareCards(a: string | undefined, b: string | undefined): number {
  if (!a || !b) return 0;
  const suit = (card: string) => CARD_SUITS.findIndex((one) => one === card.slice(-1));
  return cardRank(a) - cardRank(b) || suit(b) - suit(a);
}

const FACES: Readonly<Record<string, string>> = { A: 'Ás', J: 'Valete', Q: 'Dama', K: 'Rei' };
const SUIT_NAMES = ['Espadas', 'Copas', 'Ouros', 'Paus'] as const;
/** "Rei de Copas". */
export const cardName = (card: string) => {
  const value = card.slice(0, -1);
  const suit = SUIT_NAMES[CARD_SUITS.findIndex((one) => one === card.slice(-1))];
  return `${FACES[value] ?? value} de ${suit ?? ''}`;
};
