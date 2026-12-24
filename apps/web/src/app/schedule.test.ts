import 'fake-indexeddb/auto';
import { inviteFor, type Attendance, type Campaign, type SessionDate } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork, MemoryRelay } from '@tabula/sync';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createServices, type Services } from './services';

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

let relay: MemoryRelay;
let network: MemoryNetwork;
let now: number;
let databases: TabulaDatabase[];
let open: Services[];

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
  await network.settle();
  await settle();
  for (const db of databases) {
    db.close();
    await db.delete();
  }
});

function launch(db: TabulaDatabase): Services {
  const app = createServices(db, {
    createTransport: () => network.join(),
    createPostOffice: () => relay.office(),
    clock: { now: () => now },
  });
  open.push(app);
  return app;
}

function device(): { app: Services; db: TabulaDatabase } {
  const db = new TabulaDatabase(`agenda-${crypto.randomUUID()}`);
  databases.push(db);
  return { app: launch(db), db };
}

async function settle() {
  for (let round = 0; round < 8; round++) {
    for (const app of open) await app.friends.settled();
  }
}

/** Espera as duas redes simuladas e as consultas reativas do banco se acomodarem. */
const eventually = (assertion: () => Promise<void>) =>
  vi.waitFor(
    async () => {
      await network.settle();
      await settle();
      await assertion();
    },
    { timeout: 5_000, interval: 20 },
  );

async function befriend(a: Services, b: Services) {
  await a.friends.signUp('Ana');
  await b.friends.signUp('Bia');
  await a.friends.add((await b.friends.myCode()) as string);
  await settle();
  await b.friends.accept((await a.friends.myCode()) as string);
  await settle();
}

const newCampaign = (gm: Services, name = 'A Mina Perdida') =>
  gm.campaigns.create({ name, templateId: 'dnd5e-srd', gmName: 'Ana' });

async function join(player: Services, campaign: Campaign, name = 'Bia') {
  const joined = await player.campaigns.join(inviteFor(campaign), name);
  if (!joined.ok) throw new Error(joined.error.message);
  await player.friends.answerCampaign(campaign.id);
}

async function mark(gm: Services, campaign: Campaign, at = now + 3 * DAY, id?: string) {
  const saved = await gm.schedule.save(campaign.id, { at, ...(id && { id }) });
  if (!saved.ok) throw new Error(saved.error.message);
  await settle();
  return saved.value;
}

const answers = async (app: Services, campaign: Campaign) =>
  ((await app.schedule.get(campaign.id))?.replies ?? []).map((r) => [r.name, r.attendance]);
const reply = async (
  app: Services,
  campaign: Campaign,
  session: SessionDate,
  attendance: Attendance,
) => {
  await app.schedule.reply(campaign.id, session, attendance);
  await settle();
};

describe('marcar sessões', () => {
  it('só o Mestre marca, só para a frente, até o limite', async () => {
    const [{ app: gm }, { app: player }] = [device(), device()];
    const campaign = await newCampaign(gm);
    await join(player, campaign);
    const refused = async (app: Services, at: number) => {
      const result = await app.schedule.save(campaign.id, { at });
      return result.ok ? null : result.error.code;
    };
    expect(await refused(player, now + DAY)).toBe('nao-e-mestre');
    expect(await refused(gm, now - DAY)).toBe('data-passada');
    expect(await refused(gm, NaN)).toBe('data-invalida');
    const first = await mark(gm, campaign);
    for (let week = 1; week < 6; week++) await mark(gm, campaign, now + week * 7 * DAY);
    expect(await refused(gm, now + DAY)).toBe('agenda-cheia');
    // Mudar uma marcada continua possível com a agenda cheia.
    expect((await gm.schedule.save(campaign.id, { id: first.id, at: now + DAY })).ok).toBe(true);
  });

  it('a agenda junta todas as campanhas, em ordem, sem as que passaram', async () => {
    const { app } = device();
    const [mina, mar] = [await newCampaign(app), await newCampaign(app, 'Mar Alto')];
    await mark(app, mina, now + 5 * DAY);
    await mark(app, mar, now + 2 * DAY);
    await mark(app, mina, now + DAY);
    const names = async () =>
      (await app.schedule.agenda(await app.device.getDeviceId())).map((item) => item.campaign.name);
    expect(await names()).toEqual(['A Mina Perdida', 'Mar Alto', 'A Mina Perdida']);
    now += 2 * DAY + 5 * HOUR;
    expect(await names()).toEqual(['Mar Alto', 'A Mina Perdida']);
    await app.campaigns.delete(mar.id);
    expect(await names()).toEqual(['A Mina Perdida']);
  });
});

describe('pela sessão ao vivo', () => {
  it('leva as datas ao jogador e a resposta dele ao Mestre, sem serem amigos', async () => {
    const [{ app: gm }, { app: player }] = [device(), device()];
    const campaign = await newCampaign(gm);
    const session = await mark(gm, campaign);
    await join(player, campaign);
    await player.campaigns.createLinkedSheet(campaign.id, 'Lia');
    await gm.session.startAsGameMaster(campaign.id);
    await player.session.joinAsPlayer(campaign.id);
    await eventually(async () =>
      expect((await player.schedule.get(campaign.id))?.sessions).toEqual([session]),
    );
    await reply(player, campaign, session, 'vou');
    await eventually(async () => expect(await answers(gm, campaign)).toEqual([['Bia', 'vou']]));

    // O Mestre muda o dia: a resposta deixa de contar nos dois lados.
    await mark(gm, campaign, session.at + DAY, session.id);
    expect(await answers(gm, campaign)).toEqual([]);
    expect((await gm.schedule.get(campaign.id))?.sessions).toHaveLength(1);
    await eventually(async () => expect(await answers(player, campaign)).toEqual([]));
  });
});

