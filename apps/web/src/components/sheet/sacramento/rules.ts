import {
  RESERVES,
  BONUSES,
  signed,
  BACKGROUNDS,
  LEVELS,
  VIOLENCE,
  type Ability,
  type BonusId,
  type Item,
  type Library,
  type Reserve,
  type Step,
} from './book';

/** O personagem e as contas que a folha faz por ele. */

export interface Owned {
  id: string;
  /** No livro ou nas criações. */
  ref: string;
}
export interface CarriedItem {
  id: string;
  ref?: string;
  name: string;
  slots: number;
}
export interface CarriedWeapon extends Owned {
  /** Cada bala ou flecha: cheia ou gasta. */
  load: boolean[];
}
export interface Mount {
  name: string;
  photo: string;
  power: number;
  endurance: number;
  loyalty: number;
  lost: number;
  pain: number;
  extraLife: number;
}
export interface OwnTrail {
  /** De qual trilha partiu, ou vazio se é própria. */
  ref: string;
  name: string;
  motto: string;
  /** `own`: a pessoa somou à trilha do livro, e escreve o que é. */
  steps: (Step & { done: number; own?: boolean })[];
}
export type Cover = '' | 'parcial' | 'completa';

export interface Character {
  concept: string;
  bounty: number;
  money: number;
  attributes: number[];
  backgrounds: number[];
  extraAttributes: number;
  extraBackgrounds: number;
  xp: number;
  /** O nível escolhido à mão, ou 0 para seguir o XP. */
  ownLevel: number;
  /** Círculos de Vida riscados. */
  lost: number;
  pain: number;
  /** O resultado de 1 a 6 na tabela de Dor, ou 0. */
  penalty: number;
  extraLife: number;
  bonus: { acao: number; movimento: number; defesa: number };
  abilities: Owned[];
  allies: Ally[];
  fury: boolean;
  /** Fugiu de um duelo. */
  stained: boolean;
  cover: Cover;
  surprised: boolean;
  hand: string[];
  /** A carta da mão que vale, ou −1. */
  chosen: number;
  /** A figura jogada fora para agir por último: A, K, Q ou J. */
  discard: string;
  sina: number;
  trail: OwnTrail | null;
  trailNotes: string;
  story: string;
  items: CarriedItem[];
  weapons: CarriedWeapon[];
  reserve: Record<Reserve, number>;
  /** O id da proteção vestida. */
  armor: string;
  armorDamage: Record<string, number>;
  mount: Mount;
}

export const ITEM_ROWS = 10;
export const WEAPONS_MAX = 4;
export const PAIN_MAX = 6;
const COVER = { '': 0, parcial: 1, completa: 2 } as const;
export const sum = (values: readonly number[]) => values.reduce((all, one) => all + one, 0);

export const levelOfXp = (xp: number) => LEVELS.filter(([from]) => xp >= from).length;
const gained = (level: number, at: readonly number[]) => at.filter((one) => level >= one).length;

export const isDone = ({ done, times }: { done: number; times: number }) => done >= times;
export const isRedeemed = ({ trail }: Character) =>
  trail !== null && trail.steps.length > 0 && trail.steps.every(isDone);
/** O último passo espera os outros. Na Ambição, a perda não pode vir primeiro. */
export function isLocked({ ref, steps }: OwnTrail, index: number) {
  const step = steps[index];
  if (!ref || !step || step.done > 0) return false;
  const others = steps.filter((_, at) => at !== index);
  return index === steps.length - 1
    ? !others.every(isDone)
    : ref === 'ambicao' && index === 3 && !steps.some(isDone);
}

export interface Points {
  spent: number;
  total: number;
}
export interface Sheet {
  level: number;
  life: number;
  lifeMax: number;
  /** De onde vem a Vida: "6 iniciais + 1 de Físico". */
  lifeFrom: string;
  actions: number;
  moves: number;
  defense: number;
  /** O que muda a Violência agora, fora os pontos. */
  violence: number;
  violenceFrom: string[];
  abilities: Ability[];
  points: { attributes: Points; backgrounds: Points; abilities: Points };
  redeemed: boolean;
  /** Quantas cartas puxa na iniciativa. */
  cards: number;
  carried: number;
  /** Armas no corpo, fora a faca. */
  worn: number;
  knife: boolean;
  /** Armas que foram para a mochila. */
  packed: number;
  mountLife: number;
  mountPoints: Points;
}

