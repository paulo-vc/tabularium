import {
  ABILITIES,
  ABILITY_NAMES,
  CLASSES,
  DRAGONS,
  ENEMIES,
  modifier,
  signed,
  SKILLS,
  skillById,
  TERRAINS,
  WEAPON_IDS,
  type Ability,
  type ArmorKind,
  type ClassData,
  type Effect,
  type Feat,
  type Feature,
  type Library,
  type Option,
  type OptionList,
  type Race,
  type Scores,
  type Subrace,
  isHalfCaster,
} from './book';
import { COINS, type Character, type Item } from './character';

const BARBARIAN = CLASSES.find(({ id }) => id === 'barbaro');
const WIZARD = CLASSES.find(({ id }) => id === 'mago');

/** Uma escolha que a classe pede, e quantas já foram feitas. */
interface ChoiceBase {
  id: string;
  name: string;
  /** Quem dá a escolha: a classe, a subclasse ou o talento. */
  from: string;
  level: number;
  count: number;
  have: number;
}
export type Choice = ChoiceBase &
  (
    | { kind: 'subclasse' | 'melhoria'; class: string }
    | { kind: 'opcao'; options: readonly Option[] }
    | { kind: 'pericia'; skills?: readonly string[] }
    | { kind: 'texto'; list: readonly string[] }
    | { kind: 'magia'; circle: number }
  );
type OpenChoice = Choice extends infer One
  ? One extends Choice
    ? Omit<One, 'have'>
    : never
  : never;

export interface Attack {
  id: string;
  name: string;
  bonus: number;
  damage: string;
  damageType: string;
  tags: string[];
  /** O menor d20 que é crítico. */
  crit: number;
  ammo?: Item | undefined;
  melee: boolean;
  proficient: boolean;
  /** Dados a mais no crítico corpo a corpo. */
  extraDice: number;
}
/** Uma classe que conjura, com os números dela. */
export interface Casting {
  class: string;
  name: string;
  ability: Ability;
  list: string;
  level: number;
  dc: number;
  attack: number;
  mode: 'prepara' | 'conhece';
  cantrips: number;
  max: number;
  /** O maior círculo que alcança. */
  top: number;
  /** Aprende de qualquer lista (Segredos Mágicos). */
  anyList: boolean;
}
export interface Resource {
  id: string;
  name: string;
  max: number;
  rest: 'curto' | 'longo';
  die?: string;
  text?: string;
  /** Gasta aos poucos: a ficha mostra o número, e não bolinhas. */
  pool?: boolean;
  own?: boolean;
}
/** Uma magia que vem de fora da lista escolhida. */
export interface GrantedSpell {
  id: string;
  class: string;
  from: string;
  ability: Ability;
  /** O uso que ela gasta no lugar de um espaço. */
  free?: string;
}
/** Uma coisa que falta escolher, e o que abre para escolher. */
export interface Todo {
  id: string;
  text: string;
  go: string;
}
export interface Sheet {
  level: number;
  proficiency: number;
  race: Race | undefined;
  subrace: Subrace | undefined;
  /** Níveis em cada classe. */
  classes: Record<string, number>;
  scores: Scores;
  mods: Scores;
  scoreReason: Record<Ability, string>;
  saves: Record<Ability, { value: number; proficient: boolean }>;
  skills: Record<string, { value: number; rank: number }>;
  perception: number;
  investigation: number;
  insight: number;
  initiative: number;
  speed: number;
  ca: number;
  caReason: string;
  hpMax: number;
  hitDice: { class: string; die: number; count: number }[];
  armor: ReadonlySet<ArmorKind>;
  simpleWeapons: boolean;
  martialWeapons: boolean;
  weapons: ReadonlySet<string>;
  /** Veste algo sem proficiência. */
  clumsy: boolean;
  stealthPenalty: boolean;
  casting: Casting[];
  slots: number[];
  pact: { count: number; circle: number };
  attacks: Attack[];
  attacksPerAction: number;
  sneakDice: number;
  resources: Resource[];
  features: { from: string; feature: Feature }[];
  traits: [name: string, text: string][];
  choices: Choice[];
  todo: Todo[];
  granted: GrantedSpell[];
  /** Magias que entram na lista do bruxo. */
  extraList: string[];
  load: number;
  capacity: number;
  attuned: number;
  languages: string[];
  darkvision: number;
  resistances: string[];
  tools: string[];
  disadvantage: { checks: boolean; attacks: boolean; saves: boolean; dexterity: boolean };
}

/** As habilidades que a subclasse dá e os números dela, um mapa só para não errar o id. */
const PATH = {
  furioso: 'barbaro/furioso',
  conhecimento: 'bardo/conhecimento',
  vida: 'clerigo/vida',
  terra: 'druida/terra',
  campeao: 'guerreiro/campeao',
  maoAberta: 'monge/mao-aberta',
  cacador: 'patrulheiro/cacador',
  draconica: 'feiticeiro/draconica',
  infero: 'bruxo/infero',
} as const;
type Path = keyof typeof PATH;

export const multiclassSkills = (id: string) =>
  ['bardo', 'patrulheiro', 'ladino'].includes(id) ? 1 : 0;
/** Os atributos que o texto do talento deixa subir ("+1 em Força ou Destreza."). */
export function featAbilities(feat: Feat | undefined): Ability[] {
  const found = feat && /\+1 em ([^.]+)\./.exec(feat.text)?.[1];
  return found ? ABILITIES.filter((id) => found.includes(ABILITY_NAMES[id])) : [];
}
export const effectOf = (item: Item, library: Library): Effect | undefined =>
  item.effect ?? (item.ref ? library.magicById.get(item.ref)?.effect : undefined);
export const chosen = (character: Character, list: OptionList) =>
  Object.entries(character.choices)
    .filter(([id]) => id.split(':')[1] === CHOICE_KEYS[list])
    .flatMap(([, names]) => names);
const CHOICE_KEYS: Record<OptionList, string> = {
  estilo: 'estilo',
  terreno: 'terreno',
  presa: 'presa',
  defesa: 'defesa',
  multi: 'multi',
  superior: 'superior',
  metamagia: 'meta',
  dragao: 'dragao',
  pacto: 'pacto',
  invocacao: 'invoc',
};
/** O valor do degrau que o nível alcançou: `[[1, 6], [5, 8]]`. */
export const step = <T>(level: number, steps: readonly (readonly [number, T])[], none: T): T =>
  steps.reduce((now, [from, value]) => (level >= from ? value : now), none);
const plus = (value: number) => (value === 0 ? '' : value > 0 ? `+${value}` : String(value));

function classLevels(levels: readonly string[], library: Library) {
  const classes: Record<string, number> = {};
  for (const id of levels) if (library.classById.has(id)) classes[id] = (classes[id] ?? 0) + 1;
  return classes;
}

