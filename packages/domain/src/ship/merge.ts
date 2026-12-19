import {
  EMPTY_SHIP,
  SHIP_CREW_LIMIT,
  SHIP_ITEM_LIMIT,
  SHIP_LOG_LIMIT,
  type Ship,
  type ShipLog,
} from './schema';

interface Dated {
  at: number;
}
interface Entry extends Dated {
  id: string;
}

/** O mesmo texto para o mesmo conteúdo, em qualquer ordem de chaves. */
const content = (value: unknown): string =>
  JSON.stringify(value, (_key, inner: unknown) =>
    inner && typeof inner === 'object' && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => (a < b ? -1 : 1)))
      : inner,
  );

/** Vale a mudança mais nova; no empate, a mesma em todos os aparelhos. */
const wins = (theirs: Dated | undefined, mine: Dated | undefined): boolean =>
  theirs !== undefined &&
  (mine === undefined ||
    theirs.at > mine.at ||
    (theirs.at === mine.at && content(theirs) > content(mine)));

const newest = <T extends Dated>(mine: T | undefined, theirs: T | undefined) =>
  wins(theirs, mine) ? theirs : mine;

/** @returns `mine`, a mesma lista, se não houver nada novo. */
function mergeEntries<T extends Entry>(mine: T[], theirs: T[], limit: number): T[] {
  const byId = new Map(mine.map((entry) => [entry.id, entry]));
  let changed = false;
  for (const entry of theirs) {
    const current = byId.get(entry.id);
    if (!wins(entry, current) || (!current && byId.size >= limit)) continue;
    byId.set(entry.id, entry);
    changed = true;
  }
  return changed ? [...byId.values()] : mine;
}

/** As linhas mais novas das duas cópias, da mais nova para a mais antiga. */
function mergeLog(mine: ShipLog[], theirs: ShipLog[]): ShipLog[] {
  const merged = mergeEntries(mine, theirs, Infinity);
  if (merged === mine) return mine;
  const kept = merged
    .sort((a, b) => b.at - a.at || (a.id < b.id ? -1 : 1))
    .slice(0, SHIP_LOG_LIMIT);
  // Só chegaram linhas mais antigas que as guardadas.
  return kept.length === mine.length && kept.every((line, index) => line === mine[index])
    ? mine
    : kept;
}

type PartId = 'captain' | 'build' | 'rooms' | 'recruits';
/** As partes que existem, sem chaves vazias. */
const withParts = ({
  captain,
  build,
  rooms,
  recruits,
}: { [K in PartId]?: Ship[K] | undefined }): Pick<Ship, PartId> => ({
  ...(captain && { captain }),
  ...(build && { build }),
  ...(rooms && { rooms }),
  ...(recruits && { recruits }),
});

/**
 * Junta o que chegou ao navio daqui. A ordem em que as mudanças chegam não importa.
 * @returns o mesmo navio se nada mudou.
 */
export function mergeShip(mine: Ship, theirs: Ship): Ship {
  const captain = newest(mine.captain, theirs.captain);
  const build = newest(mine.build, theirs.build);
  const rooms = newest(mine.rooms, theirs.rooms);
  const recruits = newest(mine.recruits, theirs.recruits);
  const mates = mergeEntries(mine.mates, theirs.mates, SHIP_CREW_LIMIT);
  const tallies = mergeEntries(mine.tallies, theirs.tallies, SHIP_CREW_LIMIT);
  const items = mergeEntries(mine.items, theirs.items, SHIP_ITEM_LIMIT);
  const log = mergeLog(mine.log, theirs.log);
  const same =
    captain === mine.captain &&
    build === mine.build &&
    rooms === mine.rooms &&
    recruits === mine.recruits &&
    mates === mine.mates &&
    tallies === mine.tallies &&
    items === mine.items &&
    log === mine.log;
  return same
    ? mine
    : { ...withParts({ captain, build, rooms, recruits }), mates, tallies, items, log };
}

const newEntries = <T extends Entry>(from: T[], to: T[]): T[] => {
  const byId = new Map(from.map((entry) => [entry.id, entry]));
  return to.filter((entry) => wins(entry, byId.get(entry.id)));
};

/** O que `to` tem de novo para quem tem `from`: só isso precisa viajar. */
export function shipChanges(from: Ship, to: Ship): Ship {
  const news = <T extends Dated>(before: T | undefined, after: T | undefined) =>
    wins(after, before) ? after : undefined;
  // Com o registro cheio, uma linha mais antiga que todas já foi esquecida de propósito.
  const oldest =
    from.log.length >= SHIP_LOG_LIMIT ? Math.min(...from.log.map((line) => line.at)) : 0;
  return {
    ...withParts({
      captain: news(from.captain, to.captain),
      build: news(from.build, to.build),
      rooms: news(from.rooms, to.rooms),
      recruits: news(from.recruits, to.recruits),
    }),
    mates: newEntries(from.mates, to.mates),
    tallies: newEntries(from.tallies, to.tallies),
    items: newEntries(from.items, to.items),
    log: newEntries(from.log, to.log).filter((line) => line.at >= oldest),
  };
}

export const isEmptyShip = (ship: Ship): boolean =>
  !ship.captain &&
  !ship.build &&
  !ship.rooms &&
  !ship.recruits &&
  [ship.mates, ship.tallies, ship.items, ship.log].every((list) => list.length === 0);

/**
 * Do que um jogador mandou, só o que ele pode mudar. A construção e os cômodos são do capitão;
 * o capitão, o Mestre escolhe; os postos, o dano e o cofre vão na conta de quem fez.
 *
 * Uma mudança recusada é mais nova que a do Mestre e ficaria valendo na cópia de quem a mandou:
 * `corrections` é o valor certo com horário posterior, para todos terminarem iguais.
 */
export function reviewShipChanges(
  ship: Ship,
  changes: Ship,
  senderId: string,
): { allowed: Ship; corrections: Ship } {
  const captain = ship.captain?.id === senderId;
  const own = <T extends Entry>(list: T[]) => list.filter(({ id }) => id === senderId);
  const correct = <T extends Dated>(ours: T | undefined, theirs: T | undefined) =>
    ours && theirs && wins(theirs, ours) && theirs.at < Number.MAX_SAFE_INTEGER
      ? { ...ours, at: theirs.at + 1 }
      : undefined;
  return {
    allowed: {
      ...withParts({
        build: captain ? changes.build : undefined,
        rooms: captain ? changes.rooms : undefined,
        recruits: changes.recruits,
      }),
      mates: own(changes.mates),
      tallies: own(changes.tallies),
      items: changes.items,
      log: changes.log.filter(({ by }) => by === senderId),
    },
    corrections: {
      ...EMPTY_SHIP,
      ...withParts({
        captain: correct(ship.captain, changes.captain),
        build: captain ? undefined : correct(ship.build, changes.build),
        rooms: captain ? undefined : correct(ship.rooms, changes.rooms),
      }),
    },
  };
}
