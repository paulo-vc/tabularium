import { CREATURE_ATTACK_LIMIT, type Creature, type CreatureAttack } from '@tabula/domain';
import { creatureLevel, creatureTraits, shiftText } from './encounter';

/*
 * O criador de monstros: gera uma criatura pelo nível, tipo e papel, com as tabelas de
 * "Construindo Criaturas" (GM Core, ORC), e a traduz de e para a criatura do bestiário. Nada se
 * guarda à parte: o editor lê tudo de volta da própria criatura.
 */

export const LEVELS = Array.from({ length: 26 }, (_, index) => index - 1);
export const SIZES = ['Minúsculo', 'Pequeno', 'Médio', 'Grande', 'Enorme', 'Imenso'] as const;
export const ATTRIBUTE_LABELS = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'] as const;
export const DEFENSES = ['Fraquezas', 'Resistências', 'Imunidades'] as const;
const CHECKS = ['Fortitude', 'Reflexos', 'Vontade', 'Percepção'] as const;
const SIGNED = new Set<string>([...CHECKS, ...ATTRIBUTE_LABELS]);
const STAT_LABELS = ['CA', ...CHECKS, 'Deslocamento', ...ATTRIBUTE_LABELS, ...DEFENSES];

const table = (text: string) =>
  text
    .trim()
    .split('\n')
    .map((row) => row.trim().split(' ').map(Number));

/** CA por nível: extrema, alta, moderada, baixa. */
const ARMOR = table(`
  18 15 14 12
  19 16 15 13
  19 16 15 13
  21 18 17 15
  22 19 18 16
  24 21 20 18
  25 22 21 19
  27 24 23 21
  28 25 24 22
  30 27 26 24
  31 28 27 25
  33 30 29 27
  34 31 30 28
  36 33 32 30
  37 34 33 31
  39 36 35 33
  40 37 36 34
  42 39 38 36
  43 40 39 37
  45 42 41 39
  46 43 42 40
  48 45 44 42
  49 46 45 43
  51 48 47 45
  52 49 48 46
  54 51 50 48
`);
/** PV: altos, moderados, baixos. */
const HP = table(`
  9 7.5 5.5
  18.5 15 12
  25 20 15
  38 30 23
  56 45 34
  75 60 45
  94 75 56
  119 95 71
  144 115 86
  169 135 101
  194 155 116
  219 175 131
  244 195 146
  269 215 161
  294 235 176
  319 255 191
  344 275 206
  369 295 221
  394 315 236
  419 335 251
  444 355 266
  469 375 281
  500 400 300
  538 430 323
  575 460 345
  625 500 375
`);
/** Salvaguardas e Percepção: extrema, alta, moderada, baixa, péssima. */
const SAVES = table(`
  9 8 5 2 0
  10 9 6 3 1
  11 10 7 4 2
  12 11 8 5 3
  14 12 9 6 4
  15 14 11 8 6
  17 15 12 9 7
  18 17 14 11 8
  20 18 15 12 10
  21 19 16 13 11
  23 21 18 15 12
  24 22 19 16 14
  26 24 21 18 15
  27 25 22 19 16
  29 26 23 20 18
  30 28 25 22 19
  32 29 26 23 20
  33 30 28 25 22
  35 32 29 26 23
  36 33 30 27 24
  38 35 32 29 26
  39 36 33 30 27
  41 38 35 32 28
  43 39 36 33 30
  44 40 37 34 31
  46 42 38 36 32
`);
/** Perícias: extrema, alta, moderada, baixa. */
const SKILLS = table(`
  8 5 4 1
  9 6 5 2
  10 7 6 3
  11 8 7 4
  13 10 9 6
  15 12 10 7
  16 13 12 9
  18 15 13 10
  20 17 15 12
  21 18 16 13
  23 20 18 14
  25 22 19 16
  26 23 21 17
  28 25 22 18
  30 27 24 20
  31 28 25 21
  33 30 27 23
  35 32 28 24
  36 33 30 26
  38 35 31 27
  40 37 33 29
  41 38 34 30
  43 40 36 31
  45 42 37 33
  46 43 38 34
  48 45 40 35
`);
/** Bônus de golpe: extremo, alto, moderado, baixo. */
const ATTACKS = table(`
  10 8 6 4
  10 8 6 4
  11 9 7 5
  13 11 9 7
  14 12 10 8
  16 14 12 9
  17 15 13 11
  19 17 15 12
  20 18 16 13
  22 20 18 15
  23 21 19 16
  25 23 21 17
  27 24 22 19
  28 26 24 20
  29 27 25 21
  31 29 27 23
  32 30 28 24
  34 32 30 25
  35 33 31 27
  37 35 33 28
  38 36 34 29
  40 38 36 31
  41 39 37 32
  43 41 39 33
  44 42 40 35
  46 44 42 36
`);
/** Dano médio de um golpe: extremo, alto, moderado, baixo. */
const DAMAGE = table(`
  4 3 3 2
  6 5 4 3
  8 6 5 4
  11 9 8 6
  15 12 10 8
  18 14 12 9
  20 16 13 11
  23 18 15 12
  25 20 17 13
  28 22 18 15
  30 24 20 16
  33 26 22 17
  35 28 23 19
  38 30 25 20
  40 32 27 21
  43 34 28 23
  45 36 30 24
  48 37 31 25
  50 38 32 26
  53 40 33 27
  55 42 35 28
  58 44 37 29
  60 46 38 31
  63 48 40 32
  65 50 42 33
  68 52 44 35
`);
/** CD de habilidades: extrema, alta, moderada. */
const DCS = table(`
  19 16 13
  19 16 13
  20 17 14
  22 18 15
  23 20 17
  25 21 18
  26 22 19
  27 24 21
  29 25 22
  30 26 23
  32 28 25
  33 29 26
  34 30 27
  36 32 29
  37 33 30
  39 34 31
  40 36 33
  41 37 34
  43 38 35
  44 40 37
  46 41 38
  47 42 39
  48 44 41
  50 45 42
  51 46 43
  52 48 45
`);
/** Modificadores de atributo: extremo, alto, moderado, baixo. */
const ATTRIBUTES = table(`
  3 3 2 0
  3 3 2 0
  5 4 3 1
  5 4 3 1
  5 4 3 1
  6 5 3 2
  6 5 4 2
  7 5 4 2
  7 6 4 2
  7 6 4 3
  7 6 4 3
  8 7 5 3
  8 7 5 3
  8 7 5 4
  9 8 5 4
  9 8 5 4
  9 8 6 4
  10 9 6 5
  10 9 6 5
  10 9 6 5
  11 10 6 5
  11 10 7 6
  11 10 7 6
  11 10 8 6
  11 10 8 6
  13 12 9 7
`);
/** A maior fraqueza ou resistência do nível. */
const WEAKNESS = table(`
  1
  3
  3
  5
  6
  7
  8
  9
  10
  11
  12
  13
  14
  15
  16
  17
  18
  19
  19
  20
  21
  22
  23
  24
  25
  26
`);
/** Dano médio em área: à vontade, e de vez em quando. */
const AREA = table(`
  2 4
  4 6
  5 7
  7 11
  9 14
  11 18
  12 21
  14 25
  15 28
  17 32
  18 35
  20 39
  21 42
  23 46
  24 49
  26 53
  27 56
  28 60
  29 63
  30 67
  32 70
  33 74
  35 77
  36 81
  38 84
  39 88
`);

