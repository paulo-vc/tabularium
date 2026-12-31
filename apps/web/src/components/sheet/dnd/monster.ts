import {
  CREATURE_ATTACK_LIMIT,
  type AbilityType,
  type Creature,
  type CreatureAttack,
} from '@tabula/domain';
import type { Role, Wish } from '../monstros/system';
import monstersFile from './livro/monstros.json';
import { ABILITY_SHORT, ABILITIES, challenge, modifier, signed, type CreatureEntry } from './book';

/** A criatura aberta em campos, o gerador pelo Nível de Desafio e a conta do encontro. */

export const RATINGS = [0, 0.125, 0.25, 0.5, ...Array.from({ length: 30 }, (_, at) => at + 1)];
export const SIZES = ['Miúdo', 'Pequeno', 'Médio', 'Grande', 'Enorme', 'Imenso'];
export const SCORE_LABELS = ABILITIES.map((id) => ABILITY_SHORT[id]);

interface KindData {
  attacks: { name: string; type: string; reach: number }[];
  sizes: string[];
  /** Para onde cada atributo pende. */
  bends: number[];
  speeds: string[];
  senses: string;
  /** `*` é o elemento sorteado. */
  immune: string;
  conditionImmune: string;
  languages: string;
  elements: string[];
  names: string[];
}
const KINDS = monstersFile.kinds as Record<string, KindData>;
export const KIND_IDS = Object.keys(KINDS);
const kindData = (kind: string) => (KINDS[kind] ?? KINDS.Monstruosidade) as KindData;

export const ROLES: readonly Role[] = [
  { id: 'equilibrado', name: 'Equilibrado', text: 'Sem ponto fraco nem forte' },
  { id: 'bruto', name: 'Bruto', text: 'Muita vida e dano, fácil de acertar' },
  { id: 'tanque', name: 'Tanque', text: 'Difícil de ferir, bate pouco' },
  { id: 'furtivo', name: 'Furtivo', text: 'Rápido, dano alto, pouca vida' },
  { id: 'atirador', name: 'Atirador', text: 'Ataca de longe' },
  { id: 'conjurador', name: 'Conjurador', text: 'Magia forte, corpo fraco' },
  { id: 'chefe', name: 'Chefe', text: 'Aguenta um grupo inteiro' },
];
/** O que o papel muda: CA, vida, ataque e dano. */
const SHAPES: Record<string, readonly [ca: number, hp: number, attack: number, damage: number]> = {
  equilibrado: [0, 1, 0, 1],
  bruto: [-2, 1.3, 0, 1.2],
  tanque: [3, 1.05, 0, 0.75],
  furtivo: [1, 0.72, 1, 1.15],
  atirador: [0, 0.8, 1, 1],
  conjurador: [-1, 0.7, -1, 0.7],
  chefe: [1, 1.35, 1, 1.05],
};
const isQuick = (role: string) => role === 'furtivo' || role === 'atirador';

// ---------- Os números de cada ND ----------

const HP = [
  3, 9, 13, 22, 27, 45, 58, 78, 95, 112, 127, 136, 150, 160, 175, 185, 195, 205, 215, 228, 245, 255,
  270, 300, 330, 380, 430, 480, 510, 545, 580, 610, 640, 675,
];
const ATTACK = [
  2, 3, 4, 4, 4, 5, 5, 6, 7, 7, 7, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15, 16, 17,
  17, 17, 18, 18, 19, 19,
];
const EXPERIENCE = [
  10, 25, 50, 100, 200, 450, 700, 1100, 1800, 2300, 2900, 3900, 5000, 5900, 7200, 8400, 10000,
  11500, 13000, 15000, 18000, 20000, 22000, 25000, 33000, 41000, 50000, 62000, 75000, 90000, 105000,
  120000, 135000, 155000,
];
const rowOf = (cr: number) => Math.max(0, RATINGS.indexOf(cr));
export const experienceOf = (cr: number) => EXPERIENCE[rowOf(cr)] ?? 0;
const thousands = (value: number) => value.toLocaleString('pt-BR');

function numbersOf(cr: number) {
  const row = rowOf(cr);
  const attack = ATTACK[row] ?? 2;
  return {
    ca: cr < 1 ? 12 : Math.round(12.5 + 0.4 * cr),
    hp: HP[row] ?? 3,
    attack,
    dc: Math.max(10, 8 + attack),
    /** O dano por rodada. */
    damage: cr === 0 ? 1 : cr < 1 ? ([0, 3, 5, 7][row] ?? 1) : 6 * cr + 5,
    proficiency: cr < 1 ? 2 : 2 + Math.floor((cr - 1) / 4),
  };
}

export const averageDamage = (text: string) => {
  let sum = 0;
  for (const [, minus, count, die, flat] of text
    .replace(/−/g, '-')
    .matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/g)) {
    const value = die ? ((Number(count) || 1) * (Number(die) + 1)) / 2 : Number(flat);
    sum += minus === '-' ? -value : value;
  }
  return Math.max(0, sum);
};
/** O ND que a CA, a vida, o ataque e o dano por rodada sugerem. */
export function estimateRating(monster: Monster): number | null {
  const counts = attackCounts(monster);
  const damage = monster.attacks.reduce(
    (sum, attack, index) => sum + averageDamage(attack.damage) * (counts[index] ?? 0),
    0,
  );
  if (!damage) return null;
  const closest = (read: (numbers: ReturnType<typeof numbersOf>) => number, value: number) => {
    const distances = RATINGS.map((cr) =>
      Math.abs(Math.log((read(numbersOf(cr)) + 1) / (value + 1))),
    );
    return distances.indexOf(Math.min(...distances));
  };
  const number = (text: string) => Number.parseInt(text.replace('−', '-'), 10) || 0;
  let defense = closest((numbers) => numbers.hp, number(monster.hp));
  let offense = closest((numbers) => numbers.damage, damage);
  defense += Math.trunc((number(monster.ca) - numbersOf(RATINGS[defense] ?? 0).ca) / 2);
  const best = Math.max(
    ...monster.attacks.filter((_, index) => counts[index]).map(({ bonus }) => number(bonus)),
  );
  offense += Math.trunc((best - numbersOf(RATINGS[offense] ?? 0).attack) / 2);
  const middle = Math.round((Math.max(0, defense) + Math.max(0, offense)) / 2);
  return RATINGS[Math.min(33, middle)] ?? null;
}