/** O que todas as contas usam: níveis, raça, talentos e itens em uso. */
function basis(character: Character, library: Library) {
  const classes = classLevels(character.levels, library);
  const levelIn = (id: string) => classes[id] ?? 0;
  const race = library.races.find(({ id }) => id === character.race);
  const subrace = race?.subraces.find(({ id }) => id === character.subrace);
  const path = (name: Path) => {
    const id = PATH[name];
    return character.subclasses[id.split('/')[0] ?? ''] === id;
  };
  const feats = Object.entries(character.boosts).flatMap(([key, boost]) => {
    const [id = '', level] = key.split(':');
    return boost.kind === 'talento' && boost.feat && levelIn(id) >= Number(level)
      ? [{ name: boost.feat, ability: boost.ability }]
      : [];
  });
  const worn = character.items
    .filter((item) => item.equipped && (!item.attunes || item.attuned))
    .flatMap((item) => {
      const effect = effectOf(item, library);
      return effect ? [{ item, effect }] : [];
    });
  const bonus = (key: 'ca' | 'unarmored' | 'saves' | 'checks' | 'spellDc' | 'speed' | 'bows') =>
    worn.reduce((sum, { effect }) => sum + (effect[key] ?? 0), 0);
  const suffers = (...ids: string[]) => ids.some((id) => character.conditions.includes(id));
  return {
    character,
    library,
    classes,
    level: character.levels.length,
    levelIn,
    race,
    subrace,
    path,
    feats,
    worn,
    bonus,
    suffers,
    /** O ajuste à mão e o que dão os aliados que estão junto. */
    adjust: (key: string) =>
      character.allies.reduce(
        (sum, { near, gives, amount }) => (near && gives === key ? sum + amount : sum),
        character.adjust[key] ?? 0,
      ),
    has: (list: OptionList, name: string) => chosen(character, list).includes(name),
  };
}
type Basis = ReturnType<typeof basis>;

function abilityScores({ character, library, race, subrace, levelIn, feats, worn, adjust }: Basis) {
  const scores = { ...character.base };
  const reasons = Object.fromEntries(
    ABILITIES.map((id) => [id, [`base ${character.base[id]}`]]),
  ) as Record<Ability, string[]>;
  const add = (id: Ability, amount: number, from: string, max?: number) => {
    const next =
      max === undefined
        ? scores[id] + amount
        : Math.max(scores[id], Math.min(max, scores[id] + amount));
    if (next === scores[id]) return;
    reasons[id].push(`${from} ${signed(next - scores[id])}`);
    scores[id] = next;
  };
  for (const id of ABILITIES) {
    add(id, (race?.abilities[id] ?? 0) + (subrace?.abilities[id] ?? 0), 'raça');
  }
  for (const id of character.raceBoosts.slice(0, race?.choose ?? 0)) add(id, 1, 'raça');
  for (const [key, boost] of Object.entries(character.boosts)) {
    const [id = '', level] = key.split(':');
    if (boost.kind !== 'atributos' || levelIn(id) < Number(level)) continue;
    for (const ability of boost.abilities.slice(0, 2)) add(ability, 1, 'nível', 20);
  }
  for (const { name, ability } of feats) {
    const options = featAbilities(library.feats.find((feat) => feat.name === name));
    const only = options.length === 1 ? options[0] : undefined;
    if (ability && options.includes(ability)) add(ability, 1, name, 20);
    else if (only) add(only, 1, name, 20);
  }
  if (levelIn('barbaro') >= 20) {
    add('for', 4, 'Campeão Primitivo', 24);
    add('con', 4, 'Campeão Primitivo', 24);
  }
  for (const id of ABILITIES) add(id, adjust(id), 'ajuste');
  for (const { item, effect } of worn) {
    for (const id of ABILITIES) add(id, effect.add?.[id] ?? 0, item.name, 20);
  }
  for (const { item, effect } of worn) {
    for (const id of ABILITIES) {
      const fixed = effect.set?.[id];
      if (!fixed || fixed <= scores[id]) continue;
      scores[id] = fixed;
      reasons[id].push(`${item.name}: ${fixed}`);
    }
  }
  return {
    scores,
    mods: Object.fromEntries(ABILITIES.map((id) => [id, modifier(scores[id])])) as Scores,
    scoreReason: Object.fromEntries(ABILITIES.map((id) => [id, reasons[id].join(', ')])) as Record<
      Ability,
      string
    >,
  };
}

function training({ character, library, race, subrace, path }: Basis) {
  const known = new Set<string>();
  character.levels.forEach((id, index) => {
    if (character.levels.indexOf(id) !== index) return;
    const data = library.classById.get(id);
    for (const one of (index === 0 ? data?.proficiencies : data?.multiclass) ?? []) known.add(one);
  });
  const armor = new Set<ArmorKind>();
  if (known.has('light-armor') || known.has('all-armor')) armor.add('leve');
  if (known.has('medium-armor') || known.has('all-armor')) armor.add('media');
  if (known.has('all-armor') || path('vida')) armor.add('pesada');
  if (known.has('shields')) armor.add('escudo');
  const weapons = new Set([...known].flatMap((one) => WEAPON_IDS[one] ?? []));
  const train = (...ids: string[]) => ids.forEach((id) => weapons.add(id));
  if (race?.id === 'anao') train('battleaxe', 'handaxe', 'light-hammer', 'warhammer');
  if (subrace?.id === 'alto' && race?.id === 'elfo') {
    train('longsword', 'shortsword', 'shortbow', 'longbow');
  }
  const tools = [
    ...(known.has('thieves-tools') ? ['ferramentas de ladrão'] : []),
    ...(known.has('herbalism-kit') ? ['kit de herbalismo'] : []),
    ...(race?.id === 'anao' && character.raceChoices.ferramenta
      ? [character.raceChoices.ferramenta]
      : []),
  ];
  return {
    armor,
    weapons,
    tools,
    simpleWeapons: known.has('simple-weapons'),
    martialWeapons: known.has('martial-weapons'),
  };
}

