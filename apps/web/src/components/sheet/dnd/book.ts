import classesFile from './livro/classes.json';
import creaturesFile from './livro/criaturas.json';
import gearFile from './livro/equipamento.json';
import magicFile from './livro/itens-magicos.json';
import spellsFile from './livro/magias.json';
import racesFile from './livro/racas.json';
import rulesFile from './livro/regras.json';
import subclassesFile from './livro/subclasses.json';
import type { SpellKind } from './icons';

/** O livro da ficha: o SRD 5.1, traduzido e resumido. */
export type Ability = 'for' | 'des' | 'con' | 'int' | 'sab' | 'car';
export type Scores = Record<Ability, number>;

export interface Feature {
  level: number;
  name: string;
  text: string;
}
export interface Spell {
  id: string;
  name: string;
  english: string;
  level: number;
  school: string;
  classes: string[];
  time: string;
  range: string;
  components: string;
  duration: string;
  text: string;
  kind: SpellKind;
  material?: string;
  higher?: string;
  concentration?: boolean;
  ritual?: boolean;
  /** Pede uma jogada de ataque. */
  attack?: boolean;
  save?: Ability;
  damageType?: string;
  /** O dano por círculo gasto, ou pelo nível do personagem nos truques. */
  bySlot?: Record<string, string>;
  byLevel?: Record<string, string>;
  heal?: Record<string, string>;
  own?: boolean;
}
export interface ClassLevel {
  slots: number[];
  cantrips?: number;
  known?: number;
  invocations?: number;
  rages?: number;
  rageDamage?: number;
}
/** Um item e quantos: `?s` e `?m` são uma arma simples ou marcial à escolha. */
export type Bundle = [id: string, count: number][];
export interface ClassData {
  id: string;
  name: string;
  english: string;
  text: string;
  main: string;
  die: number;
  saves: Ability[];
  skillCount: number;
  skills: string[];
  proficiencies: string[];
  multiclass: string[];
  /** Para multiclasse: 13 em um de cada grupo. */
  requires: Ability[][];
  /** Os atributos do mais ao menos importante. */
  order: Ability[];
  casting?: Ability;
  mode?: 'prepara' | 'conhece';
  subclassName: string;
  subclassLevel: number;
  /** Níveis de melhoria de atributo ou talento. */
  boosts: number[];
  table: ClassLevel[];
  features: Feature[];
  starting: { always: Bundle; choices: Bundle[][] };
  /** Conjura como paladino: magias do 2º nível em diante, até o 5º círculo. */
  half?: boolean;
  /** A lista de outra classe que também serve para esta. */
  list?: string;
  /** O desenho, que é o de uma classe do livro. */
  icon?: string;
  resources?: ClassResource[];
  own?: boolean;
}
/** Um uso limitado de uma classe criada. */
export interface ClassResource {
  name: string;
  /** Um número, `nivel`, `proficiencia` ou um atributo. */
  amount: string;
  rest: 'curto' | 'longo';
}
/** Uma classe criada: só o que quem joga escolhe. A tabela sai daí. */
export interface OwnClass {
  id: string;
  name: string;
  text: string;
  icon: string;
  die: number;
  /** Os dois atributos principais. */
  main: Ability[];
  saves: Ability[];
  skillCount: number;
  skills: string[];
  proficiencies: string[];
  magic: 'nenhuma' | 'metade' | 'inteira';
  ability: Ability;
  mode: 'prepara' | 'conhece';
  /** De que classe ela pega as magias. Vazio: só as marcadas para ela. */
  list: string;
  subclassName: string;
  /** 0: não tem subclasse. */
  subclassLevel: number;
  features: Feature[];
  /** A classe de onde vem o equipamento inicial. */
  gear: string;
  resources: ClassResource[];
  own: true;
}
export interface Subclass {
  id: string;
  class: string;
  name: string;
  features: Feature[];
  /** Sempre preparadas, pelo nível de classe em que chegam. */
  spells?: Record<string, string[]>;
  /** Dá magia a uma classe sem ela, como um terço de conjurador. */
  casting?: { list: string; ability: Ability };
  own?: boolean;
}
export interface Subrace {
  id: string;
  name: string;
  abilities: Partial<Scores>;
  traits: [name: string, text: string][];
  speed?: number;
  darkvision?: number;
}
export interface Race {
  id: string;
  name: string;
  english: string;
  text: string;
  abilities: Partial<Scores>;
  /** Quantos atributos à escolha ganham +1. */
  choose?: number;
  speed: number;
  darkvision?: number;
  size?: string;
  languages: string[];
  traits: [name: string, text: string][];
  subraces: Subrace[];
  /** Perícias e resistências que uma raça criada dá. */
  skills?: string[];
  resistances?: string[];
  own?: boolean;
}
export type ArmorKind = 'leve' | 'media' | 'pesada' | 'escudo';
export interface Gear {
  id: string;
  name: string;
  english: string;
  weight: number;
  /** Em peças de ouro. */
  price: number;
  count: number;
  group: string;
  text?: string;
  weapon?: 'simples' | 'marcial';
  ranged?: boolean;
  damage?: string;
  damageType?: string;
  versatile?: string;
  properties?: string[];
  reach?: string;
  armor?: ArmorKind;
  armorCa?: number;
  minStrength?: number;
  /** Atrapalha a Furtividade. */
  noisy?: boolean;
  contents?: Bundle;
  own?: boolean;
}
/** O que um item em uso soma na ficha. */
export interface Effect {
  ca?: number;
  /** CA base sem armadura, mais Destreza. */
  baseCa?: number;
  /** CA sem armadura nem escudo. */
  unarmored?: number;
  saves?: number;
  checks?: number;
  spellDc?: number;
  speed?: number;
  /** Dano com arcos. */
  bows?: number;
  add?: Partial<Scores> | undefined;
  set?: Partial<Scores> | undefined;
}
export interface MagicItem {
  id: string;
  name: string;
  english: string;
  text: string;
  rarity: string;
  group: string;
  attunement?: boolean;
  effect?: Effect;
  own?: boolean;
}
export interface Feat {
  name: string;
  text: string;
  requires?: string;
  own?: boolean;
}
export interface Background {
  name: string;
  skills: string[];
  gives: string;
  text: string;
  own?: boolean;
}
export interface CreatureEntry {
  id: string;
  name: string;
  english: string;
  type: string;
  size: string;
  cr: number;
  ca: number;
  hp: number;
  speed: string;
  /** For, Des, Con, Int, Sab e Car. */
  abilities: number[];
  perception: number;
  attacks: {
    name: string;
    bonus: number;
    damage?: string;
    type?: string;
    reach?: string;
    text?: string;
  }[];
  traits: string[];
  senses?: string;
  skills?: string;
  saves?: string;
  vulnerable?: string;
  resistant?: string;
  immune?: string;
  conditionImmune?: string;
  languages?: string;
  flies?: boolean;
  swims?: boolean;
  /** Serve para a Forma Selvagem. */
  beast?: boolean;
}
export interface Option {
  name: string;
  text: string;
  classes?: string[];
  level?: number;
  requires?: string;
  spells?: Record<string, string[]>;
  own?: boolean;
}
/** Uma opção criada para uma das listas do livro. */
export interface OwnOption extends Option {
  list: OptionList;
}
export type OptionList =
  | 'estilo'
  | 'terreno'
  | 'presa'
  | 'defesa'
  | 'multi'
  | 'superior'
  | 'metamagia'
  | 'dragao'
  | 'pacto'
  | 'invocacao';

