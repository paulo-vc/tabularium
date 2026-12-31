import type { Creature, CreatureAttack } from '@tabula/domain';

/** O nível está nas características, com o sinal tipográfico ("−1"). */
export function creatureLevel(creature: Creature): number {
  const text = creature.stats.find(({ label }) => label === 'Nível')?.value ?? '';
  const level = Number(text.replace('−', '-'));
  return text && Number.isInteger(level) ? level : 0;
}
/** "Nível 2 · Médio · fera, goblin" → ["fera", "goblin"]. */
export const creatureTraits = (creature: Creature): string[] =>
  (creature.kind?.split('·')[2] ?? '')
    .split(',')
    .map((trait) => trait.trim())
    .filter(Boolean);

// ---------- Encontros ----------

const XP = [10, 15, 20, 30, 40, 60, 80, 120, 160] as const;
/** XP de uma criatura pelo nível dela contra o do grupo (de −4 a +4). */
export function creatureXp(level: number, party: number): number {
  const difference = level - party;
  // Bem abaixo do grupo não conta; muito acima, o orçamento já estourou.
  return difference < -4 ? 0 : (XP[Math.min(8, difference + 4)] ?? 0);
}
export const THREATS = [
  { id: 'trivial', name: 'Trivial', base: 40, each: 10 },
  { id: 'baixa', name: 'Baixa', base: 60, each: 20 },
  { id: 'moderada', name: 'Moderada', base: 80, each: 20 },
  { id: 'severa', name: 'Severa', base: 120, each: 30 },
  { id: 'extrema', name: 'Extrema', base: 160, each: 40 },
] as const;
export const budget = (threat: (typeof THREATS)[number], players: number) =>
  Math.max(0, threat.base + (players - 4) * threat.each);
/** A maior ameaça cujo orçamento o encontro alcança. */
export function threatOf(xp: number, players: number): string {
  if (xp <= 0) return 'Vazio';
  const extreme = THREATS[THREATS.length - 1];
  if (extreme && xp > budget(extreme, players)) return 'Além da extrema';
  return THREATS.find((threat) => xp <= budget(threat, players))?.name ?? 'Extrema';
}

/** Sorteia um ou dois tipos de criatura que somem a ameaça pedida. Vazio se nada serve. */
export function drawEncounter<T extends { level: number; traits: readonly string[] }>(
  pool: readonly T[],
  { threat, players, level }: { threat: string; players: number; level: number },
  random = Math.random,
): { one: T; count: number }[] {
  const near = pool.filter((one) => Math.abs(one.level - level) <= 4);
  const pick = <V>(items: readonly V[]) => items[Math.floor(random() * items.length)];
  for (let left = 900; left > 0; left--) {
    const first = pick(near);
    if (!first) return [];
    const kin = near.filter((one) => one !== first && one.traits[0] === first.traits[0]);
    const second = random() < 0.6 ? pick(kin) : undefined;
    const drawn = [
      { one: first, count: 1 + Math.floor(random() * (second ? 3 : 5)) },
      ...(second ? [{ one: second, count: 1 + Math.floor(random() * 4) }] : []),
    ];
    const xp = drawn.reduce((sum, { one, count }) => sum + creatureXp(one.level, level) * count, 0);
    if (threatOf(xp, players) === threat) return drawn;
  }
  return [];
}

// ---------- Elite e fraco ----------

export type Adjustment = 'normal' | 'elite' | 'fraco';
export const adjustedLevel = (level: number, kind: Adjustment) =>
  kind === 'elite'
    ? level + (level <= 0 ? 2 : 1)
    : kind === 'fraco'
      ? level - (level === 1 ? 2 : 1)
      : level;
const hpShift = (level: number, kind: Adjustment) => {
  if (kind === 'elite') return level <= 1 ? 10 : level <= 4 ? 15 : level <= 19 ? 20 : 30;
  return -(level <= 2 ? 10 : level <= 5 ? 15 : level <= 20 ? 20 : 30);
};
const signed = (value: number) => (value < 0 ? `−${-value}` : `+${value}`);
const toNumber = (text: string) => Number(text.replace('−', '-'));
/** Soma no que é teste ou CD dentro de um texto. */
export const shiftText = (text: string, by: number) =>
  text
    .replace(/\bCD (\d+)/g, (_, dc: string) => `CD ${Number(dc) + by}`)
    .replace(
      /(2º ataque )([+−]\d+)(, 3º )([+−]\d+)/g,
      (_, a: string, second: string, b: string, third: string) =>
        `${a}${signed(toNumber(second) + by)}${b}${signed(toNumber(third) + by)}`,
    );
function shiftAbility(ability: CreatureAttack, by: number): CreatureAttack {
  const next = { ...ability };
  if (ability.notes) next.notes = shiftText(ability.notes, by);
  if (ability.roll) {
    next.roll = ability.roll.replace(/^1d20([+-]\d+)$/, (_, bonus: string) => {
      const total = Number(bonus) + by;
      return `1d20${total < 0 ? total : `+${total}`}`;
    });
    // O dano de um golpe muda; o de uma magia ou sopro também, e a mesa ajusta se for contínuo.
    if (ability.damage) next.damage = shiftDamage(ability.damage, by);
  }
  return next;
}
function shiftDamage(damage: string, by: number): string {
  const match = /^(\d*d\d+)([+-]\d+)?(.*)$/.exec(damage);
  if (!match) return damage;
  const total = Number(match[2] ?? 0) + by;
  const flat = total === 0 ? '' : total < 0 ? String(total) : `+${total}`;
  return `${match[1]}${flat}${match[3]}`;
}
/** A versão mais forte ou mais fraca, como o livro ensina: ±2 em quase tudo e os PV pelo nível. */
export function adjustCreature(creature: Creature, kind: Adjustment): Creature {
  if (kind === 'normal') return creature;
  const by = kind === 'elite' ? 2 : -2;
  const level = creatureLevel(creature);
  const shown = String(adjustedLevel(level, kind)).replace('-', '−');
  const checks = new Set(['CA', 'Fortitude', 'Reflexos', 'Vontade', 'Percepção']);
  return {
    ...creature,
    id: `${creature.id}-${kind}`.slice(-64),
    name: `${creature.name} ${kind}`.slice(0, 60),
    ...(creature.kind && { kind: creature.kind.replace(/^Nível [−\d]+/, `Nível ${shown}`) }),
    hp: Math.max(1, creature.hp + hpShift(level, kind)),
    ...(creature.initiative && {
      initiative: creature.initiative.replace(/^[+−-]\d+$/, (text) =>
        signed(toNumber(text) + by).replace('−', '-'),
      ),
    }),
    stats: creature.stats.map(({ label, value }) => {
      if (label === 'Nível') return { label, value: shown };
      if (!checks.has(label)) return { label, value };
      return {
        label,
        value: value.replace(/^([+−]?)(\d+)/, (text, sign: string) =>
          sign ? signed(toNumber(text) + by) : String(Number(text) + by),
        ),
      };
    }),
    attacks: creature.attacks.map((ability) => shiftAbility(ability, by)),
    ...(creature.text && {
      text: shiftText(creature.text, by).replace(
        /^(\*\*Perícias:\*\*)(.*)$/m,
        (_, head, list) =>
          `${String(head)}${String(list).replace(/[+−]\d+/g, (text) => signed(toNumber(text) + by))}`,
      ),
    }),
  };
}
