import type { ListItem, PrimitiveValue, SheetValues } from '@tabula/domain';
import { gearItem, loadBook, weaponItem } from './catalog';
import { classOf, listOf, numberOf, rankOf, wearArmor, type Changes } from './rules';

/** Arma, armadura e pacote baratos, que cabem nas 15 peças de ouro do começo. */
export function kitFor(values: SheetValues): {
  weapons: string[];
  armor: string[];
  gear: string[];
} {
  const knows = (id: string) => rankOf(values, id) > 0;
  const nimble = numberOf(values, 'des') > numberOf(values, 'for');
  const weapons = !knows('marcial')
    ? ['Bordão', 'Besta']
    : nimble
      ? ['Florete', 'Arco Curto']
      : ['Espada Longa', 'Azagaia'];
  const armor =
    knows('media') && !nimble
      ? 'Cota de Escamas'
      : knows('leve')
        ? 'Couro Batido'
        : 'Roupas de Explorador';
  return {
    weapons,
    armor: [armor, ...(knows('marcial') && !nimble ? ['Escudo de Aço'] : [])],
    gear: [
      'Pacote do Aventureiro',
      ...(classOf(values)?.treinadas.includes('ladinagem') ? ['Kit de Ladrão'] : []),
    ],
  };
}

const COINS = { PL: 1000, PO: 100, PP: 10, PC: 1 } as const;
const priceOf = (text: string) => {
  const match = /^([\d.]+) (PL|PO|PP|PC)$/.exec(text);
  return match ? Number(match[1]) * COINS[match[2] as keyof typeof COINS] : 0;
};
const START = 15 * COINS.PO;

/** Põe o kit na ficha e deixa o troco em moedas, se ela ainda não tem nenhuma. */
export async function kitChanges(values: SheetValues, newId: () => string): Promise<Changes> {
  const kit = kitFor(values);
  const [weapons, armors, gear] = await Promise.all([
    loadBook('armas'),
    loadBook('armaduras'),
    loadBook('itens'),
  ]);
  const pick = <T extends { name: string }>(list: readonly T[], names: readonly string[]) =>
    names.flatMap((name) => list.find((one) => one.name === name) ?? []);
  const item = (entry: Record<string, PrimitiveValue>): ListItem => ({
    id: newId(),
    values: entry,
  });
  const chosen = {
    weapons: pick(weapons, kit.weapons),
    armor: pick(armors, kit.armor),
    gear: pick(gear, kit.gear),
  };
  const spent = [...chosen.weapons, ...chosen.armor, ...chosen.gear].reduce(
    (sum, { price }) => sum + priceOf(price),
    0,
  );
  const poor = ['pl', 'po', 'pp', 'pc'].every((id) => numberOf(values, id) === 0);
  const left = Math.max(0, START - spent);
  return {
    ...Object.assign({}, ...chosen.armor.map((armor) => wearArmor(values, armor))),
    ataques: [
      ...listOf(values, 'ataques'),
      ...chosen.weapons.map((weapon) =>
        item(weaponItem(weapon, numberOf(values, 'for'), numberOf(values, 'des'))),
      ),
    ],
    equipamento: [
      ...listOf(values, 'equipamento'),
      ...chosen.gear.map((one) => item(gearItem(one))),
    ],
    ...(poor && {
      po: Math.floor(left / COINS.PO),
      pp: Math.floor((left % COINS.PO) / COINS.PP),
      pc: left % COINS.PP,
    }),
  };
}