// ---------- A criatura aberta em campos ----------

export interface MonsterAttack {
  id: string;
  name: string;
  bonus: string;
  damage: string;
  type: string;
  reach: string;
  effect: string;
  /** Um texto que não cabe nos campos acima fica como está. */
  notes?: string;
}
export type When = 'passiva' | 'acao' | 'bonus' | 'reacao' | 'lendaria';
export const WHENS: readonly (readonly [When, string])[] = [
  ['passiva', 'Passiva'],
  ['acao', 'Ação'],
  ['bonus', 'Ação bônus'],
  ['reacao', 'Reação'],
  ['lendaria', 'Ação lendária'],
];
export interface MonsterAbility {
  id: string;
  name: string;
  when: When;
  text: string;
  damage?: string;
  roll?: string;
  uses?: number;
}
export interface Monster {
  id: string;
  name: string;
  cr: number;
  size: string;
  kind: string;
  alignment: string;
  role: string;
  group: string;
  hp: string;
  hitDice: string;
  /** "15 (couro, escudo)" */
  ca: string;
  initiative: string;
  speed: string;
  /** FOR, DES, CON, INT, SAB e CAR. */
  scores: string[];
  saves: string;
  skills: string;
  senses: string;
  languages: string;
  vulnerable: string;
  resistant: string;
  immune: string;
  conditionImmune: string;
  /** CD das habilidades. */
  dc: string;
  spells: string;
  notes: string;
  secret: string;
  attacks: MonsterAttack[];
  abilities: MonsterAbility[];
  others: Creature['stats'];
  resources?: Creature['resources'];
  portrait?: string;
}

/** O que cabe numa característica do bestiário. */
const STAT_MAX = 60;
/** Características em linha; as compridas vão para o texto, com o mesmo nome. */
const STATS = {
  Resistências: 'saves',
  Perícias: 'skills',
  Sentidos: 'senses',
  'Vulnerável a': 'vulnerable',
  'Resistente a': 'resistant',
  'Imune a': 'immune',
  'Imune a condições': 'conditionImmune',
} as const;
const SECTIONS = {
  ...STATS,
  Idiomas: 'languages',
  Habilidades: 'dc',
  'Dados de vida': 'hitDice',
  Magias: 'spells',
  Papel: 'role',
  Grupo: 'group',
  'Notas do mestre': 'secret',
} as const;
type Section = (typeof SECTIONS)[keyof typeof SECTIONS];
const sectionOf = (label = ''): Section | undefined => (SECTIONS as Record<string, Section>)[label];
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const bare = (text: string) => text.trim().replace(/\.$/, '');

export const ratingOf = (creature: Creature): number => {
  const written = creature.stats.find(({ label }) => label === 'ND')?.value ?? '';
  const [, top = '0', bottom = '1'] = /^(\d+)(?:\/(\d+))?/.exec(written.trim()) ?? [];
  const value = Number(top) / Number(bottom);
  return RATINGS.includes(value) ? value : 0;
};
export const kindOf = (creature: Creature): string =>
  KIND_IDS.find((kind) => creature.kind?.startsWith(kind)) ?? 'Monstruosidade';

const reachWord = (reach: string) =>
  reach.includes('/') || Number.parseFloat(reach.replace(',', '.')) > 4.5 ? 'distância' : 'alcance';
function attackNotes({ type, reach, effect, notes }: MonsterAttack): string {
  if (notes !== undefined) return notes;
  const start = [type.trim(), reach.trim() && `${reachWord(reach.trim())} ${reach.trim()}`]
    .filter(Boolean)
    .join(', ');
  return [start, effect.trim() && `${capital(bare(effect))}.`].filter(Boolean).join('. ');
}
function readAttack(attack: CreatureAttack): MonsterAttack {
  const { id, name, roll = '', damage = '', notes = '' } = attack;
  const [, type = '', reach = '', effect = ''] =
    /^([^.]*?)(?:(?:^|, )(?:alcance|distância) ([^.]+?))?(?:(?:^|\. )([A-ZÀ-Ú].*)\.)?$/s.exec(
      notes,
    ) ?? [];
  const read: MonsterAttack = {
    id,
    name,
    bonus: signed(Number(roll.replace('1d20', '')) || 0),
    damage,
    type,
    reach,
    effect: effect.charAt(0).toLowerCase() + effect.slice(1),
  };
  // Só vale abrir em campos o que volta igual.
  return attackNotes(read) === notes ? read : { ...read, type: '', reach: '', effect: '', notes };
}

const PREFIX = { bonus: '(ação bônus)', lendaria: '(lendária)' } as const;
const TYPES: Partial<Record<When, AbilityType>> = {
  passiva: 'passiva',
  bonus: 'especial',
  reacao: 'reacao',
  lendaria: 'especial',
};
function readAbility({
  id,
  name,
  type,
  notes = '',
  damage,
  roll,
  uses,
}: CreatureAttack): MonsterAbility {
  const special = (['bonus', 'lendaria'] as const).find(
    (one) => type === 'especial' && notes.startsWith(PREFIX[one]),
  );
  return {
    id,
    name,
    when: special ?? (type === 'passiva' || type === 'reacao' ? type : 'acao'),
    text: special ? notes.slice(PREFIX[special].length).trim() : notes,
    ...(damage && { damage }),
    ...(roll && { roll }),
    ...(uses && { uses }),
  };
}
const diceText = (text: string) => text.replace(/\s/g, '').replace(/−/g, '-');
function writeAbility({ id, name, when, text, damage, roll, uses }: MonsterAbility) {
  const prefix = when === 'bonus' || when === 'lendaria' ? PREFIX[when] : '';
  const notes = [prefix, text.trim()].filter(Boolean).join(' ');
  const type = TYPES[when];
  return {
    id,
    name: name.trim() || 'Habilidade',
    ...(type && { type }),
    ...(uses && { uses }),
    ...(roll && { roll }),
    ...(damage?.trim() && { damage: diceText(damage) }),
    ...(notes && { notes }),
  };
}

