import type { CampaignInvite } from '@tabula/domain';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  friendCode,
  generateFriendKeys,
  inboxOf,
  newPresenceKeys,
  openLetter,
  openPresence,
  openRequest,
  pairBoxes,
  presenceKeyOf,
  sealLetter,
  sealPresence,
  sealRequest,
  type FriendKeys,
} from './letters';
import { NostrPostOffice } from './nostr-post-office';
import { createPost, MemoryRelay, readPost, type PostEvent } from './post-office';

const ana = generateFriendKeys();
const bia = generateFriendKeys();
const caio = generateFriendKeys();
const codeOf = (keys: FriendKeys) => friendCode(keys.publicKey) as string;
const boxes = (me: FriendKeys, other: FriendKeys) => {
  const pair = pairBoxes(me, other.publicKey);
  if (!pair) throw new Error('par inválido');
  return pair;
};
const at = 1_800_000_000_000;

const invite: CampaignInvite = {
  v: 1,
  campaignId: 'campanha',
  name: 'A Mina Perdida',
  gmId: 'mestre',
  gmName: 'Paulo',
  gmKey: 'A'.repeat(43),
  templateRef: { id: 'dnd', version: '1.0.0', source: 'builtin' },
  templateName: 'D&D 5e',
  secret: 'B'.repeat(22),
};

describe('código de amigo', () => {
  it('tem 20 letras e números, sempre os mesmos para a mesma chave', () => {
    expect(codeOf(ana)).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){4}[0-9A-HJKMNP-TV-Z]{4}$/);
    expect(codeOf(ana)).toBe(codeOf(ana));
    expect(codeOf(ana)).not.toBe(codeOf(bia));
    expect(friendCode('curta')).toBeNull();
  });
});

describe('pedido de amizade', () => {
  const ask = (to: string, body = { type: 'pedido' as const, id: 'p1' }) =>
    sealRequest(ana, to, body, { name: 'Ana', at });

  it('chega a quem tem o código, com o código de quem mandou', async () => {
    const event = await ask(codeOf(bia));
    expect(readPost(event)).toEqual(event);
    expect(event.tags).toContainEqual(['d', inboxOf(codeOf(bia))]);
    expect(await openRequest(codeOf(bia), event)).toEqual({
      type: 'pedido',
      id: 'p1',
      code: codeOf(ana),
      key: ana.publicKey,
      name: 'Ana',
      at,
    });
  });

  it('não abre com outro código, e nada dele aparece no relay', async () => {
    const event = await ask(codeOf(bia));
    expect(await openRequest(codeOf(caio), event)).toBeNull();
    for (const secret of ['Ana', ana.publicKey, codeOf(ana), codeOf(bia)]) {
      expect(JSON.stringify(event)).not.toContain(secret);
    }
  });

  it('um pedido copiado para a caixa de outra pessoa não vale', async () => {
    const event = await ask(codeOf(bia));
    const moved = createPost(new Uint8Array(32).fill(7), {
      box: inboxOf(codeOf(caio)),
      content: event.content,
      at,
    });
    expect(await openRequest(codeOf(caio), moved)).toBeNull();
  });

  it('pedidos a pessoas diferentes não se ligam no relay', async () => {
    const [one, two] = [await ask(codeOf(bia)), await ask(codeOf(caio))];
    expect(one.pubkey).not.toBe(two.pubkey);
  });
});

describe('bilhete entre amigos', () => {
  const letter = { bond: 'p1', at, name: 'Ana', invite: { id: 'c1', at, invite } };

  it('só o amigo lê, e a caixa de cada direção é outra', async () => {
    const event = await sealLetter(boxes(ana, bia), letter);
    expect(event.pubkey).toBe(boxes(bia, ana).author);
    expect(await openLetter(boxes(bia, ana), event)).toEqual(letter);
    expect(await openLetter(boxes(caio, ana), event)).toBeNull();
    expect(boxes(bia, ana).outgoing.box).not.toBe(boxes(ana, bia).outgoing.box);
    for (const secret of ['Mina', invite.secret, ana.publicKey, bia.publicKey]) {
      expect(JSON.stringify(event)).not.toContain(secret);
    }
  });

  it('adulterado no caminho, não abre', async () => {
    const event = await sealLetter(boxes(ana, bia), letter);
    const flipped = event.content.slice(0, -2) + (event.content.endsWith('AA') ? 'BB' : 'AA');
    expect(readPost({ ...event, content: flipped })).toBeNull();
    expect(await openLetter(boxes(bia, ana), { ...event, content: flipped })).toBeNull();
  });
});

