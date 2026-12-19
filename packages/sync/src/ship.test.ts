import {
  appointCaptain,
  boardShip,
  buildShip,
  changeHull,
  changeVault,
  EMPTY_SHIP,
  hullOf,
  mergeShip,
  setRoom,
  SHIP_CREW_LIMIT,
  SHIP_ITEM_LIMIT,
  SHIP_LOG_LIMIT,
  SHIP_POSTS,
  vaultOf,
  type Ship,
  type ShipActor,
  type ShipBuild,
} from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import { SessionClient } from './client';
import { SessionHost } from './host';
import { MemoryNetwork } from './memory-transport';
import { decodeMessage, encodeShip, MAX_MESSAGE_BYTES } from './protocol';
import { GM_IDENTITY, newSheet, TEMPLATE } from './test-helpers';

const CAMPAIGN = {
  id: 'campanha',
  gmId: 'mestre',
  gmName: 'Paulo',
  templateId: TEMPLATE.id,
  identity: GM_IDENTITY,
};
const BUILD: ShipBuild = {
  name: 'Badalo',
  crew: 'Maré de Bronze',
  size: 'medio',
  wood: 'carvalho',
  plating: 'nenhuma',
  masts: 2,
  mast: 'composto',
  sail: 'linho',
  rudder: 'tora',
  decks: 2,
  cannon: 'parrot',
  cannons: 5,
  harpoons: 0,
  speed: 5,
  hull: 300,
  space: 10,
};

let clock = 0;
const actor = (id: string): ShipActor => {
  const now = ++clock;
  return { id, gm: id === 'mestre', now, entryId: `${id}-${now}` };
};
/** O navio com a Ana de capitã e o Bruno a bordo. */
const crewed = (): Ship => {
  let ship = buildShip(EMPTY_SHIP, actor('mestre'), BUILD);
  for (const id of ['ana', 'bruno']) {
    ship = boardShip(ship, actor(id), { name: id, role: '', spirit: 0 });
  }
  return appointCaptain(ship, actor('mestre'), { id: 'ana', name: 'ana' });
};

function startHost(network: MemoryNetwork, initial: Ship) {
  const host = new SessionHost(network.join(), CAMPAIGN);
  const here = { ship: initial, host };
  host.setShip(initial);
  host.onShip((changes) => {
    here.ship = mergeShip(here.ship, changes);
  });
  host.start();
  return here;
}

function startPlayer(network: MemoryNetwork, userId: string, initial: Ship = EMPTY_SHIP) {
  const here = { ship: initial };
  const client = new SessionClient(
    network.join(),
    { id: CAMPAIGN.id, gmId: CAMPAIGN.gmId, gmKey: GM_IDENTITY.publicKey },
    { userId, displayName: userId },
    newSheet(`ficha-${userId}`, userId),
    undefined,
    {
      onShip: (changes) => {
        here.ship = mergeShip(here.ship, changes);
      },
    },
  );
  client.setShip(initial);
  client.start();
  const change = (apply: (ship: Ship) => Ship) => {
    here.ship = apply(here.ship);
    client.setShip(here.ship);
  };
  return Object.assign(here, { client, change });
}

describe('navio do bando na sessão', () => {
  it('danos e dinheiro de duas pessoas ao mesmo tempo se somam', async () => {
    const network = new MemoryNetwork();
    const gm = startHost(network, crewed());
    const ana = startPlayer(network, 'ana');
    const bruno = startPlayer(network, 'bruno');
    await network.settle();
    expect(ana.ship.build?.name).toBe('Badalo');

    ana.change((ship) => changeHull(ship, actor('ana'), -40));
    bruno.change((ship) => changeHull(ship, actor('bruno'), -25));
    ana.change((ship) => changeVault(ship, actor('ana'), 500));
    bruno.change((ship) => changeVault(ship, actor('bruno'), 200));
    await network.settle();
    for (const { ship } of [gm, ana, bruno]) {
      expect(hullOf(ship)).toBe(235);
      expect(vaultOf(ship)).toBe(700);
      expect(ship.log.filter(({ act }) => act === 'dano')).toHaveLength(2);
    }
  });

  it('o que cada um fez fora da sessão se junta quando todos voltam', async () => {
    const before = crewed();
    const network = new MemoryNetwork();
    const gm = startHost(network, changeHull(before, actor('mestre'), -100));
    const ana = startPlayer(network, 'ana', setRoom(before, actor('ana'), 'cozinha', 1));
    const bruno = startPlayer(network, 'bruno', changeVault(before, actor('bruno'), 90));
    await network.settle();
    for (const { ship } of [gm, ana, bruno]) {
      expect(hullOf(ship)).toBe(200);
      expect(vaultOf(ship)).toBe(90);
      expect(ship.rooms?.built).toEqual({ cozinha: 1 });
    }
  });

  it('só a capitã e o Mestre mudam os cômodos, mesmo com um app alterado', async () => {
    const network = new MemoryNetwork();
    const gm = startHost(network, setRoom(crewed(), actor('mestre'), 'cela', 1));
    const ana = startPlayer(network, 'ana');
    const bruno = startPlayer(network, 'bruno');
    await network.settle();

    const cheat = { ...actor('bruno'), gm: true };
    bruno.change((ship) => setRoom(ship, cheat, 'cela', 0));
    bruno.change((ship) => appointCaptain(ship, cheat, { id: 'bruno', name: 'bruno' }));
    await network.settle();
    // Também a cópia de quem tentou volta ao que vale na mesa.
    for (const { ship } of [gm, ana, bruno]) {
      expect(ship.rooms?.built).toEqual({ cela: 1 });
      expect(ship.captain?.id).toBe('ana');
    }

    ana.change((ship) => setRoom(ship, actor('ana'), 'biblioteca', 2));
    await network.settle();
    expect(gm.ship.rooms?.built).toEqual({ cela: 1, biblioteca: 2 });
    expect(bruno.ship.rooms?.built).toEqual({ cela: 1, biblioteca: 2 });
  });

  it('um navio cheio cabe em uma mensagem', () => {
    const many = <T>(count: number, entry: (id: string) => T) =>
      Array.from({ length: count }, (_, i) => entry(`${i}`.padStart(36, 'x')));
    const text = 'ã'.repeat(100);
    const full: Ship = {
      ...crewed(),
      mates: many(SHIP_CREW_LIMIT, (id) => ({
        id,
        at: 1,
        name: text,
        role: 'ã'.repeat(60),
        spirit: 5,
        posts: [...SHIP_POSTS].slice(0, 3),
      })),
      tallies: many(SHIP_CREW_LIMIT, (id) => ({ id, at: 1, damage: 9999, belly: 9999 })),
      items: many(SHIP_ITEM_LIMIT, (id) => ({ id, at: 1, name: text, amount: 'ã'.repeat(60) })),
      log: many(SHIP_LOG_LIMIT, (id) => ({ id, at: 1, by: id, act: 'pos-item', what: text })),
    };
    const message = encodeShip(full, true);
    expect(message.byteLength).toBeLessThan(MAX_MESSAGE_BYTES);
    expect(decodeMessage(message)).toEqual({ type: 'ship', changes: full, done: true });
  });
});
