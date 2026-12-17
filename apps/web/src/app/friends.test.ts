import 'fake-indexeddb/auto';
import type { Friend } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork, MemoryRelay, type PostOffice } from '@tabula/sync';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InviteNotice } from './friends';
import { createServices, type Services } from './services';

const DAY = 24 * 60 * 60_000;

let relay: MemoryRelay;
let network: MemoryNetwork;
let now: number;
let databases: TabulaDatabase[];
let open: Services[];

interface Device {
  app: Services;
  code: string;
  db: TabulaDatabase;
}

beforeEach(() => {
  relay = new MemoryRelay();
  network = new MemoryNetwork();
  now = 1_800_000_000_000;
  databases = [];
  open = [];
});

afterEach(async () => {
  for (const app of open) {
    app.friends.stop();
    await app.session.stop();
  }
  await settle();
  for (const db of databases) {
    db.close();
    await db.delete();
  }
});

const launch = (db: TabulaDatabase, createPostOffice: () => PostOffice = () => relay.office()) => {
  const app = createServices(db, {
    createTransport: () => network.join(),
    createPostOffice,
    clock: { now: () => now },
  });
  open.push(app);
  return app;
};

async function person(name: string): Promise<Device> {
  const db = new TabulaDatabase(`amigos-${name}-${crypto.randomUUID()}`);
  databases.push(db);
  const app = launch(db);
  await app.friends.signUp(name);
  return { app, db, code: (await app.friends.myCode()) as string };
}

/** Fecha o app e abre de novo, com o mesmo banco. */
async function reopen(device: Device): Promise<void> {
  device.app = launch(device.db);
  await device.app.friends.start();
}
function close(device: Device) {
  device.app.friends.leave();
  device.app.friends.stop();
}

/** As mensagens de um geram outras no outro: espera tudo se acomodar. */
async function settle() {
  for (let round = 0; round < 8; round++) {
    for (const app of open) await app.friends.settled();
  }
}

const list = (device: Device) => device.app.friendRepository.list();
const only = async (device: Device): Promise<Friend> => {
  const friends = await list(device);
  expect(friends).toHaveLength(1);
  return friends[0] as Friend;
};

async function befriend(a: Device, b: Device) {
  expect((await a.app.friends.add(b.code)).ok).toBe(true);
  await settle();
  await b.app.friends.accept(a.code);
  await settle();
}

const newCampaign = (device: Device, name = 'Mesa de Sábado') =>
  device.app.campaigns.create({ name, templateId: 'dnd5e-srd', gmName: 'Ana' });