/** Tudo que as classes deixam escolher neste nível. */
function classChoices(at: Basis): Choice[] {
  const { character, library, classes, path, has } = at;
  const list: Choice[] = [];
  const ask = (choice: OpenChoice) => {
    const picked = character.choices[choice.id] ?? [];
    list.push({ ...choice, have: Math.min(choice.count, picked.length) } as Choice);
  };
  const styles = (id: string) =>
    library.options.estilo.filter((one) => one.own || one.classes?.includes(id));
  for (const [id, level] of Object.entries(classes)) {
    const data = library.classById.get(id);
    if (!data) continue;
    const from = data.name;
    if (data.subclassLevel > 0 && level >= data.subclassLevel) {
      list.push({
        id: `${id}:sub`,
        name: data.subclassName,
        from,
        level: data.subclassLevel,
        count: 1,
        kind: 'subclasse',
        class: id,
        have: library.subclassById.has(character.subclasses[id] ?? '') ? 1 : 0,
      });
    }
    const one = { from, count: 1 };
    const style = { ...one, name: 'Estilo de Luta', kind: 'opcao', options: styles(id) } as const;
    switch (id) {
      case 'guerreiro':
        ask({ ...style, id: 'guerreiro:estilo', level: 1 });
        if (path('campeao') && level >= 10) {
          ask({
            ...style,
            id: 'guerreiro:estilo:2',
            name: 'Segundo Estilo de Luta',
            from: 'Campeão',
            level: 10,
          });
        }
        break;
      case 'paladino':
      case 'patrulheiro':
        if (level >= 2) ask({ ...style, id: `${id}:estilo`, level: 2 });
        break;
      case 'bardo':
        if (level < 3) break;
        ask({
          id: 'bardo:esp',
          name: 'Especialização',
          from,
          level: 3,
          count: level >= 10 ? 4 : 2,
          kind: 'pericia',
        });
        if (path('conhecimento')) {
          ask({
            id: 'bardo:per',
            name: 'Proficiências Bônus',
            from: 'Conhecimento',
            level: 3,
            count: 3,
            kind: 'pericia',
          });
        }
        break;
      case 'ladino':
        ask({
          id: 'ladino:esp',
          name: 'Especialização',
          from,
          level: 1,
          count: level >= 6 ? 4 : 2,
          kind: 'pericia',
        });
        break;
      case 'druida':
        if (!path('terra') || level < 3) break;
        ask({
          ...one,
          id: 'druida:terreno',
          name: 'Terreno do Círculo',
          from: 'Terra',
          level: 3,
          kind: 'opcao',
          options: library.options.terreno.map((land) => ({
            ...land,
            text: `${Object.values(land.spells ?? {})
              .flat()
              .flatMap((spell) => library.spellById.get(spell)?.name ?? [])
              .join(', ')}.`,
          })),
        });
        break;
      case 'feiticeiro':
        if (path('draconica')) {
          ask({
            ...one,
            id: 'feiticeiro:dragao',
            name: 'Ancestral Dracônico',
            from: 'Linhagem',
            level: 1,
            kind: 'opcao',
            options: library.options.dragao,
          });
        }
        if (level >= 3) {
          ask({
            id: 'feiticeiro:meta',
            name: 'Metamagia',
            from,
            level: 3,
            count: level >= 17 ? 4 : level >= 10 ? 3 : 2,
            kind: 'opcao',
            options: library.options.metamagia,
          });
        }
        break;
      case 'bruxo':
        if (level >= 3) {
          ask({
            ...one,
            id: 'bruxo:pacto',
            name: 'Dádiva do Pacto',
            level: 3,
            kind: 'opcao',
            options: library.options.pacto,
          });
        }
        if (level >= 2) {
          const blast = character.spells.some((spell) => spell.id === 'eldritch-blast');
          ask({
            id: 'bruxo:invoc',
            name: 'Invocações Místicas',
            from,
            level: 2,
            count: data.table[level - 1]?.invocations ?? 0,
            kind: 'opcao',
            options: library.options.invocacao.filter(
              (option) =>
                (option.level ?? 0) <= level &&
                (!option.requires ||
                  has('pacto', option.requires) ||
                  (option.requires === 'Rajada Mística' && blast)),
            ),
          });
        }
        break;
    }
    if (id === 'patrulheiro') {
      ask({
        id: 'patrulheiro:inimigo',
        name: 'Inimigo Favorito',
        from,
        level: 1,
        count: level >= 14 ? 3 : level >= 6 ? 2 : 1,
        kind: 'texto',
        list: ENEMIES,
      });
      ask({
        id: 'patrulheiro:terr',
        name: 'Explorador Natural',
        from,
        level: 1,
        count: level >= 10 ? 3 : level >= 6 ? 2 : 1,
        kind: 'texto',
        list: TERRAINS,
      });
      const hunts = [
        [3, 'presa', 'Presa do Caçador'],
        [7, 'defesa', 'Táticas Defensivas'],
        [11, 'multi', 'Ataque Múltiplo'],
        [15, 'superior', 'Defesa Superior'],
      ] as const;
      for (const [need, key, name] of path('cacador') ? hunts : []) {
        if (level < need) continue;
        ask({
          ...one,
          id: `patrulheiro:${key}`,
          name,
          from: 'Caçador',
          level: need,
          kind: 'opcao',
          options: library.options[key],
        });
      }
    }
    if (id === 'mago' && level >= 18) {
      ask({
        ...one,
        id: 'mago:dom1',
        name: 'Dominar Magia, 1º círculo',
        level: 18,
        kind: 'magia',
        circle: 1,
      });
      ask({
        ...one,
        id: 'mago:dom2',
        name: 'Dominar Magia, 2º círculo',
        level: 18,
        kind: 'magia',
        circle: 2,
      });
    }
    if (id === 'mago' && level >= 20) {
      ask({
        id: 'mago:ass',
        name: 'Assinatura Mágica',
        from,
        level: 20,
        count: 2,
        kind: 'magia',
        circle: 3,
      });
    }
    for (const need of data.boosts) {
      if (level < need) continue;
      list.push({
        id: `${id}:${need}`,
        name: 'Melhoria de atributo ou talento',
        from: `${from} ${need}`,
        level: need,
        count: 1,
        kind: 'melhoria',
        class: id,
        have: boostDone(at, `${id}:${need}`) ? 1 : 0,
      });
    }
  }
  return list;
}
function boostDone({ character, library }: Basis, key: string) {
  const boost = character.boosts[key];
  if (!boost) return false;
  if (boost.kind === 'atributos') return boost.abilities.length >= 2;
  const feat = library.feats.find(({ name }) => name === boost.feat);
  return boost.feat !== '' && (featAbilities(feat).length < 2 || !!boost.ability);
}

