import type { FieldValue, SheetValues } from '@tabula/domain';
import { ALLIES_MAX, type Ally } from '../ally';
import {
  ABILITIES,
  NO_HOMEBREW,
  type Ability,
  type Effect,
  type Homebrew,
  type Scores,
} from './book';
import { numberOf, textOf } from './template-id';

export type Changes = Record<string, FieldValue>;

/** A melhoria de um nível: dois pontos em atributos, ou um talento. */
export type Boost =
  | { kind: 'atributos'; abilities: Ability[] }
  | { kind: 'talento'; feat: string; ability?: Ability | undefined };

/** As escolhas que montam o personagem. */
export interface Build {
  race: string;
  subrace: string;
  raceBoosts: Ability[];
  /** Dragão, ferramenta, perícias e truque que a raça deixa escolher. */
  raceChoices: Record<string, string>;
  background: string;
  backgroundSkills: string[];
  base: Scores;
  /** A classe de cada nível, na ordem. */
  levels: string[];
  /** A vida rolada em cada nível. 0: a média. */
  rolls: number[];
  subclasses: Record<string, string>;
  choices: Record<string, string[]>;
  /** Pela classe e o nível: `guerreiro:4`. */
  boosts: Record<string, Boost>;
  /** As perícias escolhidas em cada classe. */
  skills: Record<string, string[]>;
  /** Proficiências mudadas à mão: 0, 1 ou 2. */
  skillRanks: Record<string, number>;
  /** Ajustes à mão, por atributo ou número (`ca`, `iniciativa`…). */
  adjust: Record<string, number>;
  allies: Ally[];
}
export interface Item {
  id: string;
  /** O item do livro (`longsword`, `m-ring-of-protection`). */
  ref?: string;
  name: string;
  count: number;
  /** De cada um, em kg. */
  weight: number;
  group?: string;
  equipped?: boolean;
  /** Bônus mágico de arma ou armadura. */
  magic?: number;
  attunes?: boolean;
  attuned?: boolean;
  twoHanded?: boolean;
  offHand?: boolean;
  proficient?: boolean;
  effect?: Effect;
  text?: string;
  note?: string;
}
export interface KnownSpell {
  id: string;
  class: string;
  prepared?: boolean;
}
export interface OwnResource {
  id: string;
  name: string;
  max: number;
  rest: 'curto' | 'longo';
}
/** O que gasta e volta com o descanso. */
export interface Uses {
  used: Record<string, number>;
  slots: number[];
  pact: number;
  hitDice: Record<string, number>;
  /** O que está ligado agora: fúria, armadura arcana… */
  active: string[];
  resources: OwnResource[];
}
export interface Companion {
  id: string;
  ref?: string;
  name: string;
  hp: number;
  max: number;
  ca: number;
  /** É a Forma Selvagem de quem joga. */
  form?: boolean;
  note?: string;
}
export const COINS = ['pl', 'po', 'pe', 'pp', 'pc'] as const;
export type Coin = (typeof COINS)[number];
export type Purse = Record<Coin, number>;
/** Os textos soltos da ficha, cada um num campo do sistema. */
export const STORY_FIELDS = [
  'jogador',
  'alinhamento',
  'idiomas',
  'ferramentas',
  'tracos',
  'ideais',
  'vinculos',
  'defeitos',
  'idade',
  'altura',
  'peso',
  'olhos',
  'pele',
  'cabelo',
  'fe',
  'campanha',
  'aparencia',
  'historia',
  'aliados',
  'inimigos',
  'tesouro',
  'anotacoes',
] as const;
export type StoryField = (typeof STORY_FIELDS)[number];

export interface Character extends Build, Uses {
  hp: number;
  tempHp: number;
  deathSuccesses: number;
  deathFailures: number;
  inspiration: boolean;
  exhaustion: number;
  conditions: string[];
  concentration: string;
  experience: number;
  coins: Purse;
  story: Record<StoryField, string>;
  items: Item[];
  spells: KnownSpell[];
  companions: Companion[];
  /** Habilidades anotadas à mão. */
  extras: { name: string; text: string }[];
}

const NO_SLOTS = [0, 0, 0, 0, 0, 0, 0, 0, 0];
const TEN: Scores = { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 };

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const array = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown) => (typeof value === 'string' ? value : '');
const count = (value: unknown, fallback = 0) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;
const texts = (value: unknown) =>
  array(value).filter((one): one is string => typeof one === 'string');
