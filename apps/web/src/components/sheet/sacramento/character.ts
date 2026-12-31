import type { FieldValue, SheetValues } from '@tabula/domain';
import {
  COUNTS,
  DISCARDS,
  isCard,
  NO_HOMEBREW,
  rankOf,
  RESERVES,
  type Count,
  type Homebrew,
  type Library,
  type Reserve,
} from './book';
import { cardOf, PAIN_MAX, sheetOf, type Character, type Cover, type OwnTrail } from './rules';
import { numberOf, textOf } from './template-id';

/*
 * O personagem nos campos da ficha. Os números ficam em campos comuns, que o Mestre também vê e
 * muda; as listas (habilidades, armas, mochila, trilha) vão em JSON nos campos de texto.
 */

export type Changes = Record<string, FieldValue>;

export const ATTRIBUTE_FIELDS = ['fisico', 'velocidade', 'intelecto', 'coragem'] as const;
export const BACKGROUND_FIELDS = [
  'atencao',
  'medicina',
  'montaria',
  'negocios',
  'roubo',
  'suor',
  'tradicao',
  'violencia',
] as const;

/** Um campo de texto guarda 10 mil letras: o que é maior continua nos campos `_2`, `_3`… */
export const TEXT_MAX = 10_000;
export const STORED = { personagem: 1, equipamento: 2, criacoes: 6 } as const;
type StoredField = keyof typeof STORED;
export const partsOf = (field: StoredField) =>
  Array.from({ length: STORED[field] }, (_, index) => (index ? `${field}_${index + 1}` : field));
/** O que passa do último campo fica nele, e não é gravado. */
function split(field: StoredField, saved: string): Changes {
  let rest = saved;
  const fields = partsOf(field);
  return Object.fromEntries(
    fields.map((id, index) => {
      if (index === fields.length - 1) return [id, rest];
      // Sem cortar um emoji ao meio.
      const cut = /[\ud800-\udbff]/.test(rest.charAt(TEXT_MAX - 1)) ? TEXT_MAX - 1 : TEXT_MAX;
      const part = rest.slice(0, cut);
      rest = rest.slice(cut);
      return [id, part];
    }),
  );
}
export const isTooLong = (changes: Changes) =>
  Object.values(changes).some((value) => typeof value === 'string' && value.length > TEXT_MAX);

const savedText = (values: SheetValues, field: StoredField) =>
  partsOf(field)
    .map((id) => textOf(values, id))
    .join('');

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const list = (value: unknown) => (Array.isArray(value) ? value.map(record) : []);
const text = (value: unknown) => (typeof value === 'string' ? value : '');
const count = (value: unknown, min = 0, max = 999) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : 0;
function parse(saved: string): Record<string, unknown> {
  try {
    return record(JSON.parse(saved || '{}'));
  } catch {
    return {};
  }
}

export const homebrewText = (values: SheetValues) => savedText(values, 'criacoes');
const optional = <K extends string, T>(key: K, value: T | '' | 0 | undefined) =>
  (value ? { [key]: value } : {}) as Partial<Record<K, T>>;
export function readHomebrew(saved: string): Homebrew {
  if (!saved) return NO_HOMEBREW;
  const all = parse(saved);
  const named = (value: unknown) => list(value).filter(({ id, name }) => text(id) && text(name));
  return {
    abilities: named(all.abilities).map((one) => ({
      id: text(one.id),
      name: text(one.name),
      kind: text(one.kind) || 'Combate',
      mark: text(one.mark),
      text: text(one.text),
      ...optional('base', text(one.base)),
      ...(typeof one.twoDice === 'number' && { twoDice: count(one.twoDice, 0, 7) }),
      bonus: Object.fromEntries(
        Object.entries(record(one.bonus)).map(([key, value]) => [key, count(value, -9, 20)]),
      ),
    })),
    items: named(all.items).map((one) => {
      const [low, high] = Array.isArray(one.price) ? (one.price as unknown[]) : [];
      const [a, b, c, d] = Array.isArray(one.armor) ? (one.armor as unknown[]) : [];
      return {
        id: text(one.id),
        name: text(one.name),
        section: text(one.section),
        slots: count(one.slots, 0, 50),
        ...(typeof low === 'number' && {
          price: [count(low, 0, 1e6), count(high ?? low, 0, 1e6)] as const,
        }),
        ...optional('damage', text(one.damage)),
        ...optional('note', text(one.note)),
        ...(one.weapon === true && { weapon: true }),
        ...(text(one.count) in COUNTS && {
          count: one.count as Count,
          load: count(one.load, 1, 20),
        }),
        ...optional('range', text(one.range)),
        ...optional('text', text(one.text)),
        ...(text(one.reserve) in RESERVES && { reserve: one.reserve as Reserve }),
        ...(typeof a === 'number' && {
          armor: [count(a, 0, 9), count(b, 1, 9), count(c, 0, 9), count(d, 0, 9)] as const,
        }),
      };
    }),
    trails: named(all.trails).map((one) => ({
      id: text(one.id),
      name: text(one.name),
      motto: text(one.motto),
      steps: list(one.steps).map((step) => ({
        text: text(step.text),
        times: count(step.times, 1, 5) || 1,
      })),
    })),
  };
}
export const writeHomebrew = (homebrew: Homebrew): Changes =>
  split('criacoes', JSON.stringify(homebrew));