function skillValues(at: Basis, choices: readonly Choice[], mods: Scores, proficiency: number) {
  const { character, library, classes, race, levelIn, path, adjust, bonus } = at;
  const ranks: Record<string, number> = Object.fromEntries(SKILLS.map(({ id }) => [id, 0]));
  const train = (id: string | undefined) => {
    if (id && id in ranks) ranks[id] = Math.max(1, ranks[id] ?? 0);
  };
  character.backgroundSkills.forEach(train);
  for (const [id, skills] of Object.entries(character.skills)) {
    if (!classes[id]) continue;
    const first = id === character.levels[0];
    const count = first ? (library.classById.get(id)?.skillCount ?? 0) : multiclassSkills(id);
    skills.slice(0, count).forEach(train);
  }
  race?.skills?.forEach(train);
  if (race?.id === 'elfo') train('percepcao');
  if (race?.id === 'meio-orc') train('intimidacao');
  if (race?.id === 'meio-elfo') {
    train(character.raceChoices.pericia1);
    train(character.raceChoices.pericia2);
  }
  const open = new Map(choices.map((choice) => [choice.id, choice]));
  if (open.has('bardo:per')) (character.choices['bardo:per'] ?? []).forEach(train);
  for (const id of ['bardo:esp', 'ladino:esp']) {
    for (const skill of (character.choices[id] ?? []).slice(0, open.get(id)?.count ?? 0)) {
      if ((ranks[skill] ?? 0) >= 1) ranks[skill] = 2;
    }
  }
  for (const [id, rank] of Object.entries(character.skillRanks)) if (id in ranks) ranks[id] = rank;

  // Pau para Toda Obra e Atleta Extraordinário: metade da proficiência no que não a tem.
  const athlete = path('campeao') && levelIn('guerreiro') >= 7 ? Math.ceil(proficiency / 2) : 0;
  const jack = levelIn('bardo') >= 2 ? Math.floor(proficiency / 2) : 0;
  const untrained = (ability: Ability) =>
    ability === 'for' || ability === 'des' || ability === 'con' ? athlete || jack : jack;
  const skills = Object.fromEntries(
    SKILLS.map(({ id, ability }) => {
      const rank = ranks[id] ?? 0;
      const half = rank === 0 ? untrained(ability) : 0;
      return [
        id,
        {
          value:
            mods[ability] + rank * proficiency + half + bonus('checks') + adjust(`pericia_${id}`),
          rank: half > 0 ? 0.5 : rank,
        },
      ];
    }),
  );
  return {
    skills,
    initiative: mods.des + untrained('des') + bonus('checks') + adjust('iniciativa'),
  };
}

function gearInUse({ character, library }: Basis) {
  const used = character.items
    .filter((item) => item.equipped && item.count > 0)
    .map((item) => ({ item, gear: item.ref ? library.gearById.get(item.ref) : undefined }));
  const body = used.find(({ gear }) => gear?.armor && gear.armor !== 'escudo');
  const shield = used.find(({ gear }) => gear?.armor === 'escudo');
  return { used, body, shield };
}
type InUse = ReturnType<typeof gearInUse>;

function armorClass(at: Basis, { body, shield }: InUse, mods: Scores) {
  const { character, levelIn, path, has, worn, bonus, adjust } = at;
  const shieldCa = shield ? (shield.gear?.armorCa ?? 2) + (shield.item.magic ?? 0) : 0;
  const withShield = shield ? `, escudo +${shieldCa}` : '';
  const dexterity = `Destreza ${signed(mods.des)}`;
  const ways: { value: number; reason: string }[] = [];
  if (body?.gear) {
    const { armor, armorCa = 10 } = body.gear;
    const dodge = armor === 'leve' ? mods.des : armor === 'media' ? Math.min(mods.des, 2) : 0;
    const magic = body.item.magic ?? 0;
    const style = has('estilo', 'Defesa') ? 1 : 0;
    ways.push({
      value: armorCa + dodge + magic + shieldCa + style,
      reason: [
        `${body.item.name} ${armorCa}`,
        armor !== 'pesada' && `, Destreza ${signed(dodge)}`,
        magic > 0 && `, mágica +${magic}`,
        withShield,
        style > 0 && ', Defesa +1',
      ]
        .filter(Boolean)
        .join(''),
    });
  } else {
    const way = (value: number, reason: string) =>
      ways.push({
        value: value + shieldCa + (shield ? 0 : bonus('unarmored')),
        reason: reason + withShield,
      });
    way(10 + mods.des, `10, ${dexterity}`);
    if (levelIn('barbaro') > 0) {
      way(10 + mods.des + mods.con, `10, ${dexterity}, Constituição ${signed(mods.con)}`);
    }
    if (levelIn('monge') > 0 && !shield) {
      way(10 + mods.des + mods.sab, `10, ${dexterity}, Sabedoria ${signed(mods.sab)}`);
    }
    if (path('draconica')) way(13 + mods.des, `escamas 13, ${dexterity}`);
    if (character.active.includes('arcana')) {
      way(13 + mods.des, `Armadura Arcana 13, ${dexterity}`);
    }
    for (const { item, effect } of worn) {
      if (effect.baseCa) {
        way(effect.baseCa + mods.des, `${item.name} ${effect.baseCa}, ${dexterity}`);
      }
    }
  }
  const best = ways.reduce((a, b) => (b.value > a.value ? b : a));
  const others =
    bonus('ca') +
    adjust('ca') +
    (character.active.includes('escudo') ? 5 : 0) +
    (character.active.includes('fe') ? 2 : 0) +
    (character.active.includes('velocidade') ? 2 : 0);
  return {
    ca: best.value + others,
    caReason: best.reason + (others ? `, outros ${signed(others)}` : ''),
  };
}

function speedOf(at: Basis, { body, shield }: InUse, scores: Scores) {
  const { character, race, subrace, levelIn, bonus, adjust, suffers } = at;
  let speed = (subrace?.speed ?? race?.speed ?? 9) + bonus('speed') + adjust('deslocamento');
  if (levelIn('barbaro') >= 5 && body?.gear?.armor !== 'pesada') speed += 3;
  if (!body && !shield) {
    speed += step(
      levelIn('monge'),
      [
        [2, 3],
        [6, 4.5],
        [10, 6],
        [14, 7.5],
        [18, 9],
      ],
      0,
    );
  }
  const heavy = body?.gear?.minStrength;
  if (heavy && scores.for < heavy && race?.id !== 'anao') speed -= 3;
  if (character.active.includes('velocidade')) speed *= 2;
  if (character.exhaustion >= 2) speed /= 2;
  const stuck =
    character.exhaustion >= 5 ||
    suffers('agarrado', 'contido', 'paralisado', 'petrificado', 'inconsciente', 'atordoado');
  return stuck ? 0 : Math.max(0, speed);
}

function hitPoints(
  { character, library, subrace, level, levelIn, path, adjust }: Basis,
  mods: Scores,
) {
  const perLevel = character.levels.map((id, index) => {
    const die = library.classById.get(id)?.die ?? 8;
    const rolled = index === 0 ? die : character.rolls[index] || die / 2 + 1;
    return Math.max(1, rolled + mods.con);
  });
  const total =
    perLevel.reduce((sum, gained) => sum + gained, 0) +
    (subrace?.id === 'colina' ? level : 0) +
    (path('draconica') ? levelIn('feiticeiro') : 0) +
    adjust('pv');
  const max = Math.max(1, total);
  return character.exhaustion >= 4 ? Math.floor(max / 2) : max;
}

const AMMO: readonly (readonly [match: RegExp, ammo: string])[] = [
  [/crossbow/, 'crossbow-bolt'],
  [/bow/, 'arrow'],
  [/^sling$/, 'sling-bullet'],
  [/./, 'blowgun-needle'],
];

