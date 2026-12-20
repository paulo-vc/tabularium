import { inviteFor, type SystemTemplate } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';
import { ONE_PIECE_TEMPLATE_ID } from './components/sheet/one-piece/rules';

let network: MemoryNetwork;
let gmDb: TabulaDatabase;
let playerDb: TabulaDatabase;
let gm: Services;
let player: Services;

beforeEach(() => {
  window.location.hash = '';
  network = new MemoryNetwork();
  gmDb = new TabulaDatabase(`ui-folha-mestre-${crypto.randomUUID()}`);
  playerDb = new TabulaDatabase(`ui-folha-jogador-${crypto.randomUUID()}`);
  const createTransport = () => network.join();
  gm = createServices(gmDb, { createTransport });
  player = createServices(playerDb, { createTransport });
});

afterEach(async () => {
  cleanup();
  await gm.session.stop();
  await player.session.stop();
  await network.settle();
  for (const db of [gmDb, playerDb]) {
    db.close();
    await db.delete();
  }
});

const PV = { id: 'pv', key: 'pv', label: 'PV', type: 'resource' as const, default: 12 };

const FISICO = {
  id: 'fisico',
  key: 'fisico',
  label: 'Físico',
  type: 'select' as const,
  display: 'dado' as const,
  options: [4, 6, 8, 10, 12].map((n) => ({ value: `d${n}`, label: `d${n}`, number: n })),
  default: 'd6',
};

const MYSTERIUM: SystemTemplate = {
  id: 'ordem-paranormal-2-mysterium',
  version: '1.0.0',
  name: 'Mysterium',
  source: 'local',
  fields: [PV, FISICO],
  layouts: { full: [{ kind: 'field', fieldId: 'pv' }] },
};

const ONE_PIECE: SystemTemplate = {
  id: ONE_PIECE_TEMPLATE_ID,
  version: '1.0.0',
  name: 'One Piece',
  source: 'local',
  fields: [PV],
  layouts: { full: [{ kind: 'field', fieldId: 'pv' }] },
};

async function openAsGm(template: SystemTemplate) {
  for (const services of [gm, player]) await services.files.installTemplate(template);
  const campaign = await gm.campaigns.create({
    name: 'Mesa',
    templateId: template.id,
    gmName: 'Paulo',
  });
  await player.campaigns.join(inviteFor(campaign), 'Ana');
  const created = await player.campaigns.createLinkedSheet(campaign.id, 'Lia Kujoh');
  if (!created.ok) throw new Error(created.error.message);
  await gm.session.startAsGameMaster(campaign.id);
  await player.session.joinAsPlayer(campaign.id);
  await waitFor(async () => {
    await network.settle();
    const snapshot = gm.session.getSnapshot();
    expect(snapshot.kind === 'mestre' && snapshot.players[0]?.sheet).toBeTruthy();
  });
  window.location.hash = `#/campanhas/${campaign.id}`;
  const user = userEvent.setup();
  render(<App services={gm} />);
  await user.click(await screen.findByRole('link', { name: 'Abrir ficha de Lia Kujoh' }));
  return { user, sheet: created.value };
}

describe('o Mestre vê a ficha própria do sistema', () => {
  it('Ordem Paranormal 2 - Mysterium: a mesma folha do jogador, com nome e retrato só para ver', async () => {
    await openAsGm(MYSTERIUM);

    expect(await screen.findByRole('tab', { name: 'Frente' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Verso' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Lia Kujoh' })).toBeInTheDocument();
    expect(screen.queryByTitle('Editar o nome')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Subir retrato do agente')).not.toBeInTheDocument();
    expect(screen.getByText(/aparecem para o jogador na hora/)).toBeInTheDocument();
  });

  it('One Piece: o cartaz e as abas do jogador, com nome e retrato só para ver', async () => {
    await openAsGm(ONE_PIECE);

    expect(await screen.findByRole('tab', { name: 'Poderes' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Pirata' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Lia Kujoh' })).toBeInTheDocument();
    expect(screen.queryByTitle('Editar o nome')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Escolher retrato')).not.toBeInTheDocument();
    expect(screen.getByText(/aparecem para o jogador na hora/)).toBeInTheDocument();
  });

  it('o que o Mestre muda na folha chega ao jogador', async () => {
    const { user, sheet } = await openAsGm(MYSTERIUM);

    await user.click(await screen.findByRole('button', { name: 'Aumentar Físico' }));
    await waitFor(
      async () => {
        await network.settle();
        expect((await playerDb.sheets.get(sheet.id))?.values.fisico).toBe('d8');
      },
      { timeout: 8000 },
    );
  });
});