describe('pedido de amizade', () => {
  it('sem nunca ter usado os amigos, o app não fala com os relays', async () => {
    const db = new TabulaDatabase(`amigos-novo-${crypto.randomUUID()}`);
    databases.push(db);
    const office = vi.fn(() => relay.office());
    const app = launch(db, office);
    await app.friends.start();
    expect(office).not.toHaveBeenCalled();
    expect(await app.friends.myCode()).toBeNull();
  });

  it('pede pelo código, a outra aceita, e as duas ficam amigas', async () => {
    const [ana, bia] = [await person('Ana'), await person('Bia')];
    await ana.app.friends.add(bia.code.toLowerCase().replaceAll('-', ' '));
    await settle();
    expect(await only(ana)).toMatchObject({ code: bia.code, status: 'enviado' });
    expect(await only(bia)).toMatchObject({ code: ana.code, status: 'recebido', name: 'Ana' });

    await bia.app.friends.accept(ana.code);
    await settle();
    expect(await only(ana)).toMatchObject({ status: 'amigo', name: 'Bia', confirmed: true });
    expect(await only(bia)).toMatchObject({ status: 'amigo', name: 'Ana', confirmed: true });
    expect((await only(ana)).presence?.online).toBe(true);
    expect((await only(bia)).presence?.online).toBe(true);
  });

  it('funciona com o app da outra pessoa fechado em cada passo', async () => {
    const [ana, bia] = [await person('Ana'), await person('Bia')];
    close(bia);
    await ana.app.friends.add(bia.code);
    await settle();
    close(ana);
    now += DAY;
    await reopen(bia);
    await settle();
    await bia.app.friends.accept(ana.code);
    await settle();
    close(bia);
    now += DAY;
    await reopen(ana);
    await settle();
    expect(await only(ana)).toMatchObject({ status: 'amigo', name: 'Bia' });
    await reopen(bia);
    await settle();
    expect(await only(bia)).toMatchObject({ status: 'amigo', confirmed: true });
  });

  it('as duas pedem ao mesmo tempo: viram amigas sem aceitar', async () => {
    const [ana, bia] = [await person('Ana'), await person('Bia')];
    close(ana);
    close(bia);
    await reopen(ana);
    relay.online = false;
    await ana.app.friends.add(bia.code);
    await reopen(bia);
    await bia.app.friends.add(ana.code);
    await settle();
    relay.online = true;
    close(ana);
    close(bia);
    await Promise.all([reopen(ana), reopen(bia)]);
    await settle();
    expect(await only(ana)).toMatchObject({ status: 'amigo', confirmed: true });
    expect(await only(bia)).toMatchObject({ status: 'amigo', confirmed: true });
    expect((await only(ana)).bond).toBe((await only(bia)).bond);
  });

  it('sem internet, o pedido sai quando o app abrir de novo', async () => {
    const [ana, bia] = [await person('Ana'), await person('Bia')];
    relay.online = false;
    await ana.app.friends.add(bia.code);
    await settle();
    expect(await list(bia)).toEqual([]);
    relay.online = true;
    close(ana);
    await reopen(ana);
    await settle();
    expect((await only(bia)).status).toBe('recebido');
    expect((await ana.app.friendRepository.getSelf())?.outbox).toEqual([]);
  });

  it('recusado não volta ao reabrir; cancelado some da outra', async () => {
    const [ana, bia, caio] = [await person('Ana'), await person('Bia'), await person('Caio')];
    await ana.app.friends.add(bia.code);
    await caio.app.friends.add(bia.code);
    await settle();
    expect(await list(bia)).toHaveLength(2);
    await bia.app.friends.refuse(ana.code);
    await caio.app.friends.cancel(bia.code);
    await settle();
    expect(await list(bia)).toEqual([]);
    close(bia);
    await reopen(bia);
    await settle();
    expect(await list(bia)).toEqual([]);
    expect((await only(ana)).status).toBe('enviado');
    // Desistiu e pediu de novo no mesmo instante: vale o último.
    await caio.app.friends.add(bia.code);
    await settle();
    expect(await only(bia)).toMatchObject({ code: caio.code, status: 'recebido' });
  });

  it('explica um código errado, o próprio e um repetido', async () => {
    const [ana, bia] = [await person('Ana'), await person('Bia')];
    const problem = async (code: string) => {
      const result = await ana.app.friends.add(code);
      return result.ok ? null : result.error.code;
    };
    expect(await problem('abc')).toBe('codigo-invalido');
    expect(await problem(ana.code)).toBe('proprio-codigo');
    expect(await problem(bia.code)).toBeNull();
    expect(await problem(bia.code)).toBe('ja-pedido');
    await settle();
    await bia.app.friends.accept(ana.code);
    await settle();
    expect(await problem(bia.code)).toBe('ja-e-amigo');
  });
});

describe('amizade desfeita', () => {
  it('remover tira das duas listas, e dá para recomeçar', async () => {
    const [ana, bia] = [await person('Ana'), await person('Bia')];
    await befriend(ana, bia);
    now += 10_000;
    await ana.app.friends.remove(bia.code);
    await settle();
    expect(await list(ana)).toEqual([]);
    expect(await list(bia)).toEqual([]);
    close(ana);
    await reopen(ana);
    await settle();
    expect(await list(ana)).toEqual([]);

    now += 10_000;
    await befriend(bia, ana);
    expect(await only(ana)).toMatchObject({ status: 'amigo', confirmed: true });
    expect(await only(bia)).toMatchObject({ status: 'amigo', confirmed: true });
  });

  it('quem foi removido não lê mais a presença', async () => {
    const [ana, bia] = [await person('Ana'), await person('Bia')];
    await befriend(ana, bia);
    const before = (await ana.app.friendRepository.getSelf())?.presence;
    await ana.app.friends.remove(bia.code);
    await settle();
    expect((await ana.app.friendRepository.getSelf())?.presence.key).not.toBe(before?.key);
  });

  it('bloqueado não consegue pedir de novo; desbloqueado, sim', async () => {
    const [ana, bia] = [await person('Ana'), await person('Bia')];
    await befriend(ana, bia);
    now += 10_000;
    await ana.app.friends.block(bia.code);
    await settle();
    expect(await list(bia)).toEqual([]);
    await bia.app.friends.add(ana.code);
    await settle();
    expect(await only(ana)).toMatchObject({ status: 'bloqueado', name: 'Bia' });
    await ana.app.friends.unblock(bia.code);
    close(ana);
    await reopen(ana);
    await settle();
    expect((await only(ana)).status).toBe('recebido');
  });
});