export function readMonster(creature: Creature): Monster {
  const monster: Monster = {
    id: creature.id,
    name: creature.name,
    cr: ratingOf(creature),
    kind: kindOf(creature),
    size: 'Médio',
    alignment: '',
    role: '',
    group: '',
    hp: String(creature.hp),
    hitDice: '',
    ca: '',
    initiative: creature.initiative ?? '',
    speed: '',
    scores: SCORE_LABELS.map(() => '10'),
    saves: '',
    skills: '',
    senses: '',
    languages: '',
    vulnerable: '',
    resistant: '',
    immune: '',
    conditionImmune: '',
    dc: '',
    spells: '',
    notes: '',
    secret: '',
    attacks: [],
    abilities: [],
    others: [],
    ...(creature.resources && { resources: creature.resources }),
    ...(creature.portrait && { portrait: creature.portrait }),
  };
  // "Humanoide pequeno, neutro e mau"
  const [body = '', ...rest] = (creature.kind ?? '').split(', ');
  monster.size = SIZES.find((size) => body.toLowerCase().includes(size.toLowerCase())) ?? 'Médio';
  monster.alignment = rest.filter((one) => !one.startsWith('ND ')).join(', ');
  for (const stat of creature.stats) {
    const at = SCORE_LABELS.indexOf(stat.label);
    const line = (STATS as Record<string, (typeof STATS)[keyof typeof STATS]>)[stat.label];
    if (stat.label === 'ND') continue;
    if (at >= 0) monster.scores[at] = /^\d+/.exec(stat.value)?.[0] ?? '10';
    else if (stat.label === 'CA') monster.ca = stat.value;
    else if (stat.label === 'Deslocamento') monster.speed = stat.value;
    else if (line) monster[line] = stat.value;
    else monster.others.push(stat);
  }
  const notes: string[] = [];
  for (const paragraph of (creature.text ?? '').split(/\n{2,}/)) {
    const [, label, value = ''] = /^\*\*([^*]+):\*\* ?([\s\S]*)$/.exec(paragraph.trim()) ?? [];
    const section = sectionOf(label);
    if (section && !monster[section]) {
      monster[section] = section === 'secret' ? value.trim() : bare(value);
    } else if (paragraph.trim()) notes.push(paragraph.trim());
  }
  monster.role = ROLES.find(({ name }) => name === monster.role)?.id ?? '';
  monster.dc = monster.dc.replace(/^CD /, '');
  monster.notes = notes.join('\n\n');
  const isAttack = ({ roll, type, uses }: CreatureAttack) =>
    !type && !uses && /^1d20[+-]\d+$/.test(roll ?? '');
  monster.attacks = creature.attacks.filter(isAttack).map(readAttack);
  monster.abilities = creature.attacks.filter((one) => !isAttack(one)).map(readAbility);
  return monster;
}

/** O sinal que as rolagens entendem. */
export const minus = (text: string) => text.replace('−', '-');

export function writeMonster(monster: Monster): Creature {
  const sections: string[] = [];
  const section = (label: string, value: string) => {
    if (value.trim()) sections.push(`**${label}:** ${bare(value).replace(/\n{2,}/g, '\n')}.`);
  };
  section('Papel', ROLES.find(({ id }) => id === monster.role)?.name ?? '');
  section('Grupo', monster.group);
  section('Dados de vida', monster.hitDice);
  const stats = [
    { label: 'CA', value: monster.ca },
    { label: 'Deslocamento', value: monster.speed },
    ...SCORE_LABELS.map((label, index) => {
      const score = Number(monster.scores[index]) || 10;
      return { label, value: `${score} (${signed(modifier(score))})` };
    }),
  ];
  for (const [label, key] of Object.entries(STATS)) {
    // Uma lista comprida não cabe na característica: vai para o texto.
    if (monster[key].trim().length > STAT_MAX) section(label, monster[key]);
    else stats.push({ label, value: monster[key] });
  }
  stats.push({
    label: 'ND',
    value: `${challenge(monster.cr)} (${thousands(experienceOf(monster.cr))} XP)`,
  });
  section('Idiomas', monster.languages);
  section('Habilidades', monster.dc.trim() && `CD ${monster.dc.trim()}`);
  section('Magias', monster.spells);
  if (monster.secret.trim()) {
    sections.push(`**Notas do mestre:** ${monster.secret.trim().replace(/\n{2,}/g, '\n')}`);
  }
  if (monster.notes.trim()) sections.push(monster.notes.trim());
  const kind = [`${monster.kind} · ${monster.size}`, monster.alignment.trim()];
  const initiative = monster.initiative.trim() || signed(modifier(Number(monster.scores[1]) || 10));
  return {
    id: monster.id,
    name: monster.name.trim() || 'Monstro sem nome',
    kind: kind.filter(Boolean).join(', ').slice(0, STAT_MAX),
    hp: Math.max(1, Math.round(Number(monster.hp)) || 1),
    initiative: minus(initiative),
    stats: [
      ...stats
        .map(({ label, value }) => ({ label, value: value.trim().slice(0, STAT_MAX) }))
        .filter(({ value }) => value),
      ...monster.others,
    ].slice(0, 16),
    attacks: [
      ...monster.attacks.map((attack) => {
        const bonus = Number(attack.bonus.replace('−', '-')) || 0;
        const damage = diceText(attack.damage);
        const notes = attackNotes(attack);
        return {
          id: attack.id,
          name: attack.name.trim() || 'Ataque',
          roll: `1d20${bonus < 0 ? bonus : `+${bonus}`}`,
          ...(damage && { damage }),
          ...(notes && { notes }),
        };
      }),
      ...monster.abilities.map(writeAbility),
    ].slice(0, CREATURE_ATTACK_LIMIT),
    ...(monster.resources && { resources: monster.resources }),
    ...(monster.portrait && { portrait: monster.portrait }),
    ...(sections.length > 0 && { text: sections.join('\n\n') }),
  };
}

