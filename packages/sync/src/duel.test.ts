import { dealDuel, playDuel, type DuelAction, type DuelView } from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import { SessionClient } from './client';
import { SessionHost } from './host';
import { generateGmKeyPair } from './identity';
import { MemoryNetwork } from './memory-transport';
import { encodeDuel } from './protocol';
import { newSheet, TEMPLATE } from './test-helpers';

const gm = generateGmKeyPair();

function startHost(network: MemoryNetwork) {
  const host = new SessionHost(network.join(), {
    id: 'campanha',
    gmId: 'mestre',
    gmName: 'Paulo',
    templateId: TEMPLATE.id,
    identity: gm,
  });
  host.start();
  return host;
}
function startPlayer(network: MemoryNetwork, userId: string) {
  const seen: (DuelView | null)[] = [];
  const client = new SessionClient(
    network.join(),
    { id: 'campanha', gmId: 'mestre', gmKey: gm.publicKey },
    { userId, displayName: userId },
    newSheet(`ficha-${userId}`, userId),
    undefined,
    { onDuel: (duel) => seen.push(duel) },
  );
  client.start();
  return { client, seen };
}
const deal = () =>
  dealDuel('duelo', [
    { sheetId: 'ficha-ana', name: 'Ana', life: 6 },
    { sheetId: null, name: 'Tião', life: 4 },
  ]);

describe('duelo na sessão', () => {
  it('cada um recebe só o que pode ver, também quem chega depois', async () => {
    const network = new MemoryNetwork();
    const host = startHost(network);
    const ana = startPlayer(network, 'ana');
    await network.settle();
    const duel = deal();
    host.setDuel(duel);
    const bia = startPlayer(network, 'bia');
    await network.settle();

    expect(ana.seen.at(-1)?.sides.map(({ cards }) => cards)).toEqual([duel.sides[0].cards, null]);
    expect(bia.seen.at(-1)?.sides.map(({ cards }) => cards)).toEqual([null, null]);
    for (const card of duel.sides[1].cards) {
      expect(JSON.stringify([ana.seen, bia.seen])).not.toContain(card);
    }
    host.setDuel(playDuel(playDuel(duel, 0, { kind: 'apostar', bet: 2 }), 1, { kind: 'cobrir' }));
    await network.settle();
    expect(bia.seen.at(-1)?.sides[1].cards).toEqual(duel.sides[1].cards);
    host.setDuel(null);
    await network.settle();
    expect(ana.seen.at(-1)).toBeNull();
  });

  it('a jogada chega com a ficha de quem mandou', async () => {
    const network = new MemoryNetwork();
    const host = startHost(network);
    const plays: [string, DuelAction][] = [];
    host.onDuel((sheetId, action) => plays.push([sheetId, action]));
    const { client } = startPlayer(network, 'ana');
    await network.settle();
    client.duel({ kind: 'chamar' });
    client.duel({ kind: 'apostar', bet: 2 });
    await network.settle();
    expect(plays).toEqual([
      ['ficha-ana', { kind: 'chamar' }],
      ['ficha-ana', { kind: 'apostar', bet: 2 }],
    ]);
  });

  it('um duelo mandado por quem não é o Mestre é ignorado', async () => {
    const network = new MemoryNetwork();
    const { seen } = startPlayer(network, 'ana');
    const attacker = network.join();
    attacker.setHandlers({
      onPeerJoin: (peerId) => attacker.send(peerId, encodeDuel(null)),
      onPeerLeave: () => {},
      onMessage: () => {},
    });
    await network.settle();
    expect(seen).toEqual([]);
  });
});