function attacksOf(
  at: Basis,
  { used, body, shield }: InUse,
  mods: Scores,
  proficiency: number,
  trained: ReturnType<typeof training>,
) {
  const { character, race, levelIn, path, has, bonus, adjust } = at;
  const monk = levelIn('monge');
  const barbarian = levelIn('barbaro');
  const raging = character.active.includes('furia') && barbarian > 0;
  const rage = raging ? (BARBARIAN?.table[barbarian - 1]?.rageDamage ?? 0) : 0;
  /** O dado das artes marciais, sem armadura nem escudo. */
  const monkDie =
    monk > 0 && !body && !shield
      ? step(
          monk,
          [
            [1, 4],
            [5, 6],
            [11, 8],
            [17, 10],
          ],
          0,
        )
      : 0;
  const fighter = levelIn('guerreiro');
  const crit = !path('campeao') ? 20 : fighter >= 15 ? 18 : fighter >= 3 ? 19 : 20;
  const brutal =
    (race?.id === 'meio-orc' ? 1 : 0) +
    step(
      barbarian,
      [
        [9, 1],
        [13, 2],
        [17, 3],
      ],
      0,
    );
  const held = used.filter(({ gear }) => gear?.weapon);
  const attacks = held.flatMap(({ item, gear }): Attack[] => {
    if (!gear) return [];
    const properties = gear.properties ?? [];
    const is = (property: string) => properties.includes(property);
    const ranged = gear.ranged === true;
    const magic = item.magic ?? 0;
    const martialArts =
      monkDie > 0 &&
      !ranged &&
      (gear.id === 'shortsword' ||
        (gear.weapon === 'simples' && !is('pesada') && !is('duas mãos')));
    const best = mods.des > mods.for ? 'des' : 'for';
    const ability: Ability =
      ranged && !is('arremesso')
        ? 'des'
        : is('acuidade') || martialArts
          ? best
          : ranged
            ? 'des'
            : 'for';
    const proficient =
      item.proficient ??
      (trained.weapons.has(gear.id) ||
        (gear.weapon === 'simples' ? trained.simpleWeapons : trained.martialWeapons));
    let die = item.twoHanded && gear.versatile ? gear.versatile : (gear.damage ?? '');
    if (martialArts && die && Number(die.split('d')[1]) < monkDie) die = `1d${monkDie}`;
    const twoHands = item.twoHanded === true || is('duas mãos');
    const fromAbility =
      item.offHand && !has('estilo', 'Combate com Duas Armas')
        ? Math.min(0, mods[ability])
        : mods[ability];
    const damage =
      magic +
      fromAbility +
      (!ranged && !twoHands && held.length === 1 && has('estilo', 'Duelismo') ? 2 : 0) +
      (!ranged && ability === 'for' ? rage : 0) +
      (gear.id === 'longbow' || gear.id === 'shortbow' ? bonus('bows') : 0);
    const ammoId = AMMO.find(([match]) => match.test(gear.id))?.[1];
    return [
      {
        id: item.id,
        name: item.name + plus(magic).replace('+', ' +'),
        bonus:
          mods[ability] +
          (proficient ? proficiency : 0) +
          magic +
          (ranged && has('estilo', 'Arquearia') ? 2 : 0) +
          adjust('ataque'),
        damage: die && die + plus(damage),
        damageType: gear.damageType ?? '',
        tags: [
          ...properties.filter((property) => property !== 'especial'),
          ...(gear.reach ? [gear.reach] : []),
          ...(twoHands && !ranged && has('estilo', 'Combate com Armas Grandes')
            ? ['role de novo 1 e 2 no dano']
            : []),
          ...(item.offHand ? ['ação bônus'] : []),
        ],
        crit,
        ammo: is('munição') ? character.items.find(({ ref }) => ref === ammoId) : undefined,
        melee: !ranged,
        proficient,
        extraDice: ranged ? 0 : brutal,
      },
    ];
  });
  const fist: Ability = monkDie > 0 && mods.des > mods.for ? 'des' : 'for';
  const punch = mods[fist] + (fist === 'for' ? rage : 0);
  attacks.push({
    id: 'desarmado',
    name: 'Golpe desarmado',
    bonus: mods[fist] + proficiency + adjust('ataque'),
    damage: monkDie > 0 ? `1d${monkDie}${plus(punch)}` : String(Math.max(0, 1 + punch)),
    damageType: 'contundente',
    tags: [],
    crit,
    melee: true,
    proficient: true,
    extraDice: 0,
  });
  const warrior = ['guerreiro', 'barbaro', 'monge', 'paladino', 'patrulheiro'];
  return {
    attacks,
    raging,
    attacksPerAction:
      fighter >= 20 ? 4 : fighter >= 11 ? 3 : warrior.some((id) => levelIn(id) >= 5) ? 2 : 1,
  };
}

/** Quantas magias conhece quem ganha magia pela subclasse, do 3º nível em diante. */
const THIRD_KNOWN = [3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13];
const topCircle = (slots: readonly number[]) =>
  slots.reduce((top, count, index) => (count > 0 ? index + 1 : top), 0);

function spellcasting(at: Basis, mods: Scores, proficiency: number) {
  const { character, library, classes, path, has, bonus, adjust } = at;
  const casting: Casting[] = [];
  const pact = { count: 0, circle: 0 };
  const casterLevels: number[] = [];
  let shared = 0;
  for (const [id, level] of Object.entries(classes)) {
    const data = library.classById.get(id);
    if (!data) continue;
    const third =
      !data.casting && level >= 3
        ? library.subclassById.get(character.subclasses[id] ?? '')?.casting
        : undefined;
    const ability = data.casting ?? third?.ability;
    const half = isHalfCaster(data);
    const row = data.table[level - 1];
    if (!ability || !row || (half && level < 2)) continue;
    let top: number;
    if (id === 'bruxo') {
      top = Math.min(5, Math.ceil(level / 2));
      pact.circle = top;
      pact.count = row.slots[top - 1] ?? 0;
    } else {
      const share = third ? 3 : half ? 2 : 1;
      casterLevels.push(Math.ceil(level / share));
      shared += Math.floor(level / share);
      top = Math.min(9, Math.ceil(Math.ceil(level / share) / 2));
    }
    const lore = id === 'bardo' && path('conhecimento');
    casting.push({
      class: id,
      name: data.name,
      ability,
      list: third?.list ?? data.list ?? id,
      level,
      dc: 8 + proficiency + mods[ability] + bonus('spellDc') + adjust('cd'),
      attack: proficiency + mods[ability] + bonus('spellDc') + adjust('cd'),
      mode: third ? 'conhece' : (data.mode ?? 'conhece'),
      cantrips:
        (third ? (level >= 10 ? 3 : 2) : (row.cantrips ?? 0)) +
        (id === 'druida' && path('terra') ? 1 : 0) +
        (id === 'bruxo' && has('pacto', 'Pacto do Tomo') ? 3 : 0),
      max: third
        ? (THIRD_KNOWN[level - 3] ?? 0)
        : data.mode === 'prepara'
          ? Math.max(1, (half ? Math.floor(level / 2) : level) + mods[ability])
          : (row.known ?? 0) + (lore && level >= 6 ? 2 : 0),
      top,
      anyList: id === 'bardo' && (level >= 10 || (lore && level >= 6)),
    });
  }
  // Uma classe só segue a própria tabela; várias somam os níveis de conjurador.
  const casterLevel = casterLevels.length === 1 ? (casterLevels[0] ?? 0) : shared;
  const slots = WIZARD?.table[Math.min(20, casterLevel) - 1]?.slots ?? [0, 0, 0, 0, 0, 0, 0, 0, 0];
  return { casting, pact, slots };
}