const abilities = (value: unknown) =>
  texts(value).filter((one): one is Ability => ABILITIES.includes(one as Ability));
const mapOf = <T>(value: unknown, read: (one: unknown) => T): Record<string, T> =>
  Object.fromEntries(Object.entries(record(value)).map(([key, one]) => [key, read(one)]));
const named = (value: unknown) =>
  array(value)
    .map(record)
    .filter((one) => typeof one.name === 'string');

/** Um campo de texto guarda 10 mil letras: o que é maior continua nos campos `_2`, `_3`… */
export const TEXT_MAX = 10_000;
/** Em quantos campos cada parte da ficha pode se dividir. */
export const STORED = {
  construcao: 2,
  usos: 1,
  mochila: 4,
  grimorio: 2,
  companheiros: 2,
  habilidades: 3,
  criacoes: 8,
} as const;
type StoredField = keyof typeof STORED;
export const partsOf = (field: StoredField) =>
  Array.from({ length: STORED[field] }, (_, index) => (index ? `${field}_${index + 1}` : field));

/** Divide sem cortar um emoji ao meio. O que passa do último campo fica nele, e não é gravado. */
function split(field: StoredField, saved: string): Changes {
  let rest = saved;
  const fields = partsOf(field);
  return Object.fromEntries(
    fields.map((id, index) => {
      if (index === fields.length - 1) return [id, rest];
      const cut = /[\ud800-\udbff]/.test(rest.charAt(TEXT_MAX - 1)) ? TEXT_MAX - 1 : TEXT_MAX;
      const part = rest.slice(0, cut);
      rest = rest.slice(cut);
      return [id, part];
    }),
  );
}
/** Um texto maior do que a ficha guarda. */
export const isTooLong = (changes: Changes) =>
  Object.values(changes).some((value) => typeof value === 'string' && value.length > TEXT_MAX);

const savedText = (values: SheetValues, field: StoredField) =>
  partsOf(field)
    .map((id) => textOf(values, id))
    .join('');
function parse(saved: string): unknown {
  if (!saved) return undefined;
  try {
    return JSON.parse(saved) as unknown;
  } catch {
    return undefined;
  }
}

function readBoost(value: unknown): Boost {
  const one = record(value);
  if (one.kind === 'talento') {
    const [ability] = abilities([one.ability]);
    return { kind: 'talento', feat: text(one.feat), ...(ability && { ability }) };
  }
  return { kind: 'atributos', abilities: abilities(one.abilities) };
}
function readBuild(value: unknown): Build {
  const one = record(value);
  const base = record(one.base);
  return {
    race: text(one.race),
    subrace: text(one.subrace),
    raceBoosts: abilities(one.raceBoosts),
    raceChoices: mapOf(one.raceChoices, text),
    background: text(one.background),
    backgroundSkills: texts(one.backgroundSkills),
    base: Object.fromEntries(
      ABILITIES.map((id) => [id, Math.max(1, Math.min(30, count(base[id], TEN[id])))]),
    ) as Scores,
    levels: texts(one.levels).slice(0, 20),
    rolls: array(one.rolls).map((roll) => count(roll)),
    subclasses: mapOf(one.subclasses, text),
    choices: mapOf(one.choices, texts),
    boosts: mapOf(one.boosts, readBoost),
    skills: mapOf(one.skills, texts),
    skillRanks: mapOf(one.skillRanks, count),
    adjust: mapOf(one.adjust, count),
    allies: named(one.allies)
      .slice(0, ALLIES_MAX)
      .map((ally) => ({
        id: text(ally.id),
        name: text(ally.name),
        text: text(ally.text),
        gives: text(ally.gives),
        amount: Math.max(-9, Math.min(9, count(ally.amount, 1))),
        near: ally.near !== false,
      })),
  };
}
function readUses(value: unknown): Uses {
  const one = record(value);
  const slots = array(one.slots).map((used) => count(used));
  return {
    used: mapOf(one.used, count),
    slots: NO_SLOTS.map((none, index) => slots[index] ?? none),
    pact: count(one.pact),
    hitDice: mapOf(one.hitDice, count),
    active: texts(one.active),
    resources: named(one.resources).map((resource) => ({
      id: text(resource.id),
      name: text(resource.name),
      max: count(resource.max, 1),
      rest: resource.rest === 'curto' ? 'curto' : 'longo',
    })),
  };
}

