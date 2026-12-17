import 'fake-indexeddb/auto';
import { inviteFor } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createServices, type Services } from './services';
import { fakeProcessImage } from '@/testing/fake-images';

let network: MemoryNetwork;
let gmDb: TabulaDatabase;
let playerDb: TabulaDatabase;
let gm: Services;
let player: Services;

beforeEach(() => {
  network = new MemoryNetwork();
  gmDb = new TabulaDatabase(`lacres-mestre-${crypto.randomUUID()}`);
  playerDb = new TabulaDatabase(`lacres-jogador-${crypto.randomUUID()}`);
  const createTransport = () => network.join();
  gm = createServices(gmDb, { createTransport, processImage: fakeProcessImage });
  player = createServices(playerDb, { createTransport, processImage: fakeProcessImage });
});

afterEach(async () => {
  await gm.session.stop();
  await player.session.stop();
  await network.settle();
  for (const db of [gmDb, playerDb]) {
    db.close();
    await db.delete();
  }
});

async function eventually(assertion: () => void | Promise<void>) {
  await vi.waitFor(
    async () => {
      await network.settle();
      await assertion();
    },
    { timeout: 3000, interval: 20 },
  );
}

const gmSeals = () => {
  const snapshot = gm.session.getSnapshot();
  if (snapshot.kind !== 'mestre') throw new Error('sem sessão do Mestre');
  return snapshot.seals;
};
const playerSeals = () => {
  const snapshot = player.session.getSnapshot();
  if (snapshot.kind !== 'jogador') throw new Error('sem sessão da jogadora');
  return snapshot.seals;
};

async function liveTable() {
  const campaign = await gm.campaigns.create({
    name: 'A Mina Perdida',
    templateId: 'dnd5e-srd',
    gmName: 'Paulo',
  });
  await player.campaigns.join(inviteFor(campaign), 'Ana');
  const created = await player.campaigns.createLinkedSheet(campaign.id, 'Lia');
  if (!created.ok) throw new Error(created.error.message);
  await gm.session.startAsGameMaster(campaign.id);
  await player.session.joinAsPlayer(campaign.id);
  await eventually(() =>
    expect(player.session.getSnapshot()).toMatchObject({ status: { state: 'conectado' } }),
  );
  const snapshot = gm.session.getSnapshot();
  const userId = snapshot.kind === 'mestre' ? snapshot.players[0]?.userId : undefined;
  if (!userId) throw new Error('a jogadora não entrou');
  return { campaign, userId };
}

