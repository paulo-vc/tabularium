import { mergeShip } from './merge';
import {
  EMPTY_SHIP,
  SHIP_DUTY_LIMIT,
  SHIP_ITEM_LIMIT,
  type Ship,
  type ShipBuild,
  type ShipItem,
  type ShipLog,
  type ShipMate,
  type ShipPost,
  type ShipRoom,
  type ShipTally,
} from './schema';

/** Quem mexe no navio, quando, e o ID da linha que entra no registro. */
export interface ShipActor {
  id: string;
  gm: boolean;
  now: number;
  entryId: string;
}

const after = (now: number, last: { at: number } | undefined) => Math.max(now, (last?.at ?? 0) + 1);
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const line = (actor: ShipActor, act: ShipLog['act'], rest: Pick<ShipLog, 'n' | 'what'> = {}) => [
  { id: actor.entryId, at: actor.now, by: actor.id, act, ...rest },
];
const change = (ship: Ship, changes: Partial<Ship>) =>
  mergeShip(ship, { ...EMPTY_SHIP, ...changes });

// ---------- Leitura ----------

/** Só o capitão e o Mestre mudam a construção e os cômodos. */
export const commandsShip = (ship: Ship, actor: Pick<ShipActor, 'id' | 'gm'>): boolean =>
  actor.gm || ship.captain?.id === actor.id;

export const shipMates = (ship: Ship): ShipMate[] => ship.mates.filter((mate) => !mate.gone);
export const shipItems = (ship: Ship): ShipItem[] => ship.items.filter((item) => !item.gone);

const sum = (ship: Ship, key: 'damage' | 'belly') =>
  ship.tallies.reduce((total, tally) => total + tally[key], 0);

/** PV do casco agora. */
export const hullOf = (ship: Ship): number => {
  const max = ship.build?.hull ?? 0;
  return clamp(max - sum(ship, 'damage'), 0, max);
};

/** Dinheiro no cofre. Duas retiradas ao mesmo tempo podem passar do que havia: fica em zero. */
export const vaultOf = (ship: Ship): number => Math.max(0, sum(ship, 'belly'));

/** Quantos postos esta pessoa pode ter: ser capitão já é uma função. */
export const postLimitOf = (ship: Ship, userId: string): number =>
  SHIP_DUTY_LIMIT - (ship.captain?.id === userId ? 1 : 0);

// ---------- Mudanças (o mesmo navio volta quando nada muda) ----------

const tallyOf = (ship: Ship, id: string): ShipTally =>
  ship.tallies.find((tally) => tally.id === id) ?? { id, at: 0, damage: 0, belly: 0 };

/** Dano (`amount` negativo) ou reparo no casco, sem passar de zero nem do máximo. */
export function changeHull(ship: Ship, actor: ShipActor, amount: number): Ship {
  if (!ship.build) return ship;
  const { hull } = ship.build;
  const current = hullOf(ship);
  const next = clamp(current + Math.trunc(amount), 0, hull);
  if (next === current) return ship;
  const tally = tallyOf(ship, actor.id);
  const damage = tally.damage + (hull - next - sum(ship, 'damage'));
  return change(ship, {
    tallies: [{ ...tally, damage, at: after(actor.now, tally) }],
    log: line(actor, next < current ? 'dano' : 'reparo', { n: Math.abs(next - current) }),
  });
}

/** Guarda ou retira (`amount` negativo) dinheiro. Não retira mais do que há. */
export function changeVault(ship: Ship, actor: ShipActor, amount: number): Ship {
  const wanted = Math.trunc(amount);
  const moved = wanted < 0 ? -Math.min(-wanted, vaultOf(ship)) : wanted;
  if (moved === 0) return ship;
  const tally = tallyOf(ship, actor.id);
  return change(ship, {
    tallies: [{ ...tally, belly: tally.belly + moved, at: after(actor.now, tally) }],
    log: line(actor, moved > 0 ? 'guardou' : 'retirou', { n: Math.abs(moved) }),
  });
}

/** Põe esta pessoa a bordo, ou atualiza o nome, a profissão e o Espírito dela. */
export function boardShip(
  ship: Ship,
  actor: ShipActor,
  { name, role, spirit }: Pick<ShipMate, 'name' | 'role' | 'spirit'>,
): Ship {
  const mate = ship.mates.find(({ id }) => id === actor.id);
  if (mate?.gone || (mate?.name === name && mate.role === role && mate.spirit === spirit)) {
    return ship;
  }
  return change(ship, {
    mates: [
      { id: actor.id, name, role, spirit, posts: mate?.posts ?? [], at: after(actor.now, mate) },
    ],
  });
}

