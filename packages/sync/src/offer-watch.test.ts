import { describe, expect, it } from 'vitest';
import { SessionClient } from './client';
import { SessionHost, type HostOffer } from './host';
import { generateGmKeyPair } from './identity';
import { MemoryNetwork } from './memory-transport';
import { watchOffers, type OffersState } from './offer-watch';
import { GM_IDENTITY, newSheet, TEMPLATE } from './test-helpers';

const CAMPAIGN = {
  id: 'campanha',
  gmId: 'mestre',
  gmName: 'Paulo',
  templateId: TEMPLATE.id,
  identity: GM_IDENTITY,
};
const BIA = { userId: 'bia', displayName: 'Bia' };
const CAIO = { userId: 'caio', displayName: 'Caio' };
const offer = (id: string, extra: Partial<HostOffer> = {}): HostOffer => ({
  sheetId: id,
  sheet: newSheet(id, 'mestre'),
  ...extra,
});

function open(network: MemoryNetwork, offers: HostOffer[], identity = GM_IDENTITY) {
  const host = new SessionHost(network.join(), { ...CAMPAIGN, identity });
  host.setOffers(offers);
  host.start();
  return host;
}

function look(network: MemoryNetwork, me: typeof BIA) {
  let state: OffersState = { connected: false, failures: 0, offers: [] };
  const watch = watchOffers(
    network.join(),
    { id: CAMPAIGN.id, gmId: CAMPAIGN.gmId, gmKey: GM_IDENTITY.publicKey },
    me,
    (next) => (state = next),
  );
  return { watch, ids: () => state.offers.map((o) => o.sheet.id), state: () => state };
}

describe('fichas na mesa', () => {
  it('cada um vê as livres e as suas; o Mestre vê quem está sem ficha', async () => {
    const network = new MemoryNetwork();
    const host = open(network, [offer('livre'), offer('da-bia', { to: BIA })]);
    const bia = look(network, BIA);
    const caio = look(network, CAIO);
    await network.settle();
    expect(bia.state().offers.map((o) => [o.sheet.id, o.mine])).toEqual([
      ['livre', false],
      ['da-bia', true],
    ]);
    expect(caio.ids()).toEqual(['livre']);
    expect(host.waiting()).toEqual([BIA, CAIO]);

    host.setOffers([offer('da-bia', { to: CAIO })]);
    await network.settle();
    expect(bia.ids()).toEqual([]);
    expect(caio.ids()).toEqual(['da-bia']);

    bia.watch.stop();
    await network.settle();
    expect(host.waiting()).toEqual([CAIO]);
  });

  it('a primeira pessoa fica com a ficha, mesmo com os dois pedindo juntos', async () => {
    const network = new MemoryNetwork();
    const host = open(network, [offer('livre'), offer('outra')]);
    const taken: unknown[] = [];
    host.onTake((id, player) => taken.push([id, player.userId]));
    const bia = look(network, BIA);
    const caio = look(network, CAIO);
    await network.settle();
    const first = bia.watch.take('livre');
    const second = caio.watch.take('livre');
    await network.settle();
    expect((await first)?.id).toBe('livre');
    expect(await second).toBeNull();
    const other = caio.watch.take('outra');
    await network.settle();
    expect((await other)?.id).toBe('outra');
    expect(taken).toEqual([
      ['livre', 'bia'],
      ['outra', 'caio'],
    ]);
    // Uma leitura atrasada do banco não devolve à mesa o que já foi pego.
    host.setOffers([offer('livre'), offer('outra')]);
    await network.settle();
    expect(caio.ids()).toEqual(['outra']);
    // Quem pegou e perdeu a conexão antes de guardar pode pegar de novo.
    const again = bia.watch.take('livre');
    await network.settle();
    expect((await again)?.id).toBe('livre');
    expect(taken).toHaveLength(2);
  });

  it('ninguém pega a ficha separada para outra pessoa', async () => {
    const network = new MemoryNetwork();
    const host = open(network, [offer('livre')]);
    const taken: string[] = [];
    host.onTake((id) => taken.push(id));
    const caio = look(network, CAIO);
    await network.settle();
    // O pedido sai antes de chegar o aviso de que ela agora é da Bia.
    const late = caio.watch.take('livre');
    host.setOffers([offer('livre', { to: BIA })]);
    await network.settle();
    expect(await late).toBeNull();
    expect(taken).toEqual([]);
  });

  it('só vale o Mestre do convite, e o fim da sessão limpa a lista', async () => {
    const forged = new MemoryNetwork();
    open(forged, [offer('livre')], generateGmKeyPair());
    const fooled = look(forged, BIA);
    await forged.settle();
    expect(fooled.state()).toMatchObject({ connected: false, offers: [] });

    const network = new MemoryNetwork();
    const bia = look(network, BIA);
    const host = open(network, [offer('livre')]);
    await network.settle();
    expect(bia.ids()).toEqual(['livre']);
    await host.stop();
    await network.settle();
    expect(bia.state()).toMatchObject({ connected: false, offers: [] });
  });
});

describe('fichas para quem já joga', () => {
  function sit(network: MemoryNetwork, me: typeof BIA) {
    let names: string[] = [];
    const client = new SessionClient(
      network.join(),
      { id: CAMPAIGN.id, gmId: CAMPAIGN.gmId, gmKey: GM_IDENTITY.publicKey },
      me,
      newSheet(`de-${me.userId}`, me.userId),
      undefined,
      { onOffers: (sheets) => (names = sheets.map((sheet) => sheet.id)) },
    );
    client.start();
    return { client, ids: () => names };
  }

  it('recebe só as separadas para a pessoa, e diz qual é a cópia ao pegar', async () => {
    const network = new MemoryNetwork();
    const host = open(network, [offer('livre'), offer('da-bia', { to: BIA })]);
    const taken: unknown[] = [];
    host.onTake((id, player) => taken.push([id, player]));
    const bia = sit(network, BIA);
    const caio = sit(network, CAIO);
    await network.settle();
    expect(bia.ids()).toEqual(['da-bia']);
    expect(caio.ids()).toEqual([]);

    // Separada com a sessão em andamento: chega na hora.
    host.setOffers([offer('da-bia', { to: BIA }), offer('do-caio', { to: CAIO })]);
    await network.settle();
    expect(caio.ids()).toEqual(['do-caio']);

    const taking = bia.client.takeOffer('da-bia', 'copia');
    await network.settle();
    expect((await taking)?.id).toBe('da-bia');
    expect(taken).toEqual([['da-bia', { ...BIA, sheetId: 'copia' }]]);
    expect(bia.ids()).toEqual([]);
    expect(await caio.client.takeOffer('da-bia', 'outra')).toBeNull();
  });

  it('o fim da sessão tira as ofertas da tela', async () => {
    const network = new MemoryNetwork();
    const host = open(network, [offer('da-bia', { to: BIA })]);
    const bia = sit(network, BIA);
    await network.settle();
    expect(bia.ids()).toEqual(['da-bia']);
    await host.stop();
    await network.settle();
    expect(bia.ids()).toEqual([]);
  });
});
