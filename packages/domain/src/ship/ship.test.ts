import { describe, expect, it } from 'vitest';
import {
  appointCaptain,
  boardShip,
  buildShip,
  changeHull,
  changeVault,
  dismissMate,
  hullOf,
  removeShipItem,
  saveShipItem,
  setRecruits,
  setRoom,
  shipItems,
  shipMates,
  togglePost,
  vaultOf,
  type ShipActor,
} from './actions';
import { isEmptyShip, mergeShip, reviewShipChanges, shipChanges } from './merge';
import { EMPTY_SHIP, SHIP_LOG_LIMIT, ShipSchema, type Ship, type ShipBuild } from './schema';

let clock = 0;
const actor = (id: string, now = ++clock): ShipActor => ({
  id,
  gm: id === 'mestre',
  now,
  entryId: `${id}-${now}`,
});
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
const mate = (name: string) => ({ name, role: '', spirit: 2 });

/** Um navio com Ivo de capitão e Nara a bordo. */
const base = (): Ship => {
  let ship = buildShip(EMPTY_SHIP, actor('mestre'), BUILD);
  ship = boardShip(ship, actor('ivo'), mate('Ivo'));
  ship = boardShip(ship, actor('nara'), mate('Nara'));
  return appointCaptain(ship, actor('mestre'), { id: 'ivo', name: 'Ivo' });
};
const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
const sorted = (ship: Ship) => ({
  ...ship,
  mates: [...ship.mates].sort(byId),
  tallies: [...ship.tallies].sort(byId),
  items: [...ship.items].sort(byId),
});

