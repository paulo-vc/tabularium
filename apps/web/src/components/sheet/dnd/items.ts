import type { ClassData, Gear, Library, MagicItem } from './book';
import type { Coin, Item, Purse } from './character';
import type { Sheet } from './rules';

/** A munição pesa por unidade; o livro dá o peso do pacote. */
export const gearItem = (gear: Gear, id: string, count = 1): Item => ({
  id,
  ref: gear.id,
  name: gear.name,
  count,
  weight: gear.group === 'Munição' ? gear.weight / (gear.count || 1) : gear.weight,
  group: gear.group,
});
/** A peça comum por baixo de cada arma ou armadura mágica: dela vêm o dano e a CA. */
const MAGIC_BASE: Record<string, string> = {
  'm-berserker-axe': 'battleaxe',
  'm-dagger-of-venom': 'dagger',
  'm-dwarven-thrower': 'warhammer',
  'm-hammer-of-thunderbolts': 'maul',
  'm-javelin-of-lightning': 'javelin',
  'm-mace-of-disruption': 'mace',
  'm-mace-of-smiting': 'mace',
  'm-mace-of-terror': 'mace',
  'm-oathbow': 'longbow',
  'm-scimitar-of-speed': 'scimitar',
  'm-trident-of-fish-command': 'trident',
  'm-elven-chain': 'chain-shirt',
  'm-dragon-scale-mail': 'scale-mail',
  'm-dwarven-plate': 'plate-armor',
  'm-demon-armor': 'plate-armor',
  'm-plate-armor-of-etherealness': 'plate-armor',
  'm-armor-of-invulnerability': 'plate-armor',
  'm-armor-of-vulnerability': 'plate-armor',
  'm-glamoured-studded-leather-armor': 'studded-leather-armor',
  'm-animated-shield': 'shield',
  'm-arrow-catching-shield': 'shield',
  'm-shield-of-missile-attraction': 'shield',
  'm-spellguard-shield': 'shield',
};
export function magicItem(magic: MagicItem, id: string, library: Library): Item {
  const item: Item = {
    id,
    ref: magic.id,
    name: magic.name,
    count: 1,
    weight: 0,
    group: magic.group,
    text: magic.text,
    ...(magic.attunement && { attunes: true }),
    ...(magic.effect && { effect: magic.effect }),
  };
  if (magic.group !== 'Arma' && magic.group !== 'Armadura') return item;
  const base = library.gearById.get(
    MAGIC_BASE[magic.id] ?? (magic.group === 'Arma' ? 'longsword' : 'chain-mail'),
  );
  if (!base) return item;
  const bonus = /^(?:\+|Adaga \+)(\d)/.exec(magic.text) ?? /\+(\d) na CA\b/.exec(magic.text);
  const always = magic.id !== 'm-arrow-catching-shield';
  return {
    ...item,
    // Daqui em diante ela é a peça comum, com o nome, o texto e o bônus da mágica.
    ref: base.id,
    weight: base.weight,
    group: base.group,
    ...(bonus && always && { magic: Number(bonus[1]) }),
  };
}

export const isMagic = (item: Item) => item.ref?.startsWith('m-') ?? false;

/** Guarda na mochila: o que é igual se junta. */
export function stack(items: Item[], added: Item) {
  const same =
    added.ref && !added.equipped && !added.magic && !isMagic(added)
      ? items.find(
          (item) =>
            item.ref === added.ref &&
            item.name === added.name &&
            !item.magic &&
            !item.note &&
            added.group !== 'Armas' &&
            added.group !== 'Armaduras',
        )
      : undefined;
  if (same) same.count += added.count;
  else items.push(added);
}

// ---------- Dinheiro, em peças de cobre ----------

const VALUES: readonly (readonly [Coin, number])[] = [
  ['pc', 1],
  ['pp', 10],
  ['pe', 50],
  ['po', 100],
  ['pl', 1000],
];
export const goldOf = (purse: Purse) =>
  VALUES.reduce((sum, [coin, value]) => sum + purse[coin] * value, 0) / 100;