export const ABILITIES: readonly Ability[] = ['for', 'des', 'con', 'int', 'sab', 'car'];
export const ABILITY_NAMES: Record<Ability, string> = {
  for: 'Força',
  des: 'Destreza',
  con: 'Constituição',
  int: 'Inteligência',
  sab: 'Sabedoria',
  car: 'Carisma',
};
export const ABILITY_SHORT: Record<Ability, string> = {
  for: 'FOR',
  des: 'DES',
  con: 'CON',
  int: 'INT',
  sab: 'SAB',
  car: 'CAR',
};

/** As classes do livro. As da ficha, com as criadas, estão em `Library`. */
export const CLASSES = classesFile as unknown as readonly ClassData[];
const bookClass = new Map(CLASSES.map((one) => [one.id, one]));
export const isHalfCaster = ({ id, half = false }: ClassData) =>
  half || id === 'paladino' || id === 'patrulheiro';

interface RulesFile {
  options: Record<OptionList, Option[]>;
  skills: { id: string; name: string; ability: Ability; english: string; text: string }[];
  conditions: { id: string; name: string; text: string }[];
  dragons: Record<string, { damage: string; area: string; save: Ability }>;
  exhaustion: string[];
  reminders: [title: string, text: string][];
  enemies: string[];
  terrains: string[];
  familiars: string[];
  chainFamiliars: string[];
  experience: number[];
  weaponIds: Record<string, string>;
  feats: Feat[];
  backgrounds: Background[];
}
const rules = rulesFile as unknown as RulesFile;
const OPTIONS = rules.options;
export const SKILLS = rules.skills;
export const skillById = new Map(SKILLS.map((one) => [one.id, one]));
export const skillName = (id: string) => skillById.get(id)?.name ?? id;
export const CONDITIONS = rules.conditions;
export const DRAGONS = rules.dragons;
/** O que cada nível de exaustão soma, do 1º ao 6º. */
export const EXHAUSTION = rules.exhaustion;
export const REMINDERS = rules.reminders;
export const ENEMIES = rules.enemies;
export const TERRAINS = rules.terrains;
export const FAMILIARS = rules.familiars;
export const CHAIN_FAMILIARS = rules.chainFamiliars;
/** Os pontos de experiência em que cada nível começa. */
export const EXPERIENCE = rules.experience;
/** "longswords" na lista da classe é a arma "longsword". */
export const WEAPON_IDS = rules.weaponIds;
export const ALIGNMENTS = [
  'Leal e bom',
  'Neutro e bom',
  'Caótico e bom',
  'Leal e neutro',
  'Neutro',
  'Caótico e neutro',
  'Leal e mau',
  'Neutro e mau',
  'Caótico e mau',
];
export const RARITIES = ['Comum', 'Incomum', 'Raro', 'Muito raro', 'Lendário', 'Artefato', 'Varia'];