describe('navio do bando', () => {
  it('soma o dano e o dinheiro de quem mexeu ao mesmo tempo', () => {
    const ship = changeVault(base(), actor('mestre'), 1000);
    const a = changeVault(changeHull(ship, actor('ivo'), -38), actor('ivo'), 500);
    const b = changeVault(changeHull(ship, actor('nara'), -10), actor('nara'), -200);
    const one = mergeShip(mergeShip(ship, a), b);
    const other = mergeShip(mergeShip(ship, b), a);
    expect(hullOf(one)).toBe(252);
    expect(vaultOf(one)).toBe(1300);
    expect(sorted(other)).toEqual(sorted(one));
    expect(ShipSchema.parse(one)).toEqual(one);
  });

  it('não passa de zero nem do máximo, e volta certo depois de dano demais', () => {
    const ship = base();
    const sunk = mergeShip(
      changeHull(ship, actor('ivo'), -200),
      changeHull(ship, actor('nara'), -200),
    );
    expect(hullOf(sunk)).toBe(0);
    expect(hullOf(changeHull(sunk, actor('nara'), 50))).toBe(50);
    expect(hullOf(changeHull(sunk, actor('nara'), 9999))).toBe(300);
    expect(changeHull(ship, actor('nara'), 10)).toBe(ship);
  });

  it('não retira mais do que há no cofre', () => {
    const ship = changeVault(base(), actor('nara'), 100);
    const empty = changeVault(ship, actor('ivo'), -500);
    expect(vaultOf(empty)).toBe(0);
    expect(empty.log[0]).toMatchObject({ act: 'retirou', n: 100, by: 'ivo' });
    expect(changeVault(empty, actor('ivo'), -1)).toBe(empty);
  });

  it('até três funções por pessoa, e ser capitão já é uma', () => {
    let ship = base();
    for (const post of ['navegacao', 'limpeza', 'vigilancia', 'artilharia'] as const) {
      ship = togglePost(ship, actor('ivo'), post);
      ship = togglePost(ship, actor('nara'), post);
    }
    const posts = (id: string) => ship.mates.find((m) => m.id === id)?.posts;
    expect(posts('ivo')).toEqual(['navegacao', 'limpeza']);
    expect(posts('nara')).toEqual(['navegacao', 'limpeza', 'vigilancia']);
    ship = togglePost(ship, actor('ivo'), 'navegacao');
    expect(posts('ivo')).toEqual(['limpeza']);
  });

  it('só o capitão e o Mestre mudam os cômodos', () => {
    const ship = base();
    expect(setRoom(ship, actor('nara'), 'cozinha', 1)).toBe(ship);
    expect(buildShip(ship, actor('nara'), BUILD)).toBe(ship);
    expect(appointCaptain(ship, actor('ivo'), { id: 'nara', name: 'Nara' })).toBe(ship);
    const kitchen = setRoom(ship, actor('ivo'), 'cozinha', 1);
    const built = setRoom(kitchen, actor('mestre'), 'dormitorio', 2);
    expect(built.rooms?.built).toEqual({ cozinha: 1, dormitorio: 2 });
    expect(setRoom(built, actor('ivo'), 'cozinha', 0).rooms?.built).toEqual({ dormitorio: 2 });
  });

  it('o Mestre recusa o que o jogador não pode mudar, e as cópias terminam iguais', () => {
    const gm = setRoom(base(), actor('mestre'), 'cozinha', 1);
    // Na cópia de Nara: cômodos, construção, capitã, e o posto e a conta de Ivo.
    const forged: Ship = {
      ...changeVault(togglePost(gm, actor('ivo'), 'limpeza'), actor('ivo'), 50),
      rooms: { built: { cela: 1 }, at: ++clock },
      build: { ...BUILD, hull: 9999, at: ++clock },
      captain: { id: 'nara', at: ++clock },
    };
    const hers = togglePost(changeHull(forged, actor('nara'), -5), actor('nara'), 'alimentacao');
    const { allowed, corrections } = reviewShipChanges(gm, shipChanges(gm, hers), 'nara');
    const result = mergeShip(mergeShip(gm, allowed), corrections);
    expect(result.captain?.id).toBe('ivo');
    expect(result.build?.hull).toBe(300);
    expect(result.rooms?.built).toEqual({ cozinha: 1 });
    expect(result.mates.find((m) => m.id === 'ivo')?.posts).toEqual([]);
    expect(result.mates.find((m) => m.id === 'nara')?.posts).toEqual(['alimentacao']);
    expect(vaultOf(result)).toBe(0);
    expect(hullOf(result)).toBe(295);
    expect(result.log.some((line) => line.by === 'ivo')).toBe(false);
    const corrected = mergeShip(hers, corrections);
    expect(corrected.captain).toEqual(result.captain);
    expect(corrected.build).toEqual(result.build);
    expect(corrected.rooms).toEqual(result.rooms);
  });

  it('o capitão muda os cômodos pela mesa', () => {
    const gm = base();
    const his = setRoom(gm, actor('ivo'), 'cozinha', 1);
    const { allowed, corrections } = reviewShipChanges(gm, shipChanges(gm, his), 'ivo');
    expect(allowed.rooms?.built).toEqual({ cozinha: 1 });
    expect(isEmptyShip(corrections)).toBe(true);
  });

  it('item tirado não volta da cópia antiga', () => {
    const item = { id: 'comida', name: 'Comida', amount: '12 dias' };
    const ship = saveShipItem(base(), actor('nara'), item);
    const removed = removeShipItem(ship, actor('ivo'), 'comida');
    expect(shipItems(mergeShip(removed, ship))).toEqual([]);
    expect(saveShipItem(ship, actor('ivo'), item)).toBe(ship);
  });

  it('o Mestre tira alguém do navio; assumir um posto traz a pessoa de volta', () => {
    let ship = dismissMate(base(), actor('mestre'), 'ivo');
    expect(shipMates(ship).map((m) => m.name)).toEqual(['Nara']);
    expect(ship.captain?.id).toBeNull();
    expect(boardShip(ship, actor('ivo'), mate('Ivo S.'))).toBe(ship);
    ship = togglePost(ship, actor('ivo'), 'limpeza');
    expect(shipMates(ship)).toHaveLength(2);
  });

  it('guarda as últimas linhas do registro, sem reenviar as esquecidas', () => {
    const start = base();
    let ship = start;
    for (let i = 0; i < SHIP_LOG_LIMIT + 5; i++) ship = changeVault(ship, actor('nara'), 1);
    expect(ship.log).toHaveLength(SHIP_LOG_LIMIT);
    expect(ship.log[0]?.at).toBe(clock);
    expect(mergeShip(ship, start)).toBe(ship);
    expect(isEmptyShip(shipChanges(ship, start))).toBe(true);
  });

  it('só manda o que mudou', () => {
    const ship = base();
    const next = setRecruits(ship, actor('nara'), {
      total: 5,
      posts: { navegacao: 0, limpeza: 3, vigilancia: 1, artilharia: 1, alimentacao: 0 },
    });
    expect(shipChanges(ship, next)).toEqual({
      ...EMPTY_SHIP,
      recruits: next.recruits,
      log: [next.log[0]],
    });
    expect(isEmptyShip(shipChanges(next, ship))).toBe(true);
    expect(mergeShip(next, ship)).toBe(next);
  });
});
