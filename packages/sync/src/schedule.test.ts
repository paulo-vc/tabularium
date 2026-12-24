import type { SessionDates, SessionReply } from '@tabula/domain';
import { describe, expect, it, vi } from 'vitest';
import { SessionClient } from './client';
import { SessionHost } from './host';
import { generateGmKeyPair } from './identity';
import { MemoryNetwork } from './memory-transport';
import { signDates, verifyDates } from './schedule';
import { GM_IDENTITY, newSheet, TEMPLATE } from './test-helpers';

const CAMPAIGN = {
  id: 'campanha',
  gmId: 'mestre',
  gmName: 'Paulo',
  templateId: TEMPLATE.id,
  identity: GM_IDENTITY,
};
const DATES: SessionDates = { updatedAt: 10, sessions: [{ id: 's1', at: 5_000, note: 'Na Bia' }] };
const REPLY: SessionReply = { sessionId: 's1', startsAt: 5_000, attendance: 'vou', at: 20 };

function startHost(network: MemoryNetwork, dates?: SessionDates) {
  const host = new SessionHost(network.join(), CAMPAIGN);
  if (dates) host.setDates(dates);
  const replies = vi.fn();
  host.onReplies(replies);
  host.start();
  return { host, replies };
}

function startPlayer(network: MemoryNetwork, userId: string) {
  const onDates = vi.fn();
  const client = new SessionClient(
    network.join(),
    { id: CAMPAIGN.id, gmId: CAMPAIGN.gmId, gmKey: GM_IDENTITY.publicKey },
    { userId, displayName: userId },
    newSheet(`ficha-${userId}`, userId),
    undefined,
    { onDates },
  );
  client.start();
  return { client, onDates };
}

describe('agenda na sessão', () => {
  it('quem entra recebe as datas, e a mudança chega na hora, uma vez só', async () => {
    const network = new MemoryNetwork();
    const { host } = startHost(network, DATES);
    const { onDates } = startPlayer(network, 'bia');
    await network.settle();
    expect(onDates.mock.calls).toEqual([[DATES]]);
    host.setDates(DATES);
    host.setDates({ updatedAt: 11, sessions: [] });
    await network.settle();
    expect(onDates).toHaveBeenCalledTimes(2);
    expect(onDates).toHaveBeenLastCalledWith({ updatedAt: 11, sessions: [] });
  });

  it('a resposta dada fora da sessão segue ao entrar, com o nome de quem está na mesa', async () => {
    const network = new MemoryNetwork();
    const { replies } = startHost(network, DATES);
    const { client } = startPlayer(network, 'bia');
    client.setReplies([{ ...REPLY, userId: 'outra', name: 'Outra' }]);
    await network.settle();
    expect(replies.mock.calls).toEqual([[[{ ...REPLY, userId: 'bia', name: 'bia' }]]]);
    // Repetir o que o Mestre já tem não manda nada; mudar de ideia manda.
    client.setReplies([{ ...REPLY, userId: 'bia', name: 'bia' }]);
    client.setReplies([{ ...REPLY, at: 30, attendance: 'nao', userId: 'bia', name: 'bia' }]);
    await network.settle();
    expect(replies).toHaveBeenCalledTimes(2);
    expect(replies.mock.lastCall?.[0]).toMatchObject([{ attendance: 'nao', userId: 'bia' }]);
  });

  it('o Mestre que volta à sala recebe de novo as respostas', async () => {
    const network = new MemoryNetwork();
    const first = startHost(network, DATES);
    const { client } = startPlayer(network, 'bia');
    client.setReplies([{ ...REPLY, userId: 'bia', name: 'bia' }]);
    await network.settle();
    await first.host.stop();
    await network.settle();
    const second = startHost(network, DATES);
    await network.settle();
    expect(second.replies).toHaveBeenCalledTimes(1);
  });
});

describe('datas assinadas', () => {
  it('só valem com a chave da campanha, para ela e sem alteração', () => {
    const signed = signDates(GM_IDENTITY.secretKey, 'campanha', DATES);
    if (!signed) throw new Error('sem assinatura');
    expect(verifyDates(GM_IDENTITY.publicKey, signed)).toBe(true);
    expect(verifyDates(generateGmKeyPair().publicKey, signed)).toBe(false);
    expect(verifyDates(GM_IDENTITY.publicKey, { ...signed, campaignId: 'outra' })).toBe(false);
    const moved = { ...DATES, sessions: [{ id: 's1', at: 6_000, note: 'Na Bia' }] };
    expect(verifyDates(GM_IDENTITY.publicKey, { ...signed, dates: moved })).toBe(false);
    expect(signDates('curta', 'campanha', DATES)).toBeNull();
  });
});