const signed = (value: number) => (value < 0 ? `−${-value}` : `+${value}`);
const toNumber = (text: string) => Number(text.trim().replace('−', '-'));
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const list = (text: string) =>
  text
    .split(',')
    .map((one) => one.trim())
    .filter(Boolean);

// ---------- Papéis e tipos ----------

interface Role {
  id: string;
  name: string;
  text: string;
  /** A coluna de cada tabela. */
  armor: number;
  hp: number;
  attack: number;
  damage: number;
  dc: number;
  saves: readonly [number, number, number];
  /** Destreza, Furtividade e Percepção no lugar de Força e Atletismo. */
  quick?: boolean;
  caster?: boolean;
}
export const ROLES: readonly Role[] = [
  {
    id: 'equilibrado',
    name: 'Equilibrado',
    text: 'Sem ponto fraco nem forte.',
    armor: 1,
    hp: 1,
    attack: 1,
    damage: 1,
    dc: 1,
    saves: [2, 2, 2],
  },
  {
    id: 'bruto',
    name: 'Bruto',
    text: 'Muita vida e dano, fácil de acertar.',
    armor: 3,
    hp: 0,
    attack: 2,
    damage: 0,
    dc: 1,
    saves: [1, 3, 2],
  },
  {
    id: 'tanque',
    name: 'Tanque',
    text: 'Difícil de ferir, bate pouco.',
    armor: 0,
    hp: 1,
    attack: 1,
    damage: 2,
    dc: 1,
    saves: [1, 3, 2],
  },
  {
    id: 'furtivo',
    name: 'Furtivo',
    text: 'Rápido, dano alto, pouca vida.',
    armor: 1,
    hp: 2,
    attack: 1,
    damage: 1,
    dc: 1,
    saves: [3, 1, 2],
    quick: true,
  },
  {
    id: 'atirador',
    name: 'Atirador',
    text: 'Ataca de longe.',
    armor: 2,
    hp: 2,
    attack: 1,
    damage: 1,
    dc: 1,
    saves: [3, 1, 2],
    quick: true,
  },
  {
    id: 'conjurador',
    name: 'Conjurador',
    text: 'Magia forte, corpo fraco.',
    armor: 3,
    hp: 2,
    attack: 3,
    damage: 3,
    dc: 0,
    saves: [3, 2, 1],
    caster: true,
  },
  {
    id: 'chefe',
    name: 'Chefe',
    text: 'Aguenta um grupo inteiro.',
    armor: 1,
    hp: 0,
    attack: 1,
    damage: 1,
    dc: 0,
    saves: [1, 2, 1],
  },
];
const roleOf = (id: string) => (ROLES.find((role) => role.id === id) ?? ROLES[0]) as Role;

