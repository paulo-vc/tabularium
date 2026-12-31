import { DECK } from '@tabula/domain';
import abilities from './habilidades.json';
import items from './itens.json';
import trails from './trilhas.json';

/*
 * O que a folha conhece: habilidades, a loja e as trilhas, com o que a pessoa criou junto.
 * Nos textos, {v} é um Círculo de Vida e {d} um de Dor.
 */

export const ATTRIBUTES = ['Físico', 'Velocidade', 'Intelecto', 'Coragem'] as const;
export const BACKGROUNDS = [
  ['Atenção', 'Perceber emboscadas, detalhes fora do lugar e coisas escondidas.'],
  ['Medicina', 'Tratar gente e bicho, reconhecer doença e veneno, improvisar uma cirurgia.'],
  ['Montaria', 'Cavalgar, adestrar e cuidar de cavalos e de gado.'],
  ['Negócios', 'Negociar, convencer, mentir, seduzir e vender o seu peixe.'],
  ['Roubo', 'Furtar, se esconder, enganar e trapacear no carteado.'],
  ['Suor', 'Esforço do corpo: correr, nadar, escalar, empurrar e trabalho manual.'],
  ['Tradição', 'O que se sabe de povos, lugares, plantas, bichos e histórias.'],
  ['Violência', 'Atirar, brigar, planejar um combate e avaliar ferimentos.'],
] as const;
export const VIOLENCE = 7;
export const RIDING = 2;

export const PAINS = [
  ['Atordoamento', '−1 Ação de Combate no próximo turno.'],
  ['Queda', 'Gaste 1 Movimento para levantar.'],
  ['Distração', 'Não pode atacar o mesmo alvo no próximo ataque.'],
  ['Sangramento', 'Perde +1 Círculo de Vida por turno até o fim do combate.'],
  ['Intimidação', 'Se afaste do atacante no próximo turno.'],
  ['Desorientação', 'Testes de Violência −1 no próximo turno.'],
] as const;
export const LOYALTY = [
  'Montaria estranha: sem bônus.',
  'Atende quando chamada pelo nome.',
  '+1 ponto em Potência ou Resistência.',
  'Quando chamada, vem até você se estiver a até 500 m.',
  'Salta obstáculos perigosos sem penalidade.',
  '+1 ponto em Potência ou Resistência.',
] as const;
export const LEVELS = [
  [0, 'Começo: 4 pontos de Atributo, 4 de Antecedente e 2 Habilidades'],
  [10, 'Vida pelo Físico, +1 Antecedente, +1 Habilidade'],
  [20, '+1 Atributo, +1 Habilidade'],
  [30, 'Vida pelo Físico, +1 Atributo, +1 Habilidade'],
  [45, 'Vida pelo Físico, +1 Atributo'],
  [65, '+3 de Vida, +1 Atributo, +1 Habilidade'],
] as const;
export const CRIMES = [
  ['Vandalismo', 10],
  ['Insultar agente da lei', 10],
  ['Agressão a cavalo', 20],
  ['Agressão', 50],
  ['Destruição de propriedade', 50],
  ['Agressão contra agente da lei', 100],
  ['Arrombamento de cofre', 100],
  ['Assalto', 100],
  ['Furto', 100],
  ['Roubo de propriedade', 150],
  ['Assassinato de cavalo', 200],
  ['Incêndio', 200],
  ['Roubo de diligência', 200],
  ['Sequestro', 200],
  ['Roubo de cavalo', 250],
  ['Sequestro de agente da lei', 300],
  ['Assassinato', 400],
  ['Roubo de trem', 400],
  ['Assassinato de agente da lei', 500],
] as const;

/** O que uma habilidade soma na ficha. */
export const BONUSES = [
  ['vida', 'Vida'],
  ['acao', 'Ação de Combate'],
  ['movimento', 'Movimento'],
  ['defesa', 'Defesa'],
  ['violencia', 'Violência'],
] as const;
export type BonusId = (typeof BONUSES)[number][0];

export const KINDS = ['Combate', 'Profissão'] as const;
export interface Ability {
  id: string;
  name: string;
  kind: string;
  /** Em uma palavra, do que trata. */
  mark: string;
  text: string;
  levels?: (readonly [number, string])[];
  /** O antecedente que rola 2d6 e fica com o melhor. */
  twoDice?: number;
  bonus?: Partial<Record<BonusId, number>>;
  /** A habilidade do livro de que partiu: o que a folha faz sozinha com aquela vale nesta. */
  base?: string;
}

