import { inviteFor } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';
import { fakePng, fakeProcessImage } from './testing/fake-images';
import { openFromMore } from './testing/campaign-menu';

let network: MemoryNetwork;
let gmDb: TabulaDatabase;
let playerDb: TabulaDatabase;
let gm: Services;
let player: Services;

beforeEach(() => {
  window.location.hash = '';
  network = new MemoryNetwork();
  gmDb = new TabulaDatabase(`ui-cutscene-mestre-${crypto.randomUUID()}`);
  playerDb = new TabulaDatabase(`ui-cutscene-jogador-${crypto.randomUUID()}`);
  const createTransport = () => network.join();
  gm = createServices(gmDb, { createTransport, processImage: fakeProcessImage });
  player = createServices(playerDb, { createTransport, processImage: fakeProcessImage });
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

async function setUpTable() {
  const campaign = await gm.campaigns.create({
    name: 'A Mina Perdida',
    templateId: 'dnd5e-srd',
    gmName: 'Paulo',
  });
  await player.campaigns.join(inviteFor(campaign), 'Ana');
  const created = await player.campaigns.createLinkedSheet(campaign.id, 'Lia');
  if (!created.ok) throw new Error(created.error.message);
  return { campaign, sheet: created.value };
}

/** Espera a interface, processando a rede simulada a cada tentativa. */
const until = (assertion: () => void | Promise<void>) =>
  waitFor(
    async () => {
      await network.settle();
      await assertion();
    },
    { timeout: 8000 },
  );

function renderApp(services: Services, hash: string) {
  window.location.hash = hash;
  const user = userEvent.setup();
  render(<App services={services} />);
  return user;
}

describe('cutscene', () => {
  it('o Mestre adiciona uma imagem e a mostra; a jogadora vê em tela cheia e fecha', async () => {
    const { campaign } = await setUpTable();
    await player.session.joinAsPlayer(campaign.id);
    const user = renderApp(gm, `#/campanhas/${campaign.id}`);
    await user.click(await screen.findByRole('button', { name: 'Iniciar sessão' }));
    await until(() => {
      expect(screen.getByRole('article', { name: 'Jogador Ana' })).toBeInTheDocument();
    });

    await openFromMore(user, 'Acervo');
    await user.click(screen.getByRole('tab', { name: /Imagens/ }));
    const file = new File([fakePng(2000)], 'dragao-vermelho.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText('Escolher imagem'), file);
    const dialog = await screen.findByRole('dialog', { name: 'Adicionar imagem' });
    expect(within(dialog).getByLabelText('Nome')).toHaveValue('dragao-vermelho');
    await user.clear(within(dialog).getByLabelText('Nome'));
    await user.type(within(dialog).getByLabelText('Nome'), 'O dragão');
    await user.type(within(dialog).getByLabelText('Legenda (opcional)'), 'Ele acorda.');
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar' }));

    await user.click(await screen.findByRole('button', { name: 'Mostrar O dragão à mesa' }));
    expect(await screen.findByText('O dragão', { selector: 'strong' })).toBeInTheDocument();

    // A jogadora (outro aparelho) recebe a imagem e a vê em tela cheia.
    cleanup();
    const playerUser = renderApp(player, `#/fichas`);
    await until(() => {
      const overlay = screen.getByRole('dialog', { name: 'O dragão' });
      expect(within(overlay).getByRole('img')).toBeInTheDocument();
    });
    const overlay = screen.getByRole('dialog', { name: 'O dragão' });
    expect(within(overlay).getByText('Ele acorda.')).toBeInTheDocument();

    await playerUser.click(within(overlay).getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog', { name: 'O dragão' })).not.toBeInTheDocument();
  });

  it('sem sessão, o Mestre guarda imagens mas não consegue mostrar', async () => {
    const { campaign } = await setUpTable();
    await gm.gallery.add(campaign.id, new Blob([fakePng(1000)]), { title: 'Mapa', caption: '' });
    const user = renderApp(gm, `#/campanhas/${campaign.id}`);
    await openFromMore(user, 'Acervo');
    await user.click(screen.getByRole('tab', { name: /Imagens/ }));
    expect(await screen.findByRole('button', { name: 'Mostrar Mapa à mesa' })).toBeDisabled();
  });

  it('a jogadora revê depois as imagens que o Mestre mostrou, por tipo e com a legenda', async () => {
    const { campaign } = await setUpTable();
    await gm.session.startAsGameMaster(campaign.id);
    await player.session.joinAsPlayer(campaign.id);
    const add = async (title: string, seed: number, group?: 'npc' | 'mapa') => {
      const added = await gm.gallery.add(campaign.id, new Blob([fakePng(1000, seed)]), {
        title,
        caption: `Sobre ${title}`,
        group,
      });
      if (!added.ok) throw new Error(added.error.message);
      return added.value.id;
    };
    const seen = async (count: number) =>
      until(async () => {
        expect(await player.gallery.received(campaign.id)).toHaveLength(count);
      });
    const marta = await add('Marta', 1, 'npc');
    await add('Cofre secreto', 3);
    await until(() =>
      expect(gm.session.getSnapshot()).toMatchObject({ players: [{ online: true }] }),
    );
    await gm.session.showCutscene(campaign.id, marta);
    await seen(1);
    await gm.session.showCutscene(campaign.id, await add('A mina', 2, 'mapa'));
    await seen(2);
    // Mostrada de novo com outro nome, a dela acompanha, sem repetir.
    await gm.gallery.edit(campaign.id, marta, { title: 'Dona Marta', caption: '', group: 'npc' });
    await gm.session.showCutscene(campaign.id, marta);
    await until(async () => {
      const titles = (await player.gallery.received(campaign.id)).map((image) => image.title);
      expect(titles.sort()).toEqual(['A mina', 'Dona Marta']);
    });
    await gm.session.stop();
    await player.session.stop();

    const user = renderApp(player, `#/campanhas/${campaign.id}/imagens`);
    expect(await screen.findByRole('button', { name: 'Ver Dona Marta' })).toBeInTheDocument();
    expect(screen.queryByText('Cofre secreto')).not.toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Mapas' }));
    expect(screen.queryByRole('button', { name: 'Ver Dona Marta' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ver A mina' }));
    expect(
      within(await screen.findByRole('dialog', { name: 'A mina' })).getByText('Sobre A mina'),
    ).toBeInTheDocument();
  });

  it('a imagem vai para o mural com o nome e a legenda, uma vez só para a mesa toda', async () => {
    const { campaign } = await setUpTable();
    const added = await gm.gallery.add(campaign.id, new Blob([fakePng(1000)]), {
      title: 'A mina',
      caption: 'Fechada há anos.',
    });
    if (!added.ok) throw new Error(added.error.message);
    await gm.session.startAsGameMaster(campaign.id);
    await player.session.joinAsPlayer(campaign.id);
    await until(() =>
      expect(gm.session.getSnapshot()).toMatchObject({ players: [{ online: true }] }),
    );
    await gm.session.showCutscene(campaign.id, added.value.id);
    await until(async () => {
      expect(await player.gallery.received(campaign.id)).toHaveLength(1);
    });

    const user = renderApp(player, `#/campanhas/${campaign.id}/imagens`);
    const shown = await screen.findByRole('dialog', { name: 'A mina' });
    await user.click(within(shown).getByRole('button', { name: 'Fechar' }));
    await user.click(await screen.findByRole('button', { name: 'Ver A mina' }));
    await user.click(await screen.findByRole('button', { name: 'Fixar no mural' }));
    const list = await screen.findByRole('list', { name: 'Cartões do mural' });
    const card = await within(list).findByRole('button', { name: 'A mina' });
    expect(card).toHaveTextContent('Fechada há anos.');
    expect(card.closest('li')).toHaveClass('canvas-cartao-achado');
    await waitFor(() => expect(window.location.hash).toBe(`#/campanhas/${campaign.id}/mural`));

    // Para o Mestre, a mesma imagem já está lá: não vira outro cartão.
    await until(async () => {
      expect((await gm.mural.get(campaign.id)).cards).toHaveLength(1);
    });
    const again = await gm.mural.pinImage(campaign.id, added.value.id);
    expect(again).toMatchObject({ ok: true, value: { fresh: false, card: { title: 'A mina' } } });
    expect((await gm.mural.get(campaign.id)).cards).toHaveLength(1);
  });

  it('o Mestre muda o nome e o tipo de uma imagem da galeria', async () => {
    const { campaign } = await setUpTable();
    await gm.gallery.add(campaign.id, new Blob([fakePng(1000)]), { title: 'Mapa', caption: '' });
    const user = renderApp(gm, `#/campanhas/${campaign.id}/acervo/imagens`);
    await user.click(await screen.findByRole('button', { name: 'Editar Mapa' }));
    const dialog = await screen.findByRole('dialog', { name: 'Editar imagem' });
    await user.type(within(dialog).getByLabelText('Nome'), ' da mina');
    await user.click(within(dialog).getByRole('radio', { name: 'Mapa' }));
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByRole('button', { name: 'Ver Mapa da mina' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Mapas' })).toBeInTheDocument();
  });
});