const savedJson = (values: SheetValues, field: StoredField) => parse(savedText(values, field));

export const homebrewText = (values: SheetValues) => savedText(values, 'criacoes');
export function readHomebrew(text: string): Homebrew {
  const saved = record(parse(text));
  return Object.fromEntries(
    Object.keys(NO_HOMEBREW).map((key) => [key, named(saved[key])]),
  ) as unknown as Homebrew;
}

/** O personagem que os campos da ficha guardam. O que falta ou veio estragado fica em branco. */
export function readCharacter(values: SheetValues): Character {
  const conditions = values.condicoes;
  const resource = record(values.pv);
  return {
    ...readBuild(savedJson(values, 'construcao')),
    ...readUses(savedJson(values, 'usos')),
    hp: count(resource.current),
    tempHp: count(resource.temp),
    deathSuccesses: numberOf(values, 'morte_sucessos'),
    deathFailures: numberOf(values, 'morte_falhas'),
    inspiration: values.inspiracao === true,
    exhaustion: numberOf(values, 'exaustao'),
    conditions: texts(conditions),
    concentration: textOf(values, 'concentracao'),
    experience: numberOf(values, 'experiencia'),
    coins: Object.fromEntries(COINS.map((id) => [id, numberOf(values, id)])) as Purse,
    story: Object.fromEntries(STORY_FIELDS.map((id) => [id, textOf(values, id)])) as Record<
      StoryField,
      string
    >,
    items: named(savedJson(values, 'mochila')).map((item, index) => ({
      ...(item as unknown as Item),
      id: text(item.id) || `item-${index}`,
      count: count(item.count),
      weight: count(item.weight),
    })),
    spells: array(savedJson(values, 'grimorio'))
      .map(record)
      .filter((spell) => typeof spell.id === 'string')
      .map((spell) => ({
        id: text(spell.id),
        class: text(spell.class),
        ...(spell.prepared === true && { prepared: true }),
      })),
    companions: named(savedJson(values, 'companheiros')).map((one, index) => ({
      ...(one as unknown as Companion),
      id: text(one.id) || `criatura-${index}`,
      hp: count(one.hp),
      max: count(one.max, 1),
      ca: count(one.ca, 10),
    })),
    extras: named(savedJson(values, 'habilidades')).map((one) => ({
      name: text(one.name),
      text: text(one.text),
    })),
  };
}

const BUILD_KEYS = [
  'race',
  'subrace',
  'raceBoosts',
  'raceChoices',
  'background',
  'backgroundSkills',
  'base',
  'levels',
  'rolls',
  'subclasses',
  'choices',
  'boosts',
  'skills',
  'skillRanks',
  'adjust',
  'allies',
] as const satisfies readonly (keyof Build)[];
const USES_KEYS = [
  'used',
  'slots',
  'pact',
  'hitDice',
  'active',
  'resources',
] as const satisfies readonly (keyof Uses)[];
const pick = <K extends keyof Character>(character: Character, keys: readonly K[]) =>
  Object.fromEntries(keys.map((key) => [key, character[key]]));

/** Todos os campos que o personagem ocupa. */
export const writeCharacter = (character: Character): Changes => ({
  ...split('construcao', JSON.stringify(pick(character, BUILD_KEYS))),
  ...split('usos', JSON.stringify(pick(character, USES_KEYS))),
  ...split('mochila', JSON.stringify(character.items)),
  ...split('grimorio', JSON.stringify(character.spells)),
  ...split('companheiros', JSON.stringify(character.companions)),
  ...split('habilidades', JSON.stringify(character.extras)),
  pv: { current: character.hp, ...(character.tempHp > 0 && { temp: character.tempHp }) },
  morte_sucessos: character.deathSuccesses,
  morte_falhas: character.deathFailures,
  inspiracao: character.inspiration,
  exaustao: character.exhaustion,
  condicoes: character.conditions,
  concentracao: character.concentration,
  experiencia: character.experience,
  ...character.coins,
  ...character.story,
});

export const writeHomebrew = (homebrew: Homebrew): Changes =>
  split('criacoes', JSON.stringify(homebrew));

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
/** Só o que muda na ficha. */
export const changesFrom = (values: SheetValues, next: Changes): Changes =>
  Object.fromEntries(Object.entries(next).filter(([id, value]) => !same(values[id], value)));