// ---------- Habilidades prontas ----------

interface Context {
  cr: number;
  dc: string;
  hp: number;
  element: string;
  /** Dados de área, menor e maior, e o dano de um golpe extra. */
  area: string;
  wide: string;
  hit: string;
}
interface Ready {
  id: string;
  name: string;
  when: When;
  kinds?: string[];
  roles?: string[];
  text: (context: Context) => string;
}
const diceFor = (average: number, die: number) =>
  `${Math.max(1, Math.round(average / ((die + 1) / 2)))}d${die}`;
const circleOf = (cr: number) => Math.max(1, Math.min(9, Math.ceil(cr / 2)));

export const READY: readonly Ready[] = [
  {
    id: 'sopro',
    name: 'Sopro',
    when: 'acao',
    kinds: ['Dragão', 'Elemental', 'Monstruosidade'],
    text: ({ dc, wide, element }) =>
      `Volta com 5 ou 6 no d6. Cone de 9 m: Destreza CD ${dc}, ${wide} de ${element} ou metade.`,
  },
  {
    id: 'explode',
    name: 'Explosão ao Morrer',
    when: 'passiva',
    kinds: ['Elemental', 'Gosma', 'Constructo', 'Planta'],
    text: ({ dc, area, element }) =>
      `Ao morrer, explode em 3 m: Destreza CD ${dc}, ${area} de ${element} ou metade.`,
  },
  {
    id: 'aura',
    name: 'Aura Terrível',
    when: 'passiva',
    kinds: ['Morto-vivo', 'Ínfero', 'Aberração', 'Dragão'],
    text: ({ dc }) =>
      `Quem começa o turno a até 9 m e o vê: Sabedoria CD ${dc} ou amedrontado até o próximo turno. Se passar, imune por 24 horas.`,
  },
  {
    id: 'regeneracao',
    name: 'Regeneração',
    when: 'passiva',
    kinds: ['Monstruosidade', 'Morto-vivo', 'Planta', 'Aberração', 'Gigante'],
    text: ({ hp }) =>
      `Recupera ${Math.max(3, Math.round(hp / 10))} PV no começo do turno, se tiver ao menos 1. Fogo ou ácido desliga por um turno.`,
  },
  {
    id: 'investida',
    name: 'Investida Brutal',
    when: 'acao',
    kinds: ['Besta', 'Gigante', 'Monstruosidade', 'Dragão'],
    roles: ['bruto', 'tanque'],
    text: ({ dc, hit }) =>
      `Corre 6 m em linha reta e ataca: se acertar, mais ${hit}, e Força CD ${dc} ou o alvo cai.`,
  },
  {
    id: 'grupo',
    name: 'Tática de Grupo',
    when: 'passiva',
    kinds: ['Besta', 'Humanoide', 'Fada'],
    text: () => 'Vantagem no ataque se um aliado estiver a até 1,5 m do alvo.',
  },
  {
    id: 'sombra',
    name: 'Passo Sombrio',
    when: 'bonus',
    kinds: ['Fada', 'Ínfero', 'Morto-vivo', 'Humanoide'],
    roles: ['furtivo', 'atirador'],
    text: () => 'Teleporta até 9 m entre penumbra ou escuridão e pode se Esconder.',
  },
  {
    id: 'veneno',
    name: 'Veneno Traiçoeiro',
    when: 'passiva',
    kinds: ['Besta', 'Planta', 'Gosma', 'Monstruosidade'],
    text: ({ dc }) =>
      `Quem ele acerta faz Constituição CD ${dc} ou fica envenenado por 1 minuto, repetindo o teste no fim do turno.`,
  },
  {
    id: 'agarra',
    name: 'Agarrar e Esmagar',
    when: 'acao',
    kinds: ['Aberração', 'Monstruosidade', 'Planta', 'Gosma', 'Gigante'],
    text: ({ dc, hit }) =>
      `Acertar também agarra (escapa com CD ${dc}). No começo do turno dele, o agarrado sofre ${hit} contundente.`,
  },
  {
    id: 'mente',
    name: 'Rajada Mental',
    when: 'acao',
    kinds: ['Aberração', 'Celestial', 'Fada'],
    roles: ['conjurador'],
    text: ({ dc, area }) =>
      `Volta com 5 ou 6 no d6. Cone de 9 m: Inteligência CD ${dc}, ${area} psíquico e atordoado até o fim do próximo turno, ou metade.`,
  },
  {
    id: 'luz',
    name: 'Clarão Sagrado',
    when: 'acao',
    kinds: ['Celestial'],
    text: ({ dc, area }) =>
      `Uma vez por descanso. Raio de 6 m: Constituição CD ${dc}, ${area} radiante e cego por 1 rodada, ou metade.`,
  },
  {
    id: 'drena',
    name: 'Drenar Vida',
    when: 'acao',
    kinds: ['Morto-vivo', 'Ínfero'],
    text: ({ dc, hit }) =>
      `Alguém a até 1,5 m: Constituição CD ${dc}, ${hit} necrótico ou metade. Ele recupera o dano causado.`,
  },
  {
    id: 'magia',
    name: 'Conjuração',
    when: 'passiva',
    roles: ['conjurador'],
    text: ({ dc, cr }) =>
      `CD ${dc}, ataque ${signed(Number(dc) - 8)}, até o ${circleOf(cr)}º círculo. Anote a lista no campo de magias.`,
  },
  {
    id: 'resistencia',
    name: 'Resistência à Magia',
    when: 'passiva',
    kinds: ['Ínfero', 'Celestial', 'Fada', 'Constructo'],
    text: () => 'Vantagem em resistências contra magias.',
  },
  {
    id: 'reage',
    name: 'Golpe Reativo',
    when: 'reacao',
    kinds: ['Humanoide', 'Gigante', 'Constructo'],
    roles: ['tanque'],
    text: () => 'Quem o acerta de perto sofre um ataque dele na hora.',
  },
  {
    id: 'frenesi',
    name: 'Frenesi',
    when: 'bonus',
    kinds: ['Besta', 'Monstruosidade', 'Ínfero'],
    roles: ['bruto'],
    text: () => 'Abaixo da metade da vida, faz um ataque a mais por turno.',
  },
  {
    id: 'camufla',
    name: 'Camuflagem',
    when: 'passiva',
    kinds: ['Planta', 'Constructo', 'Elemental', 'Gosma', 'Besta'],
    text: () => 'Parado, se confunde com o ambiente e não parece uma criatura.',
  },
  {
    id: 'reforcos',
    name: 'Chamar Reforços',
    when: 'acao',
    kinds: ['Humanoide', 'Ínfero', 'Morto-vivo', 'Fada'],
    roles: ['chefe'],
    text: ({ cr }) =>
      `Uma vez por dia, 1d4 aliados bem mais fracos (ND ${challenge(RATINGS[Math.max(0, rowOf(cr) - 5)] ?? 0)}) chegam no fim da rodada.`,
  },
];
const LEGENDARY: readonly Ready[] = [
  {
    id: 'lendaria-resistencia',
    name: 'Resistência Lendária (3 por dia)',
    when: 'passiva',
    text: () => 'Se falhar numa resistência, pode passar.',
  },
  {
    id: 'lendaria-mover',
    name: 'Mover',
    when: 'lendaria',
    text: () => 'Anda até metade do deslocamento sem ataque de oportunidade.',
  },
  { id: 'lendaria-atacar', name: 'Atacar', when: 'lendaria', text: () => 'Faz um ataque.' },
  {
    id: 'lendaria-devastar',
    name: 'Devastar (custa 2)',
    when: 'lendaria',
    text: ({ dc, hit }) => `A até 3 m: Destreza CD ${dc}, ${hit} ou metade, e cai se falhar.`,
  },
];
const EVERY_READY = [...READY, ...LEGENDARY];
const ELEMENTS = [...new Set(Object.values(KINDS).flatMap(({ elements }) => elements))];

