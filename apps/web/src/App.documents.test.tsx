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
  it('o Mestre escolhe o modelo, escreve e manda só para uma jogadora, que lê e relê', async () => {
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
    await user.click(await screen.findByRole('button', { name: 'Ficha policial' }));
    const title = await screen.findByLabelText('Título');
    await user.clear(title);
    await user.type(title, 'Relatório da Trilha');
    await user.type(screen.getByLabelText('Texto'), 'Pegadas descalças indo para a mata.');
    expect(screen.getByRole('heading', { name: 'Relatório da Trilha' })).toBeInTheDocument();

    // Mandar leva o que acabou de ser escrito, sem botão de guardar.
    await user.click(screen.getByRole('button', { name: 'Mandar' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Ana' }));
    expect(await screen.findByText('Aberto na tela de Ana.')).toBeInTheDocument();
    await until(async () => {
      expect(await ana.documents.list(campaign.id)).toMatchObject([
        { title: 'Relatório da Trilha', body: 'Pegadas descalças indo para a mata.' },
      ]);
    });
    expect(await bruno.documents.list(campaign.id)).toEqual([]);

    // O que o Mestre escreve depois não aparece para ela até ele mandar de novo.
    await user.type(screen.getByLabelText('Texto'), ' Foi o barão.');
    expect(await screen.findByText('Ana · mudou depois de mandar')).toBeInTheDocument();
    await network.settle();
    expect((await ana.documents.list(campaign.id))[0]?.body).not.toContain('barão');

    cleanup();
    const anaUser = renderApp(ana, `#/campanhas/${campaign.id}`);
    const reader = await screen.findByRole('dialog', { name: 'Relatório da Trilha' });
    expect(within(reader).getByText(/Pegadas descalças/)).toBeInTheDocument();
    await anaUser.click(within(reader).getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await anaUser.click(await screen.findByRole('link', { name: 'Documentos' }));
    const received = await screen.findByRole('list', { name: 'Documentos recebidos' });
    await anaUser.click(within(received).getByRole('button', { name: /Relatório da Trilha/ }));
    expect(await screen.findByRole('dialog', { name: 'Relatório da Trilha' })).toBeInTheDocument();
    await anaUser.keyboard('{Escape}');

    // Retirado pelo Mestre, some da lista dela.
    const [doc] = await gm.documents.list(campaign.id);
    await gm.documents.unshare(campaign.id, doc?.id ?? '');
    await until(() => {
      expect(screen.queryByRole('list', { name: 'Documentos recebidos' })).not.toBeInTheDocument();
    });
  });

  it('salva sozinho ao sair, e sem sessão o documento espera a jogadora entrar', async () => {
    const { campaign } = await setUpTable();
    const user = renderApp(gm, `#/campanhas/${campaign.id}/acervo/documentos`);
    await user.click(await screen.findByRole('button', { name: 'Celular' }));

    const first = await screen.findByLabelText('Mensagem 1, do contato');
    await user.type(first, 'Você ouviu o rádio?{Enter}Não volte lá.');
    await user.click(screen.getByRole('button', { name: 'Mensagem' }));
    await user.type(
      await screen.findByLabelText('Mensagem 3, de quem tem o celular'),
      'Quem é você?',
    );
    // Sem título não fica: volta o anterior.
    await user.clear(screen.getByLabelText('Contato'));
    await user.click(screen.getByRole('link', { name: 'Voltar aos documentos' }));

    const saved = await screen.findByRole('list', { name: 'Documentos guardados' });
    expect(within(saved).getByText('Rascunho')).toBeInTheDocument();
    const [doc] = await gm.documents.list(campaign.id);
    expect(doc).toMatchObject({
      title: 'Número desconhecido',
      body: 'Você ouviu o rádio?\nNão volte lá.\n> Quem é você?',
    });

    await user.click(within(saved).getByRole('link'));
    await user.click(await screen.findByRole('button', { name: 'Mandar' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Todos' }));
    expect(
      await screen.findByText('Os jogadores recebem quando entrarem na sessão.'),
    ).toBeInTheDocument();

    await gm.session.startAsGameMaster(campaign.id);
    await ana.session.joinAsPlayer(campaign.id);
    await until(async () => expect(await ana.documents.list(campaign.id)).toHaveLength(1));
  });
});