describe('dados lacrados', () => {
  it('com o modo ligado, só a jogadora vê o resultado até o Mestre revelar', async () => {
    const { campaign } = await liveTable();
    expect(gm.session.setSealMode(campaign.id, true)).toEqual({ ok: true, value: undefined });
    await eventually(() => expect(playerSeals().mode).toBe(true));

    const rolled = await player.session.roll({ label: 'Atletismo', expression: '1d20+5' });
    if (!rolled.ok) throw new Error(rolled.error.message);
    expect(rolled.value.sealed).toBe('lacrada');
    expect(playerSeals().mine).toEqual([rolled.value]);

    await eventually(() => expect(gmSeals().open.map((s) => s.id)).toEqual([rolled.value.id]));
    // O Mestre não tem o resultado: nada no registro dele, e o lacre não traz o total.
    expect(await gm.session.rolls(campaign.id)).toEqual([]);
    expect(JSON.stringify(gmSeals())).not.toContain('"total"');
    expect(await player.session.rolls(campaign.id)).toEqual([]);

    gm.session.revealSeals(campaign.id, [rolled.value.id]);
    const revealed = { ...rolled.value, sealed: 'revelada' };
    await eventually(async () => {
      expect(await gm.session.rolls(campaign.id)).toEqual([revealed]);
      expect(await player.session.rolls(campaign.id)).toEqual([revealed]);
      expect(gmSeals().open).toEqual([]);
      expect(playerSeals().mine).toEqual([]);
    });
  });

  it('rolagem pedida e lacrada: a resposta e a disputa do Mestre se revelam juntas', async () => {
    const { campaign, userId } = await liveTable();
    gm.session.requestRoll(campaign.id, {
      label: 'Furtividade',
      fieldId: 'furtividade',
      to: [userId],
      sealed: true,
      dc: 15,
      gm: true,
    });
    await eventually(() =>
      expect(playerSeals().request).toMatchObject({
        request: { label: 'Furtividade', sealed: true },
        answered: false,
      }),
    );
    // A DT e a disputa ficam só com o Mestre: ao jogador chegam só estes campos.
    expect(Object.keys(playerSeals().request?.request ?? {}).sort()).toEqual([
      'at',
      'fieldId',
      'id',
      'label',
      'sealed',
      'to',
    ]);
    const requestId = gmSeals().request?.request.id;

    const answer = await player.session.roll({
      label: 'Furtividade',
      expression: '1d20+3',
      requestId,
    });
    const mine = await gm.session.roll({ label: 'Furtividade', expression: '1d20', requestId });
    if (!answer.ok || !mine.ok) throw new Error('falhou');
    expect(answer.value).toMatchObject({ sealed: 'lacrada', requestId });
    expect(mine.value).toMatchObject({ sealed: 'lacrada', requestId });
    expect(playerSeals().request?.answered).toBe(true);
    await eventually(() => expect(gmSeals().open[0]?.requestId).toBe(requestId));
    expect(gmSeals().request?.gmEntry?.id).toBe(mine.value.id);
    // A jogadora não recebeu a rolagem do Mestre.
    expect(await player.session.rolls(campaign.id)).toEqual([]);

    gm.session.revealSeals(campaign.id, [answer.value.id, mine.value.id]);
    await eventually(async () => {
      expect(
        gmSeals()
          .request?.answers.map((a) => a.id)
          .sort(),
      ).toEqual([answer.value.id, mine.value.id].sort());
      expect((await player.session.rolls(campaign.id)).map((r) => r.id).sort()).toEqual(
        [answer.value.id, mine.value.id].sort(),
      );
    });

    gm.session.endRequest(campaign.id);
    await eventually(() => expect(playerSeals().request).toBeNull());
  });

  it('pedido às claras: a resposta vai à mesa e entra no painel do Mestre', async () => {
    const { campaign, userId } = await liveTable();
    gm.session.requestRoll(campaign.id, {
      label: 'Percepção',
      to: [userId],
      sealed: false,
      gm: false,
    });
    await eventually(() => expect(playerSeals().request?.request.label).toBe('Percepção'));
    const requestId = gmSeals().request?.request.id;
    const answer = await player.session.roll({ label: 'Percepção', expression: '1d20', requestId });
    if (!answer.ok) throw new Error('falhou');
    expect(answer.value.sealed).toBeUndefined();
    await eventually(() =>
      expect(gmSeals().request?.answers.map((a) => a.id)).toEqual([answer.value.id]),
    );
  });

  it('a jogadora fecha o app antes da revelação: o lacre abre quando ela volta', async () => {
    const { campaign } = await liveTable();
    gm.session.setSealMode(campaign.id, true);
    await eventually(() => expect(playerSeals().mode).toBe(true));
    const rolled = await player.session.roll({ label: 'Ataque', expression: '1d20+4' });
    if (!rolled.ok) throw new Error('falhou');
    await eventually(() => expect(gmSeals().open).toHaveLength(1));

    await player.session.stop();
    gm.session.revealSeals(campaign.id, [rolled.value.id]);
    await eventually(() => expect(gmSeals().revealing).toEqual([rolled.value.id]));
    // O Mestre também fecha e reabre: os lacres e o pedido de revelação continuam.
    await gm.session.stop();
    await gm.session.startAsGameMaster(campaign.id);
    expect(gmSeals()).toMatchObject({ mode: true, revealing: [rolled.value.id] });

    await player.session.joinAsPlayer(campaign.id);
    await eventually(async () => {
      expect(await gm.session.rolls(campaign.id)).toEqual([
        { ...rolled.value, sealed: 'revelada' },
      ]);
      expect(gmSeals().open).toEqual([]);
      expect(playerSeals().mine).toEqual([]);
    });
  });

  it('só o Mestre com a sessão aberta mexe nos lacres', async () => {
    const { campaign } = await liveTable();
    expect(player.session.setSealMode(campaign.id, true)).toMatchObject({ ok: false });
    expect(
      gm.session.requestRoll(campaign.id, { label: ' ', to: ['x'], sealed: true, gm: false }),
    ).toMatchObject({ ok: false, error: { code: 'pedido-sem-teste' } });
  });
});
