import { hullOf, inviteFor, vaultOf, type SystemTemplate } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';
import { ONE_PIECE_TEMPLATE_ID } from './components/sheet/one-piece/rules';
import { MODELS } from './components/sheet/one-piece/ship-rules';
import { openFromMore } from './testing/campaign-menu';

const TEMPLATE: SystemTemplate = {
  id: ONE_PIECE_TEMPLATE_ID,
  version: '1.0.0',
  name: 'One Piece',
  source: 'local',
  checkDice: '1d20',
  fields: [
    { id: 'pv', key: 'pv', label: 'Pontos de Vida', type: 'resource', default: 40 },
    { id: 'dinheiro', key: 'dinheiro', label: 'Dinheiro', type: 'number', default: 5000 },
  ],
  layouts: {
    full: [
      {
        kind: 'section',
        title: 'Combate',
        columns: 1,
        children: [{ kind: 'field', fieldId: 'pv' }],
      },
    ],
  },
};

let network: MemoryNetwork;
let gmDb: TabulaDatabase;
let anaDb: TabulaDatabase;
let gm: Services;
let ana: Services;

beforeEach(() => {
  window.location.hash = '';
  network = new MemoryNetwork();
  gmDb = new TabulaDatabase(`ui-navio-mestre-${crypto.randomUUID()}`);
  anaDb = new TabulaDatabase(`ui-navio-ana-${crypto.randomUUID()}`);
  const options = { createTransport: () => network.join() };
  gm = createServices(gmDb, options);
  ana = createServices(anaDb, options);
});

afterEach(async () => {
  cleanup();
  await gm.session.stop();
  await ana.session.stop();
  await network.settle();
  for (const db of [gmDb, anaDb]) {
    db.close();
    await db.delete();
  }
});

const until = (assertion: () => void | Promise<void>) =>
  waitFor(
    async () => {
      await network.settle();
      await assertion();
    },
    { timeout: 8000 },
  );

async function setUpTable() {
  for (const services of [gm, ana]) await services.files.installTemplate(TEMPLATE);
  const campaign = await gm.campaigns.create({
    name: 'Mar do Leste',
    templateId: TEMPLATE.id,
    gmName: 'Paulo',
  });
  await ana.campaigns.join(inviteFor(campaign), 'Ana');
  const sheet = await ana.campaigns.createLinkedSheet(campaign.id, 'Tamara Quill');
  if (!sheet.ok) throw new Error(sheet.error.message);
  return { id: campaign.id, sheet: sheet.value };
}

const launch = (id: string) =>
  gm.ship.change(id, (ship, actor) => ({
    ...ship,
    build: { ...MODELS.medio, name: 'Badalo', crew: '', size: 'medio', at: actor.now },
  }));

function renderApp(services: Services, hash: string) {
  window.location.hash = hash;
  const user = userEvent.setup();
  render(<App services={services} />);
  return user;
}