interface Kind {
  traits: string;
  /** Nome, dano ("*" é o elemento da criatura) e alcance, se passa de 1,5 m. */
  attacks: readonly (readonly [string, string, string?])[];
  sizes: readonly string[];
  /** A inclinação de FOR, DES, CON, INT, SAB e CAR. */
  attributes: readonly number[];
  speeds: readonly string[];
  senses: string;
  languages: string;
  immunities: string;
  elements: readonly string[];
  names: readonly string[];
}
const DARK = 'visão no escuro';
export const KINDS = {
  Aberração: {
    traits: 'aberração',
    attacks: [
      ['Tentáculo', 'esmagamento', '3 m'],
      ['Mordida', 'perfurante'],
    ],
    sizes: ['Médio', 'Grande'],
    attributes: [2, 1, 2, 2, 1, 0],
    speeds: ['9 m', '6 m, voo 9 m', '9 m, natação 9 m'],
    senses: DARK,
    languages: 'telepatia 36 m',
    immunities: '',
    elements: ['ácido', 'mental'],
    names: ['Olho', 'Coisa', 'Devorador', 'Sussurro', 'Verme'],
  },
  Besta: {
    traits: 'animal',
    attacks: [
      ['Mordida', 'perfurante'],
      ['Garras', 'cortante'],
    ],
    sizes: ['Pequeno', 'Médio', 'Grande', 'Enorme'],
    attributes: [2, 2, 2, -4, 1, -2],
    speeds: ['12 m', '12 m, escalada 9 m', '3 m, voo 18 m', '9 m, natação 12 m'],
    senses: 'visão na penumbra, faro 9 m',
    languages: '',
    immunities: '',
    elements: ['veneno'],
    names: ['Lobo', 'Javali', 'Serpente', 'Urso', 'Corvo', 'Aranha', 'Pantera'],
  },
  Celestial: {
    traits: 'celestial, sagrado',
    attacks: [
      ['Espada de luz', 'espírito'],
      ['Lança solar', 'espírito'],
    ],
    sizes: ['Médio', 'Grande'],
    attributes: [2, 2, 2, 1, 3, 3],
    speeds: ['9 m, voo 18 m'],
    senses: DARK,
    languages: 'Celestial, Comum',
    immunities: 'medo',
    elements: ['espírito'],
    names: ['Arauto', 'Vigia', 'Lâmina', 'Coro'],
  },
  Constructo: {
    traits: 'constructo, sem mente',
    attacks: [
      ['Punho', 'esmagamento'],
      ['Lâmina', 'cortante'],
    ],
    sizes: ['Médio', 'Grande'],
    attributes: [3, -1, 3, -3, 0, -5],
    speeds: ['9 m', '6 m'],
    senses: DARK,
    languages: '',
    immunities: 'sangramento, doença, mental, paralisia, veneno, sono',
    elements: ['fogo', 'eletricidade'],
    names: ['Sentinela', 'Golem', 'Guardião', 'Autômato'],
  },
  Dragão: {
    traits: 'dragão',
    attacks: [
      ['Mordida', 'perfurante', '3 m'],
      ['Garra', 'cortante'],
    ],
    sizes: ['Grande', 'Enorme', 'Imenso'],
    attributes: [4, 0, 3, 1, 1, 3],
    speeds: ['12 m, voo 24 m', '12 m, escalada 12 m, voo 24 m'],
    senses: `${DARK}, faro 18 m`,
    languages: 'Comum, Dracônico',
    immunities: '*, paralisia, sono',
    elements: ['fogo', 'frio', 'ácido', 'eletricidade', 'veneno'],
    names: ['Dragão', 'Draco', 'Serpe'],
  },
  Elemental: {
    traits: 'elemental',
    attacks: [
      ['Pancada', 'esmagamento'],
      ['Toque', '*'],
    ],
    sizes: ['Médio', 'Grande'],
    attributes: [2, 2, 2, -3, 0, -3],
    speeds: ['12 m', '9 m, voo 18 m', '9 m, escavação 9 m'],
    senses: DARK,
    languages: '',
    immunities: '*, sangramento, paralisia, veneno, sono',
    elements: ['fogo', 'frio', 'eletricidade', 'ácido'],
    names: ['Fúria', 'Chama', 'Maré', 'Rocha', 'Vendaval'],
  },
  Fada: {
    traits: 'fada',
    attacks: [
      ['Garras', 'cortante'],
      ['Lâmina de espinhos', 'perfurante'],
    ],
    sizes: ['Minúsculo', 'Pequeno', 'Médio'],
    attributes: [-1, 3, 1, 1, 2, 3],
    speeds: ['9 m', '9 m, voo 12 m'],
    senses: 'visão na penumbra',
    languages: 'Silvestre, Élfico',
    immunities: '',
    elements: ['mental', 'frio'],
    names: ['Dama', 'Duende', 'Caçador', 'Bufão'],
  },
  Gigante: {
    traits: 'gigante, humanoide',
    attacks: [
      ['Clava', 'esmagamento', '3 m'],
      ['Pisão', 'esmagamento'],
    ],
    sizes: ['Grande', 'Enorme'],
    attributes: [5, -1, 4, -2, 0, -1],
    speeds: ['12 m'],
    senses: 'visão na penumbra',
    languages: 'Jotun',
    immunities: '',
    elements: ['sônico'],
    names: ['Gigante', 'Ogro', 'Ciclope', 'Brutamontes'],
  },
  Gosma: {
    traits: 'gosma, sem mente',
    attacks: [['Pseudópode', 'esmagamento']],
    sizes: ['Médio', 'Grande'],
    attributes: [2, -3, 4, -5, -2, -5],
    speeds: ['6 m, escalada 6 m', '4,5 m'],
    senses: 'sente movimento 18 m, sem visão',
    languages: '',
    immunities: '*, acertos críticos, mental, precisão, visual',
    elements: ['ácido', 'veneno'],
    names: ['Lodo', 'Gosma', 'Muco', 'Geleia'],
  },
  Humanoide: {
    traits: 'humanoide',
    attacks: [
      ['Espada', 'cortante'],
      ['Lança', 'perfurante'],
      ['Machado', 'cortante'],
    ],
    sizes: ['Pequeno', 'Médio'],
    attributes: [2, 1, 1, 0, 0, 1],
    speeds: ['7,5 m', '9 m'],
    senses: '',
    languages: 'Comum',
    immunities: '',
    elements: ['fogo', 'vazio'],
    names: ['Capitão', 'Caçadora', 'Cultista', 'Mercenário', 'Batedor', 'Carrasco'],
  },
  Ínfero: {
    traits: 'ínfero, profano',
    attacks: [
      ['Garras', 'cortante'],
      ['Chifres', 'perfurante'],
      ['Chicote', 'cortante', '3 m'],
    ],
    sizes: ['Pequeno', 'Médio', 'Grande'],
    attributes: [3, 1, 2, 1, 1, 3],
    speeds: ['9 m', '9 m, voo 18 m'],
    senses: DARK,
    languages: 'Diabólico, telepatia 36 m',
    immunities: 'fogo, veneno',
    elements: ['fogo'],
    names: ['Demônio', 'Diabo', 'Algoz', 'Torturador'],
  },
  Monstruosidade: {
    traits: 'fera',
    attacks: [
      ['Mordida', 'perfurante'],
      ['Garras', 'cortante'],
      ['Cauda', 'esmagamento', '3 m'],
    ],
    sizes: ['Médio', 'Grande', 'Enorme'],
    attributes: [3, 1, 3, -3, 1, -2],
    speeds: ['12 m', '9 m, voo 18 m', '9 m, escavação 6 m'],
    senses: DARK,
    languages: '',
    immunities: '',
    elements: ['veneno', 'ácido', 'sônico'],
    names: ['Quimera', 'Caçador', 'Besta', 'Rasteiro', 'Mandíbula'],
  },
  'Morto-vivo': {
    traits: 'morto-vivo, profano',
    attacks: [
      ['Garras', 'cortante'],
      ['Toque gélido', 'vazio'],
    ],
    sizes: ['Médio', 'Grande'],
    attributes: [2, 1, 2, -1, 1, 1],
    speeds: ['9 m', '6 m', '3 m, voo 12 m'],
    senses: DARK,
    languages: 'as que sabia em vida',
    immunities: 'efeitos de morte, doença, paralisia, veneno, sono',
    elements: ['vazio', 'frio'],
    names: ['Carniçal', 'Espectro', 'Cavaleiro', 'Múmia', 'Viúva'],
  },
  Planta: {
    traits: 'planta',
    attacks: [
      ['Cipó', 'esmagamento', '3 m'],
      ['Espinhos', 'perfurante'],
    ],
    sizes: ['Médio', 'Grande', 'Enorme'],
    attributes: [3, -2, 4, -3, 1, -3],
    speeds: ['6 m', '9 m'],
    senses: 'sente movimento 18 m',
    languages: '',
    immunities: '',
    elements: ['veneno', 'ácido'],
    names: ['Raiz', 'Ente', 'Flor', 'Espinheiro'],
  },
} satisfies Record<string, Kind>;
export type KindId = keyof typeof KINDS;
export const KIND_IDS = Object.keys(KINDS) as KindId[];
const kindData = (id: KindId): Kind => KINDS[id];
/** Do mais certo para o mais vago: um gigante também é humanoide. */
const KIND_OF_TRAIT: readonly (readonly [string, KindId])[] = [
  ['morto-vivo', 'Morto-vivo'],
  ['ínfero', 'Ínfero'],
  ['celestial', 'Celestial'],
  ['dragão', 'Dragão'],
  ['constructo', 'Constructo'],
  ['elemental', 'Elemental'],
  ['fada', 'Fada'],
  ['gigante', 'Gigante'],
  ['gosma', 'Gosma'],
  ['planta', 'Planta'],
  ['aberração', 'Aberração'],
  ['animal', 'Besta'],
  ['humanoide', 'Humanoide'],
];
/** O tipo do criador, pelos traços da criatura. */
export const kindOf = (creature: Creature): KindId => {
  const traits = creatureTraits(creature);
  return KIND_OF_TRAIT.find(([trait]) => traits.includes(trait))?.[1] ?? 'Monstruosidade';
};