const readTrail = (value: unknown): OwnTrail | null => {
  const one = record(value);
  return Array.isArray(one.steps)
    ? {
        ref: text(one.ref),
        name: text(one.name),
        motto: text(one.motto),
        steps: list(one.steps).map((step) => {
          const times = count(step.times, 1, 5) || 1;
          return {
            text: text(step.text),
            times,
            done: count(step.done, 0, times),
            ...(step.own === true && { own: true }),
          };
        }),
      }
    : null;
};
export const ALLIES_MAX = 8;
const COVERS: readonly string[] = ['', 'parcial', 'completa'];

/** O personagem que os campos guardam. O que falta ou veio estragado fica em branco. */
export function readCharacter(values: SheetValues): Character {
  const saved = parse(savedText(values, 'personagem'));
  const gear = parse(savedText(values, 'equipamento'));
  const bonus = record(saved.bonus);
  const mount = record(saved.mount);
  const reserve = record(gear.reserve);
  const hand = (Array.isArray(saved.hand) ? saved.hand : []).filter(
    (card): card is string => typeof card === 'string' && isCard(card),
  );
  const owned = (value: unknown) =>
    list(value)
      .filter(({ ref }) => text(ref))
      .map((one, index) => ({ ...one, id: text(one.id) || `linha-${index}`, ref: text(one.ref) }));
  // O Mestre muda a Vida no campo: o que está riscado sai da conta com o máximo de então.
  const lifeMax = numberOf(values, 'vida_max', 6);
  const life = record(values.vida).current;
  return {
    concept: textOf(values, 'conceito'),
    bounty: numberOf(values, 'recompensa'),
    money: numberOf(values, 'reis', 200),
    attributes: ATTRIBUTE_FIELDS.map((id) => numberOf(values, id)),
    backgrounds: BACKGROUND_FIELDS.map((id) => numberOf(values, id)),
    extraAttributes: count(saved.extraAttributes, 0, 20),
    extraBackgrounds: count(saved.extraBackgrounds, 0, 40),
    xp: numberOf(values, 'xp'),
    ownLevel: count(saved.ownLevel, 0, 30),
    lost: typeof life === 'number' ? Math.max(0, lifeMax - life) : 0,
    pain: count(record(values.dor).current, 0, PAIN_MAX),
    penalty: count(saved.penalty, 0, 6),
    extraLife: count(saved.extraLife, -20, 40),
    bonus: {
      acao: count(bonus.acao, -9, 9),
      movimento: count(bonus.movimento, -9, 9),
      defesa: count(bonus.defesa, -9, 9),
    },
    abilities: owned(saved.abilities).map(({ id, ref }) => ({ id, ref })),
    allies: list(saved.allies)
      .slice(0, ALLIES_MAX)
      .map((one, index) => ({
        id: text(one.id) || `aliado-${index}`,
        name: text(one.name),
        text: text(one.text),
        gives: text(one.gives),
        amount: count(one.amount, -3, 3),
        near: one.near === true,
        ...((one.until === 'combate' || one.until === 'fase') && { until: one.until }),
      })),
    fury: saved.fury === true,
    stained: saved.stained === true,
    cover: COVERS.includes(text(saved.cover)) ? (text(saved.cover) as Cover) : '',
    surprised: saved.surprised === true,
    hand,
    chosen: typeof saved.chosen === 'number' && saved.chosen < hand.length ? saved.chosen : -1,
    discard: text(saved.discard) in DISCARDS ? text(saved.discard) : '',
    sina: count(numberOf(values, 'sina'), 0, 2),
    trail: readTrail(saved.trail),
    trailNotes: textOf(values, 'redencao'),
    story: textOf(values, 'historia'),
    items: list(gear.items).map((one, index) => ({
      id: text(one.id) || `item-${index}`,
      ...optional('ref', text(one.ref)),
      name: text(one.name),
      slots: count(one.slots, 0, 99),
    })),
    weapons: owned(gear.weapons).map((one) => ({
      id: one.id,
      ref: one.ref,
      load: Array.from(
        text((one as Record<string, unknown>).load).slice(0, 20),
        (on) => on === '1',
      ),
    })),
    reserve: {
      rr: count(reserve.rr ?? 12),
      rf: count(reserve.rf),
      re: count(reserve.re),
    },
    armor: text(gear.armor),
    armorDamage: Object.fromEntries(
      Object.entries(record(gear.armorDamage)).map(([id, damage]) => [id, count(damage, 0, 9)]),
    ),
    mount: {
      name: textOf(values, 'montaria_nome'),
      photo: textOf(values, 'montaria_foto'),
      power: count(mount.power, 0, 9),
      endurance: count(mount.endurance, 0, 9),
      loyalty: count(mount.loyalty, 0, 5),
      lost: count(mount.lost, 0, 60),
      pain: count(mount.pain, 0, PAIN_MAX),
      extraLife: count(mount.extraLife, -6, 30),
    },
  };
}

