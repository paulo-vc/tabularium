import { publicView } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';

let db: TabulaDatabase;
let gm: Services;

beforeEach(() => {
  window.location.hash = '';
  const network = new MemoryNetwork();
  db = new TabulaDatabase(`ui-npcs-${crypto.randomUUID()}`);
  gm = createServices(db, { createTransport: () => network.join() });
});

afterEach(async () => {
  cleanup();
  await gm.session.stop();
  db.close();
  await db.delete();
});

const newCampaign = () =>
  gm.campaigns.create({ name: 'A Mina Perdida', templateId: 'dnd5e-srd', gmName: 'Paulo' });

function renderApp(hash: string) {
  window.location.hash = hash;
  const user = userEvent.setup();
  render(<App services={gm} />);
  return user;
}

describe('NPCs da campanha', () => {
  it('o Mestre cria um NPC, abre a ficha dele e volta aos NPCs', async () => {
    const campaign = await newCampaign();
    const user = renderApp(`#/campanhas/${campaign.id}/consulta/npcs`);
    await user.click(await screen.findByRole('button', { name: 'Novo NPC' }));
    await user.type(await screen.findByLabelText('Nome'), 'Dona Marta');
    await user.click(screen.getByRole('button', { name: 'Criar' }));
    await user.click(await screen.findByRole('link', { name: 'Voltar à campanha' }));
    expect(await screen.findByRole('link', { name: 'Dona Marta' })).toBeInTheDocument();
  });

  it('traz uma ficha que já existe e a tira sem apagar', async () => {
    const campaign = await newCampaign();
    const sheet = await gm.sheets.create({ name: 'Barão', templateId: 'dnd5e-srd' });
    const user = renderApp(`#/campanhas/${campaign.id}/consulta/npcs`);
    await user.click(await screen.findByRole('button', { name: 'Novo NPC' }));
    await user.click(await screen.findByRole('button', { name: 'Trazer Barão' }));
    expect(await screen.findByRole('link', { name: 'Barão' })).toHaveAttribute(
      'href',
      expect.stringContaining(`/fichas/${sheet.id}`),
    );
    await user.click(screen.getByRole('button', { name: 'Tirar Barão dos NPCs' }));
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Barão' })).toBeNull());
    expect(await gm.sheetRepository.get(sheet.id)).toBeDefined();
  });

  it('o NPC entra no combate com o PV da ficha, e os jogadores não recebem a ligação', async () => {
    const campaign = await newCampaign();
    const created = await gm.campaigns.createNpc(campaign.id, 'Barão');
    if (!created.ok) throw new Error(created.error.message);
    await gm.sheets.setValue(created.value.id, 'hp', { current: 7, max: 20 });
    await gm.session.startAsGameMaster(campaign.id);
    const user = renderApp(`#/campanhas/${campaign.id}/combate`);
    await user.click(await screen.findByRole('button', { name: 'Iniciar combate' }));
    await user.click(await screen.findByRole('combobox', { name: 'Do bestiário ou dos NPCs' }));
    await user.click(await screen.findByRole('option', { name: 'Barão' }));
    const start = screen.getByLabelText('Iniciativa');
    expect(start).not.toHaveValue('');
    await user.click(screen.getByRole('button', { name: 'Adicionar' }));
    const order = await screen.findByRole('list', { name: 'Ordem de turno' });
    expect(await within(order).findByRole('link', { name: 'Ficha de Barão' })).toHaveAttribute(
      'href',
      expect.stringContaining(created.value.id),
    );
    const live = gm.session.getSnapshot();
    const tracker = live.kind === 'mestre' ? live.initiative : null;
    expect(tracker?.combatants).toMatchObject([
      { name: 'Barão', npcSheetId: created.value.id, hp: { value: 7 } },
    ]);
    expect(JSON.stringify(tracker && publicView(tracker))).not.toContain(created.value.id);
  });

  it('o cartão de Personagens abre a ficha', async () => {
    const campaign = await newCampaign();
    const sheet = await gm.sheets.create({ name: 'Higana', templateId: 'dnd5e-srd' });
    await gm.campaigns.offerSheet(campaign.id, sheet.id);
    const user = renderApp(`#/campanhas/${campaign.id}`);
    await user.click(await screen.findByRole('link', { name: 'Higana' }));
    await user.click(await screen.findByRole('link', { name: 'Voltar à campanha' }));
    expect(await screen.findByRole('heading', { name: 'Personagens' })).toBeInTheDocument();
  });
});