function grantedSpells({ character, library, classes, level, race, subrace, levelIn, has }: Basis) {
  const granted: GrantedSpell[] = [];
  const extraList: string[] = [];
  for (const [id, classLevel] of Object.entries(classes)) {
    const data = library.classById.get(id);
    const subclass = library.subclassById.get(character.subclasses[id] ?? '');
    if (!data || !subclass || classLevel < data.subclassLevel) continue;
    const ability = data.casting ?? subclass.casting?.ability ?? 'sab';
    const land =
      id === 'druida' && subclass.id === PATH.terra && classLevel >= 3
        ? library.options.terreno.find(
            ({ name }) => name === character.choices['druida:terreno']?.[0],
          )
        : undefined;
    for (const [from, book] of [
      [subclass.name, subclass.spells],
      [`Terreno: ${land?.name}`, land?.spells],
    ] as const) {
      for (const [need, spells] of Object.entries(book ?? {})) {
        if (classLevel < Number(need)) continue;
        if (id === 'bruxo') extraList.push(...spells);
        else for (const spell of spells) granted.push({ id: spell, class: id, from, ability });
      }
    }
  }
  if (race?.id === 'tiefling') {
    const own = { class: '', ability: 'car' } as const;
    granted.push({ ...own, id: 'thaumaturgy', from: 'Tiefling' });
    if (level >= 3) {
      granted.push({
        ...own,
        id: 'hellish-rebuke',
        from: 'Tiefling, 2º círculo',
        free: 'infernal1',
      });
    }
    if (level >= 5) granted.push({ ...own, id: 'darkness', from: 'Tiefling', free: 'infernal2' });
  }
  if (race?.id === 'elfo' && subrace?.id === 'alto' && character.raceChoices.truque) {
    granted.push({
      id: character.raceChoices.truque,
      class: '',
      from: 'Alto Elfo',
      ability: 'int',
    });
  }
  if (has('pacto', 'Pacto da Corrente') && levelIn('bruxo') >= 3) {
    granted.push({
      id: 'find-familiar',
      class: 'bruxo',
      from: 'Pacto da Corrente',
      ability: 'car',
    });
  }
  return { granted, extraList };
}

/** A partir daqui, a ficha diz "sem limite" no lugar de contar. */
export const UNLIMITED = 99;

function resourcesOf(at: Basis, mods: Scores, proficiency: number): Resource[] {
  const { character, library, race, level, levelIn, path } = at;
  const list: Resource[] = [];
  const add = (
    id: string,
    name: string,
    max: number,
    rest: Resource['rest'],
    more: Partial<Resource> = {},
  ) => {
    if (max > 0) list.push({ id, name, max, rest, ...more });
  };
  const dc = (ability: Ability) => 8 + proficiency + mods[ability];

  const barbarian = levelIn('barbaro');
  const rages = BARBARIAN?.table[barbarian - 1]?.rages ?? 0;
  if (barbarian) add('furia', 'Fúria', barbarian >= 20 ? UNLIMITED : rages, 'longo');

  const bard = levelIn('bardo');
  if (bard) {
    const die = bard >= 15 ? 12 : bard >= 10 ? 10 : bard >= 5 ? 8 : 6;
    add('insp', 'Inspiração de Bardo', Math.max(1, mods.car), bard >= 5 ? 'curto' : 'longo', {
      die: `1d${die}`,
    });
  }
  const cleric = levelIn('clerigo');
  const paladin = levelIn('paladino');
  if (cleric >= 2) {
    add('canalc', 'Canalizar Divindade', cleric >= 18 ? 3 : cleric >= 6 ? 2 : 1, 'curto');
  }
  if (paladin >= 3) {
    const both = cleric >= 2 ? 'Canalizar Divindade (paladino)' : 'Canalizar Divindade';
    add('canalp', both, 1, 'curto');
  }
  if (cleric >= 10) add('interv', 'Intervenção Divina', 1, 'longo');

  const druid = levelIn('druida');
  if (druid >= 2) add('forma', 'Forma Selvagem', druid >= 20 ? UNLIMITED : 2, 'curto');
  if (druid >= 2 && path('terra')) {
    add('recn', 'Recuperação Natural', 1, 'longo', {
      text: `até ${Math.ceil(druid / 2)} círculos`,
    });
  }
  const fighter = levelIn('guerreiro');
  if (fighter) add('folego', 'Retomar o Fôlego', 1, 'curto', { die: `1d10+${fighter}` });
  if (fighter >= 2) add('surto', 'Surto de Ação', fighter >= 17 ? 2 : 1, 'curto');
  if (fighter >= 9) {
    add('indom', 'Indomável', fighter >= 17 ? 3 : fighter >= 13 ? 2 : 1, 'longo');
  }
  const monk = levelIn('monge');
  if (monk >= 2) add('chi', 'Chi', monk, 'curto', { pool: true, text: `CD ${dc('sab')}` });
  if (monk >= 6 && path('maoAberta')) {
    add('integ', 'Integridade Corporal', 1, 'longo', { text: `cura ${monk * 3} PV` });
  }
  if (paladin) {
    add('cura', 'Cura pelas Mãos', paladin * 5, 'longo', { pool: true });
    add('sentido', 'Sentido Divino', Math.max(1, 1 + mods.car), 'longo');
  }
  if (paladin >= 14) add('toque', 'Toque Purificador', Math.max(1, mods.car), 'longo');
  if (paladin >= 20) {
    const last = library.subclassById
      .get(character.subclasses.paladino ?? '')
      ?.features.find((feature) => feature.level === 20);
    add('halo', last?.name ?? 'Poder do 20º nível', 1, 'longo');
  }
  if (levelIn('ladino') >= 20) add('golpe', 'Golpe de Sorte', 1, 'curto');

  const sorcerer = levelIn('feiticeiro');
  if (sorcerer >= 2) add('fei', 'Pontos de Feitiçaria', sorcerer, 'longo', { pool: true });
  const wizard = levelIn('mago');
  if (wizard) {
    add('reca', 'Recuperação Arcana', 1, 'longo', {
      text: `até ${Math.ceil(wizard / 2)} círculos`,
    });
  }
  if (wizard >= 20) add('assin', 'Assinatura Mágica', 2, 'curto');

  const warlock = levelIn('bruxo');
  [11, 13, 15, 17].forEach((need, index) => {
    if (warlock < need) return;
    add(`arc${index + 6}`, `Arcano Místico, ${index + 6}º círculo`, 1, 'longo');
  });
  if (warlock >= 20) add('mestre', 'Mestre Místico', 1, 'longo');
  if (path('infero')) {
    if (warlock >= 6) add('sorte', 'A Própria Sorte', 1, 'curto', { die: '1d10' });
    if (warlock >= 14) add('inferno', 'Lançar no Inferno', 1, 'longo', { die: '10d10' });
  }
  if (race?.id === 'draconato') {
    const dragon = DRAGONS[character.raceChoices.dragao ?? ''];
    add('sopro', 'Sopro', 1, 'curto', {
      die: `${level >= 16 ? 5 : level >= 11 ? 4 : level >= 6 ? 3 : 2}d6`,
      text: dragon
        ? `${dragon.damage}, ${dragon.area}, ${ABILITY_NAMES[dragon.save]} CD ${dc('con')}`
        : `CD ${dc('con')}`,
    });
  }
  if (race?.id === 'meio-orc') add('impl', 'Resistência Implacável', 1, 'longo');
  if (race?.id === 'tiefling' && level >= 3) {
    add('infernal1', 'Repreensão Infernal', 1, 'longo');
    if (level >= 5) add('infernal2', 'Escuridão', 1, 'longo');
  }
  // Os usos das classes criadas.
  for (const [id, classLevel] of Object.entries(at.classes)) {
    library.classById.get(id)?.resources?.forEach(({ name, amount, rest }, index) => {
      const max =
        amount === 'nivel'
          ? classLevel
          : amount === 'proficiencia'
            ? proficiency
            : amount in mods
              ? Math.max(1, mods[amount as Ability])
              : Number(amount) || 0;
      add(`${id}:uso${index}`, name, max, rest);
    });
  }
  for (const { id, name, max, rest } of character.resources)
    add(id, name, max, rest, { own: true });
  return list;
}