const penalized = (value: number, penalty: number) =>
  penalty ? Math.max(Math.min(1, value), value - penalty) : value;

/** Tem a habilidade do livro, ou uma versão dela mudada à mão. */
export const knows = (abilities: readonly Ability[], id: string) =>
  abilities.some((one) => one.id === id || one.base === id);
const isKnife = (item: Item | undefined) => /^faca/i.test(item?.name ?? '');

export function sheetOf(character: Character, library: Library): Sheet {
  const [body = 0, speed = 0, mind = 0, courage = 0] = character.attributes;
  const level = character.ownLevel || levelOfXp(character.xp);
  const redeemed = isRedeemed(character);
  const abilities = character.abilities.flatMap(({ ref }) => library.ability(ref) ?? []);
  const given = (id: BonusId) =>
    sum(abilities.map(({ bonus }) => bonus?.[id] ?? 0)) +
    sum(character.allies.map(({ gives, near, amount }) => (near && gives === id ? amount : 0)));
  const discarded = (value: string) => (character.discard === value ? 1 : 0);

  const byLevel = gained(level, [2, 4, 5]) * Math.max(1, body) + (level > 5 ? 3 : 0);
  const lifeParts: (readonly [number, string])[] = [
    [body, 'de Físico'],
    [byLevel, 'de nível'],
    [given('vida'), 'de habilidades'],
    [redeemed ? 2 : 0, 'da Redenção'],
    [discarded('J'), 'do Valete'],
    [character.extraLife, 'à mão'],
  ];
  const lifeMax = Math.max(1, 6 + sum(lifeParts.map(([value]) => value)));
  const [, , lessActions = 0, lessMoves = 0] = library.item(character.armor)?.armor ?? [];

  const defense =
    5 +
    character.bonus.defesa +
    given('defesa') +
    COVER[character.cover] -
    (character.fury ? 1 : 0);
  const violenceParts: (readonly [number, string])[] = [
    [discarded('A'), 'Ás'],
    [given('violencia'), 'habilidades'],
    [character.cover === 'completa' ? -1 : 0, 'cobertura completa'],
    [character.stained ? -1 : 0, 'honra manchada'],
    [character.penalty === 6 ? -1 : 0, 'desorientação'],
  ];

  const weapons = character.weapons.map(({ ref }) => library.item(ref));
  const knifeAt = weapons.findIndex(isKnife);
  const counted = weapons.filter((_, index) => index !== knifeAt);
  const packed = counted.slice(WEAPONS_MAX);
  return {
    level,
    lifeMax,
    life: Math.max(0, lifeMax - character.lost),
    lifeFrom: `6 iniciais${lifeParts
      .filter(([value], index) => value !== 0 || index === 0)
      .map(([value, from]) => ` ${value < 0 ? '−' : '+'} ${Math.abs(value)} ${from}`)
      .join('')}`,
    actions: penalized(
      Math.max(0, 1 + courage + character.bonus.acao + given('acao') + discarded('K')),
      lessActions,
    ),
    moves: penalized(
      Math.max(0, 1 + speed + character.bonus.movimento + given('movimento') + discarded('Q')),
      lessMoves,
    ),
    defense: Math.max(
      0,
      character.surprised && !knows(abilities, 'botija') ? Math.min(3, defense) : defense,
    ),
    violence: sum(violenceParts.map(([value]) => value)),
    violenceFrom: violenceParts
      .filter(([value]) => value !== 0)
      .map(([value, from]) => `${value < 0 ? '−' : '+'}${Math.abs(value)} ${from}`),
    abilities,
    points: {
      attributes: {
        spent: sum(character.attributes),
        total: 4 + character.extraAttributes + Math.max(0, level - 2),
      },
      backgrounds: {
        spent: sum(character.backgrounds),
        total: 4 + mind + character.extraBackgrounds + (level > 1 ? 1 : 0),
      },
      abilities: {
        spent: character.abilities.length,
        total: 2 + gained(level, [2, 3, 4, 6]) + (redeemed ? 1 : 0),
      },
    },
    redeemed,
    cards: 1 + (knows(abilities, 'sabao') ? 1 : 0) + (redeemed ? 1 : 0),
    carried:
      sum(character.items.map(({ slots }) => slots)) + sum(packed.map((one) => one?.slots ?? 0)),
    worn: Math.min(WEAPONS_MAX, counted.length),
    knife: knifeAt >= 0,
    packed: packed.length,
    mountLife: Math.max(1, 6 + character.mount.endurance + character.mount.extraLife),
    mountPoints: {
      spent: character.mount.power + character.mount.endurance,
      total: 3 + (character.mount.loyalty > 1 ? 1 : 0) + (character.mount.loyalty > 4 ? 1 : 0),
    },
  };
}

