import { CREATURE_TEXT_LIMIT, type Creature } from '@tabula/domain';
import type { GlyphName } from './parts';

/** O que faz de uma criatura alguém com quem se conversa. */
export interface Person {
  trade: string;
  manner: string;
  wants: string;
  /** O que dá a quem o tem por perto. */
  ally: string;
  secret: string;
}
export const PERSON_FIELDS = [
  ['trade', 'Ofício'],
  ['manner', 'Jeito'],
  ['wants', 'O que quer'],
  ['ally', 'Como aliado'],
  ['secret', 'Segredo'],
] as const satisfies readonly (readonly [keyof Person, string])[];
export const NO_TRADE = 'Sem ofício';

interface Split {
  /** Nada, se é só um monstro. */
  person: Person | null;
  /** A criatura sem o que é dele como pessoa: é o que os campos do jogo leem. */
  rest: Creature;
}
/** Quem edita segura o que foi digitado: a mesma criatura dá sempre a mesma leitura. */
const known = new WeakMap<Creature, Split>();

/** As partes de pessoa moram no fim do texto da criatura, uma por título. */
export function splitPerson(creature: Creature): Split {
  const seen = known.get(creature);
  if (seen) return seen;
  const found: Partial<Person> = {};
  const others: string[] = [];
  for (const part of (creature.text ?? '').split(/\n(?=## )/)) {
    const [, title, body = ''] = /^## ([^\n]+)\n?([\s\S]*)$/.exec(part.trim()) ?? [];
    const field = PERSON_FIELDS.find(([, label]) => label === title)?.[0];
    if (field) found[field] = body.trim();
    else if (part.trim()) others.push(part.trim());
  }
  const { text: _text, ...bare } = creature;
  const split: Split =
    found.trade === undefined
      ? { person: null, rest: creature }
      : {
          person: { trade: '', manner: '', wants: '', ally: '', secret: '', ...found },
          rest: { ...bare, ...(others.length > 0 && { text: others.join('\n\n') }) },
        };
  known.set(creature, split);
  return split;
}
export function joinPerson(rest: Creature, person: Person | null): Creature {
  if (!person) return rest;
  const { text = '', ...bare } = rest;
  const own = PERSON_FIELDS.flatMap(([field, label]) => {
    const body = person[field].trim() || (field === 'trade' ? NO_TRADE : '');
    return body ? [`## ${label}\n${body}`] : [];
  }).join('\n\n');
  const room = Math.max(0, CREATURE_TEXT_LIMIT - own.length - 2);
  const creature = { ...bare, text: [text.slice(0, room), own].filter(Boolean).join('\n\n') };
  known.set(creature, { person, rest });
  return creature;
}
export const isPerson = (creature: Creature) => splitPerson(creature).person !== null;

// ---------- O elenco de um jogo ----------

export interface Trade {
  id: string;
  name: string;
  glyph?: GlyphName;
  /** O papel na luta, pelo id do jogo. */
  role: string;
  /** 0, gente comum; 1, quem sabe brigar; 2, quem manda. */
  strength: 0 | 1 | 2;
  names: readonly string[];
  /** O que faz melhor, com o nome da perícia no jogo. */
  gives: readonly string[];
  stories: readonly string[];
}
export interface Star {
  id: string;
  name: string;
  trade: string;
  manner: string;
  wants: string;
  secret: string;
  story: string;
}
export interface Cast {
  trades: readonly Trade[];
  endings: readonly string[];
  manners: readonly string[];
  wants: readonly string[];
  secrets: readonly string[];
  /** Os que já vêm prontos. */
  stars: readonly Star[];
}
/** Como um jogo faz gente. */
export interface People {
  cast: Cast;
  /** O tipo de criatura que é gente. */
  kind: string;
  /** O nível de cada força. */
  levels: readonly [number, number, number];
  /** Gera os números, sempre os mesmos para o mesmo sorteio. */
  make: (
    wish: { id: string; level: number; kind: string; role: string; name: string },
    random: () => number,
    story: string,
  ) => Creature;
}

const pick = <T>(items: readonly T[], random: () => number): T =>
  items[Math.floor(random() * items.length)] as T;
export const allyText = (skill: string) => `+1 em ${skill} enquanto estiver junto.`;

export interface PersonWish {
  id: string;
  trade: string;
  /** Vazio: o do ofício. */
  level: number | null;
  name: string;
}
/** Alguém inteiro. O que vem vazio é sorteado. */
export function generatePerson(
  { cast, kind, levels, make }: People,
  wish: PersonWish,
  random = Math.random,
): Creature {
  const trade = cast.trades.find(({ id }) => id === wish.trade) ?? pick(cast.trades, random);
  const name = wish.name.trim() || `${pick(trade.names, random)} ${pick(cast.endings, random)}`;
  const level = wish.level ?? levels[trade.strength];
  return joinPerson(
    make({ id: wish.id, level, kind, role: trade.role, name }, random, pick(trade.stories, random)),
    {
      trade: trade.name,
      manner: pick(cast.manners, random),
      wants: pick(cast.wants, random),
      ally: allyText(pick(trade.gives, random)),
      secret: pick(cast.secrets, random),
    },
  );
}

/** Um sorteio que se repete: os prontos têm os mesmos números em todo aparelho. */
function repeatable(seed: string) {
  let state = [...seed].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 2 ** 32;
  };
}
export const readyPeople = (people: People): Creature[] =>
  people.cast.stars.flatMap((star) => {
    const trade = people.cast.trades.find(({ id }) => id === star.trade);
    if (!trade) return [];
    const { kind, levels, make } = people;
    const wish = {
      id: `npc-${star.id}`,
      level: levels[trade.strength],
      kind,
      role: trade.role,
      name: star.name,
    };
    return [
      joinPerson(make(wish, repeatable(star.id), star.story), {
        trade: trade.name,
        manner: star.manner,
        wants: star.wants,
        ally: allyText(trade.gives[0] ?? ''),
        secret: star.secret,
      }),
    ];
  });
export const glyphOfTrade = ({ cast }: People, creature: Creature) => {
  const trade = splitPerson(creature).person?.trade;
  return cast.trades.find(({ name }) => name === trade)?.glyph;
};