function contextOf({ cr, dc, hp }: Monster, element: string): Context {
  const { damage } = numbersOf(cr);
  return {
    cr,
    dc,
    hp: Number(hp) || 1,
    element,
    area: diceFor(damage * 0.75, 6),
    wide: diceFor(damage * 1.15, 6),
    hit: diceFor(damage * 0.35, 6),
  };
}
const fromReady = (ready: Ready, monster: Monster, element: string): MonsterAbility => ({
  id: ready.id,
  name: ready.name,
  when: ready.when,
  text: ready.text(contextOf(monster, element)),
});
export function readyAbility(id: string, monster: Monster): MonsterAbility {
  const ready = READY.find((one) => one.id === id) as Ready;
  return fromReady(ready, monster, kindData(monster.kind).elements[0] ?? 'fogo');
}
export const legendaryAbilities = (monster: Monster) =>
  LEGENDARY.map((ready) => fromReady(ready, monster, 'fogo'));

// ---------- Ataques Múltiplos ----------

const MULTIPLE = 'Ataques Múltiplos';
/** Quantas vezes cada ataque entra na rodada. */
export function attackCounts({ attacks, abilities }: Monster): number[] {
  const text = abilities.find(({ name }) => name === MULTIPLE)?.text.toLowerCase();
  if (!text) return attacks.map((_, index) => (index === 0 ? 1 : 0));
  return attacks.map(({ name }) => {
    const at = text.indexOf(` de ${name.toLowerCase()}`);
    return at < 0 ? 0 : Number(/(\d+)$/.exec(text.slice(0, at))?.[1] ?? 0);
  });
}
export function withCounts(monster: Monster, counts: readonly number[]): Monster {
  const total = counts.reduce((sum, count) => sum + count, 0);
  const index = monster.abilities.findIndex(({ name }) => name === MULTIPLE);
  const others = monster.abilities.filter(({ name }) => name !== MULTIPLE);
  if (total < 2) return { ...monster, abilities: others };
  const parts = monster.attacks
    .map(({ name }, at) => [counts[at] ?? 0, name.toLowerCase()] as const)
    .filter(([count]) => count > 0)
    .map(([count, name]) => `${count} de ${name}`);
  const multiple: MonsterAbility = {
    id: monster.abilities[index]?.id ?? 'multiplos',
    name: MULTIPLE,
    when: 'acao',
    text: `Faz ${total} ataques: ${parts.join(' e ')}.`,
  };
  others.splice(Math.max(0, index), 0, multiple);
  return { ...monster, abilities: others };
}

// ---------- Os números pelo ND e pelo papel ----------

function hitDiceFor(target: number, size: string, constitution: number) {
  const die = [4, 6, 8, 10, 12, 20][SIZES.indexOf(size)] ?? 8;
  const count = Math.max(1, Math.round(target / Math.max(1, (die + 1) / 2 + constitution)));
  const flat = count * constitution;
  return {
    hp: Math.max(1, Math.floor((count * (die + 1)) / 2 + flat)),
    dice: `${count}d${die}${flat ? (flat > 0 ? `+${flat}` : flat) : ''}`,
  };
}
/** "2d10+4" com a média pedida. */
function damageFor(average: number, die: number, bonus: number): string {
  if (average < 2) return '1';
  const face = (die + 1) / 2;
  let flat = average - bonus < face * 0.7 ? Math.max(0, Math.floor(average - face)) : bonus;
  let count = Math.min(24, Math.max(1, Math.round((average - flat) / face)));
  flat = Math.round(average - count * face);
  if (flat < 0) {
    count = Math.max(1, count - 1);
    flat = Math.max(0, Math.round(average - count * face));
  }
  return `${count}d${die}${flat ? `+${flat}` : ''}`;
}