/** O que quem joga criou: vale nesta ficha, ao lado do livro. */
export interface Homebrew {
  classes: OwnClass[];
  subclasses: Subclass[];
  races: Race[];
  feats: Feat[];
  spells: Spell[];
  gear: Gear[];
  magic: MagicItem[];
  backgrounds: Background[];
  options: OwnOption[];
}
export const NO_HOMEBREW: Homebrew = {
  classes: [],
  subclasses: [],
  races: [],
  feats: [],
  spells: [],
  gear: [],
  magic: [],
  backgrounds: [],
  options: [],
};
export interface Library extends Omit<Homebrew, 'classes' | 'options'> {
  classes: readonly ClassData[];
  classById: ReadonlyMap<string, ClassData>;
  className: (id: string) => string;
  /** O desenho da classe. */
  classIcon: (id: string) => string;
  options: Record<OptionList, readonly Option[]>;
  creatures: readonly CreatureEntry[];
  subclassById: ReadonlyMap<string, Subclass>;
  spellById: ReadonlyMap<string, Spell>;
  gearById: ReadonlyMap<string, Gear>;
  magicById: ReadonlyMap<string, MagicItem>;
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
const byId = <T extends { id: string }>(list: readonly T[]) =>
  new Map(list.map((one) => [one.id, one]));

export const BLANK_CLASS: OwnClass = {
  id: '',
  name: '',
  text: '',
  icon: 'guerreiro',
  die: 8,
  main: ['for', 'con'],
  saves: ['for', 'con'],
  skillCount: 2,
  skills: SKILLS.map(({ id }) => id),
  proficiencies: ['light-armor', 'simple-weapons'],
  magic: 'nenhuma',
  ability: 'int',
  mode: 'conhece',
  list: '',
  subclassName: 'Subclasse',
  subclassLevel: 0,
  features: [],
  gear: 'guerreiro',
  resources: [],
  own: true,
};
/** A classe do livro que empresta os espaços, os truques e as magias conhecidas. */
const TABLE_OF = {
  nenhuma: { conhece: 'guerreiro', prepara: 'guerreiro' },
  metade: { conhece: 'patrulheiro', prepara: 'paladino' },
  inteira: { conhece: 'feiticeiro', prepara: 'clerigo' },
} as const;
const COMMON_ORDER: readonly Ability[] = ['con', 'des', 'sab', 'for', 'car', 'int'];
const listed = (names: readonly string[]) => names.join(' e ');

/** Uma classe criada, no mesmo formato das do livro. */
export function classFrom(saved: OwnClass): ClassData {
  const one = { ...BLANK_CLASS, ...saved };
  const caster = one.magic !== 'nenhuma';
  const magic: Feature = {
    level: one.magic === 'metade' ? 2 : 1,
    name: 'Conjuração',
    text: `Você conjura magias com ${ABILITY_NAMES[one.ability]}.`,
  };
  const table = bookClass.get(TABLE_OF[one.magic][one.mode])?.table ?? [];
  return {
    id: one.id,
    name: one.name,
    english: '',
    text: one.text,
    main: listed(one.main.map((id) => ABILITY_NAMES[id])),
    die: one.die,
    saves: one.saves,
    skillCount: one.skillCount,
    skills: one.skills,
    proficiencies: one.proficiencies,
    // Como no livro, quem entra na classe depois não ganha a armadura pesada.
    multiclass: one.proficiencies.flatMap((id) =>
      id === 'all-armor' ? ['light-armor', 'medium-armor'] : [id],
    ),
    requires: one.main.slice(0, 1).map((id) => [id]),
    order: [...new Set([...one.main, ...COMMON_ORDER])],
    ...(caster && { casting: one.ability, mode: one.mode, half: one.magic === 'metade' }),
    ...(caster && one.list && { list: one.list }),
    subclassName: one.subclassName || 'Subclasse',
    subclassLevel: one.subclassLevel,
    boosts: [4, 8, 12, 16, 19],
    table: table.map(({ slots, cantrips, known }) => ({
      slots,
      ...(cantrips && { cantrips }),
      ...(known && { known }),
    })),
    features: [
      ...(caster && !one.features.some(({ name }) => name === magic.name) ? [magic] : []),
      ...one.features,
    ].sort((a, b) => a.level - b.level),
    starting: bookClass.get(one.gear)?.starting ?? { always: [], choices: [] },
    icon: one.icon,
    resources: one.resources,
    own: true,
  };
}

export function libraryOf(own: Homebrew): Library {
  const classes = [...CLASSES, ...own.classes.map(classFrom)];
  const classById = byId(classes);
  const subclasses = [...(subclassesFile as unknown as Subclass[]), ...own.subclasses];
  const spells = [...(spellsFile as unknown as Spell[]), ...own.spells];
  const gear = [...(gearFile as unknown as Gear[]), ...own.gear];
  const magic = [...(magicFile as unknown as MagicItem[]), ...own.magic];
  return {
    classes,
    classById,
    className: (id) => classById.get(id)?.name ?? id,
    classIcon: (id) => classById.get(id)?.icon ?? id,
    options: Object.fromEntries(
      Object.entries(OPTIONS).map(([list, options]) => [
        list,
        [...options, ...own.options.filter((one) => one.list === list)],
      ]),
    ) as unknown as Library['options'],
    subclasses,
    spells,
    gear,
    magic,
    races: [...(racesFile as unknown as Race[]), ...own.races],
    feats: [...rules.feats, ...own.feats].sort(byName),
    backgrounds: [...rules.backgrounds, ...own.backgrounds],
    creatures: creaturesFile as unknown as CreatureEntry[],
    subclassById: byId(subclasses),
    spellById: byId(spells),
    gearById: byId(gear),
    magicById: byId(magic),
  };
}

export const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
/** Todas as palavras da busca aparecem nos textos, sem ligar para acentos. */
export const matches = (search: string, ...texts: (string | undefined)[]) => {
  const all = plain(texts.filter(Boolean).join(' '));
  return plain(search)
    .split(/\s+/)
    .every((word) => all.includes(word));
};
export const signed = (value: number) => (value >= 0 ? `+${value}` : `−${-value}`);
export const modifier = (score: number) => Math.floor((score - 10) / 2);
export const decimal = (value: number) => String(value).replace('.', ',');
export const circle = (level: number) => (level === 0 ? 'Truque' : `${level}º círculo`);
export const challenge = (cr: number) =>
  ({ 0.125: '1/8', 0.25: '1/4', 0.5: '1/2' })[cr] ?? String(cr);
/** "FOR +2, CON +1" */
export const boostText = (scores: Partial<Scores>) =>
  ABILITIES.flatMap((id) =>
    scores[id] ? [`${ABILITY_SHORT[id]} ${signed(scores[id])}`] : [],
  ).join(', ');
