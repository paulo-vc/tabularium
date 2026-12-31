import type { Stage, StageAction, StagePicture } from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import { SessionClient } from './client';
import { SessionHost } from './host';
import { generateGmKeyPair } from './identity';
import { MemoryNetwork } from './memory-transport';
import { newSheet, TEMPLATE } from './test-helpers';

const gm = generateGmKeyPair();
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk';
const stage = (round: number): Stage => ({
  round,
  activeId: 'rato',
  backdrop: 'tunel',
  figures: [
    { id: 'rato', name: 'Rato', side: 1, place: 1, icon: 'rato', color: '#8a9b6a', marks: [] },
  ],
});

function start(network: MemoryNetwork) {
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
function player(network: MemoryNetwork, userId: string) {
  const stages: (Stage | null)[] = [];
  const pictures: StagePicture[] = [];
  const client = new SessionClient(
    network.join(),
    { id: 'campanha', gmId: 'mestre', gmKey: gm.publicKey },
    { userId, displayName: userId },
    newSheet(`ficha-${userId}`, userId),
    undefined,
    {
      onStage: (next) => stages.push(next),
      onStagePicture: (picture) => pictures.push(picture),
    },
  );
  client.start();
  return { client, stages, pictures };
}

describe('palco na sessão', () => {
  it('chega à mesa, e a quem entra depois, com cada imagem uma vez só', async () => {
    const network = new MemoryNetwork();
    const host = start(network);
    const ana = player(network, 'ana');
    await network.settle();
    host.setStage(stage(1), new Map([['rato', PNG]]));
    host.setStage(stage(2), new Map([['rato', PNG]]));
    const bia = player(network, 'bia');
    await network.settle();
    expect(ana.stages.at(-1)?.round).toBe(2);
    expect(ana.pictures).toEqual([{ id: 'rato', src: PNG }]);
    expect(bia.stages).toEqual([stage(2)]);
    expect(bia.pictures).toEqual([{ id: 'rato', src: PNG }]);
    host.setStage(null);
    await network.settle();
    expect(ana.stages.at(-1)).toBeNull();
    expect(ana.pictures.at(-1)).toEqual({ id: 'rato', src: null });
  });

  it('a jogada chega com a ficha de quem mandou', async () => {
    const network = new MemoryNetwork();
    const host = start(network);
    const plays: [string, StageAction][] = [];
    host.onStage((sheetId, action) => plays.push([sheetId, action]));
    const { client } = player(network, 'ana');
    await network.settle();
    client.playStage({ kind: 'mover', place: 3 });
    client.playStage({ kind: 'mover', place: 9 });
    await network.settle();
    expect(plays).toEqual([['ficha-ana', { kind: 'mover', place: 3 }]]);
  });
});