describe('pelos amigos, com a mesa fechada', () => {
  it('quem foi convidado recebe a data, responde, e vê quando ela muda ou sai', async () => {
    const [{ app: gm }, { app: player }] = [device(), device()];
    await befriend(gm, player);
    const campaign = await newCampaign(gm);
    const code = (await player.friends.myCode()) as string;
    await gm.friends.invite(code, campaign.id);
    // A data chega antes de a pessoa entrar na campanha, e aparece quando ela entra.
    const session = await mark(gm, campaign);
    expect(await player.schedule.get(campaign.id)).toBeUndefined();
    await join(player, campaign);
    expect((await player.schedule.get(campaign.id))?.sessions).toEqual([session]);

    await reply(player, campaign, session, 'talvez');
    expect(await answers(gm, campaign)).toEqual([['Bia', 'talvez']]);
    now += 1_000;
    await reply(player, campaign, session, 'nao');
    expect(await answers(gm, campaign)).toEqual([['Bia', 'nao']]);

    const moved = await mark(gm, campaign, session.at + DAY, session.id);
    expect((await player.schedule.get(campaign.id))?.sessions).toEqual([moved]);
    await gm.schedule.remove(campaign.id, session.id);
    await settle();
    expect((await player.schedule.get(campaign.id))?.sessions).toEqual([]);
  });

  it('com o app fechado, a data espera nos relays', async () => {
    const [{ app: gm }, { app: player, db }] = [device(), device()];
    await befriend(gm, player);
    const campaign = await newCampaign(gm);
    await gm.friends.invite((await player.friends.myCode()) as string, campaign.id);
    await settle();
    await join(player, campaign);
    player.friends.stop();
    const session = await mark(gm, campaign);
    now += DAY;
    const again = launch(db);
    await again.friends.start();
    await settle();
    expect((await again.schedule.get(campaign.id))?.sessions).toEqual([session]);
  });

  it('um amigo que entrou por código passa a receber depois de sentar à mesa', async () => {
    const [{ app: gm }, { app: player }] = [device(), device()];
    await befriend(gm, player);
    const campaign = await newCampaign(gm);
    await join(player, campaign);
    await mark(gm, campaign);
    expect(await player.schedule.get(campaign.id)).toBeUndefined();

    await player.campaigns.createLinkedSheet(campaign.id, 'Lia');
    await gm.session.startAsGameMaster(campaign.id);
    await player.session.joinAsPlayer(campaign.id);
    const linked = async () => (await gm.friendRepository.list())[0]?.tables;
    await eventually(async () => expect(await linked()).toEqual([campaign.id]));
    await player.session.stop();
    await gm.session.stop();
    now += HOUR;
    const session = await mark(gm, campaign, now + 9 * DAY);
    expect((await player.schedule.get(campaign.id))?.sessions).toContainEqual(session);
  });

  it('um amigo que não é o Mestre não marca nem responde pela campanha', async () => {
    const [{ app: gm }, { app: player }, { app: other }] = [device(), device(), device()];
    const campaign = await newCampaign(gm);
    await join(player, campaign);
    await befriend(other, player);
    // O outro tem a mesma campanha, mas forjada: ele como Mestre, com outra chave.
    const fake = await newCampaign(other);
    const forged = { ...fake, id: campaign.id };
    const key = databases[2] as TabulaDatabase;
    await other.campaignRepository.save(forged);
    const secret = await key.gmKeys.get(fake.id);
    await key.gmKeys.put({ campaignId: campaign.id, secretKey: secret?.secretKey as string });
    await other.friends.invite((await player.friends.myCode()) as string, campaign.id);
    await mark(other, forged);
    expect((await player.friendRepository.list())[0]?.schedules).toHaveLength(1);
    expect(await player.schedule.get(campaign.id)).toBeUndefined();
  });

  it('muitas campanhas não estouram o bilhete: vão as mais próximas', async () => {
    const [{ app: gm }, { app: player }] = [device(), device()];
    await befriend(gm, player);
    const code = (await player.friends.myCode()) as string;
    const campaigns: Campaign[] = [];
    for (let index = 0; index < 12; index++) {
      const campaign = await newCampaign(gm, `Mesa ${index}`);
      campaigns.push(campaign);
      await gm.friends.invite(code, campaign.id);
      await join(player, campaign);
      for (let week = 0; week < 6; week++) {
        const at = now + (12 - index) * HOUR + week * 7 * DAY;
        await gm.schedule.save(campaign.id, { at, note: 'ã'.repeat(80) });
      }
    }
    await settle();
    const soonest = campaigns.at(-1) as Campaign;
    expect((await player.schedule.get(soonest.id))?.sessions).toHaveLength(6);
  });
});
