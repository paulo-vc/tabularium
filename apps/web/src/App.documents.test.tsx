import { inviteFor } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';
import { openFromMore } from './testing/campaign-menu';

let network: MemoryNetwork;
let gmDb: TabulaDatabase;
let anaDb: TabulaDatabase;
let brunoDb: TabulaDatabase;
let gm: Services;
let ana: Services;
let bruno: Services;

beforeEach(() => {
  window.location.hash = '';
  network = new MemoryNetwork();
  gmDb = new TabulaDatabase(`ui-docs-mestre-${crypto.randomUUID()}`);
  anaDb = new TabulaDatabase(`ui-docs-ana-${crypto.randomUUID()}`);
  brunoDb = new TabulaDatabase(`ui-docs-bruno-${crypto.randomUUID()}`);
  const createTransport = () => network.join();
  gm = createServices(gmDb, { createTransport });
  ana = createServices(anaDb, { createTransport });
  bruno = createServices(brunoDb, { createTransport });
});

afterEach(async () => {
  cleanup();
  await gm.session.stop();
  await ana.session.stop();
  await bruno.session.stop();
  await network.settle();
  for (const db of [gmDb, anaDb, brunoDb]) {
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
  const s1 = await ana.campaigns.createLinkedSheet(campaign.id, 'Rita');
  if (!s1.ok) throw new Error(s1.error.message);
  await bruno.campaigns.join(inviteFor(campaign), 'Bruno');
  const s2 = await bruno.campaigns.createLinkedSheet(campaign.id, 'Caio');
  if (!s2.ok) throw new Error(s2.error.message);
  return { campaign };
}

function renderApp(services: Services, hash: string) {
  window.location.hash = hash;
  const user = userEvent.setup();
  render(<App services={services} />);
  return user;
}

describe('documentos da campanha', () => {
  it('o Mestre cria um documento com prévia ao vivo e manda só para uma jogadora; ela vê em tela cheia e relê na campanha', async () => {
    const { campaign } = await setUpTable();
    await ana.session.joinAsPlayer(campaign.id);
    await bruno.session.joinAsPlayer(campaign.id);

    const user = renderApp(gm, `#/campanhas/${campaign.id}`);
    await user.click(await screen.findByRole('button', { name: 'Iniciar sessão' }));
    await until(() => {
      expect(screen.getByRole('article', { name: 'Jogador Ana' })).toBeInTheDocument();
      expect(screen.getByRole('article', { name: 'Jogador Bruno' })).toBeInTheDocument();
    });

    await openFromMore(user, 'Acervo');
    // Documentos é a primeira parte do Acervo.
    await user.click(screen.getByRole('button', { name: 'Ficha policial' }));
    await user.type(screen.getByLabelText('Título da ficha'), 'Relatório da Trilha');
    await user.type(screen.getByLabelText('Texto'), 'Pegadas descalças indo para a mata.');

    // Prévia ao vivo reflete o texto digitado e o modelo escolhido.
    expect(screen.getByText('Relatório da Trilha')).toBeInTheDocument();

    const anaId = await ana.device.getDeviceId();
    await user.selectOptions(screen.getByLabelText('Mandar para'), anaId);
    await user.click(screen.getByRole('button', { name: /Mandar agora/ }));

    await until(async () => {
      expect((await ana.documents.list(campaign.id)).length).toBe(1);
      expect((await bruno.documents.list(campaign.id)).length).toBe(0);
    });

    // Na tela da Ana, o documento abre em tela cheia (como a cutscene) e fica na campanha.
    cleanup();
    const anaUser = renderApp(ana, `#/campanhas/${campaign.id}`);
    const dialog = await screen.findByRole('dialog', { name: 'Relatório da Trilha' });
    expect(within(dialog).getByText(/Pegadas descalças/)).toBeInTheDocument();

    await anaUser.click(within(dialog).getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog', { name: 'Relatório da Trilha' })).not.toBeInTheDocument();

    // Mesmo depois de fechar o overlay, o documento continua na seção Documentos da campanha.
    const receivedList = screen.getByRole('list', { name: 'Documentos recebidos' });
    expect(within(receivedList).getByText('Relatório da Trilha')).toBeInTheDocument();
  });
});