describe('convite para a mesa', () => {
  it('chega na hora, com o convite inteiro, e avisa uma vez', async () => {
    const [ana, bia] = [await person('Ana'), await person('Bia')];
    await befriend(ana, bia);
    const notices: InviteNotice[] = [];
    bia.app.friends.onInvite((notice) => notices.push(notice));
    const campaign = await newCampaign(ana);
    expect((await ana.app.friends.invite(bia.code, campaign.id)).ok).toBe(true);
    await settle();
    expect(notices.map((n) => [n.friend.name, n.invite.invite.name])).toEqual([
      ['Ana', 'Mesa de Sábado'],
    ]);
    const invite = (await only(bia)).received?.invite;
    const joined = await bia.app.campaigns.join(invite as NonNullable<typeof invite>, 'Bia');
    expect(joined.ok).toBe(true);
    expect(relay.contents()).not.toContain(campaign.secret);
    expect(relay.contents()).not.toContain('Sábado');
  });

  it('espera o app abrir; respondido, não volta; um novo volta a avisar', async () => {
    const [ana, bia] = [await person('Ana'), await person('Bia')];
    await befriend(ana, bia);
    close(bia);
    const campaign = await newCampaign(ana);
    await ana.app.friends.invite(bia.code, campaign.id);
    await settle();
    now += DAY;
    await reopen(bia);
    await settle();
    await bia.app.friends.answerInvite(ana.code);
    close(bia);
    await reopen(bia);
    await settle();
    expect((await only(bia)).received?.answered).toBe(true);
    now += DAY;
    await ana.app.friends.invite(bia.code, campaign.id);
    await settle();
    expect((await only(bia)).received?.answered).toBeUndefined();
  });

  it('vale uma semana', async () => {
    const [ana, bia] = [await person('Ana'), await person('Bia')];
    await befriend(ana, bia);
    close(bia);
    await ana.app.friends.invite(bia.code, (await newCampaign(ana)).id);
    await settle();
    now += 8 * DAY;
    await reopen(bia);
    await settle();
    expect((await only(bia)).received).toBeUndefined();
  });

  it('só o Mestre convida', async () => {
    const [ana, bia, caio] = [await person('Ana'), await person('Bia'), await person('Caio')];
    await befriend(ana, bia);
    await befriend(caio, bia);
    const campaign = await newCampaign(ana);
    await ana.app.friends.invite(bia.code, campaign.id);
    await settle();
    const received = (await bia.app.friendRepository.get(ana.code))?.received;
    if (!received) throw new Error('sem convite');
    await bia.app.campaigns.join(received.invite, 'Bia');
    const result = await bia.app.friends.invite(caio.code, campaign.id);
    expect(result).toMatchObject({ ok: false, error: { code: 'nao-e-mestre' } });
  });
});

describe('presença', () => {
  it('diz em que mesa a pessoa está, e avisa ao sair', async () => {
    const [ana, bia] = [await person('Ana'), await person('Bia')];
    await befriend(ana, bia);
    const campaign = await newCampaign(ana);
    now += 10_000;
    await ana.app.session.startAsGameMaster(campaign.id);
    await vi.waitFor(
      async () => {
        await settle();
        expect((await only(bia)).presence?.table).toMatchObject({
          name: 'Mesa de Sábado',
          players: 0,
        });
      },
      { timeout: 4000 },
    );
    expect(JSON.stringify((await only(bia)).presence)).not.toContain(campaign.id);
    ana.app.friends.leave();
    await settle();
    expect((await only(bia)).presence?.online).toBe(false);
  });

  it('o nome trocado nos ajustes chega aos amigos', async () => {
    const [ana, bia] = [await person('Ana'), await person('Bia')];
    await befriend(ana, bia);
    close(ana);
    now += 10_000;
    await ana.app.device.setDisplayName('Aninha');
    await reopen(ana);
    await settle();
    expect((await only(bia)).name).toBe('Aninha');
  });
});