function pending(at: Basis, choices: readonly Choice[], casting: readonly Casting[]): Todo[] {
  const { character, library, classes, race, subrace } = at;
  const list: Todo[] = [];
  const add = (id: string, text: string, go: string) => list.push({ id, text, go });
  if (!race) add('raca', 'Escolher a raça', 'origem');
  else {
    if (race.subraces.length > 0 && !subrace) {
      add('raca', `Escolher o tipo de ${race.name.toLowerCase()}`, 'origem');
    }
    if (character.raceBoosts.length < (race.choose ?? 0)) {
      add('raca-atributos', 'Escolher os atributos da raça', 'origem');
    }
    if (race.id === 'draconato' && !character.raceChoices.dragao) {
      add('dragao', 'Escolher o dragão ancestral', 'origem');
    }
    if (
      race.id === 'meio-elfo' &&
      !(character.raceChoices.pericia1 && character.raceChoices.pericia2)
    ) {
      add('raca-pericias', 'Escolher as perícias da raça', 'origem');
    }
    if (subrace?.id === 'alto' && race.id === 'elfo' && !character.raceChoices.truque) {
      add('truque', 'Escolher o truque do alto elfo', 'origem');
    }
  }
  if (character.backgroundSkills.length < 2) {
    add('antecedente', 'Escolher o antecedente', 'origem');
  }
  for (const id of Object.keys(classes)) {
    const data = library.classById.get(id);
    if (!data) continue;
    const need = id === character.levels[0] ? data.skillCount : multiclassSkills(id);
    const missing = need - (character.skills[id] ?? []).length;
    if (missing > 0) {
      const what = missing === 1 ? '1 perícia' : `${missing} perícias`;
      add(`pericias:${id}`, `Escolher ${what} de ${data.name.toLowerCase()}`, `pericias:${id}`);
    }
  }
  for (const { id, name, count, have } of choices) {
    if (have >= count) continue;
    add(`escolha:${id}`, count > 1 ? `${name}, faltam ${count - have}` : name, `escolha:${id}`);
  }
  for (const one of casting) {
    const levels = character.spells
      .filter((spell) => spell.class === one.class)
      .map((spell) => library.spellById.get(spell.id)?.level ?? 1);
    const name = one.name.toLowerCase();
    const cantrips = one.cantrips - levels.filter((level) => level === 0).length;
    if (cantrips > 0) {
      add(
        `truques:${one.class}`,
        `Escolher ${cantrips} ${cantrips > 1 ? 'truques' : 'truque'} de ${name}`,
        'magias',
      );
    }
    // Do 6º círculo em diante, as do bruxo são Arcanos Místicos, fora da conta.
    const known = levels.filter((level) => level > 0 && !(one.class === 'bruxo' && level > 5));
    if (one.mode === 'conhece') {
      const missing = one.max - known.length;
      if (missing > 0) {
        add(
          `magias:${one.class}`,
          `Aprender ${missing} ${missing > 1 ? 'magias' : 'magia'} de ${name}`,
          'magias',
        );
      }
    } else if (one.class === 'mago') {
      const missing = 6 + 2 * (one.level - 1) - known.length;
      if (missing > 0) {
        add(
          'magias:mago',
          `Copiar ${missing} ${missing > 1 ? 'magias' : 'magia'} no grimório`,
          'magias',
        );
      }
    }
  }
  return list;
}