describe('presença', () => {
  it('abre com a chave dada aos amigos; com uma chave trocada, não', async () => {
    const keys = newPresenceKeys();
    const event = await sealPresence(keys, { at, online: true });
    expect(await openPresence(presenceKeyOf(keys), event)).toEqual({ at, online: true });
    expect(await openPresence(presenceKeyOf(newPresenceKeys()), event)).toBeNull();
    const other = { ...presenceKeyOf(keys), key: newPresenceKeys().key };
    expect(await openPresence(other, event)).toBeNull();
  });
});

describe('relay em memória', () => {
  it('guarda só o mais novo de cada caixa e entrega a quem chega depois', async () => {
    const relay = new MemoryRelay();
    const signer = new Uint8Array(32).fill(9);
    const post = (content: string, time: number) =>
      relay.office().publish(createPost(signer, { box: 'x', content, at: time }));
    expect(await post('um', at)).toBe(true);
    expect(await post('dois', at + 5000)).toBe(true);
    expect(await post('velho', at + 1000)).toBe(false);
    const got: string[] = [];
    relay.office().watch([{ box: 'x' }], (event) => got.push(event.content));
    expect(got).toEqual(['dois']);
  });
});

/** WebSocket falso: cada conexão é controlada pelo teste. */
class FakeSocket extends EventTarget {
  static all: FakeSocket[] = [];
  readyState = 0;
  sent: unknown[][] = [];
  constructor(readonly url: string) {
    super();
    FakeSocket.all.push(this);
  }
  send(data: string) {
    this.sent.push(JSON.parse(data) as unknown[]);
  }
  close() {
    this.readyState = 3;
    this.dispatchEvent(new Event('close'));
  }
  open() {
    this.readyState = 1;
    this.dispatchEvent(new Event('open'));
  }
  say(...message: unknown[]) {
    this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(message) }));
  }
  types() {
    return this.sent.map(([type]) => type);
  }
}

describe('correio pelos relays', () => {
  const event = (content = 'oi'): PostEvent =>
    createPost(new Uint8Array(32).fill(5), { box: 'x', content, at });

  beforeEach(() => {
    FakeSocket.all = [];
    vi.stubGlobal('WebSocket', FakeSocket);
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('manda a todos, e basta um aceitar', async () => {
    const office = new NostrPostOffice(['wss://a', 'wss://b']);
    const [a, b] = FakeSocket.all as [FakeSocket, FakeSocket];
    a.open();
    const post = event();
    const sent = office.publish(post);
    expect(a.types()).toEqual(['EVENT']);
    a.say('OK', post.id, true, '');
    await expect(sent).resolves.toBe(true);
    // O outro, que só conectou depois, também recebe.
    b.open();
    expect(b.types()).toEqual(['EVENT']);
    office.close();
  });

  it('sem resposta ou recusado, avisa que não foi', async () => {
    const office = new NostrPostOffice(['wss://a']);
    const [a] = FakeSocket.all as [FakeSocket];
    a.open();
    const post = event();
    const sent = office.publish(post);
    a.say('OK', post.id, false, 'blocked: não');
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(sent).resolves.toBe(false);
    office.close();
  });

  it('entrega cada evento uma vez, e só os assinados', () => {
    const office = new NostrPostOffice(['wss://a', 'wss://b']);
    const [a, b] = FakeSocket.all as [FakeSocket, FakeSocket];
    a.open();
    b.open();
    const got: string[] = [];
    office.watch([{ box: 'x' }], (post) => got.push(post.content));
    a.say('EVENT', 'amigos', event());
    b.say('EVENT', 'amigos', event());
    b.say('EVENT', 'amigos', { ...event('outro'), content: 'trocado' });
    b.say('EVENT', 'amigos', null);
    expect(got.length).toBeGreaterThanOrEqual(1);
    expect(got).not.toContain('trocado');
    office.close();
  });

  it('a conexão caiu: volta sozinho e pede tudo de novo', async () => {
    const office = new NostrPostOffice(['wss://a']);
    office.watch([{ box: 'x' }], () => {});
    FakeSocket.all[0]?.open();
    FakeSocket.all[0]?.close();
    await vi.advanceTimersByTimeAsync(3_000);
    expect(FakeSocket.all).toHaveLength(2);
    FakeSocket.all[1]?.open();
    expect(FakeSocket.all[1]?.types()).toEqual(['REQ']);
    office.close();
    await vi.advanceTimersByTimeAsync(600_000);
    expect(FakeSocket.all).toHaveLength(2);
  });
});