export const pointsText = ({ spent, total }: Points) =>
  spent > total
    ? `${spent - total} a mais que os ${total} pontos`
    : spent < total
      ? `${total - spent} de ${total} pontos para gastar`
      : `${total} pontos gastos`;

/** Quem anda junto e soma algo enquanto está perto. */
export interface Ally {
  id: string;
  name: string;
  text: string;
  /** O antecedente ("a3") ou o número da folha (`BonusId`) em que soma, ou vazio. */
  gives: string;
  amount: number;
  near: boolean;
  /** Uma ajuda do bando que acaba sozinha. */
  until?: 'combate' | 'fase' | undefined;
}
export const ALLY_GIVES: readonly (readonly [string, string])[] = [
  ['', 'Nada na conta'],
  ...BACKGROUNDS.map(([name], at) => [at === VIOLENCE ? 'violencia' : `a${at}`, name] as const),
  ...BONUSES.filter(([id]) => id !== 'violencia'),
  ...Object.entries(RESERVES).map(([id, { of }]) => [`arma-${id}`, `Tiros de ${of}`] as const),
];

export interface Check {
  label: string;
  bonus: number;
  /** Rola 2d6 e fica com o melhor. */
  best: boolean;
  /** O que entrou na conta além dos pontos. */
  why: string[];
}
const REVOLVERS = ['revolver', 'magnum-de-cano-alongado'];
const RIFLES = ['fuzil', 'arco-e-flecha'];
/** O teste de um antecedente, com a arma se for um ataque. */
export function checkOf(
  character: Character,
  sheet: Sheet,
  library: Library,
  background: number,
  weapon?: Item,
): Check {
  const [name = ''] = BACKGROUNDS[background] ?? [];
  const why: string[] = [];
  let bonus = character.backgrounds[background] ?? 0;
  const own = weapon !== undefined && library.isOwn(weapon.id);
  const shoots: Reserve | undefined =
    weapon &&
    (own
      ? weapon.reserve
      : REVOLVERS.includes(weapon.id)
        ? 'rr'
        : RIFLES.includes(weapon.id)
          ? 'rf'
          : weapon.reserve);
  for (const { name: ally, gives, near, amount } of character.allies) {
    const here = gives === `a${background}` || (shoots && gives === `arma-${shoots}`);
    if (!near || !here || amount === 0) continue;
    bonus += amount;
    why.push(`${signed(amount)} ${ally}`);
  }
  if (background === VIOLENCE) {
    bonus += sheet.violence;
    why.push(...sheet.violenceFrom);
    const aimed = shoots === 'rr' ? 'dedo' : shoots === 'rf' ? 'gaviao' : '';
    if (aimed && knows(sheet.abilities, aimed)) {
      bonus += 1;
      why.push(`+1 ${library.ability(aimed)?.name ?? ''}`);
    }
  }
  return {
    label: weapon?.name ?? name,
    bonus,
    best: sheet.abilities.some(({ twoDice }) => twoDice === background),
    why,
  };
}
export const diceText = ({ bonus, best }: Check) =>
  `${best ? 'melhor de 2d6' : '1d6'}${bonus ? ` ${bonus < 0 ? '−' : '+'} ${Math.abs(bonus)}` : ''}`;

