import {
  parseDice,
  rollDice,
  type RollEntry,
  type RollRequest,
  type RollSeal,
} from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import { SessionClient } from './client';
import { SessionHost } from './host';
import { MemoryNetwork } from './memory-transport';
import { encodeLog, encodeSeal } from './protocol';
import { openSeal, sealRoll, type SealOpening } from './seal';
import { newSheet, TEMPLATE, GM_IDENTITY } from './test-helpers';

const CAMPAIGN = {
  id: 'campanha',
  gmId: 'mestre',
  gmName: 'Paulo',
  templateId: TEMPLATE.id,
  identity: GM_IDENTITY,
};

let next = 0;
function roll(authorId: string, change: Partial<RollEntry> = {}): RollEntry {
  const parsed = parseDice('1d20+5');
  if (!parsed.ok) throw new Error('dado');
  return {
    id: `r${++next}`,
    at: next,
    authorId,
    authorName: authorId,
    label: 'Furtividade',
    result: rollDice(parsed.value, () => 12),
    secret: false,
    ...change,
  };
}

function setUp() {
  const network = new MemoryNetwork();
  const host = new SessionHost(network.join(), CAMPAIGN);
  const revealed: RollEntry[] = [];
  host.onRoll((entry) => revealed.push(entry));
  host.start();
  const join = (userId: string, sheetId: string) => {
    const seen = {
      rolls: [] as RollEntry[],
      seals: [] as RollSeal[],
      requests: [] as RollRequest[],
      ended: [] as string[],
      mode: [] as boolean[],
      asked: [] as string[][],
    };
    const openings = new Map<string, SealOpening>();
    const transport = network.join();
    const client: SessionClient = new SessionClient(
      transport,
      CAMPAIGN,
      { userId, displayName: userId },
      newSheet(sheetId, userId),
      undefined,
      {
        onRolls: (entries) => seen.rolls.push(...entries),
        onSeals: (seals) => seen.seals.push(...seals),
        onRequest: (request) => seen.requests.push(request),
        onRequestEnd: (id) => seen.ended.push(id),
        onSealMode: (on) => seen.mode.push(on),
        onRevealAsked: (ids) => {
          seen.asked.push(ids);
          const answer = ids.flatMap((id) => openings.get(id) ?? []);
          client.openSeals(answer);
        },
      },
    );
    client.start();
    /** Rola lacrado: o lacre vai à mesa; a abertura fica guardada aqui. */
    const sealed = (entry: RollEntry, requestId?: string) => {
      const { seal, opening } = sealRoll(entry, requestId);
      openings.set(seal.id, opening);
      expect(client.seal(seal)).toBe(true);
      return seal;
    };
    return { client, seen, transport, sealed, openings };
  };
  return { network, host, revealed, join };
}