/** Tudo que a ficha calcula a partir das escolhas, dos itens e do que está ligado. */
export function sheetOf(character: Character, library: Library): Sheet {
  const at = basis(character, library);
  const { classes, level, levelIn, race, subrace, path, bonus, adjust, suffers } = at;
  const proficiency = 2 + Math.floor((Math.max(1, level) - 1) / 4) + adjust('proficiencia');
  const abilities = abilityScores(at);
  const { scores, mods } = abilities;
  const trained = training(at);
  const inUse = gearInUse(at);
  const { body, shield } = inUse;
  const choices = classChoices(at);
  const { skills, initiative } = skillValues(at, choices, mods, proficiency);
  const { casting, pact, slots } = spellcasting(at, mods, proficiency);
  const { attacks, attacksPerAction, raging } = attacksOf(at, inUse, mods, proficiency, trained);

  const first = library.classById.get(character.levels[0] ?? '');
  const aura = levelIn('paladino') >= 6 ? Math.max(1, mods.car) : 0;
  const saves = Object.fromEntries(
    ABILITIES.map((id) => {
      const proficient =
        first?.saves.includes(id) === true ||
        levelIn('monge') >= 14 ||
        (id === 'sab' && levelIn('ladino') >= 15);
      return [
        id,
        {
          value:
            mods[id] +
            (proficient ? proficiency : 0) +
            aura +
            bonus('saves') +
            adjust('resistencias'),
          proficient,
        },
      ];
    }),
  ) as Sheet['saves'];
  const { exhaustion } = character;
  const passive = (id: string) => 10 + (skills[id]?.value ?? 0);

  return {
    level,
    proficiency,
    race,
    subrace,
    classes,
    ...abilities,
    saves,
    skills,
    perception: passive('percepcao'),
    investigation: passive('investigacao'),
    insight: passive('intuicao'),
    initiative,
    speed: speedOf(at, inUse, scores),
    ...armorClass(at, inUse, mods),
    hpMax: hitPoints(at, mods),
    hitDice: Object.entries(classes).map(([id, count]) => ({
      class: id,
      die: library.classById.get(id)?.die ?? 8,
      count,
    })),
    armor: trained.armor,
    simpleWeapons: trained.simpleWeapons,
    martialWeapons: trained.martialWeapons,
    weapons: trained.weapons,
    tools: trained.tools,
    clumsy:
      (!!body?.gear?.armor && !trained.armor.has(body.gear.armor)) ||
      (!!shield && !trained.armor.has('escudo')),
    stealthPenalty: body?.gear?.noisy === true,
    casting,
    slots,
    pact,
    attacks,
    attacksPerAction,
    sneakDice: Math.ceil(levelIn('ladino') / 2),
    resources: resourcesOf(at, mods, proficiency),
    features: Object.entries(classes).flatMap(([id, classLevel]) => {
      const data = library.classById.get(id);
      const subclass = library.subclassById.get(character.subclasses[id] ?? '');
      return [data, subclass]
        .flatMap((one) => (one ? one.features.map((feature) => ({ from: one.name, feature })) : []))
        .filter(({ feature }) => feature.level <= classLevel)
        .sort((a, b) => a.feature.level - b.feature.level);
    }),
    traits: [...(race?.traits ?? []), ...(subrace?.traits ?? [])],
    choices,
    todo: pending(at, choices, casting),
    ...grantedSpells(at),
    load:
      character.items.reduce((sum, item) => sum + item.weight * item.count, 0) +
      COINS.reduce((sum, coin) => sum + character.coins[coin], 0) * 0.01,
    capacity: scores.for * 7.5,
    attuned: character.items.filter((item) => item.attuned && item.attunes).length,
    languages: [
      ...new Set([
        ...(race?.languages ?? []).filter((one) => !one.includes('escolha')),
        ...(levelIn('ladino') ? ['Gíria de Ladrão'] : []),
        ...(levelIn('druida') ? ['Druídico'] : []),
        ...(path('draconica') ? ['Dracônico'] : []),
      ]),
    ],
    darkvision: subrace?.darkvision ?? race?.darkvision ?? 0,
    resistances: [
      ...(race?.resistances ?? []),
      ...(race?.id === 'tiefling' ? ['fogo'] : []),
      ...(race?.id === 'anao' ? ['veneno'] : []),
      ...(race?.id === 'draconato'
        ? [DRAGONS[character.raceChoices.dragao ?? '']?.damage ?? []].flat()
        : []),
      ...(raging ? ['contundente', 'cortante', 'perfurante'] : []),
    ],
    disadvantage: {
      checks: exhaustion >= 1 || suffers('envenenado', 'amedrontado'),
      attacks: exhaustion >= 3 || suffers('envenenado', 'amedrontado', 'caido', 'cego', 'contido'),
      saves: exhaustion >= 3,
      dexterity: exhaustion >= 3 || suffers('contido'),
    },
  };
}
export { topCircle };

// ---------- Vida e descanso ----------

export function damage(character: Character, hpMax: number, amount: number): Character {
  const hp = Math.min(character.hp, hpMax);
  const absorbed = Math.min(character.tempHp, amount);
  const taken = amount - absorbed;
  const left = Math.max(0, hp - taken);
  // Dano que passa do zero no tanto da vida máxima mata na hora; caído, é uma falha.
  const failures =
    hp > 0 && left === 0 && taken - hp >= hpMax
      ? 3
      : hp === 0 && taken > 0
        ? Math.min(3, character.deathFailures + 1)
        : character.deathFailures;
  return {
    ...character,
    tempHp: character.tempHp - absorbed,
    hp: left,
    deathFailures: failures,
    concentration: left === 0 ? '' : character.concentration,
  };
}
export const heal = (character: Character, hpMax: number, amount: number): Character =>
  amount > 0
    ? {
        ...character,
        hp: Math.min(hpMax, Math.min(character.hp, hpMax) + amount),
        deathSuccesses: 0,
        deathFailures: 0,
      }
    : character;

export const omit = <T>(record: Record<string, T>, keys: readonly string[]): Record<string, T> =>
  Object.fromEntries(Object.entries(record).filter(([key]) => !keys.includes(key)));

export function shortRest(character: Character, sheet: Sheet): Character {
  const used = omit(
    character.used,
    sheet.resources.filter(({ rest }) => rest === 'curto').map(({ id }) => id),
  );
  // Restauração Feiticeira: 4 pontos voltam no descanso curto.
  if ((sheet.classes.feiticeiro ?? 0) >= 20 && used.fei) used.fei = Math.max(0, used.fei - 4);
  return {
    ...character,
    used,
    pact: 0,
    active: character.active.filter((id) => id !== 'furia' && id !== 'escudo'),
  };
}
export function longRest(character: Character, sheet: Sheet, library: Library): Character {
  const used = omit(
    character.used,
    sheet.resources.map(({ id }) => id),
  );
  // Volta metade dos Dados de Vida, dos maiores para os menores.
  let back = Math.max(1, Math.floor(sheet.level / 2));
  const hitDice = { ...character.hitDice };
  for (const { class: id } of [...sheet.hitDice].sort((a, b) => b.die - a.die)) {
    const spent = hitDice[id] ?? 0;
    const recovered = Math.min(back, spent);
    hitDice[id] = spent - recovered;
    back -= recovered;
  }
  const next: Character = {
    ...character,
    used,
    hitDice,
    pact: 0,
    slots: character.slots.map(() => 0),
    tempHp: 0,
    deathSuccesses: 0,
    deathFailures: 0,
    exhaustion: Math.max(0, character.exhaustion - 1),
    concentration: '',
    active: [],
  };
  return { ...next, hp: sheetOf(next, library).hpMax };
}

// ---------- O que a mesa e os cartões leem ----------

/** Os números calculados, guardados em campos comuns: iniciativa, bônus, Mestre e cartões. */
export function mirrorOf(character: Character, sheet: Sheet, library: Library) {
  const best = [...sheet.casting].sort((a, b) => b.dc - a.dc)[0];
  return {
    raca: (sheet.subrace && sheet.race?.id !== 'humano' ? sheet.subrace : sheet.race)?.name ?? '',
    classe: classLine(sheet, library),
    antecedente: character.background,
    nivel: Math.max(1, sheet.level),
    pv_max: sheet.hpMax,
    ca: sheet.ca,
    iniciativa: sheet.initiative,
    deslocamento: sheet.speed,
    proficiencia: sheet.proficiency,
    percepcao_passiva: sheet.perception,
    cd_magia: best?.dc ?? 0,
    ...sheet.scores,
  };
}
export const classLine = ({ classes }: Pick<Sheet, 'classes'>, library: Library) =>
  Object.entries(classes)
    .map(([id, level]) => `${library.classById.get(id)?.name ?? id} ${level}`)
    .join(', ');
export const skillAbility = (id: string) => skillById.get(id)?.ability ?? 'int';
export type { ClassData };