const ENDINGS = [
  'da Névoa',
  'do Pântano',
  'das Cinzas',
  'da Lua Morta',
  'do Abismo',
  'de Ferro',
  'do Eclipse',
  'dos Ossos',
  'da Fome',
  'do Inverno',
  'das Correntes',
  'do Poço',
  'de Sangue',
  'da Colheita',
  'do Véu',
  'da Tempestade',
  'das Mil Bocas',
  'do Rei Afogado',
  'da Última Vela',
  'de Obsidiana',
];
const STORIES = [
  'Aparece onde alguém morreu sem ser enterrado.',
  'Só caça quando a lua some.',
  'Guarda algo que não sabe mais o que é.',
  'Os moradores deixam comida na porta para ele não bater.',
  'Foi feito para servir, e o dono já morreu.',
  'Repete a última frase de quem matou.',
  'Segue o mesmo caminho toda noite, há cem anos.',
  'Tem medo de uma coisa só, e ninguém descobriu qual.',
  'Era um herói antes do que aconteceu na mina.',
  'Barganha antes de atacar, e cumpre o que promete.',
];

// ---------- A criatura aberta em campos ----------

export interface MonsterAttack {
  id: string;
  name: string;
  /** Texto enquanto se escreve: "+9". */
  bonus: string;
  damage: string;
  far: boolean;
  reach: string;
  type: string;
  traits: string;
  /** O que acontece se acertar. */
  effect: string;
  /** Um texto que não cabe nos campos acima fica como está. */
  notes?: string;
}
export type When = 'passiva' | 'livre' | '1' | '2' | '3' | 'reacao' | 'especial';
export const WHENS: readonly (readonly [When, string])[] = [
  ['passiva', 'Passiva'],
  ['1', 'Uma ação'],
  ['2', 'Duas ações'],
  ['3', 'Três ações'],
  ['livre', 'Ação livre'],
  ['reacao', 'Reação'],
  ['especial', 'Especial'],
];
export interface MonsterAbility {
  id: string;
  name: string;
  when: When;
  text: string;
  damage: string;
  roll?: string;
  uses?: number;
}
export interface Monster {
  id: string;
  name: string;
  level: number;
  size: string;
  kind: KindId;
  traits: string;
  /** Vazio numa criatura que não saiu do criador. */
  role: string;
  hp: string;
  initiative: string;
  stats: Record<string, string>;
  /** Características que o criador não conhece, para não se perderem. */
  others: Creature['stats'];
  senses: string;
  skills: string;
  languages: string;
  /** CD das habilidades. */
  dc: string;
  spells: string;
  /** A história, no fim da ficha. */
  notes: string;
  /** Lembretes do Mestre: não vão na ficha nem na imagem dela. */
  secret: string;
  /** O bando ou a campanha a que pertence. */
  group: string;
  attacks: MonsterAttack[];
  abilities: MonsterAbility[];
  resources?: Creature['resources'];
  portrait?: string;
}

const agile = (traits: string) => list(traits.toLowerCase()).includes('ágil');
function attackNotes(attack: MonsterAttack): string {
  if (attack.notes !== undefined) return attack.notes;
  const bonus = toNumber(attack.bonus) || 0;
  const step = agile(attack.traits) ? 4 : 5;
  const reach = attack.reach.trim();
  const type = attack.type.trim();
  const traits = attack.traits.trim();
  const effect = attack.effect.trim().replace(/\.$/, '');
  return [
    `${attack.far ? 'Longe' : 'Corpo a corpo'}${reach && ` (${reach})`}.`,
    ` 2º ataque ${signed(bonus - step)}, 3º ${signed(bonus - 2 * step)}.`,
    type && ` ${capital(type)}.`,
    traits && ` ${capital(traits)}.`,
    effect && ` Se acertar: ${effect}.`,
  ].join('');
}
const ATTACK_NOTES =
  /^(Corpo a corpo|Longe)(?: \(([^)]+)\))?\. 2º ataque [+−]\d+, 3º [+−]\d+\.(?: (?!Se acertar)([^.]+)\.)?(?: (?!Se acertar)([^.]+)\.)?(?: Se acertar: (.+)\.)?$/;