describe('navio do bando', () => {
  it('o Mestre cria o navio, escolhe a capitã e muda os cômodos', async () => {
    const { id } = await setUpTable();
    await gm.ship.change(id, (ship) => ({
      ...ship,
      mates: [{ id: 'ana', at: 1, name: 'Tamara Quill', role: '', spirit: 2, posts: [] }],
    }));
    const user = renderApp(gm, `#/campanhas/${id}`);
    await openFromMore(user, 'Navio');
    await user.click(await screen.findByRole('button', { name: 'Criar navio' }));
    await user.type(await screen.findByLabelText('Nome'), 'Badalo');
    await user.click(screen.getByLabelText('Tamanho'));
    await user.click(await screen.findByRole('option', { name: 'Grande' }));
    await user.click(screen.getByRole('button', { name: /^(Salvar|Adicionar|Criar)$/ }));
    expect(await screen.findByRole('heading', { name: 'Badalo' })).toBeInTheDocument();
    expect((await gm.ship.get(id)).build).toMatchObject({ size: 'grande', ...MODELS.grande });
    expect(screen.queryByRole('button', { name: /^Assumir/ })).not.toBeInTheDocument();

    await user.click(
      within(screen.getByRole('list', { name: 'A bordo' })).getByRole('button', { name: /Tamara/ }),
    );
    await user.click(await screen.findByRole('button', { name: 'Tornar capitão' }));
    await waitFor(async () => expect((await gm.ship.get(id)).captain?.id).toBe('ana'));

    await user.click(screen.getByRole('button', { name: 'Cozinha: nenhum' }));
    await user.click(await screen.findByRole('button', { name: 'Construir' }));
    await waitFor(async () => expect((await gm.ship.get(id)).rooms?.built).toEqual({ cozinha: 1 }));
  });

  it('a jogadora sobe a bordo, e o que muda chega ao Mestre', async () => {
    const { id, sheet } = await setUpTable();
    await launch(id);
    await gm.session.startAsGameMaster(id);
    await ana.session.joinAsPlayer(id);
    const user = renderApp(ana, `#/fichas/${sheet.id}`);
    await user.click(await screen.findByRole('tab', { name: 'Navio' }));
    await until(() => {
      expect(screen.getByRole('heading', { name: 'Badalo' })).toBeInTheDocument();
    });
    await until(async () =>
      expect((await gm.ship.get(id)).mates).toMatchObject([{ name: 'Tamara Quill' }]),
    );

    // Sem ser capitã, ela lê o cômodo e não o muda.
    expect(screen.queryByRole('button', { name: 'Editar navio' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cozinha: nenhum' }));
    expect(await screen.findByRole('dialog', { name: 'Cozinha' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Construir' })).not.toBeInTheDocument();
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: 'Assumir Vigilância' }));
    await user.click(screen.getByRole('button', { name: /^Pontos de vida do navio/ }));
    const damage = await screen.findByLabelText('Quantidade');
    await user.clear(damage);
    await user.type(damage, '38{Enter}');
    await until(async () => {
      const ship = await gm.ship.get(id);
      expect(hullOf(ship)).toBe(262);
      expect(ship.mates[0]?.posts).toEqual(['vigilancia']);
    });
    expect(await screen.findByText('tirou 38 PV do navio')).toBeInTheDocument();
  });

  it('o dinheiro guardado no cofre sai da ficha, e só o que existe', async () => {
    const { id, sheet } = await setUpTable();
    await ana.ship.change(id, (ship, actor) => ({
      ...ship,
      build: { ...MODELS.medio, name: 'Badalo', crew: '', size: 'medio', at: actor.now },
    }));
    const user = renderApp(ana, `#/fichas/${sheet.id}`);
    const money = async () => (await ana.sheetRepository.get(sheet.id))?.values.dinheiro;
    await user.click(await screen.findByRole('tab', { name: 'Navio' }));
    expect(await screen.findByText(/^Sessão fechada/)).toBeInTheDocument();

    await user.click(await screen.findByRole('button', { name: 'Movimentar' }));
    const amount = await screen.findByLabelText('Quantidade');
    await user.clear(amount);
    await user.type(amount, '9000{Enter}');
    await waitFor(async () => expect(await money()).toBe(0));
    expect(vaultOf(await ana.ship.get(id))).toBe(5000);

    await user.click(screen.getByRole('button', { name: 'Movimentar' }));
    const back = await screen.findByLabelText('Quantidade');
    await user.clear(back);
    await user.type(back, '2000');
    await user.click(screen.getByRole('button', { name: 'Retirar' }));
    await waitFor(async () => expect(await money()).toBe(2000));
    expect(vaultOf(await ana.ship.get(id))).toBe(3000);
  });

  it('fora de uma campanha, a ficha não tem navio', async () => {
    await ana.files.installTemplate(TEMPLATE);
    const { id } = await ana.sheets.create({ name: 'Sem Mesa', templateId: TEMPLATE.id });
    renderApp(ana, `#/fichas/${id}`);
    await screen.findByRole('tab', { name: 'Pirata' });
    expect(screen.queryByRole('tab', { name: 'Navio' })).not.toBeInTheDocument();
  });
});