/** Paga com as moedas menores primeiro, e troca uma maior se faltar. `null`: não dá. */
export function pay(purse: Purse, gold: number): Purse | null {
  let due = Math.round(gold * 100);
  if (Math.round(goldOf(purse) * 100) < due) return null;
  const left = { ...purse };
  for (const [coin, value] of VALUES) {
    const used = Math.min(left[coin], Math.floor(due / value));
    left[coin] -= used;
    due -= used * value;
  }
  if (due === 0) return left;
  const change = VALUES.find(([coin, value]) => left[coin] > 0 && value >= due);
  if (!change) return null;
  left[change[0]] -= 1;
  return receive(left, (change[1] - due) / 100);
}
export function receive(purse: Purse, gold: number): Purse {
  const copper = Math.round(gold * 100);
  return {
    ...purse,
    po: purse.po + Math.floor(copper / 100),
    pp: purse.pp + Math.floor((copper % 100) / 10),
    pc: purse.pc + (copper % 10),
  };
}
export const priceText = (gold: number) =>
  gold >= 1
    ? `${gold.toLocaleString('pt-BR')} PO`
    : gold >= 0.1
      ? `${Math.round(gold * 10)} PP`
      : `${Math.round(gold * 100)} PC`;
export const weightText = (kilos: number) =>
  `${kilos.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`;

const ARMOR_TEXT = { leve: 'armadura leve', media: 'armadura média', pesada: 'armadura pesada' };
/** O que o item faz, numa linha: dano, CA, propriedades. */
export function gearText(gear: Gear): string {
  const { armor, armorCa } = gear;
  const dexterity =
    armor === 'leve' ? ' + Destreza' : armor === 'media' ? ' + Destreza (até 2)' : '';
  return [
    gear.damage &&
      `${gear.damage}${gear.versatile ? ` (${gear.versatile} nas duas mãos)` : ''} ${gear.damageType ?? ''}`.trim(),
    armorCa && (armor === 'escudo' ? `CA +${armorCa}` : `CA ${armorCa}${dexterity}`),
    armor && armor !== 'escudo' && ARMOR_TEXT[armor],
    gear.weapon,
    ...(gear.properties ?? []).filter((one) => one !== 'monge'),
    gear.reach,
    gear.minStrength && `Força ${gear.minStrength}`,
    gear.noisy && 'desvantagem em Furtividade',
  ]
    .filter(Boolean)
    .join(', ');
}

/** O que a pessoa escolheu do equipamento inicial: a opção de cada linha e as armas livres. */
export interface StartingPicks {
  options: Record<number, number>;
  /** Por linha e posição: `0-1`. */
  weapons: Record<string, string>;
}
export const DEFAULT_WEAPONS: Record<string, string> = { '?s': 'mace', '?m': 'longsword' };

/** O equipamento inicial da classe, com os pacotes abertos e o que dá para usar já em uso. */
export function startingItems(
  data: ClassData,
  picks: StartingPicks,
  library: Library,
  sheet: Pick<Sheet, 'armor'>,
  newId: () => string,
): Item[] {
  const { always, choices } = data.starting;
  const wanted = [
    ...always,
    ...choices.flatMap((options, line) =>
      (options[picks.options[line] ?? 0] ?? []).map(([id, count], at): [string, number] => [
        id.startsWith('?') ? picks.weapons[`${line}-${at}`] || (DEFAULT_WEAPONS[id] ?? id) : id,
        count,
      ]),
    ),
  ];
  const items: Item[] = [];
  const add = (id: string, count: number) => {
    const gear = library.gearById.get(id);
    if (!gear) return;
    if (gear.contents) {
      for (const [inside, many] of gear.contents) add(inside, many * count);
      return;
    }
    const same = items.find(({ ref }) => ref === id);
    if (same && !gear.weapon) same.count += count;
    else {
      items.push({
        ...gearItem(gear, newId(), count),
        ...((gear.armor || gear.weapon) && { equipped: true }),
      });
    }
  };
  for (const [id, count] of wanted) add(id, count);

  const gearOf = (item: Item) => library.gearById.get(item.ref ?? '');
  let body = 0;
  for (const item of items) {
    const armor = gearOf(item)?.armor;
    if (!armor) continue;
    if (armor !== 'escudo') body += 1;
    if ((armor !== 'escudo' && body > 1) || !sheet.armor.has(armor)) item.equipped = false;
  }
  if (items.some((item) => item.equipped && gearOf(item)?.armor === 'escudo')) {
    for (const item of items) {
      const gear = gearOf(item);
      if (gear?.properties?.includes('duas mãos') && !gear.ranged) item.equipped = false;
    }
  }
  return items;
}
