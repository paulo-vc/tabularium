import 'fake-indexeddb/auto';
import {
  compileTemplate,
  createCampaign,
  createSheet,
  EMPTY_SHIP,
  type CharacterSheet,
  type SystemTemplate,
} from '@tabula/domain';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createBackup, readBackup, restoreBackup, summarize } from './backup';
import { TabulaDatabase } from './database';
import {
  DexieMuralRepository,
  DexieShipRepository,
  DexieScheduleRepository,
  DexieWorldCalendarRepository,
  DexieImageRepository,
  DexieCampaignRepository,
  DexieDeviceRepository,
  DexieGmKeyRepository,
  DexieSheetRepository,
  DexieStoryRepository,
  DexieTemplateRepository,
  DexieTrackRepository,
} from './repositories';

const TEMPLATE: SystemTemplate = {
  id: 'meu-sistema',
  version: '1.0.0',
  name: 'Meu Sistema',
  source: 'local',
  fields: [{ id: 'vida', key: 'vida', label: 'Vida', type: 'resource', default: 10 }],
  layouts: { full: [{ kind: 'field', fieldId: 'vida' }] },
};

function sheet(id: string): CharacterSheet {
  const compiled = compileTemplate(TEMPLATE);
  if (!compiled.ok) throw new Error('template de teste inválido');
  return createSheet(compiled.value, { id, name: `Ficha ${id}`, ownerId: 'u1', now: 1 });
}

const mp3 = (size: number) => {
  const data = new Uint8Array(size);
  data.set([0x49, 0x44, 0x33], 0);
  return data;
};
const track = (id: string, origin: 'biblioteca' | 'recebida') => ({
  meta: {
    id,
    hash: (id === 'minha' ? 'a' : id === 'recebida' ? 'b' : 'c').repeat(64),
    mime: 'audio/mpeg' as const,
    size: 50,
    title: id,
    origin,
    createdAt: 1,
  },
  data: mp3(50),
});

let old: TabulaDatabase;
let fresh: TabulaDatabase;

beforeEach(() => {
  old = new TabulaDatabase(`copia-antigo-${crypto.randomUUID()}`);
  fresh = new TabulaDatabase(`copia-novo-${crypto.randomUUID()}`);
});

afterEach(async () => {
  await old.delete();
  await fresh.delete();
});

/** O aparelho antigo: o Mestre de uma campanha, com uma ficha e trilhas. */
async function fillOldDevice() {
  const deviceId = await new DexieDeviceRepository(old).getDeviceId();
  await new DexieTemplateRepository(old).save(TEMPLATE);
  await new DexieSheetRepository(old).save(sheet('lia'));
  await new DexieCampaignRepository(old).save(
    createCampaign({
      id: 'c1',
      name: 'A Mina Perdida',
      gm: { userId: deviceId, displayName: 'Paulo' },
      template: TEMPLATE,
      secret: 'segredo-de-22-caracter',
      now: 1,
    }),
  );
  await new DexieGmKeyRepository(old).save({ campaignId: 'c1', secretKey: 'A'.repeat(43) });
  const tracks = new DexieTrackRepository(old);
  await tracks.save('c1', track('minha', 'biblioteca'));
  await tracks.save('c1', track('recebida', 'recebida'));
  return deviceId;
}