describe('dados lacrados', () => {
  it('o lacre chega à mesa sem o resultado; ao revelar, a rolagem confere e vai para todos', async () => {
    const { network, host, revealed, join } = setUp();
    const ana = join('ana', 's1');
    const bia = join('bia', 's2');
    await network.settle();

    const entry = roll('ana');
    const seal = ana.sealed(entry);
    await network.settle();

    expect(host.seals()).toEqual([seal]);
    expect(bia.seen.seals).toEqual([seal]);
    expect(JSON.stringify(seal)).not.toContain('"total"');
    expect(revealed).toEqual([]);

    host.reveal([seal.id]);
    await network.settle();
    const opened = { ...entry, sealed: 'revelada' };
    expect(revealed).toEqual([opened]);
    expect(bia.seen.rolls).toEqual([opened]);
    expect(ana.seen.rolls).toEqual([opened]);
    expect(host.seals()).toEqual([]);
  });

  it('só o Mestre decide a revelação: abrir antes não mostra nada', async () => {
    const { network, host, revealed, join } = setUp();
    const ana = join('ana', 's1');
    await network.settle();
    const seal = ana.sealed(roll('ana'));
    await network.settle();

    ana.client.openSeals([ana.openings.get(seal.id) as SealOpening]);
    await network.settle();
    expect(revealed).toEqual([]);
    expect(host.seals()).toHaveLength(1);
  });

  it('abertura que não bate com o lacre (resultado trocado) é recusada', async () => {
    const { network, host, revealed, join } = setUp();
    const ana = join('ana', 's1');
    await network.settle();
    const entry = roll('ana');
    const seal = ana.sealed(entry);
    await network.settle();

    // Depois de lacrar, tenta trocar o 12 por um 20.
    const better = roll('ana', { id: entry.id, at: entry.at });
    better.result = rollDice((parseDice('1d20+5') as { ok: true; value: never }).value, () => 20);
    const real = ana.openings.get(seal.id) as SealOpening;
    ana.openings.set(seal.id, { ...real, payload: JSON.stringify(better) });
    host.reveal([seal.id]);
    await network.settle();
    expect(revealed).toEqual([]);
    expect(host.seals()).toEqual([seal]);
  });

  it('ninguém lacra em nome de outro, e rolagem "revelada" não entra pelo registro', async () => {
    const { network, host, revealed, join } = setUp();
    const ana = join('ana', 's1');
    await network.settle();
    const { seal } = sealRoll(roll('bia'));
    const gmPeer = network.peersOf(ana.transport)[0] as string;
    ana.transport.send(gmPeer, encodeSeal({ kind: 'lacres', seals: [seal] }));
    ana.transport.send(gmPeer, encodeLog([roll('ana', { sealed: 'revelada' })]));
    await network.settle();
    expect(host.seals()).toEqual([]);
    expect(revealed).toEqual([]);
  });

  it('quem está offline abre o lacre ao voltar', async () => {
    const { network, host, revealed, join } = setUp();
    const ana = join('ana', 's1');
    await network.settle();
    const entry = roll('ana');
    const seal = ana.sealed(entry);
    await network.settle();
    await ana.client.stop();
    await network.settle();

    host.reveal([seal.id]);
    await network.settle();
    expect(revealed).toEqual([]);
    expect(host.revealing()).toEqual([seal.id]);

    // Volta (o app guardou a abertura) e o lacre se abre.
    const back = join('ana', 's1');
    back.openings.set(seal.id, ana.openings.get(seal.id) as SealOpening);
    await network.settle();
    expect(back.seen.seals).toEqual([seal]);
    expect(revealed).toEqual([{ ...entry, sealed: 'revelada' }]);
  });

  it('o modo e o pedido chegam a quem está e a quem entra; o pedido vai só a quem rola', async () => {
    const { network, host, join } = setUp();
    const ana = join('ana', 's1');
    const bia = join('bia', 's2');
    await network.settle();

    const request: RollRequest = {
      id: 'p1',
      at: 1,
      label: 'Furtividade',
      fieldId: 'forca',
      sealed: true,
      to: ['ana', 'caio'],
    };
    host.setSealMode(true);
    host.openRequest(request);
    await network.settle();
    expect(ana.seen.mode).toEqual([true]);
    expect(ana.seen.requests).toEqual([request]);
    expect(bia.seen.requests).toEqual([]);

    const caio = join('caio', 's3');
    await network.settle();
    expect(caio.seen.mode).toEqual([true]);
    expect(caio.seen.requests).toEqual([request]);

    host.endRequest('p1');
    await network.settle();
    expect(ana.seen.ended).toEqual(['p1']);
    expect(caio.seen.ended).toEqual(['p1']);
    expect(bia.seen.ended).toEqual([]);
  });

  it('a resposta ao pedido leva o pedido no lacre e na rolagem revelada', async () => {
    const { network, host, revealed, join } = setUp();
    const ana = join('ana', 's1');
    await network.settle();
    const entry = roll('ana', { requestId: 'p1' });
    const seal = ana.sealed(entry, 'p1');
    await network.settle();
    expect(host.seals()[0]?.requestId).toBe('p1');
    host.reveal([seal.id]);
    await network.settle();
    expect(revealed[0]?.requestId).toBe('p1');
  });

  it('openSeal confere o lacre inteiro', () => {
    const entry = roll('ana');
    const { seal, opening } = sealRoll(entry);
    expect(openSeal(seal, opening)).toEqual({ ...entry, sealed: 'revelada' });
    expect(openSeal({ ...seal, authorId: 'bia' }, opening)).toBeNull();
    expect(openSeal(seal, { ...opening, nonce: 'A'.repeat(22) })).toBeNull();
    expect(openSeal({ ...seal, requestId: 'p9' }, opening)).toBeNull();
  });
});