export const COUNTS = {
  bala: { name: 'Balas', use: 'Atirar', refill: 'Recarregar' },
  flecha: { name: 'Flechas', use: 'Atirar', refill: 'Recolher' },
  pedra: { name: 'Pedras', use: 'Atirar', refill: 'Recolher' },
  lamina: { name: 'Arremessos', use: 'Arremessar', refill: 'Recolher' },
} as const;
export type Count = keyof typeof COUNTS;
export const RESERVES = {
  rr: { name: 'Revólver e pistola', of: 'revólver' },
  rf: { name: 'Fuzil e carabina', of: 'fuzil' },
  re: { name: 'Espingarda', of: 'espingarda' },
} as const;
export type Reserve = keyof typeof RESERVES;

export interface Item {
  id: string;
  name: string;
  section: string;
  /** O menor e o maior preço, em réis. Sem ele, não se vende. */
  price?: readonly [number, number];
  /** Linhas da mochila. */
  slots: number;
  damage?: string;
  note?: string;
  weapon?: boolean;
  count?: Count;
  /** Quantas balas ou flechas leva. */
  load?: number;
  range?: string;
  /** O alcance é sugestão da folha. */
  suggested?: boolean;
  text?: string;
  reserve?: Reserve;
  /** Reduz do golpe, quebra em, −Ações, −Movimentos. */
  armor?: readonly [number, number, number, number];
}

export interface Step {
  text: string;
  times: number;
}
export interface Trail {
  id: string;
  name: string;
  motto: string;
  steps: Step[];
}

/** O que a pessoa inventou, guardado na ficha dela. */
export interface Homebrew {
  abilities: Ability[];
  items: Item[];
  trails: Trail[];
}
export const NO_HOMEBREW: Homebrew = { abilities: [], items: [], trails: [] };

const TOUGH = 'parrudo';
/** Dá para pegar mais de uma vez. */
export const repeats = (id: string) => id === TOUGH;

const BOOK: Homebrew = {
  abilities: (abilities as unknown as Ability[]).map((one) =>
    one.id === TOUGH ? { ...one, bonus: { vida: 2 } } : one,
  ),
  items: items as unknown as Item[],
  trails: trails as Trail[],
};
export const OWN_SECTION = 'Da casa';
export const SECTIONS = [...new Set(BOOK.items.map(({ section }) => section))];

export interface Library extends Homebrew {
  ability: (id: string) => Ability | undefined;
  item: (id: string) => Item | undefined;
  /** O item da loja com este nome, para quem escreve direto na mochila. */
  named: (name: string) => Item | undefined;
  isOwn: (id: string) => boolean;
}
export function libraryOf(homebrew: Homebrew): Library {
  const abilities = [...BOOK.abilities, ...homebrew.abilities];
  const items = [...BOOK.items, ...homebrew.items];
  const byAbility = new Map(abilities.map((one) => [one.id, one]));
  const byItem = new Map(items.map((one) => [one.id, one]));
  const byName = new Map(items.map((one) => [one.name.toLowerCase(), one]));
  const own = new Set(
    [...homebrew.abilities, ...homebrew.items, ...homebrew.trails].map(({ id }) => id),
  );
  return {
    abilities,
    items,
    trails: [...BOOK.trails, ...homebrew.trails],
    ability: (id) => byAbility.get(id),
    item: (id) => byItem.get(id),
    named: (name) => byName.get(name.trim().toLowerCase()),
    isOwn: (id) => own.has(id),
  };
}

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
/** Busca sem acento nem maiúscula. */
export const matches = (query: string, ...texts: (string | undefined)[]) =>
  plain(texts.filter(Boolean).join(' ')).includes(plain(query.trim()));

export const money = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
export const signed = (value: number) => (value < 0 ? `−${Math.abs(value)}` : `+${value}`);
/** "15 a 25", "5" ou nada. */
export const priceText = ({ price }: Item) =>
  !price ? '' : price[0] === price[1] ? money(price[0]) : `${money(price[0])} a ${money(price[1])}`;
export const slotsText = ({ slots }: Item) =>
  slots ? `${money(slots)} ${slots > 1 ? 'linhas' : 'linha'}` : '';

// ---------- Cartas ----------

export const VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;
export const SUITS = [
  ['♠', 'Espadas'],
  ['♥', 'Copas'],
  ['♦', 'Ouros'],
  ['♣', 'Paus'],
] as const;
export { DISCARDS } from './template-id';
export { cardName, cardRank as rankOf } from '@tabula/domain';
export const isCard = (text: string) => DECK.includes(text);
export const valueOf = (card: string) => card.slice(0, -1);
export const suitOf = (card: string) => card.slice(-1);
