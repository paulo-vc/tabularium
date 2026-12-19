import {
  EMPTY_MURAL,
  mergeMural,
  MURAL_CARD_LIMIT,
  MURAL_TEXT_LIMIT,
  type Mural,
  type MuralCard,
  type MuralImage,
} from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import { SessionClient } from './client';
import { SessionHost } from './host';
import { hashImage } from './image-transfer';
import { MemoryNetwork } from './memory-transport';
import { decodeMessage, encodeMural, MAX_MESSAGE_BYTES } from './protocol';
import { GM_IDENTITY, newSheet, TEMPLATE } from './test-helpers';

const CAMPAIGN = {
  id: 'campanha',
  gmId: 'mestre',
  gmName: 'Paulo',
  templateId: TEMPLATE.id,
  identity: GM_IDENTITY,
};

const card = (id: string, author: string, changes: Partial<MuralCard> = {}): MuralCard => ({
  id,
  kind: 'pista',
  title: `Cartão ${id}`,
  text: '',
  author: { id: author, name: author },
  createdAt: 1,
  editedAt: 1,
  spot: { x: 0, y: 0 },
  movedAt: 1,
  ...changes,
});
const mural = (changes: Partial<Mural>): Mural => ({ ...EMPTY_MURAL, ...changes });

/** Uma foto de mentira, maior que uma parte (para ir em duas). */
function photo(size = 300 * 1024) {
  const data = new Uint8Array(size);
  data.set([0xff, 0xd8, 0xff]);
  const image: MuralImage = {
    hash: hashImage(data),
    mime: 'image/jpeg',
    size,
    width: 800,
    height: 600,
  };
  return { image, data };
}

/** Um aparelho: a cópia do mural e as imagens guardadas. */
function device() {
  const images = new Map<string, Uint8Array>();
  return {
    mural: EMPTY_MURAL,
    images,
    store: {
      read: async (hash: string) => images.get(hash),
      save: async (image: MuralImage, data: Uint8Array) => void images.set(image.hash, data),
    },
  };
}

function startHost(network: MemoryNetwork, initial: Mural = EMPTY_MURAL, here = device()) {
  const transport = network.join();
  const host = new SessionHost(transport, CAMPAIGN);
  host.keepMuralImages(here.store);
  here.mural = initial;
  host.setMural(initial);
  host.onMural((changes) => {
    here.mural = mergeMural(here.mural, changes);
  });
  host.start();
  return Object.assign(here, { host, transport });
}

function startPlayer(network: MemoryNetwork, userId: string, here = device()) {
  const transport = network.join();
  const client = new SessionClient(
    transport,
    { id: CAMPAIGN.id, gmId: CAMPAIGN.gmId, gmKey: GM_IDENTITY.publicKey },
    { userId, displayName: userId },
    newSheet(`ficha-${userId}`, userId),
    undefined,
    {
      onMural: (changes) => {
        here.mural = mergeMural(here.mural, changes);
      },
      muralStore: here.store,
    },
  );
  client.setMural(here.mural);
  client.start();
  const change = (changes: Partial<Mural>) => {
    here.mural = mergeMural(here.mural, mural(changes));
    client.setMural(here.mural);
  };
  return Object.assign(here, { client, transport, change });
}

/** As imagens vão e são conferidas byte a byte: com a máquina ocupada, passa dos 5 s de costume. */
const IMAGE_TIMEOUT = 20_000;

const ids = (m: Mural) => m.cards.map((c) => c.id).sort();
/** Deixa andar também o que depende das imagens guardadas. */
async function settle(network: MemoryNetwork) {
  for (let i = 0; i < 12; i++) {
    await network.settle();
    await new Promise((resolve) => setTimeout(resolve));
  }
}