/** Todos os campos que o personagem ocupa, com as contas que o Mestre e o cartão leem. */
export function writeCharacter(character: Character, library: Library): Changes {
  const sheet = sheetOf(character, library);
  const card = cardOf(character);
  const { name: mountName, photo, ...mount } = character.mount;
  const items = [...character.items];
  while (items.length > 0 && !items.at(-1)?.name && !items.at(-1)?.slots) items.pop();
  return {
    conceito: character.concept,
    recompensa: character.bounty,
    reis: character.money,
    ...Object.fromEntries(ATTRIBUTE_FIELDS.map((id, at) => [id, character.attributes[at] ?? 0])),
    ...Object.fromEntries(BACKGROUND_FIELDS.map((id, at) => [id, character.backgrounds[at] ?? 0])),
    xp: character.xp,
    nivel: sheet.level,
    vida: { current: sheet.life },
    vida_max: sheet.lifeMax,
    dor: { current: character.pain },
    acoes: sheet.actions,
    movimentos: sheet.moves,
    defesa: sheet.defense,
    iniciativa: character.discard ? 1 : card ? rankOf(card) : 0,
    sina: character.sina,
    redencao: character.trailNotes,
    historia: character.story,
    montaria_nome: mountName,
    montaria_foto: photo,
    poderes: sheet.abilities
      .map(({ name }) => name)
      .join(', ')
      .slice(0, 2000),
    armamento: character.weapons
      .map(({ ref }) => library.item(ref)?.name)
      .filter(Boolean)
      .join(', ')
      .slice(0, 2000),
    trilha: character.trail?.name ?? '',
    ...split(
      'personagem',
      JSON.stringify({
        extraAttributes: character.extraAttributes,
        extraBackgrounds: character.extraBackgrounds,
        ownLevel: character.ownLevel,
        penalty: character.penalty,
        extraLife: character.extraLife,
        bonus: character.bonus,
        abilities: character.abilities,
        ...(character.allies.length > 0 && { allies: character.allies }),
        fury: character.fury,
        stained: character.stained,
        cover: character.cover,
        surprised: character.surprised,
        hand: character.hand,
        chosen: character.chosen,
        discard: character.discard,
        trail: character.trail,
        mount,
      }),
    ),
    ...split(
      'equipamento',
      JSON.stringify({
        items,
        weapons: character.weapons.map(({ load, ...one }) => ({
          ...one,
          load: load.map((on) => (on ? '1' : '0')).join(''),
        })),
        reserve: character.reserve,
        armor: character.armor,
        armorDamage: character.armorDamage,
      }),
    ),
  };
}

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
/** Só o que muda na ficha. */
export const changesFrom = (values: SheetValues, next: Changes): Changes =>
  Object.fromEntries(Object.entries(next).filter(([id, value]) => !same(values[id], value)));
