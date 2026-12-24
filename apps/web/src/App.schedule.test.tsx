import { inviteFor, type Campaign } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';
import * as external from './lib/open-external';

let databases: TabulaDatabase[];

beforeEach(() => {
  window.location.hash = '';
  databases = [];
});

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  for (const db of databases) {
    db.close();
    await db.delete();
  }
});

function device(): Services {
  const network = new MemoryNetwork();
  const db = new TabulaDatabase(`ui-agenda-${crypto.randomUUID()}`);
  databases.push(db);
  return createServices(db, { createTransport: () => network.join() });
}

const newCampaign = (app: Services, name = 'A Mina Perdida') =>
  app.campaigns.create({ name, templateId: 'dnd5e-srd', gmName: 'Paulo' });

function renderApp(app: Services, hash: string) {
  window.location.hash = hash;
  render(<App services={app} />);
  return userEvent.setup();
}

const inDays = (days: number, hour = 20) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.setHours(hour, 0, 0, 0);
};

/** Um jogador com a campanha e uma sessão já recebida do Mestre. */
async function playerWithSession(at = inDays(1)): Promise<[Services, Campaign]> {
  const player = device();
  const campaign = await newCampaign(device());
  await player.campaigns.join(inviteFor(campaign), 'Bia');
  await (databases[0] as TabulaDatabase).schedules.put({
    campaignId: campaign.id,
    updatedAt: 1,
    sessions: [{ id: 's1', at }],
    replies: [],
  });
  return [player, campaign];
}

describe('calendário de sessões', () => {
  it('o Mestre marca, muda e desmarca na Mesa', async () => {
    const gm = device();
    const campaign = await newCampaign(gm);
    const user = renderApp(gm, `#/campanhas/${campaign.id}`);
    expect(await screen.findByText('Sem sessão marcada')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Marcar sessão' }));
    const field = await screen.findByLabelText('Dia e hora');
    expect(field).not.toHaveValue('');

    fireEvent.change(field, { target: { value: '2020-01-01T20:00' } });
    await user.click(screen.getByRole('button', { name: 'Marcar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Este dia já passou.');

    const next = new Date(inDays(1));
    const two = (value: number) => String(value).padStart(2, '0');
    const day = `${next.getFullYear()}-${two(next.getMonth() + 1)}-${two(next.getDate())}`;
    fireEvent.change(field, { target: { value: `${day}T19:30` } });
    await user.type(screen.getByLabelText('Recado (opcional)'), 'Na casa da Bia');
    await user.click(screen.getByRole('button', { name: 'Marcar' }));
    const row = await screen.findByRole('listitem', { name: 'Amanhã às 19h30' });
    expect(row).toHaveTextContent('Na casa da Bia');
    expect(row).toHaveTextContent('Ninguém respondeu ainda');

    await user.click(within(row).getByRole('button', { name: 'Mudar a sessão' }));
    await user.click(await screen.findByRole('button', { name: 'Desmarcar' }));
    expect(await screen.findByText('Sem sessão marcada')).toBeInTheDocument();
  });

  it('o jogador diz se vai e muda de ideia', async () => {
    const [player, campaign] = await playerWithSession();
    const user = renderApp(player, `#/campanhas/${campaign.id}`);
    const going = await screen.findByRole('button', { name: 'Vou' });
    await user.click(going);
    await waitFor(() => expect(going).toHaveAttribute('aria-pressed', 'true'));
    await user.click(screen.getByRole('button', { name: 'Não vou' }));
    await waitFor(() => expect(going).toHaveAttribute('aria-pressed', 'false'));
    expect((await player.schedule.get(campaign.id))?.replies).toMatchObject([
      { attendance: 'nao', name: 'Bia' },
    ]);
    expect(screen.queryByRole('button', { name: 'Marcar sessão' })).toBeNull();
  });

  it('sem data marcada, o jogador não vê o quadro', async () => {
    const player = device();
    const campaign = await newCampaign(device());
    await player.campaigns.join(inviteFor(campaign), 'Bia');
    renderApp(player, `#/campanhas/${campaign.id}`);
    expect(await screen.findByRole('heading', { name: 'Seu personagem' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Próximas sessões' })).toBeNull();
  });

  it('o Início mostra a próxima, e a agenda junta as campanhas', async () => {
    const [player, campaign] = await playerWithSession(inDays(2));
    const mine = await newCampaign(player, 'Mar Alto');
    await player.schedule.save(mine.id, { at: inDays(1) });
    const user = renderApp(player, '#/');
    const link = await screen.findByRole('link', { name: /A Mina Perdida.*Você vai\?/ });
    expect(link).toHaveAttribute('href', expect.stringContaining(campaign.id));
    await user.click(screen.getByRole('link', { name: 'Ver a agenda' }));
    const list = await screen.findByRole('list', { name: 'Sessões marcadas' });
    expect(
      within(list)
        .getAllByRole('link')
        .map((item) => item.textContent),
    ).toEqual(['Mar Alto', 'A Mina Perdida']);
  });

  it('salva na agenda pelo Google ou por um arquivo', async () => {
    const [player, campaign] = await playerWithSession();
    const openExternal = vi.spyOn(external, 'openExternal').mockResolvedValue();
    const user = renderApp(player, `#/campanhas/${campaign.id}`);
    await user.click(await screen.findByRole('button', { name: 'Salvar na agenda' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Google Agenda' }));
    expect(openExternal).toHaveBeenCalledWith(
      expect.stringMatching(/^https:\/\/calendar\.google\.com\/calendar\/render\?.*Mina/),
    );

    const files: Blob[] = [];
    URL.createObjectURL = (blob) => {
      files.push(blob as Blob);
      return 'blob:agenda';
    };
    URL.revokeObjectURL = () => {};
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await user.click(screen.getByRole('button', { name: 'Salvar na agenda' }));
    await user.click(await screen.findByRole('menuitem', { name: /\.ics/ }));
    expect(files[0]?.type).toBe('text/calendar');
    expect(await files[0]?.text()).toContain('SUMMARY:A Mina Perdida');
  });
});