/** Refaz os números para o ND e o papel. O que a pessoa escreveu em texto fica. */
export function rebuild(monster: Monster, cr = monster.cr, role = monster.role): Monster {
  const { bends } = kindData(monster.kind);
  const quick = isQuick(role);
  const caster = role === 'conjurador';
  const numbers = numbersOf(cr);
  const { proficiency } = numbers;
  const [caShift, hpShare, attackShift, damageShare] = SHAPES[role] ?? [0, 1, 0, 1];
  const strong = Math.max(1, numbers.attack + attackShift - proficiency);
  const growth = cr < 1 ? 0 : Math.min(6, Math.round(cr / 5));
  const scores = bends.map((bend) => {
    const pull = bend > 0 ? bend * (cr < 1 ? 0.5 : 0.8) + growth * 0.6 : bend;
    return Math.max(1, Math.min(30, 10 + 2 * Math.round(pull)));
  });
  const bend = (at: number) => bends[at] ?? 0;
  const main = caster ? (bend(3) >= bend(5) ? 3 : 5) : quick ? 1 : 0;
  scores[main] = 10 + 2 * strong;
  if (main === 0 && bend(1) > 2) scores[1] = Math.max(scores[1] ?? 10, 14);
  if (caster) {
    const body = bend(1) > bend(0) ? 1 : 0;
    scores[body] = Math.max(scores[body] ?? 10, 10 + 2 * Math.max(0, strong - 2));
  }
  const mods = scores.map(modifier);
  const mod = (at: number) => mods[at] ?? 0;
  const { hp, dice } = hitDiceFor(numbers.hp * hpShare, monster.size, mod(2));

  // Sem ataques repartidos, o primeiro bate uma vez e o segundo, as que o ND dá.
  let counts = attackCounts(monster);
  if (counts.every((count) => count <= 1)) {
    const perRound = cr >= 17 ? 3 : cr >= 2 ? 2 : 1;
    counts = monster.attacks.map((_, index) =>
      index > 1 ? 0 : monster.attacks.length < 2 ? perRound : index === 0 ? 1 : perRound - 1,
    );
  }
  const total = counts.reduce((sum, count) => sum + count, 0) || 1;
  const perHit = (numbers.damage * damageShare * (cr < 1 ? 1 : 0.95)) / total;
  const arm = caster ? Math.max(mod(0), mod(1)) : strong;
  const attacks = monster.attacks.map((attack, index) => {
    // O raio do conjurador acerta com a magia, não com o braço.
    const spell = caster && index > 0 && index === monster.attacks.length - 1;
    return {
      ...attack,
      bonus: signed((spell ? strong : arm) + proficiency),
      damage: damageFor(perHit, [10, 8, 6][Math.min(2, index)] ?? 6, Math.max(0, arm)),
    };
  });
  const saved = cr < 1 ? 0 : role === 'chefe' || cr >= 10 ? 3 : cr >= 5 ? 2 : 0;
  const saves = scores
    .map((score, at) => ({ score, at }))
    .sort((a, b) => b.score - a.score)
    .slice(0, saved)
    .sort((a, b) => a.at - b.at)
    .map(({ at }) => `${SCORE_LABELS[at]} ${signed(mod(at) + proficiency)}`);
  const trained = cr >= 1;
  const passive = 10 + mod(4) + (trained ? proficiency : 0);
  const eyes = monster.senses
    .split(', ')
    .filter((one) => one && !one.startsWith('Percepção passiva'));
  const next: Monster = {
    ...monster,
    cr,
    role,
    scores: scores.map(String),
    ca: `${Math.max(8, numbers.ca + caShift)} (${/\(([^)]*)\)/.exec(monster.ca)?.[1] || (monster.kind === 'Humanoide' ? 'couro' : 'armadura natural')})`,
    hp: String(hp),
    hitDice: dice,
    dc: String(Math.max(10, numbers.dc + (caster ? 1 : 0))),
    initiative: signed(mod(1)),
    saves: saves.join(', '),
    senses: [...eyes, `Percepção passiva ${passive}`].join(', '),
    skills: [
      ...(trained ? [`Percepção ${signed(mod(4) + proficiency)}`] : []),
      ...(quick ? [`Furtividade ${signed(mod(1) + proficiency)}`] : []),
    ].join(', '),
    attacks,
  };
  // Uma habilidade pronta que ninguém reescreveu acompanha o ND.
  next.abilities = monster.abilities.map((ability) => {
    const ready = EVERY_READY.find(({ name }) => name === ability.name);
    const element =
      ready && ELEMENTS.find((one) => ready.text(contextOf(monster, one)) === ability.text);
    return ready && element ? { ...ability, text: ready.text(contextOf(next, element)) } : ability;
  });
  return withCounts(next, counts);
}

// ---------- Gerador ----------

const pick = <T>(items: readonly T[], random: () => number): T =>
  items[Math.floor(random() * items.length)] as T;
export const randomName = (kind: string, random = Math.random) => {
  const { names } = kindData(kind || pick(KIND_IDS, random));
  return `${pick(names, random)} ${pick(monstersFile.endings, random)}`;
};
const start = ({ id, level, kind, role, name }: Wish): Monster => ({
  ...readMonster({ id, name: name.trim() || 'Monstro novo', hp: 1, stats: [], attacks: [] }),
  cr: level,
  kind: kind || 'Monstruosidade',
  role: role || 'equilibrado',
  speed: '9 m',
});
/** Um monstro sem nada escrito, já com os números do ND. */
export const blankMonster = (wish: Wish): Monster =>
  rebuild({
    ...start(wish),
    attacks: [
      {
        id: 'golpe-1',
        name: 'Golpe',
        bonus: '',
        damage: '',
        type: 'contundente',
        reach: '1,5 m',
        effect: '',
      },
    ],
  });