describe('mural na sessão', () => {
  it('o que um coloca, arrasta ou liga aparece para todos', async () => {
    const network = new MemoryNetwork();
    const gm = startHost(network, mural({ cards: [card('do-mestre', 'mestre')] }));
    const ana = startPlayer(network, 'ana');
    const bruno = startPlayer(network, 'bruno');
    await settle(network);
    expect(ana.client.muralIsLive()).toBe(true);
    expect(ids(ana.mural)).toEqual(['do-mestre']);

    ana.change({ cards: [card('da-ana', 'ana')] });
    await settle(network);
    expect(ids(gm.mural)).toEqual(['da-ana', 'do-mestre']);
    expect(ids(bruno.mural)).toEqual(['da-ana', 'do-mestre']);

    bruno.change({
      cards: [card('da-ana', 'ana', { spot: { x: 50, y: 60 }, movedAt: 9 })],
      threads: [{ a: 'da-ana', b: 'do-mestre', label: 'viu', at: 9 }],
    });
    await settle(network);
    for (const { mural: copy } of [gm, ana]) {
      expect(copy.cards.find((c) => c.id === 'da-ana')?.spot).toEqual({ x: 50, y: 60 });
      expect(copy.threads).toHaveLength(1);
    }

    gm.host.setMural(mergeMural(gm.mural, mural({ removed: ['da-ana'] })));
    await settle(network);
    expect(ids(ana.mural)).toEqual(['do-mestre']);
    expect(bruno.mural.threads).toEqual([]);
  });

  it('o que cada um fez fora da sessão se junta quando todos voltam', async () => {
    const before = mural({ cards: [card('c1', 'ana'), card('c2', 'mestre')] });
    const network = new MemoryNetwork();
    const ana = device();
    ana.mural = mergeMural(
      before,
      mural({ cards: [card('novo', 'ana')], threads: [{ a: 'c2', b: 'novo', at: 5 }] }),
    );
    const bruno = device();
    bruno.mural = mergeMural(
      before,
      mural({ cards: [card('c1', 'ana', { spot: { x: 9, y: 9 }, movedAt: 4 })] }),
    );
    const gm = startHost(
      network,
      mergeMural(before, mural({ cards: [card('c2', 'mestre', { text: 'Mudou', editedAt: 3 })] })),
    );
    startPlayer(network, 'ana', ana);
    startPlayer(network, 'bruno', bruno);
    await settle(network);
    for (const copy of [gm.mural, ana.mural, bruno.mural]) {
      expect(ids(copy)).toEqual(['c1', 'c2', 'novo']);
      expect(copy.cards.find((c) => c.id === 'c1')?.spot).toEqual({ x: 9, y: 9 });
      expect(copy.cards.find((c) => c.id === 'c2')?.text).toBe('Mudou');
      expect(copy.threads).toEqual([{ a: 'c2', b: 'novo', at: 5 }]);
    }
  });

  it('um jogador não muda nem tira o cartão dos outros, mesmo com um app alterado', async () => {
    const network = new MemoryNetwork();
    const gm = startHost(network, mural({ cards: [card('c1', 'mestre')] }));
    const ana = startPlayer(network, 'ana');
    const bruno = startPlayer(network, 'bruno');
    await settle(network);
    ana.change({
      cards: [
        card('c1', 'mestre', { text: 'Foi o barão', editedAt: 99 }),
        card('falso', 'bruno', { text: 'Eu confesso' }),
      ],
    });
    ana.change({ removed: ['c1'] });
    await settle(network);
    expect(gm.mural.cards).toEqual([card('c1', 'mestre')]);
    expect(bruno.mural.cards).toEqual([card('c1', 'mestre')]);
  });

  it(
    'a imagem de um jogador chega ao Mestre e, por ele, aos outros',
    async () => {
      const network = new MemoryNetwork();
      const gm = startHost(network);
      const ana = startPlayer(network, 'ana');
      const bruno = startPlayer(network, 'bruno');
      await settle(network);
      const { image, data } = photo();
      ana.images.set(image.hash, data);
      ana.change({ cards: [card('foto', 'ana', { kind: 'imagem', image })] });
      await settle(network);
      expect(gm.images.get(image.hash)).toEqual(data);
      expect(bruno.images.get(image.hash)).toEqual(data);

      // Quem chega depois recebe do Mestre, sem a dona na mesa.
      await ana.client.stop();
      const lia = startPlayer(network, 'lia');
      await settle(network);
      expect(lia.images.get(image.hash)).toEqual(data);
    },
    IMAGE_TIMEOUT,
  );

  it(
    'a imagem que ficou pela metade vem na próxima conexão',
    async () => {
      const network = new MemoryNetwork();
      const gm = startHost(network);
      const { image, data } = photo();
      const ana = startPlayer(network, 'ana');
      await settle(network);
      ana.change({ cards: [card('foto', 'ana', { kind: 'imagem', image })] });
      // Ainda sem a imagem no aparelho dela: o pedido do Mestre fica sem resposta.
      await settle(network);
      expect(gm.images.size).toBe(0);
      network.disconnect(ana.transport);
      await settle(network);
      expect(ana.client.muralIsLive()).toBe(false);
      ana.images.set(image.hash, data);
      network.connect(ana.transport);
      await settle(network);
      expect(ana.client.muralIsLive()).toBe(true);
      expect(gm.images.get(image.hash)).toEqual(data);
    },
    IMAGE_TIMEOUT,
  );

  it('um mural cheio vai em várias mensagens, todas no tamanho permitido', () => {
    const full = mural({
      cards: Array.from({ length: MURAL_CARD_LIMIT }, (_, i) =>
        card(`c${i}`, 'ana', { text: 'ã'.repeat(MURAL_TEXT_LIMIT) }),
      ),
      threads: [{ a: 'c1', b: 'c2', at: 1 }],
      removed: ['velho'],
    });
    const messages = encodeMural(full, true);
    expect(messages.length).toBeGreaterThan(3);
    expect(Math.max(...messages.map((m) => m.byteLength))).toBeLessThan(MAX_MESSAGE_BYTES);
    const read = messages.map((message) => {
      const decoded = decodeMessage(message);
      if (decoded?.type !== 'mural') throw new Error('mensagem recusada');
      return decoded;
    });
    expect(read.map((m) => m.done).lastIndexOf(false)).toBe(read.length - 2);
    expect(read.map((m) => m.changes).reduce(mergeMural, EMPTY_MURAL)).toEqual(full);
  });
});