// ---------- Mudanças ----------

/** Põe uma arma ou um item da loja na ficha e diz para onde foi. */
export function stow(character: Character, item: Item, count: number, newId: () => string): string {
  const times = count > 1 ? `${count}× ` : '';
  const box = /^Munição de.*?(\d+)\)?$/.exec(item.name.replace(')', ''));
  const reserve: Reserve = /fuzil/.test(item.name)
    ? 'rf'
    : /espingarda/.test(item.name)
      ? 're'
      : 'rr';
  for (let left = count; left > 0; left -= 1) {
    if (item.weapon) {
      character.weapons.push({
        id: newId(),
        ref: item.id,
        load: Array.from({ length: item.load ?? 0 }, () => true),
      });
    } else {
      const row = { id: newId(), ref: item.id, name: item.name, slots: item.slots };
      const free = character.items.findIndex(({ name }) => !name);
      if (free < 0) character.items.push(row);
      else character.items[free] = row;
    }
  }
  if (box) {
    const bullets = count * Number(box[1]);
    character.reserve[reserve] += bullets;
    return `${bullets} balas foram para a reserva`;
  }
  return `${times}${item.name} ${item.weapon ? 'nas armas' : 'na mochila'}`;
}

/** Volta as cartas e o que só dura um combate. */
export function endCombat(character: Character) {
  character.hand = [];
  character.chosen = -1;
  character.discard = '';
  character.fury = false;
  character.cover = '';
  character.surprised = false;
  character.allies = character.allies.filter(({ until }) => until !== 'combate');
}
/** A carta que vale: a única, ou a escolhida. */
export const cardOf = ({ hand, chosen }: Character) => (hand.length === 1 ? hand[0] : hand[chosen]);

export interface Archetype {
  id: string;
  name: string;
  text: string;
  attributes: readonly number[];
  backgrounds: readonly number[];
  abilities: readonly string[];
}
/** Pontos de partida para quem não quer distribuir na mão. */
export const ARCHETYPES: readonly Archetype[] = [
  {
    id: 'pistoleiro',
    name: 'Pistoleiro',
    text: 'Saca primeiro e atira duas vezes.',
    attributes: [1, 1, 0, 2],
    backgrounds: [1, 0, 0, 0, 1, 0, 0, 2],
    abilities: ['dedo', 'gatilho'],
  },
  {
    id: 'curandeira',
    name: 'Curandeira',
    text: 'Costura gente, conhece erva e reza.',
    attributes: [1, 1, 2, 0],
    backgrounds: [1, 2, 0, 1, 0, 0, 2, 0],
    abilities: ['nadinha', 'cuspe'],
  },
  {
    id: 'vaqueiro',
    name: 'Vaqueiro',
    text: 'Vive em cima do cavalo, com o laço na mão.',
    attributes: [2, 1, 0, 1],
    backgrounds: [0, 0, 2, 0, 0, 1, 0, 1],
    abilities: ['galope', 'chamego'],
  },
  {
    id: 'trambiqueira',
    name: 'Trambiqueira',
    text: 'Ganha no carteado, na lábia e no bolso alheio.',
    attributes: [0, 1, 2, 1],
    backgrounds: [1, 0, 0, 2, 2, 0, 0, 1],
    abilities: ['manga', 'sorrisao'],
  },
  {
    id: 'cacador',
    name: 'Caçador',
    text: 'Acha o rastro e acerta de longe.',
    attributes: [1, 1, 1, 1],
    backgrounds: [2, 0, 0, 0, 0, 1, 0, 2],
    abilities: ['gaviao', 'natural'],
  },
  {
    id: 'brigao',
    name: 'Brigão',
    text: 'Aguenta pancada e devolve com juros.',
    attributes: [3, 0, 0, 1],
    backgrounds: [0, 0, 0, 0, 0, 2, 0, 2],
    abilities: ['marreta', 'parrudo'],
  },
];
/** Uma ficha em que ninguém mexeu ainda. */
export const isBlank = (character: Character) =>
  sum(character.attributes) + sum(character.backgrounds) + character.abilities.length === 0;