describe('cópia de segurança', () => {
  it('o aparelho novo assume tudo: identidade, chave do Mestre, fichas e campanha', async () => {
    const deviceId = await fillOldDevice();
    // O aparelho novo já tinha um ID e uma ficha própria: a restauração substitui.
    await new DexieDeviceRepository(fresh).getDeviceId();
    await new DexieSheetRepository(fresh).save(sheet('rascunho'));

    const text = await createBackup(old, { media: true });
    const read = readBackup(text, fresh.verno);
    if (!read.ok) throw new Error(read.error.message);
    expect(summarize(read.value)).toMatchObject({
      sheets: 1,
      campaigns: 1,
      templates: 1,
      media: 1,
    });
    await restoreBackup(fresh, read.value);

    expect(await new DexieDeviceRepository(fresh).getDeviceId()).toBe(deviceId);
    expect((await new DexieSheetRepository(fresh).list()).map((s) => s.id)).toEqual(['lia']);
    expect((await new DexieCampaignRepository(fresh).get('c1'))?.gmId).toBe(deviceId);
    expect(await new DexieGmKeyRepository(fresh).get('c1')).toEqual({
      campaignId: 'c1',
      secretKey: 'A'.repeat(43),
    });
    // A trilha do Mestre vem inteira; a recebida não (volta a baixar na sessão).
    const tracks = new DexieTrackRepository(fresh);
    const mine = await tracks.get('c1', 'minha');
    expect(mine?.data).toEqual(mp3(50));
    expect(await tracks.get('c1', 'recebida')).toBeUndefined();
  });

  it('leva o navio do bando', async () => {
    const ship = {
      ...EMPTY_SHIP,
      tallies: [{ id: 'ana', at: 3, damage: 40, belly: 900 }],
      items: [{ id: 'i1', at: 3, name: 'Bala de canhão', amount: '24' }],
    };
    await new DexieShipRepository(old).change('c1', () => ship);
    const read = readBackup(await createBackup(old, { media: false }), fresh.verno);
    if (!read.ok) throw new Error(read.error.message);
    await restoreBackup(fresh, read.value);
    expect(await new DexieShipRepository(fresh).get('c1')).toEqual(ship);
  });

  it('não leva o endereço do Discord, e restaurar não apaga o deste aparelho', async () => {
    const url = 'https://discord.com/api/webhooks/123/segredo';
    const notices = { campaignId: 'c1', url, scheduled: true, started: true, canceled: false };
    await old.discord.put(notices);
    const text = await createBackup(old, { media: true });
    expect(text).not.toContain('segredo');
    const read = readBackup(text, fresh.verno);
    if (!read.ok) throw new Error(read.error.message);
    await fresh.discord.put(notices);
    await restoreBackup(fresh, read.value);
    expect(await fresh.discord.get('c1')).toEqual(notices);
  });

  it('leva o calendário do mundo e recusa um alterado', async () => {
    const calendar = {
      weekdays: ['Lua', 'Sal'],
      months: [{ id: 'm1', name: 'Brumal', days: 30 }],
      today: { year: 1207, month: 'm1', day: 14 },
      events: [{ id: 'e1', year: 1207, month: 'm1', day: 19, text: 'O navio', shared: false }],
    };
    await new DexieWorldCalendarRepository(old).change('c1', () => calendar);
    const text = await createBackup(old, { media: false });
    const read = readBackup(text, fresh.verno);
    if (!read.ok) throw new Error(read.error.message);
    await restoreBackup(fresh, read.value);
    expect(await new DexieWorldCalendarRepository(fresh).get('c1')).toEqual(calendar);
    expect(readBackup(text.replace('"day":14', '"day":31'), fresh.verno).ok).toBe(false);
  });

  it('leva a agenda e recusa uma alterada', async () => {
    const schedule = await new DexieScheduleRepository(old).change('c1', (current) => ({
      ...current,
      updatedAt: 3,
      sessions: [{ id: 's1', at: 50, note: 'Na casa da Bia' }],
    }));
    const text = await createBackup(old, { media: false });
    const read = readBackup(text, fresh.verno);
    if (!read.ok) throw new Error(read.error.message);
    await restoreBackup(fresh, read.value);
    expect(await new DexieScheduleRepository(fresh).get('c1')).toEqual(schedule);
    expect(readBackup(text.replace('"Na casa da Bia"', '""'), fresh.verno).ok).toBe(false);
  });

  it('leva o mural, com as imagens dele e os retratos se a pessoa quiser', async () => {
    const data = new Uint8Array(40);
    data.set([0xff, 0xd8, 0xff]);
    const image = {
      hash: 'd'.repeat(64),
      mime: 'image/jpeg' as const,
      size: 40,
      width: 4,
      height: 3,
    };
    const mural = {
      cards: [
        {
          id: 'foto',
          kind: 'imagem' as const,
          title: 'A porteira',
          text: '',
          image,
          author: { id: 'ana', name: 'Ana' },
          createdAt: 1,
          editedAt: 1,
          spot: { x: 1, y: 2 },
          movedAt: 1,
        },
      ],
      threads: [],
      removed: ['velho'],
    };
    await new DexieMuralRepository(old).change('c1', () => mural);
    for (const origin of ['mural', 'criatura', 'recebida'] as const) {
      await new DexieImageRepository(old).save('c1', {
        meta: { ...image, id: origin, origin, title: '', caption: '', createdAt: 1 },
        data,
      });
    }
    const text = await createBackup(old, { media: true });
    const read = readBackup(text, fresh.verno);
    if (!read.ok) throw new Error(read.error.message);
    await restoreBackup(fresh, read.value);
    expect(await new DexieMuralRepository(fresh).get('c1')).toEqual(mural);
    const images = new DexieImageRepository(fresh);
    expect((await images.get('c1', 'mural'))?.data).toEqual(data);
    // O retrato de uma criatura também não volta sozinho; a imagem recebida, sim.
    expect((await images.get('c1', 'criatura'))?.data).toEqual(data);
    expect(await images.get('c1', 'recebida')).toBeUndefined();
    expect(readBackup(text.replace('"A porteira"', '""'), fresh.verno).ok).toBe(false);
  });

  it('leva a história do Mestre e recusa uma nota alterada', async () => {
    const note = {
      id: 'n1',
      title: 'A capela',
      body: 'Ver [[Marta]]',
      chapter: { column: 'cap-1', order: 0 },
      spot: { x: -40, y: 120 },
      threads: [{ to: 'n2', label: 'guarda' }],
      image: 'img-1',
      createdAt: 1,
      updatedAt: 1,
    };
    const outline = {
      columns: [{ id: 'ideias', name: 'Ideias' }],
      chapters: [{ id: 'cap-1', name: 'A chegada' }],
    };
    const source = new DexieStoryRepository(old);
    await source.change('c1', () => [note]);
    await source.saveOutline('c1', outline);
    const text = await createBackup(old, { media: false });
    const read = readBackup(text, fresh.verno);
    if (!read.ok) throw new Error(read.error.message);
    await restoreBackup(fresh, read.value);
    const restored = new DexieStoryRepository(fresh);
    expect(await restored.list('c1')).toEqual([note]);
    expect(await restored.getOutline('c1')).toEqual(outline);
    expect(readBackup(text.replace('"A capela"', '""'), fresh.verno).ok).toBe(false);
  });

  it('sem imagens e trilhas, as do aparelho ficam como estavam', async () => {
    await fillOldDevice();
    await new DexieTrackRepository(fresh).save('c9', track('daqui', 'biblioteca'));
    const read = readBackup(await createBackup(old, { media: false }), fresh.verno);
    if (!read.ok) throw new Error(read.error.message);
    expect(summarize(read.value).media).toBe(0);
    await restoreBackup(fresh, read.value);
    expect(await new DexieTrackRepository(fresh).get('c9', 'daqui')).toBeDefined();
  });

  it('recusa o que não é cópia, cópia alterada e cópia de versão mais nova', async () => {
    await fillOldDevice();
    const text = await createBackup(old, { media: false });
    expect(readBackup('{"format":"outro"}', fresh.verno).ok).toBe(false);
    expect(readBackup('não é json', fresh.verno).ok).toBe(false);

    const altered = JSON.parse(text) as { tables: { sheets: { name: unknown }[] } };
    (altered.tables.sheets[0] as { name: unknown }).name = 42;
    expect(readBackup(JSON.stringify(altered), fresh.verno).ok).toBe(false);

    // Um registro de chat ou uma trilha que não confere também derruba a cópia inteira.
    const badChat = JSON.parse(text) as { tables: Record<string, unknown[]> };
    badChat.tables.chat = [{ campaignId: 'c1', id: 'm1', at: 1, message: { text: 42 } }];
    expect(readBackup(JSON.stringify(badChat), fresh.verno).ok).toBe(false);
    const media = await createBackup(old, { media: true });
    const badTrack = JSON.parse(media) as {
      tables: { tracks: { meta: { size: number } }[] };
    };
    (badTrack.tables.tracks[0] as { meta: { size: number } }).meta.size = 999;
    expect(readBackup(JSON.stringify(badTrack), fresh.verno).ok).toBe(false);

    const newer = readBackup(text, fresh.verno - 1);
    expect(newer.ok).toBe(false);
    if (!newer.ok) expect(newer.error.message).toContain('versão mais nova');
  });
});