/** Assume o posto ou sai dele. */
export function togglePost(ship: Ship, actor: ShipActor, post: ShipPost): Ship {
  const mate = ship.mates.find(({ id }) => id === actor.id);
  if (!mate) return ship;
  // Quem o Mestre tirou do navio volta ao assumir um posto.
  const { gone: _gone, ...aboard } = mate;
  const leaving = mate.posts.includes(post);
  if (!leaving && mate.posts.length >= postLimitOf(ship, actor.id)) return ship;
  const posts = leaving ? mate.posts.filter((other) => other !== post) : [...mate.posts, post];
  return change(ship, {
    mates: [{ ...aboard, posts, at: after(actor.now, mate) }],
    log: line(actor, leaving ? 'saiu' : 'assumiu', { what: post }),
  });
}

/** O Mestre tira do navio quem deixou o bando. */
export function dismissMate(ship: Ship, actor: ShipActor, userId: string): Ship {
  const mate = ship.mates.find(({ id }) => id === userId);
  if (!actor.gm || !mate || mate.gone) return ship;
  return change(ship, {
    mates: [{ ...mate, posts: [], gone: true, at: after(actor.now, mate) }],
    ...(ship.captain?.id === userId && {
      captain: { id: null, at: after(actor.now, ship.captain) },
    }),
  });
}

/** O Mestre escolhe o capitão (`null`: nenhum). */
export function appointCaptain(
  ship: Ship,
  actor: ShipActor,
  captain: { id: string; name: string } | null,
): Ship {
  const id = captain?.id ?? null;
  if (!actor.gm || (ship.captain?.id ?? null) === id) return ship;
  return change(ship, {
    captain: { id, at: after(actor.now, ship.captain) },
    log: line(actor, 'capitao', captain ? { what: captain.name.slice(0, 100) } : {}),
  });
}

export function buildShip(ship: Ship, actor: ShipActor, build: ShipBuild): Ship {
  if (!commandsShip(ship, actor)) return ship;
  return change(ship, {
    build: { ...build, at: after(actor.now, ship.build) },
    log: line(actor, 'navio'),
  });
}

/** Quantos cômodos destes o navio tem (zero tira). */
export function setRoom(ship: Ship, actor: ShipActor, room: ShipRoom, amount: number): Ship {
  const { [room]: current = 0, ...others } = ship.rooms?.built ?? {};
  if (!commandsShip(ship, actor) || current === amount) return ship;
  return change(ship, {
    rooms: {
      built: amount > 0 ? { ...others, [room]: amount } : others,
      at: after(actor.now, ship.rooms),
    },
    log: line(actor, 'comodo', { n: amount, what: room }),
  });
}

export function setRecruits(
  ship: Ship,
  actor: ShipActor,
  recruits: { total: number; posts: Record<ShipPost, number> },
): Ship {
  return change(ship, {
    recruits: { ...recruits, at: after(actor.now, ship.recruits) },
    log: line(actor, 'tripulantes', { n: recruits.total }),
  });
}

/** Põe um item no cofre ou muda o que já está lá. Cheio, nada muda. */
export function saveShipItem(
  ship: Ship,
  actor: ShipActor,
  item: Pick<ShipItem, 'id' | 'name' | 'amount'>,
): Ship {
  const current = ship.items.find(({ id }) => id === item.id);
  if (!current && ship.items.length >= SHIP_ITEM_LIMIT) return ship;
  if (current && !current.gone && current.name === item.name && current.amount === item.amount) {
    return ship;
  }
  return change(ship, {
    items: [{ ...item, at: after(actor.now, current) }],
    log: line(actor, current ? 'mudou-item' : 'pos-item', { what: item.name }),
  });
}

export function removeShipItem(ship: Ship, actor: ShipActor, itemId: string): Ship {
  const item = ship.items.find(({ id }) => id === itemId);
  if (!item || item.gone) return ship;
  return change(ship, {
    items: [{ ...item, gone: true, at: after(actor.now, item) }],
    log: line(actor, 'tirou-item', { what: item.name }),
  });
}
