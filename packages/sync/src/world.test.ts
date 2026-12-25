import type { WorldCalendar } from '@tabula/domain';
import { describe, expect, it, vi } from 'vitest';
import { SessionClient } from './client';
import { SessionHost } from './host';
import { MemoryNetwork } from './memory-transport';
import { GM_IDENTITY, newSheet, TEMPLATE } from './test-helpers';

const CAMPAIGN = {
  id: 'campanha',
  gmId: 'mestre',
  gmName: 'Paulo',
  templateId: TEMPLATE.id,
  identity: GM_IDENTITY,
};
const at = { year: 1207, month: 'm1' };
const SHOWN = { ...at, id: 'e1', day: 12, text: 'O farol acende', shared: true };
const HIDDEN = { ...at, id: 'e2', day: 19, text: 'O navio volta', shared: false };
const WORLD: WorldCalendar = {
  weekdays: ['Lua', 'Sal'],
  months: [{ id: 'm1', name: 'Brumal', days: 30 }],
  today: { ...at, day: 14 },
  events: [SHOWN, HIDDEN],
};

function startPlayer(network: MemoryNetwork) {
  const onWorld = vi.fn();
  const client = new SessionClient(
    network.join(),
    { id: CAMPAIGN.id, gmId: CAMPAIGN.gmId, gmKey: GM_IDENTITY.publicKey },
    { userId: 'bia', displayName: 'Bia' },
    newSheet('ficha-bia', 'bia'),
    undefined,
    { onWorld },
  );
  client.start();
  return onWorld;
}

describe('calendário do mundo na sessão', () => {
  it('chega sem o que é só do Mestre, e o que ele esconde nem avisa', async () => {
    const network = new MemoryNetwork();
    const host = new SessionHost(network.join(), CAMPAIGN);
    host.setWorld(WORLD);
    host.start();
    const onWorld = startPlayer(network);
    await network.settle();
    expect(onWorld.mock.calls).toEqual([[{ ...WORLD, events: [SHOWN] }]]);

    host.setWorld({ ...WORLD, events: [SHOWN, { ...HIDDEN, text: 'O navio não volta' }] });
    await network.settle();
    expect(onWorld).toHaveBeenCalledTimes(1);

    host.setWorld({ ...WORLD, today: { ...at, day: 15 } });
    await network.settle();
    expect(onWorld).toHaveBeenLastCalledWith(
      expect.objectContaining({ today: { ...at, day: 15 }, events: [SHOWN] }),
    );
  });

  it('quem entra depois sabe que o Mestre apagou o calendário', async () => {
    const network = new MemoryNetwork();
    const host = new SessionHost(network.join(), CAMPAIGN);
    host.setWorld(null);
    host.start();
    const onWorld = startPlayer(network);
    await network.settle();
    expect(onWorld.mock.calls).toEqual([[null]]);
  });
});