function readAttack({ id, name, roll = '', damage = '', notes = '' }: CreatureAttack) {
  const bonus = signed(toNumber(roll.replace('1d20', '')) || 0);
  const lower = (text = '') => text.charAt(0).toLowerCase() + text.slice(1);
  const match = ATTACK_NOTES.exec(notes);
  const attack: MonsterAttack = {
    id,
    name,
    bonus,
    damage,
    far: match?.[1] === 'Longe',
    reach: match?.[2] ?? '',
    type: lower(match?.[3]),
    traits: lower(match?.[4]),
    effect: match?.[5] ?? '',
  };
  // Só vale abrir em campos o que volta igual.
  return match && attackNotes(attack) === notes ? attack : { ...attack, notes };
}
const COSTS: Partial<Record<When, string>> = { '2': '(2 ações)', '3': '(3 ações)' };
function readAbility(ability: CreatureAttack): MonsterAbility {
  const { id, name, type, notes = '', damage = '', roll, uses } = ability;
  const cost = /^\((2|3) ações\) ?/.exec(notes);
  const free = /^\(ação livre\) ?/.exec(notes);
  const when: When =
    type === 'passiva' || type === 'reacao'
      ? type
      : type === 'especial'
        ? free
          ? 'livre'
          : 'especial'
        : ((cost?.[1] as '2' | '3' | undefined) ?? '1');
  const prefix = when === 'livre' ? free : type ? null : cost;
  return {
    id,
    name,
    when,
    text: notes.slice(prefix?.[0].length ?? 0),
    damage,
    ...(roll && { roll }),
    ...(uses && { uses }),
  };
}
function writeAbility({ id, name, when, text, damage, roll, uses }: MonsterAbility) {
  const prefix = when === 'livre' ? '(ação livre)' : COSTS[when];
  const notes = [prefix, text.trim()].filter(Boolean).join(' ');
  return {
    id,
    name: name.trim() || 'Habilidade',
    ...(when === 'livre'
      ? { type: 'especial' as const }
      : (when === 'passiva' || when === 'reacao' || when === 'especial') && { type: when }),
    ...(uses && { uses }),
    ...(roll && { roll }),
    ...(damage.trim() && { damage: damage.trim().replace(/\s/g, '').replace(/−/g, '-') }),
    ...(notes && { notes }),
  };
}

/** O que cabe numa característica do bestiário. */
const STAT_MAX = 60;
const SECTIONS = {
  Sentidos: 'senses',
  Perícias: 'skills',
  Idiomas: 'languages',
  Magias: 'spells',
  Habilidades: 'dc',
  Papel: 'role',
  Grupo: 'group',
  'Notas do mestre': 'secret',
} as const;
const isSection = (label: string | undefined): label is keyof typeof SECTIONS =>
  label !== undefined && label in SECTIONS;
const isDefense = (label: string | undefined): label is (typeof DEFENSES)[number] =>
  DEFENSES.some((one) => one === label);

/** A criatura do bestiário aberta nos campos do criador. */
export function readMonster(creature: Creature): Monster {
  const stats: Record<string, string> = Object.fromEntries(STAT_LABELS.map((one) => [one, '']));
  const others: Creature['stats'] = [];
  for (const stat of creature.stats) {
    if (stat.label === 'Nível') continue;
    if (STAT_LABELS.includes(stat.label)) stats[stat.label] = stat.value;
    else others.push(stat);
  }
  const text = {
    senses: '',
    skills: '',
    languages: '',
    spells: '',
    dc: '',
    role: '',
    group: '',
    secret: '',
  };
  const rest: string[] = [];
  for (const paragraph of (creature.text ?? '').split(/\n{2,}/)) {
    const [, label, value = ''] = /^\*\*([^*]+):\*\* ?([\s\S]*)$/.exec(paragraph.trim()) ?? [];
    if (isSection(label) && !text[SECTIONS[label]]) {
      // As notas são texto corrido: o ponto final é da pessoa.
      text[SECTIONS[label]] =
        SECTIONS[label] === 'secret' ? value.trim() : value.trim().replace(/\.$/, '');
    } else if (isDefense(label) && !stats[label] && value.length > STAT_MAX) {
      stats[label] = value.trim().replace(/\.$/, '');
    } else if (paragraph.trim()) rest.push(paragraph.trim());
  }
  const isAttack = ({ roll, type, uses }: CreatureAttack) =>
    !type && !uses && /^1d20[+-]\d+$/.test(roll ?? '');
  return {
    id: creature.id,
    name: creature.name,
    level: creatureLevel(creature),
    size: creature.kind?.split('·')[1]?.trim() || 'Médio',
    kind: kindOf(creature),
    traits: creatureTraits(creature).join(', '),
    role: ROLES.find(({ name }) => name === text.role)?.id ?? '',
    hp: String(creature.hp),
    initiative: creature.initiative ?? '',
    stats,
    others,
    senses: text.senses,
    skills: text.skills,
    languages: text.languages,
    dc: text.dc.replace(/^CD /, ''),
    spells: text.spells,
    notes: rest.join('\n\n'),
    secret: text.secret,
    group: text.group,
    attacks: creature.attacks.filter(isAttack).map(readAttack),
    abilities: creature.attacks.filter((one) => !isAttack(one)).map(readAbility),
    ...(creature.resources && { resources: creature.resources }),
    ...(creature.portrait && { portrait: creature.portrait }),
  };
}

/** "8" vira "+8" onde o livro usa sinal; "16 (18 com escudo)" fica como está. */
const statValue = (label: string, value: string) => {
  const text = value.trim();
  if (!SIGNED.has(label)) return text;
  return text.replace(/^([+−-]?)(\d+)/, (_, sign: string, digits: string) =>
    signed(Number(digits) * (sign === '−' || sign === '-' ? -1 : 1)),
  );
};
/** De volta para o bestiário. Os números que a pessoa ainda está escrevendo viram o possível. */
export function writeMonster(monster: Monster): Creature {
  const level = String(monster.level).replace('-', '−');
  const long: string[] = [];
  const stats = [{ label: 'Nível', value: level }];
  for (const label of STAT_LABELS) {
    const value = statValue(label, monster.stats[label] ?? '');
    if (!value) continue;
    // Uma lista comprida não cabe na característica: vai para o texto.
    if (value.length > STAT_MAX) long.push(`**${label}:** ${value.replace(/\.$/, '')}.`);
    else stats.push({ label, value });
  }
  const start = `Nível ${level} · ${monster.size}`;
  const traits = list(monster.traits.toLowerCase());
  while (`${start} · ${traits.join(', ')}`.length > STAT_MAX) traits.pop();
  const section = (label: string, value: string) =>
    value.trim()
      ? [
          `**${label}:** ${value
            .trim()
            .replace(/\n{2,}/g, '\n')
            .replace(/\.$/, '')}.`,
        ]
      : [];
  const text = [
    ...section('Papel', ROLES.find(({ id }) => id === monster.role)?.name ?? ''),
    ...section('Grupo', monster.group),
    ...section('Sentidos', monster.senses),
    ...section('Perícias', monster.skills),
    ...section('Idiomas', monster.languages),
    ...section('Habilidades', monster.dc.trim() && `CD ${monster.dc.trim()}`),
    ...long,
    ...section('Magias', monster.spells),
    ...(monster.secret.trim()
      ? [`**Notas do mestre:** ${monster.secret.trim().replace(/\n{2,}/g, '\n')}`]
      : []),
    ...(monster.notes.trim() ? [monster.notes.trim()] : []),
  ].join('\n\n');
  const perception = /^[+−-]?\d+/.exec(monster.stats.Percepção?.trim() ?? '')?.[0];
  const initiative = monster.initiative.trim() || (perception && signed(toNumber(perception)));
  return {
    id: monster.id,
    name: monster.name.trim() || 'Monstro sem nome',
    kind: [start, traits.join(', ')].filter(Boolean).join(' · '),
    hp: Math.max(1, Math.round(Number(monster.hp)) || 1),
    ...(initiative && { initiative }),
    stats: [...stats, ...monster.others],
    attacks: [
      ...monster.attacks.map((attack) => {
        const bonus = toNumber(attack.bonus) || 0;
        const damage = attack.damage.replace(/\s/g, '').replace(/−/g, '-');
        return {
          id: attack.id,
          name: attack.name.trim() || 'Ataque',
          roll: `1d20${bonus < 0 ? bonus : `+${bonus}`}`,
          ...(damage && { damage }),
          notes: attackNotes(attack),
        };
      }),
      ...monster.abilities.map(writeAbility),
    ].slice(0, CREATURE_ATTACK_LIMIT),
    ...(monster.resources && { resources: monster.resources }),
    ...(monster.portrait && { portrait: monster.portrait }),
    ...(text && { text }),
  };
}

