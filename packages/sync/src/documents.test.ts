import type { SharedDocument, StoredDocument } from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import { SessionClient } from './client';
import { SessionHost } from './host';
import { generateGmKeyPair } from './identity';
import { MemoryNetwork } from './memory-transport';
import { encodeDocumentPut } from './protocol';
import { newSheet, TEMPLATE, GM_IDENTITY } from './test-helpers';

const gm = generateGmKeyPair();
const CAMPAIGN = {
  id: 'campanha',
  gmId: 'mestre',
  gmName: 'Paulo',
  templateId: TEMPLATE.id,
  identity: GM_IDENTITY,
};

const doc = (id: string, changes: Partial<StoredDocument> = {}): StoredDocument => ({
  id,
  template: 'jornal',
  title: `Documento ${id}`,
  body: 'Moradores relatam luzes na mata.',
  origin: 'mestre',
  audience: 'todos',
  createdAt: 1,
  updatedAt: 1,
  ...changes,
});

function startHost(network: MemoryNetwork) {
  const host = new SessionHost(network.join(), { ...CAMPAIGN, identity: gm });
  host.start();
  return host;
}

function startPlayer(network: MemoryNetwork, userId: string, sheetId: string, name: string) {
  const docs = new Map<string, SharedDocument>();
  const presented: string[] = [];
  const client = new SessionClient(
    network.join(),
    { id: CAMPAIGN.id, gmId: CAMPAIGN.gmId, gmKey: gm.publicKey },
    { userId, displayName: name },
    newSheet(sheetId, userId),
    undefined,
    {
      onDocument: (d, present) => {
        docs.set(d.id, d);
        if (present) presented.push(d.id);
      },
      onDocumentKeep: (ids) => {
        for (const id of [...docs.keys()]) if (!ids.includes(id)) docs.delete(id);
      },
    },
  );
  client.start();
  return { docs, presented };
}

describe('documentos na sessão', () => {
  it('envia para todos ou para um jogador específico, sem vazar para os outros', async () => {
    const network = new MemoryNetwork();
    const host = startHost(network);
    const ana = startPlayer(network, 'ana', 's1', 'Ana');
    const bruno = startPlayer(network, 'bruno', 's2', 'Bruno');
    await network.settle();

    // Rascunho nunca sai do aparelho do Mestre.
    host.setDocuments([doc('rascunho', { audience: 'ninguem' })]);
    await network.settle();
    expect(ana.docs.size).toBe(0);
    expect(bruno.docs.size).toBe(0);

    // Mandado só para Ana: abre na tela dela e não chega ao Bruno.
    const secreto = doc('carta-ana', { template: 'carta', audience: ['ana'], updatedAt: 2 });
    host.presentDocument(secreto, 'ana');
    await network.settle();
    expect([...ana.docs.keys()]).toEqual(['carta-ana']);
    expect(ana.presented).toEqual(['carta-ana']);
    expect(bruno.docs.size).toBe(0);

    // Mandado para todos: abre para os dois.
    const jornal = doc('jornal-1', { audience: 'todos', updatedAt: 3 });
    host.presentDocument(jornal, 'todos');
    await network.settle();
    expect([...ana.docs.keys()].sort()).toEqual(['carta-ana', 'jornal-1']);
    expect([...bruno.docs.keys()]).toEqual(['jornal-1']);
    expect(bruno.presented).toEqual(['jornal-1']);
  });

  it('quem entra depois recebe os documentos que pode ver sem abrir em tela cheia', async () => {
    const network = new MemoryNetwork();
    const host = startHost(network);
    host.setDocuments([
      doc('todos-1', { audience: 'todos' }),
      doc('so-ana', { audience: ['ana'] }),
      doc('so-bruno', { audience: ['bruno'] }),
      doc('rascunho', { audience: 'ninguem' }),
    ]);

    const ana = startPlayer(network, 'ana', 's1', 'Ana');
    await network.settle();
    expect([...ana.docs.keys()].sort()).toEqual(['so-ana', 'todos-1']);
    expect(ana.presented).toEqual([]);
  });

  it('o que o Mestre escreve depois de mandar só chega quando ele manda de novo', async () => {
    const network = new MemoryNetwork();
    const host = startHost(network);
    const ana = startPlayer(network, 'ana', 's1', 'Ana');
    await network.settle();

    const sent = { template: 'carta', title: 'A carta', body: 'Venha logo.' } as const;
    host.setDocuments([doc('d1', { ...sent, sent, sentAt: 2, updatedAt: 2 })]);
    await network.settle();
    expect(ana.docs.get('d1')?.body).toBe('Venha logo.');

    const body = 'Venha logo. O barão é o culpado.';
    host.setDocuments([doc('d1', { ...sent, body, sent, sentAt: 2, updatedAt: 3 })]);
    await network.settle();
    expect(ana.docs.get('d1')?.body).toBe('Venha logo.');

    host.setDocuments([
      doc('d1', { ...sent, body, sent: { ...sent, body }, sentAt: 4, updatedAt: 4 }),
    ]);
    await network.settle();
    expect(ana.docs.get('d1')?.body).toBe(body);
  });

  it('retirar ou apagar um documento remove da lista de quem tinha acesso', async () => {
    const network = new MemoryNetwork();
    const host = startHost(network);
    const ana = startPlayer(network, 'ana', 's1', 'Ana');
    await network.settle();

    host.setDocuments([doc('d1', { audience: 'todos' }), doc('d2', { audience: ['ana'] })]);
    await network.settle();
    expect([...ana.docs.keys()].sort()).toEqual(['d1', 'd2']);

    host.setDocuments([doc('d1', { audience: 'todos' }), doc('d2', { audience: 'ninguem' })]);
    await network.settle();
    expect([...ana.docs.keys()]).toEqual(['d1']);
  });

  it('documento enviado por quem não provou ser o Mestre é ignorado', async () => {
    const network = new MemoryNetwork();
    const ana = startPlayer(network, 'ana', 's1', 'Ana');
    const attacker = network.join();
    attacker.setHandlers({
      onPeerJoin: (peerId) =>
        attacker.send(
          peerId,
          encodeDocumentPut(
            {
              id: 'falso',
              template: 'pergaminho',
              title: 'Falso',
              body: 'Texto',
              createdAt: 1,
              updatedAt: 1,
            },
            true,
          ),
        ),
      onPeerLeave: () => {},
      onMessage: () => {},
    });
    await network.settle();
    expect(ana.docs.size).toBe(0);
    expect(ana.presented).toEqual([]);
  });
});