const ALIGNMENTS = ['neutro', 'caótico e mau', 'leal e mau', 'neutro e mau', 'sem alinhamento'];
export function generateMonster(wish: Wish, random = Math.random): Monster {
  const kind = wish.kind || pick(KIND_IDS, random);
  const role = wish.role || pick(ROLES, random).id;
  const data = kindData(kind);
  const cr = wish.level;
  const element = pick(data.elements, random);
  const bigger = cr >= 5 && random() < 0.5 ? 1 : 0;
  const size = Math.min(data.sizes.length - 1, Math.floor(random() * data.sizes.length) + bigger);
  const attack = (index: number, name: string, type: string, reach: string, effect = '') => ({
    id: `golpe-${index + 1}`,
    name,
    bonus: '',
    damage: '',
    type,
    reach,
    effect,
  });
  const attacks: MonsterAttack[] = [...data.attacks]
    .map((one) => ({ one, order: random() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, 2)
    .map(({ one }, index) =>
      attack(
        index,
        one.name,
        one.type.replace('*', element),
        `${String(one.reach).replace('.', ',')} m`,
      ),
    );
  if (role === 'atirador') {
    attacks[0] =
      kind === 'Humanoide'
        ? attack(0, 'Arco longo', 'perfurante', '45/180 m')
        : attack(0, `Disparo de ${element}`, element, '45/180 m');
  }
  if (role === 'conjurador') {
    attacks[1] = attack(1, `Raio de ${element}`, element, '36 m', 'ataque de magia');
  }
  const tough = ['Ínfero', 'Morto-vivo', 'Celestial', 'Constructo'].includes(kind) && cr >= 5;
  const monster = rebuild({
    ...start({ ...wish, kind, role, name: wish.name || randomName(kind, random) }),
    size: data.sizes[size] ?? 'Médio',
    alignment: kind === 'Besta' ? 'sem alinhamento' : pick(ALIGNMENTS, random),
    speed: pick(data.speeds, random),
    senses: data.senses,
    languages: data.languages,
    immune: data.immune.replace('*', element),
    conditionImmune: data.conditionImmune,
    vulnerable: random() < 0.3 ? (element === 'fogo' ? 'frio' : 'fogo') : '',
    resistant: tough ? 'contundente, cortante e perfurante não mágico' : '',
    notes: pick(monstersFile.stories, random),
    attacks,
  });
  const forRole = READY.filter(({ roles }) => roles?.includes(role));
  const forKind = READY.filter(({ kinds }) => kinds?.includes(kind));
  const powers = new Set<Ready>();
  if (forRole.length > 0) powers.add(pick(forRole, random));
  if (role === 'conjurador') powers.add(READY.find(({ id }) => id === 'magia') as Ready);
  const wanted = cr < 1 ? 1 : cr < 6 ? 2 : cr < 13 ? 3 : 4;
  for (let tries = 0; powers.size < wanted && tries < 40; tries++) {
    powers.add(pick(forKind, random));
  }
  return {
    ...monster,
    abilities: [
      ...monster.abilities,
      ...[...powers].map((ready) => fromReady(ready, monster, element)),
      ...(role === 'chefe' ? legendaryAbilities(monster) : []),
    ],
  };
}

// ---------- As criaturas do livro ----------

const ACTION =
  /^(Ataques Múltiplos|Sopro|Teleporte|Redemoinho|Engolfar|Engolir|Encant|Olhar|Grito|Esporos|Nuvem|Forma Etérea|Criar|Mudar|Toque|Visão Horrenda|Possessão|Animar|Escravizar|Invisib|Aparência Ilusória|Passagem|Assustar|Beijo|Lentidão|Canção|Ler |Liderança|Presença|Tinta|Ver o)/;
const REACTION = /^(Aparar|Apanhar)/;
const LEGENDS = /^Lendárias, 3 por rodada\. /;

/** "Nome. O que faz." vira uma habilidade; as lendárias vêm juntas, numa linha só. */
function abilitiesFrom(traits: readonly string[]): Omit<MonsterAbility, 'id'>[] {
  return traits.flatMap((trait): Omit<MonsterAbility, 'id'>[] => {
    if (LEGENDS.test(trait)) {
      const lines: string[] = [];
      for (const line of trait.replace(LEGENDS, '').split(/(?<=\.) (?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])/)) {
        const starts = /^[^.:]{1,34}(\(custa \d\))?[.:]/.test(line);
        if (starts || lines.length === 0) lines.push(line);
        else lines[lines.length - 1] += ` ${line}`;
      }
      return lines.map((line) => {
        const [name = '', ...text] = line.split(':');
        return { name: bare(name), text: text.join(':').trim(), when: 'lendaria' as const };
      });
    }
    const end = trait.indexOf('. ');
    const named = end > 0 && end < 48 && !/^(Com |Quem |Ao |Se |Na |Parado|Prende)/.test(trait);
    return [
      {
        name: named ? trait.slice(0, end) : 'Característica',
        text: named ? trait.slice(end + 2) : trait,
        when: ACTION.test(trait)
          ? ('acao' as const)
          : REACTION.test(trait)
            ? ('reacao' as const)
            : /com ação bônus/i.test(trait)
              ? ('bonus' as const)
              : ('passiva' as const),
      },
    ];
  });
}
export function fromBook(entry: CreatureEntry): Creature {
  return writeMonster({
    ...readMonster({ id: entry.id, name: entry.name, hp: entry.hp, stats: [], attacks: [] }),
    cr: entry.cr,
    kind: entry.type,
    size: entry.size,
    ca: String(entry.ca),
    speed: entry.speed,
    scores: entry.abilities.map(String),
    saves: entry.saves ?? '',
    skills: entry.skills ?? '',
    senses: [entry.senses, `Percepção passiva ${entry.perception}`].filter(Boolean).join(', '),
    languages: entry.languages ?? '',
    vulnerable: entry.vulnerable ?? '',
    resistant: entry.resistant ?? '',
    immune: entry.immune ?? '',
    conditionImmune: entry.conditionImmune ?? '',
    attacks: entry.attacks.map((attack, index) => ({
      id: `golpe-${index + 1}`,
      name: attack.name,
      bonus: signed(attack.bonus),
      damage: attack.damage ?? '',
      type: attack.type ?? '',
      reach: attack.reach ?? '',
      effect: attack.text ?? '',
    })),
    abilities: abilitiesFrom(entry.traits).map((ability, index) => ({
      ...ability,
      id: `habilidade-${index + 1}`,
    })),
  });
}

// ---------- Arquivos da ferramenta de monstros da Eclipse ----------

const ECLIPSE_ROLES: Record<string, string> = {
  equi: 'equilibrado',
  agil: 'furtivo',
  atira: 'atirador',
  mago: 'conjurador',
};
/** Lê um monstro de D&D salvo na ferramenta da Eclipse. */
export function fromEclipse(raw: unknown): Creature | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const from = raw as Record<string, unknown>;
  if (from.sis !== 'dnd') return null;
  const read = (source: Record<string, unknown>, key: string) => {
    const value = source[key];
    return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
  };
  const text = (key: string) => read(from, key);
  const items = (key: string) =>
    (Array.isArray(from[key]) ? from[key] : []).filter(
      (one): one is Record<string, unknown> => typeof one === 'object' && one !== null,
    );
  const scores = Array.isArray(from.ab) ? (from.ab as unknown[]) : [];
  const role = text('fn');
  const cr = Number(from.nv);
  const base = start({
    id: 'eclipse',
    level: RATINGS.includes(cr) ? cr : 1,
    kind: KIND_IDS.includes(text('tipo')) ? text('tipo') : 'Monstruosidade',
    role: ECLIPSE_ROLES[role] ?? role,
    name: text('n').slice(0, 100),
  });
  const attacks = items('atk');
  const monster: Monster = {
    ...base,
    role: ROLES.some(({ id }) => id === base.role) ? base.role : '',
    size: SIZES.includes(text('tam')) ? text('tam') : 'Médio',
    alignment: text('al'),
    group: text('grupo'),
    hp: text('pv') || '1',
    hitDice: text('pvX'),
    ca: [text('ca'), text('caX') && `(${text('caX')})`].filter(Boolean).join(' '),
    speed: text('de'),
    scores: SCORE_LABELS.map((_, index) => String(Number(scores[index]) || 10)),
    saves: text('sv'),
    skills: text('sk'),
    senses: [text('se'), text('per') && `Percepção passiva ${text('per')}`]
      .filter(Boolean)
      .join(', '),
    languages: text('lg'),
    immune: text('im'),
    resistant: text('rd'),
    vulnerable: text('vu'),
    conditionImmune: text('ic'),
    dc: text('cd'),
    spells: text('mag'),
    notes: text('lore'),
    secret: text('nota'),
    attacks: attacks.map((one, index) => ({
      id: `golpe-${index + 1}`,
      name: read(one, 'n').slice(0, 100),
      bonus: signed(Number(one.b) || 0),
      damage: read(one, 'f'),
      type: read(one, 't'),
      reach: read(one, 'r'),
      effect: read(one, 'x'),
    })),
    abilities: items('hab').map((one, index) => ({
      id: `habilidade-${index + 1}`,
      name: read(one, 'n').slice(0, 100) || 'Característica',
      when: WHENS.find(([id]) => id === one.k)?.[0] ?? 'passiva',
      text: read(one, 'x').slice(0, 980),
    })),
  };
  return writeMonster(monster);
}

