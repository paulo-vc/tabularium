import { err, inviteFor, ok, type DiscordMessage } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';

const WEBHOOK = 'https://discord.com/api/webhooks/123/segredo';

let db: TabulaDatabase;
let gm: Services;
let sent: { url: string; message: DiscordMessage }[];
let online: boolean;
let now: number;

beforeEach(() => {
  window.location.hash = '';
  sent = [];
  online = true;
  now = Date.now();
  const network = new MemoryNetwork();
  db = new TabulaDatabase(`ui-discord-${crypto.randomUUID()}`);
  gm = createServices(db, {
    clock: { now: () => now },
    createTransport: () => network.join(),
    sendWebhook: async (url, message) => {
      if (!online) return err({ code: 'discord', path: [], message: 'O Discord não respondeu.' });
      sent.push({ url, message });
      return ok(undefined);
    },
  });
});

afterEach(async () => {
  cleanup();
  await gm.session.stop();
  db.close();
  await db.delete();
});

const newCampaign = () =>
  gm.campaigns.create({ name: 'O Farol de Brumal', templateId: 'dnd5e-srd', gmName: 'Paulo' });
const titles = () => sent.map(({ message }) => message.embeds[0].title);
const ALL = { scheduled: true, started: true, canceled: true };

function renderApp(hash: string) {
  window.location.hash = hash;
  render(<App services={gm} />);
  return userEvent.setup();
}

describe('avisos no Discord', () => {
  it('liga depois do teste, esconde o endereço, muda as escolhas e desliga', async () => {
    const campaign = await newCampaign();
    const user = renderApp(`#/campanhas/${campaign.id}/ajustes`);
    const field = await screen.findByLabelText('Endereço do webhook');
    expect(screen.getByRole('button', { name: 'Salvar e testar' })).toBeDisabled();
    await user.type(field, 'https://exemplo.com/api/webhooks/1/a');
    await user.click(screen.getByRole('button', { name: 'Salvar e testar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Cole o endereço que começa');
    await user.clear(field);
    await user.type(field, WEBHOOK);

    // Sem chegar ao canal, nada fica guardado.
    online = false;
    await user.click(screen.getByRole('button', { name: 'Salvar e testar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('O Discord não respondeu.');
    expect(await gm.discord.get(campaign.id)).toBeUndefined();

    online = true;
    await user.click(screen.getByRole('checkbox', { name: 'Sessão começou' }));
    await user.click(screen.getByRole('button', { name: 'Salvar e testar' }));
    expect(await screen.findByText('Ligado a um canal.')).toBeInTheDocument();
    expect(titles()).toEqual(['Avisos ligados']);
    expect(document.body.innerHTML).not.toContain('segredo');
    expect(await gm.discord.get(campaign.id)).toMatchObject({ url: WEBHOOK, started: false });

    await user.click(screen.getByRole('checkbox', { name: 'Sessão desmarcada' }));
    await waitFor(async () =>
      expect(await gm.discord.get(campaign.id)).toMatchObject({ canceled: false }),
    );
    await user.click(screen.getByRole('button', { name: 'Desligar' }));
    expect(await screen.findByLabelText('Endereço do webhook')).toHaveValue('');
    expect(await gm.discord.get(campaign.id)).toBeUndefined();
  });

  it('avisa ao marcar, remarcar e desmarcar, e só o que foi escolhido', async () => {
    const campaign = await newCampaign();
    await gm.discord.connect(campaign.id, WEBHOOK, ALL);
    const day = 24 * 60 * 60_000;
    const saved = await gm.schedule.save(campaign.id, { at: now + day });
    if (!saved.ok) throw new Error(saved.error.message);
    const { id } = saved.value;
    await waitFor(() => expect(sent).toHaveLength(2));
    await gm.schedule.save(campaign.id, { id, at: now + day, note: 'Na casa da Bia' });
    await gm.schedule.save(campaign.id, { id, at: now + 2 * day });
    await waitFor(() => expect(sent).toHaveLength(3));
    await gm.schedule.remove(campaign.id, id);
    await waitFor(() => expect(sent).toHaveLength(4));
    expect(titles().slice(1)).toEqual(['Sessão marcada', 'Sessão remarcada', 'Sessão desmarcada']);

    // O convite dá acesso à mesa: nada dele sai daqui.
    const { secret } = inviteFor(campaign);
    expect(JSON.stringify(sent.map(({ message }) => message))).not.toContain(secret);
    expect(JSON.stringify(sent.map(({ message }) => message))).not.toContain(campaign.id);

    await gm.discord.choose(campaign.id, { scheduled: false });
    await gm.schedule.save(campaign.id, { at: now + day });
    await gm.campaigns.delete(campaign.id);
    expect(await db.discord.count()).toBe(0);
    expect(sent).toHaveLength(4);
  });

  it('avisa que começou uma vez por dia de jogo; voltar à mesa não repete', async () => {
    const campaign = await newCampaign();
    await gm.discord.connect(campaign.id, WEBHOOK, ALL);
    const user = renderApp(`#/campanhas/${campaign.id}`);
    await user.click(await screen.findByRole('button', { name: 'Iniciar sessão' }));
    await waitFor(() => expect(titles()).toEqual(['Avisos ligados', 'A sessão começou']));
    await waitFor(async () =>
      expect(await gm.discord.get(campaign.id)).toMatchObject({ startedAt: now }),
    );
    await gm.session.reconnect();
    await gm.discord.started(campaign.id);
    expect(sent).toHaveLength(2);
    now += 24 * 60 * 60_000;
    await gm.discord.started(campaign.id);
    expect(sent).toHaveLength(3);

    // Um aviso que falha não derruba a mesa, e o Mestre fica sabendo.
    now += 24 * 60 * 60_000;
    online = false;
    await gm.discord.started(campaign.id);
    expect(await screen.findByText('O aviso não chegou ao Discord')).toBeInTheDocument();
    expect(gm.session.getSnapshot().kind).toBe('mestre');
  });
});
