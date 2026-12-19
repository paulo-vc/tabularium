import { inviteFor } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';
import { openFromMore } from './testing/campaign-menu';
import { fakeProcessImage } from './testing/fake-images';

let network: MemoryNetwork;
let gmDb: TabulaDatabase;
let anaDb: TabulaDatabase;
let gm: Services;
let ana: Services;

beforeEach(() => {
  window.location.hash = '';
  network = new MemoryNetwork();
  gmDb = new TabulaDatabase(`ui-mural-mestre-${crypto.randomUUID()}`);
  anaDb = new TabulaDatabase(`ui-mural-ana-${crypto.randomUUID()}`);
  const options = { createTransport: () => network.join(), processImage: fakeProcessImage };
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
  const campaign = await gm.campaigns.create({
    name: 'O Segredo na Mata',
    templateId: 'dnd5e-srd',
    gmName: 'Paulo',
  });
  await ana.campaigns.join(inviteFor(campaign), 'Ana');
  const sheet = await ana.campaigns.createLinkedSheet(campaign.id, 'Rita');
  if (!sheet.ok) throw new Error(sheet.error.message);
  return { campaign, sheet: sheet.value };
}

function renderApp(services: Services, hash: string) {
  window.location.hash = hash;
  const user = userEvent.setup();
  render(<App services={services} />);
  return user;
}

const titles = async (services: Services, campaignId: string) =>
  (await services.mural.get(campaignId)).cards.map((card) => card.title).sort();
const add = async (services: Services, campaignId: string, title: string) => {
  const added = await services.mural.add(campaignId, { kind: 'pista', title });
  if (!added.ok) throw new Error(added.error.message);
  return added.value;
};
const jpeg = () => {
  const data = new Uint8Array(64);
  data.set([0xff, 0xd8, 0xff]);
  return new File([data], 'porteira velha.jpg', { type: 'image/jpeg' });
};

describe('mural da campanha', () => {
  it('a jogadora prende uma pista fora da sessão e ela chega ao Mestre na próxima', async () => {
    const { campaign } = await setUpTable();
    await add(gm, campaign.id, 'O barão mentiu');

    const user = renderApp(ana, `#/campanhas/${campaign.id}`);
    await user.click(await screen.findByRole('link', { name: 'Mural' }));
    expect(await screen.findByText('Mural vazio')).toBeInTheDocument();
    expect(screen.getByText(/^Sessão fechada/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cartão' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Pista' }));
    const dialog = await screen.findByRole('dialog');
    await user.clear(within(dialog).getByLabelText('Título'));
    await user.type(within(dialog).getByLabelText('Título'), 'Pegadas na trilha');
    await user.type(within(dialog).getByLabelText('Texto'), 'Vão para a mata.');
    await user.keyboard('{Escape}');
    const list = screen.getByRole('list', { name: 'Cartões do mural' });
    const card = await within(list).findByRole('button', { name: 'Pegadas na trilha' });
    await waitFor(() => expect(card).toHaveTextContent('Vão para a mata.'));
    expect(card).toHaveTextContent('Ana');

    await gm.session.startAsGameMaster(campaign.id);
    await ana.session.joinAsPlayer(campaign.id);
    await until(async () => {
      const gmCards = (await gm.mural.get(campaign.id)).cards;
      const anaCards = (await ana.mural.get(campaign.id)).cards;
      expect(gmCards.map((c) => c.title).sort()).toEqual(['O barão mentiu', 'Pegadas na trilha']);
      expect(anaCards.map((c) => c.title).sort()).toEqual(['O barão mentiu', 'Pegadas na trilha']);
      // Cartões criados fora da sessão não ficam um por cima do outro ao juntar.
      expect(gmCards[0]?.spot).not.toEqual(gmCards[1]?.spot);
      expect(anaCards[0]?.spot).not.toEqual(anaCards[1]?.spot);
    });
    expect(
      await screen.findByText('Ao vivo: a sessão do Mestre está aberta. 2 pessoas na mesa.'),
    ).toBeInTheDocument();

    // O cartão do Mestre ela lê, arrasta e liga, mas não muda nem tira.
    await user.click(within(list).getByRole('button', { name: 'O barão mentiu' }));
    const reading = await screen.findByRole('dialog', { name: 'O barão mentiu' });
    expect(within(reading).getByText('Colocado por Paulo')).toBeInTheDocument();
    expect(within(reading).queryByRole('textbox')).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Opções de O barão mentiu' }));
    expect(screen.queryByRole('menuitem', { name: 'Tirar do mural' })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('menuitem', { name: 'Ligar com fio' }));
    await user.click(within(list).getByRole('button', { name: 'Pegadas na trilha' }));
    await user.type(await screen.findByLabelText('O que liga os dois'), 'de quem são?{Enter}');
    await until(async () => {
      expect((await gm.mural.get(campaign.id)).threads).toMatchObject([{ label: 'de quem são?' }]);
    });
  });

  it('o Mestre tira o cartão de qualquer um, e ele sai do mural de todos', async () => {
    const { campaign } = await setUpTable();
    await add(ana, campaign.id, 'Teoria da Ana');
    await ana.session.joinAsPlayer(campaign.id);
    await gm.session.startAsGameMaster(campaign.id);
    const user = renderApp(gm, `#/campanhas/${campaign.id}`);
    await openFromMore(user, 'Mural');
    await until(() => {
      expect(screen.getByRole('button', { name: 'Teoria da Ana' })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: 'Opções de Teoria da Ana' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Tirar do mural' }));
    await user.click(await screen.findByRole('button', { name: 'Tirar' }));
    await until(async () => {
      expect(await titles(ana, campaign.id)).toEqual([]);
    });
    expect(await screen.findByText('Mural vazio')).toBeInTheDocument();
  });

  it('a imagem da jogadora chega ao Mestre e sai dos aparelhos com o cartão', async () => {
    const { campaign } = await setUpTable();
    await gm.session.startAsGameMaster(campaign.id);
    await ana.session.joinAsPlayer(campaign.id);
    const user = renderApp(ana, `#/campanhas/${campaign.id}/mural`);
    await user.upload(await screen.findByLabelText('Escolher imagem para o mural'), jpeg());
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText('Título')).toHaveValue('porteira velha');

    let hash = '';
    await until(async () => {
      hash = (await gm.mural.get(campaign.id)).cards[0]?.image?.hash ?? '';
      expect(hash).not.toBe('');
      expect(await gm.mural.image(campaign.id, hash)).toBeDefined();
    });
    // Não se mistura com a galeria do Mestre.
    expect(await gm.gallery.list(campaign.id)).toEqual([]);

    await user.click(within(dialog).getByRole('button', { name: 'Tirar do mural' }));
    await user.click(await screen.findByRole('button', { name: 'Tirar' }));
    await until(async () => {
      expect(await gm.mural.image(campaign.id, hash)).toBeUndefined();
      expect(await ana.mural.image(campaign.id, hash)).toBeUndefined();
    });
  });

  it('fixa uma anotação da ficha, e fixar de novo atualiza o mesmo cartão', async () => {
    const { campaign, sheet } = await setUpTable();
    const note = await ana.sheetNotes.create(sheet.id, { title: 'Marta', category: 'Pessoa' });
    if (!note.ok) throw new Error(note.error.message);
    await ana.sheetNotes.update(sheet.id, note.value.id, { body: 'Sabe do [[Barão]].' });

    const user = renderApp(ana, `#/fichas/${sheet.id}`);
    await user.click(await screen.findByRole('tab', { name: 'Anotações' }));
    const pin = await screen.findByRole('button', { name: 'Fixar Marta no mural' });
    await user.click(pin);
    expect(
      await screen.findByText('Fixado no mural. Os outros veem quando a sessão estiver aberta.'),
    ).toBeInTheDocument();
    expect((await ana.mural.get(campaign.id)).cards).toMatchObject([
      { kind: 'pessoa', title: 'Marta', text: 'Sabe do Barão.', author: { name: 'Ana' } },
    ]);

    await ana.sheetNotes.update(sheet.id, note.value.id, { body: 'Mentiu.' });
    await waitFor(() => expect(screen.getByText('Mentiu.')).toBeInTheDocument());
    await user.click(pin);
    await waitFor(async () => {
      expect((await ana.mural.get(campaign.id)).cards.map((card) => card.text)).toEqual([
        'Mentiu.',
      ]);
    });
  });

  it('o Mestre fixa um documento, que abre para ler no mural', async () => {
    const { campaign } = await setUpTable();
    const doc = await gm.documents.create(campaign.id, {
      template: 'carta',
      title: 'A carta',
      body: 'Fujam.',
    });
    const user = renderApp(gm, `#/campanhas/${campaign.id}/acervo/documentos/${doc.id}`);
    await user.click(await screen.findByRole('button', { name: 'Mandar' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Fixar no mural' }));
    expect(await screen.findByText(/^Fixado no mural/)).toBeInTheDocument();

    await openFromMore(user, 'Mural');
    await user.click(await screen.findByRole('button', { name: 'A carta' }));
    const reader = await screen.findByRole('dialog', { name: 'A carta' });
    expect(within(reader).getByText('Fujam.')).toBeInTheDocument();
  });
});