// ---------- Encontros ----------

/** XP por personagem de cada nível: fácil, médio, difícil e mortal. */
const THRESHOLDS = [
  [25, 50, 75, 100],
  [50, 100, 150, 200],
  [75, 150, 225, 400],
  [125, 250, 375, 500],
  [250, 500, 750, 1100],
  [300, 600, 900, 1400],
  [350, 750, 1100, 1700],
  [450, 900, 1400, 2100],
  [550, 1100, 1600, 2400],
  [600, 1200, 1900, 2800],
  [800, 1600, 2400, 3600],
  [1000, 2000, 3000, 4500],
  [1100, 2200, 3400, 5100],
  [1250, 2500, 3800, 5700],
  [1400, 2800, 4300, 6400],
  [1600, 3200, 4800, 7200],
  [2000, 3900, 5900, 8800],
  [2100, 4200, 6300, 9500],
  [2400, 4900, 7300, 10900],
  [2800, 5700, 8500, 12700],
];
export const GRADES = ['Fácil', 'Médio', 'Difícil', 'Mortal'];
const MULTIPLIERS = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5];

/** Muitos inimigos juntos pesam mais; um grupo pequeno sente mais, e um grande, menos. */
export function difficulty(total: number, players: number, level: number, monsters: number) {
  const crowd = [1, 2, 6, 10, 14].filter((most) => monsters > most).length + 1;
  const shift = players < 3 ? 1 : players > 5 ? -1 : 0;
  const counted = Math.round(total * (MULTIPLIERS[crowd + shift] ?? 1));
  const limits = (THRESHOLDS[Math.max(1, Math.min(20, level)) - 1] ?? []).map(
    (one) => one * players,
  );
  const passed = limits.filter((limit) => counted >= limit).length;
  return {
    name: monsters > 0 ? (['Sem perigo', ...GRADES][passed] ?? '') : 'Sem perigo',
    counted,
    deadly: limits[3] ?? 0,
  };
}
export function drawEncounter<T extends { level: number; kind: string }>(
  pool: readonly T[],
  { grade, players, level }: { grade: string; players: number; level: number },
  random = Math.random,
): { one: T; count: number }[] {
  const near = pool.filter((one) => one.level <= level + 4);
  if (near.length === 0) return [];
  for (let left = 1500; left > 0; left--) {
    const first = pick(near, random);
    const kin = near.filter((one) => one !== first && one.kind === first.kind);
    const second = kin.length > 0 && random() < 0.6 ? pick(kin, random) : undefined;
    const drawn = [
      { one: first, count: 1 + Math.floor(random() * (second ? 3 : 6)) },
      ...(second ? [{ one: second, count: 1 + Math.floor(random() * 4) }] : []),
    ];
    const total = drawn.reduce((sum, { one, count }) => sum + experienceOf(one.level) * count, 0);
    const monsters = drawn.reduce((sum, { count }) => sum + count, 0);
    if (difficulty(total, players, level, monsters).name === grade) return drawn;
  }
  return [];
}