// ---------- Habilidades prontas ----------

interface Context {
  level: number;
  dc: number;
  element: string;
  /** Dano em área à vontade, em área de vez em quando, e de um aperto. */
  area: string;
  burst: string;
  squeeze: string;
}
interface Ready {
  id: string;
  name: string;
  when: When;
  kinds?: readonly KindId[];
  roles?: readonly string[];
  text: (context: Context) => string;
  damage?: (context: Context) => string;
}
const dice = (average: number, die = 6) =>
  `${Math.max(1, Math.round(average / ((die + 1) / 2)))}d${die}`;
export const READY: readonly Ready[] = [
  {
    id: 'sopro',
    name: 'Sopro',
    when: '2',
    kinds: ['Dragão', 'Elemental', 'Monstruosidade'],
    text: (c) =>
      `Cone de 9 m: ${c.burst} de ${c.element}, Reflexos básico CD ${c.dc}. Só de novo depois de 1d4 rodadas.`,
    damage: (c) => c.burst,
  },
  {
    id: 'explosao',
    name: 'Explosão ao Morrer',
    when: 'passiva',
    kinds: ['Elemental', 'Gosma', 'Constructo', 'Planta'],
    text: (c) =>
      `Ao morrer, explode em 3 m: ${c.area} de ${c.element}, Reflexos básico CD ${c.dc}.`,
    damage: (c) => c.area,
  },
  {
    id: 'aura',
    name: 'Aura Terrível',
    when: 'passiva',
    kinds: ['Morto-vivo', 'Ínfero', 'Aberração', 'Dragão'],
    text: (c) =>
      `Aura de 9 m, emoção, medo, mental. Quem entra: Vontade CD ${c.dc - 2} ou amedrontado 1 (2 em falha crítica). Depois, imune por 1 minuto.`,
  },
  {
    id: 'regeneracao',
    name: 'Regeneração',
    when: 'passiva',
    kinds: ['Monstruosidade', 'Morto-vivo', 'Planta', 'Aberração', 'Gigante'],
    text: (c) =>
      `Recupera ${Math.max(2, Math.round(c.level * 2.5))} PV por turno e não morre enquanto ela funciona. Fogo ou ácido desliga por 1 rodada.`,
  },
  {
    id: 'investida',
    name: 'Investida Brutal',
    when: '2',
    kinds: ['Besta', 'Gigante', 'Monstruosidade', 'Dragão'],
    roles: ['bruto', 'tanque'],
    text: (c) =>
      `Anda duas vezes e dá um Golpe. Se andou 6 m ou mais, o alvo faz Fortitude CD ${c.dc} ou cai.`,
  },
  {
    id: 'grupo',
    name: 'Tática de Grupo',
    when: 'passiva',
    kinds: ['Besta', 'Humanoide', 'Fada'],
    text: (c) =>
      `Causa mais ${dice(Math.max(3, c.level + 2))} em quem está ao alcance de um aliado dele.`,
  },
  {
    id: 'sombra',
    name: 'Passo Sombrio',
    when: '1',
    kinds: ['Fada', 'Ínfero', 'Morto-vivo', 'Humanoide'],
    roles: ['furtivo', 'atirador'],
    text: () => 'Some e aparece a até 9 m, em penumbra ou escuridão. Pode se Esconder no fim.',
  },
  {
    id: 'veneno',
    name: 'Veneno Traiçoeiro',
    when: 'passiva',
    kinds: ['Besta', 'Planta', 'Gosma', 'Monstruosidade'],
    text: (c) =>
      `Fortitude CD ${c.dc}, até 6 rodadas. Estágio 1: ${dice(c.level + 3)} de veneno. Estágio 2: o mesmo e enfraquecido 1. Estágio 3: o mesmo, enfraquecido 1 e desajeitado 1.`,
    damage: (c) => dice(c.level + 3),
  },
  {
    id: 'agarra',
    name: 'Agarrar e Esmagar',
    when: '1',
    kinds: ['Aberração', 'Monstruosidade', 'Planta', 'Gosma', 'Gigante'],
    text: (c) =>
      `Em quem já está agarrado: ${c.squeeze} de esmagamento, Fortitude básico CD ${c.dc}.`,
    damage: (c) => c.squeeze,
  },
  {
    id: 'mente',
    name: 'Rajada Mental',
    when: '2',
    kinds: ['Aberração', 'Celestial', 'Fada'],
    roles: ['conjurador'],
    text: (c) =>
      `Cone de 9 m: ${c.area} mental, Vontade básico CD ${c.dc}. Falha crítica: atordoado 1.`,
    damage: (c) => c.area,
  },
  {
    id: 'clarao',
    name: 'Clarão Sagrado',
    when: '2',
    kinds: ['Celestial'],
    text: (c) =>
      `Explosão de 6 m: ${c.area} de espírito, Reflexos básico CD ${c.dc}. Falha crítica: cego por 1 rodada.`,
    damage: (c) => c.area,
  },
  {
    id: 'drena',
    name: 'Drenar Vida',
    when: '1',
    kinds: ['Morto-vivo', 'Ínfero'],
    text: (c) =>
      `Em quem ele feriu neste turno: Fortitude CD ${c.dc} ou drenado 1. Ele recupera ${Math.max(3, c.level * 2)} PV.`,
  },
  {
    id: 'magia',
    name: 'Conjuração',
    when: 'passiva',
    roles: ['conjurador'],
    text: (c) =>
      `Magias inatas ou preparadas, CD ${c.dc}, ataque ${signed(c.dc - 8)}, até o ${Math.max(1, Math.min(10, Math.ceil(c.level / 2)))}º círculo.`,
  },
  {
    id: 'resiste',
    name: 'Resistência à Magia',
    when: 'passiva',
    kinds: ['Ínfero', 'Celestial', 'Fada', 'Constructo'],
    text: () => '+1 de estado em salvaguardas contra magia.',
  },
  {
    id: 'reage',
    name: 'Golpe Reativo',
    when: 'reacao',
    kinds: ['Humanoide', 'Gigante', 'Constructo'],
    roles: ['tanque'],
    text: () =>
      'Quando alguém ao alcance anda, manuseia algo ou ataca à distância, dá um Golpe. No crítico, interrompe.',
  },
  {
    id: 'frenesi',
    name: 'Frenesi',
    when: '1',
    kinds: ['Besta', 'Monstruosidade', 'Ínfero'],
    roles: ['bruto'],
    text: () =>
      'Uma vez por turno, depois de ferir alguém, anda ou dá um Golpe com −2 no lugar da penalidade normal.',
  },
  {
    id: 'camuflagem',
    name: 'Camuflagem',
    when: 'passiva',
    kinds: ['Planta', 'Constructo', 'Elemental', 'Gosma', 'Besta'],
    text: () => 'Parado, se confunde com o ambiente e não parece uma criatura.',
  },
  {
    id: 'reforcos',
    name: 'Chamar Reforços',
    when: '2',
    kinds: ['Humanoide', 'Ínfero', 'Morto-vivo', 'Fada'],
    roles: ['chefe'],
    text: (c) =>
      `Uma vez por dia, 1d4 aliados bem mais fracos (nível ${String(Math.max(-1, c.level - 4)).replace('-', '−')}) chegam no fim da rodada.`,
  },
];

const row = (rows: number[][], level: number) =>
  rows[Math.max(0, Math.min(rows.length - 1, level + 1))] ?? [];
const cell = (rows: number[][], level: number, column: number) => row(rows, level)[column] ?? 0;
function contextOf(monster: Monster, element: string): Context {
  const { level } = monster;
  return {
    level,
    dc: Number(monster.dc) || cell(DCS, level, 1),
    element,
    area: dice(cell(AREA, level, 0)),
    burst: dice(cell(AREA, level, 1)),
    squeeze: dice(cell(DAMAGE, level, 2) * 0.7),
  };
}
/** Uma habilidade pronta, com os números deste monstro. */
export function readyAbility(readyId: string, monster: Monster, element?: string): MonsterAbility {
  const ready = READY.find(({ id }) => id === readyId) as Ready;
  const context = contextOf(monster, element ?? kindData(monster.kind).elements[0] ?? 'fogo');
  return {
    id: `pronta-${ready.id}`,
    name: ready.name,
    when: ready.when,
    text: ready.text(context),
    damage: ready.damage?.(context) ?? '',
  };
}

// ---------- Números ----------

/** Dados e bônus que dão, na média, o dano da tabela. */
function strike(level: number, column: number): string {
  const target = cell(DAMAGE, level, column);
  const count = level < 4 ? 1 : level < 12 ? 2 : level < 19 ? 3 : 4;
  let die = [12, 10, 8, 6][column] ?? 6;
  while (die > 4 && (count * (die + 1)) / 2 > target) die -= 2;
  const plus = Math.max(0, Math.round(target - (count * (die + 1)) / 2));
  return `${count}d${die}${plus ? `+${plus}` : ''}`;
}
/** Põe todos os números no lugar para o nível e o papel. Nomes e textos escritos à mão ficam. */
export function rebuild(monster: Monster, level = monster.level, roleId = monster.role): Monster {
  const role = roleOf(roleId);
  const kind = kindData(monster.kind);
  const dc = cell(DCS, level, role.dc);
  const saves = row(SAVES, level);
  const mind = (kind.attributes[3] ?? 0) >= (kind.attributes[5] ?? 0) ? 3 : 5;
  const main = role.quick ? 1 : role.caster ? mind : 0;
  const boost = role.quick ? 4 : role.caster ? 6 : 2;
  const [, high = 0, middle = 0, low = 0] = row(ATTRIBUTES, level);
  const attributes = [0, 0, 0, 0, 0, 0];
  kind.attributes
    .map((lean, index) => ({ lean: lean + (index === main ? boost : 0), index }))
    .sort((a, b) => b.lean - a.lean)
    .forEach(({ lean, index }, place) => {
      attributes[index] =
        lean <= -4 ? -4 : lean < -1 ? Math.max(-3, lean) : ([high, middle, middle][place] ?? low);
    });
  const next: Monster = {
    ...monster,
    level,
    role: role.id,
    hp: String(Math.round(cell(HP, level, role.hp) * (role.id === 'chefe' ? 1.1 : 1))),
    dc: String(dc),
    stats: {
      ...monster.stats,
      CA: String(cell(ARMOR, level, role.armor)),
      Fortitude: signed(saves[role.saves[0]] ?? 0),
      Reflexos: signed(saves[role.saves[1]] ?? 0),
      Vontade: signed(saves[role.saves[2]] ?? 0),
      Percepção: signed(saves[role.quick ? 1 : 2] ?? 0),
      ...Object.fromEntries(
        ATTRIBUTE_LABELS.map((label, index) => [label, signed(attributes[index] ?? 0)]),
      ),
    },
    initiative: signed(saves[role.quick ? 1 : 2] ?? 0),
    skills: [
      `${role.quick ? 'Furtividade' : 'Atletismo'} ${signed(cell(SKILLS, level, 1))}`,
      `${role.caster ? 'Arcanismo' : (attributes[5] ?? 0) > (attributes[3] ?? 0) ? 'Intimidação' : 'Acrobatismo'} ${signed(cell(SKILLS, level, 2))}`,
    ].join(', '),
  };
  const top = cell(WEAKNESS, level, 0);
  const resize = (text: string | undefined, value: number) =>
    (text ?? '').replace(/\d+/g, String(value));
  next.stats.Fraquezas = resize(monster.stats.Fraquezas, Math.max(2, Math.ceil(top * 0.75)));
  next.stats.Resistências = resize(monster.stats.Resistências, Math.max(1, Math.ceil(top / 2)));
  next.attacks = monster.attacks.map((attack, index) => {
    // O raio do conjurador acerta com a magia, não com o braço.
    const spell = role.caster && index > 0 && index === monster.attacks.length - 1;
    const bonus = spell ? dc - 8 : cell(ATTACKS, level, role.attack);
    return {
      ...attack,
      bonus: signed(bonus),
      damage: strike(level, Math.min(3, role.damage + (index ? 1 : 0))),
      ...(attack.notes !== undefined && {
        notes: shiftText(attack.notes, bonus - (toNumber(attack.bonus) || 0)),
      }),
    };
  });
  // Uma habilidade pronta que ninguém reescreveu acompanha o nível.
  next.abilities = monster.abilities.map((ability) => {
    const ready = READY.find(({ name }) => name === ability.name);
    const element =
      ready && ELEMENTS.find((one) => ready.text(contextOf(monster, one)) === ability.text);
    if (!ready || !element) return ability;
    const { text, damage } = readyAbility(ready.id, next, element);
    return { ...ability, text, damage };
  });
  return next;
}
const ELEMENTS = [...new Set(KIND_IDS.flatMap((id) => kindData(id).elements))];

// ---------- Gerador ----------

/** Troca os traços do tipo antigo pelos do novo e deixa os que a pessoa pôs. */
export function changeKind(monster: Monster, kind: KindId): Monster {
  const old = new Set(list(kindData(monster.kind).traits));
  const own = list(monster.traits.toLowerCase()).filter((trait) => !old.has(trait));
  return {
    ...monster,
    kind,
    traits: [...new Set([...list(kindData(kind).traits), ...own])].join(', '),
  };
}
export const randomName = (kind: KindId | '', random = Math.random) => {
  const id = kind || pick(KIND_IDS, random);
  return `${pick(kindData(id).names, random)} ${pick(ENDINGS, random)}`;
};
function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)] as T;
}
export interface Wish {
  id: string;
  level: number;
  kind: KindId | '';
  role: string;
  name: string;
}
/** Um monstro sem nada escrito, já com os números do nível. */
export function blankMonster({ id, level, kind, role, name }: Wish): Monster {
  const chosen = kind || 'Monstruosidade';
  return rebuild({
    id,
    name: name.trim() || 'Monstro novo',
    level,
    size: 'Médio',
    kind: chosen,
    traits: kindData(chosen).traits,
    role: role || 'equilibrado',
    hp: '1',
    initiative: '',
    stats: { Deslocamento: '7,5 m' },
    others: [],
    senses: '',
    skills: '',
    languages: '',
    dc: '',
    spells: '',
    notes: '',
    secret: '',
    group: '',
    attacks: [
      {
        id: 'golpe-1',
        name: 'Golpe',
        bonus: '',
        damage: '',
        far: false,
        reach: '',
        type: 'esmagamento',
        traits: '',
        effect: '',
      },
    ],
    abilities: [],
  });
}
/** Um monstro inteiro; o que veio vazio é sorteado. */
export function generateMonster(wish: Wish, random = Math.random): Monster {
  const id = wish.kind || pick(KIND_IDS, random);
  const kind = kindData(id);
  const role = roleOf(wish.role || pick(ROLES, random).id);
  const element = pick(kind.elements, random);
  const fill = (text: string) => text.replace('*', element);
  const { level } = wish;
  const bigger = level >= 5 && random() < 0.5 ? 1 : 0;
  const size = kind.sizes[
    Math.min(kind.sizes.length - 1, Math.floor(random() * kind.sizes.length) + bigger)
  ] as string;

  const attacks = kind.attacks
    .map((one) => ({ one, order: random() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, 2)
    .map(({ one: [name, type, reach] }, index): MonsterAttack => ({
      id: `golpe-${index + 1}`,
      name,
      bonus: '',
      damage: '',
      far: false,
      reach: reach ?? '',
      type: fill(type),
      traits: name.startsWith('Garra') ? 'ágil' : '',
      effect: '',
    }));
  if (role.id === 'atirador') {
    const bow = id === 'Humanoide';
    attacks[0] = {
      ...(attacks[0] as MonsterAttack),
      name: bow ? 'Arco longo' : `Disparo de ${element}`,
      type: bow ? 'perfurante' : element,
      far: true,
      reach: '30 m',
      traits: '',
    };
  }
  if (role.caster) {
    attacks[Math.min(1, attacks.length)] = {
      id: 'golpe-2',
      name: `Raio de ${element}`,
      bonus: '',
      damage: '',
      far: true,
      reach: '36 m',
      type: element,
      traits: 'mágico',
      effect: '',
    };
  }

  const opposite = element === 'fogo' ? 'frio' : 'fogo';
  const weak = id !== 'Humanoide' && pick([opposite, 'ferro frio', 'prata', 'cortante'], random);
  const hard = id === 'Constructo' || role.id === 'tanque';
  const base = blankMonster({ ...wish, kind: id, role: role.id });
  const monster = rebuild({
    ...base,
    name: wish.name.trim() || randomName(id, random),
    size,
    stats: {
      ...base.stats,
      Deslocamento: pick(kind.speeds, random),
      Fraquezas: weak ? `${weak} 5` : '',
      Resistências: hard ? 'físico 5 (exceto adamante)' : '',
      Imunidades: fill(kind.immunities),
    },
    senses: kind.senses,
    languages: kind.languages,
    attacks,
    notes: pick(STORIES, random),
  });

  const fits = READY.filter(({ kinds }) => kinds?.includes(id)).map((one) => one.id);
  const suits = READY.filter(({ roles }) => roles?.includes(role.id)).map((one) => one.id);
  const wanted = level < 1 ? 1 : level < 6 ? 2 : level < 13 ? 3 : 4;
  const chosen = new Set<string>();
  if (suits.length) chosen.add(pick(suits, random));
  if (role.caster) chosen.add('magia');
  for (let left = 40; chosen.size < wanted && left > 0; left--) chosen.add(pick(fits, random));
  monster.abilities = [...chosen].map((ready) => readyAbility(ready, monster, element));
  return monster;
}
