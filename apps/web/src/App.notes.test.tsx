import { inviteFor, type SheetNote, type SystemTemplate } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';
import { writeNote } from './testing/note-editor';

let network: MemoryNetwork;
let gmDb: TabulaDatabase;
let playerDb: TabulaDatabase;
let gm: Services;
let player: Services;

beforeEach(() => {
  window.location.hash = '';
  network = new MemoryNetwork();
  gmDb = new TabulaDatabase(`ui-anotacoes-mestre-${crypto.randomUUID()}`);
  playerDb = new TabulaDatabase(`ui-anotacoes-jogador-${crypto.randomUUID()}`);
  const createTransport = () => network.join();
  gm = createServices(gmDb, { createTransport });
  player = createServices(playerDb, { createTransport });
});

afterEach(async () => {
  toast.dismiss();
  cleanup();
  await gm.session.stop();
  await player.session.stop();
  await network.settle();
  for (const db of [gmDb, playerDb]) {
    db.close();
    await db.delete();
  }
});

/** Um sistema com o campo de texto "Anotações", como os de antes. */
const TEMPLATE: SystemTemplate = {
  id: 'mesa-anotada',
  version: '1.0.0',
  name: 'Mesa Anotada',
  source: 'local',
  fields: [
    { id: 'vigor', key: 'vigor', label: 'Vigor', type: 'number', default: 2 },
    { id: 'anotacoes', key: 'anotacoes', label: 'Anotações', type: 'longtext' },
  ],
  layouts: {
    full: [
      {
        kind: 'section',
        title: 'Corpo',
        columns: 1,
        children: [
          { kind: 'field', fieldId: 'vigor' },
          { kind: 'field', fieldId: 'anotacoes' },
        ],
      },
    ],
  },
};

const notesOf = async (id: string): Promise<SheetNote[]> =>
  (await playerDb.sheets.get(id))?.notes ?? [];

function renderApp(services: Services, hash: string) {
  window.location.hash = hash;
  const user = userEvent.setup();
  render(<App services={services} />);
  return user;
}

/** Ficha fora de campanha, aberta nas anotações. */
async function openNotes(text = '') {
  await player.files.installTemplate(TEMPLATE);
  const sheet = await player.sheets.create({ name: 'Lia', templateId: TEMPLATE.id });
  if (text) await player.sheets.setValue(sheet.id, 'anotacoes', text);
  const user = renderApp(player, `#/fichas/${sheet.id}`);
  await user.click(await screen.findByRole('tab', { name: 'Anotações' }));
  return { user, sheet, panel: screen.getByRole('region', { name: 'Anotações' }) };
}

async function liveTable(text = '') {
  for (const services of [gm, player]) await services.files.installTemplate(TEMPLATE);
  const campaign = await gm.campaigns.create({
    name: 'Segredos',
    templateId: TEMPLATE.id,
    gmName: 'Paulo',
  });
  await player.campaigns.join(inviteFor(campaign), 'Ana');
  const created = await player.campaigns.createLinkedSheet(campaign.id, 'Lia');
  if (!created.ok) throw new Error(created.error.message);
  const sheet = created.value;
  if (text) await player.sheets.setValue(sheet.id, 'anotacoes', text);
  await gm.session.startAsGameMaster(campaign.id);
  await player.session.joinAsPlayer(campaign.id);
  await until(() => expect(gmSheet()).toBeTruthy());
  return { campaign, sheet };
}

const gmSheet = () => {
  const snapshot = gm.session.getSnapshot();
  return snapshot.kind === 'mestre' ? snapshot.players[0]?.sheet : undefined;
};

const until = (assertion: () => void | Promise<void>) =>
  waitFor(
    async () => {
      await network.settle();
      await assertion();
    },
    { timeout: 8000 },
  );

describe('anotações da ficha', () => {
  it('cria uma pista, escreve e ela fica guardada; a busca e o tipo filtram', async () => {
    const { user, sheet, panel } = await openNotes();
    expect(within(panel).getByText('Nenhuma anotação ainda.')).toBeInTheDocument();
    // O campo vazio do sistema não se repete na ficha.
    expect(screen.queryByRole('textbox', { name: 'Anotações' })).not.toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Anotação' }));
    let dialog = await screen.findByRole('dialog');
    const title = within(dialog).getByRole('textbox', { name: 'Título' });
    await user.clear(title);
    await user.type(title, 'O anel');
    writeNote(await within(dialog).findByRole('textbox', { name: 'Texto' }), 'Brilha à noite');
    await user.keyboard('{Escape}');
    await waitFor(async () =>
      expect(await notesOf(sheet.id)).toMatchObject([
        { title: 'O anel', body: 'Brilha à noite', shared: false },
      ]),
    );

    await user.click(within(panel).getByRole('button', { name: 'Pessoa' }));
    expect(within(panel).getByText('Nada encontrado.')).toBeInTheDocument();
    await user.click(within(panel).getByRole('button', { name: 'Anotação' }));
    dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('textbox', { name: 'Título' })).toHaveValue('Nova pessoa');
    await user.keyboard('{Escape}');
    expect(await within(panel).findByRole('button', { name: /Nova pessoa/ })).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: /O anel/ })).not.toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Todos' }));
    await user.type(within(panel).getByRole('searchbox'), 'noite');
    expect(within(panel).getByRole('button', { name: /O anel/ })).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: /Nova pessoa/ })).not.toBeInTheDocument();
    // Sem campanha, não há a quem mostrar.
    expect(screen.queryByRole('button', { name: 'Mostrar ao Mestre' })).not.toBeInTheDocument();
  });

  it('o texto antigo vira a primeira anotação', async () => {
    const { sheet, panel } = await openNotes('Confiar em Sildar.\nEvitar a torre.');
    expect(within(panel).getByText(/Confiar em Sildar/)).toBeInTheDocument();
    expect(await notesOf(sheet.id)).toMatchObject([
      { title: 'Anotações', body: 'Confiar em Sildar.\nEvitar a torre.', shared: false },
    ]);
    expect((await playerDb.sheets.get(sheet.id))?.values.anotacoes).toBe('');
  });

  it('abrir duas vezes ao mesmo tempo não duplica o texto antigo', async () => {
    await player.files.installTemplate(TEMPLATE);
    const sheet = await player.sheets.create({ name: 'Lia', templateId: TEMPLATE.id });
    await player.sheets.setValue(sheet.id, 'anotacoes', 'Só uma vez');
    await Promise.all([player.sheets.open(sheet.id), player.sheets.open(sheet.id)]);
    expect(await notesOf(sheet.id)).toHaveLength(1);
  });

  it('trocar o título acompanha as ligações; apagar pede confirmação', async () => {
    const { user, sheet, panel } = await openNotes();
    const ring = await player.sheetNotes.create(sheet.id, { title: 'O anel' });
    const other = await player.sheetNotes.create(sheet.id, { title: 'Sildar' });
    if (!ring.ok || !other.ok) throw new Error('não criou');
    await player.sheetNotes.update(sheet.id, other.value.id, { body: 'Usa [[O anel]].' });
    expect((await player.sheetNotes.rename(sheet.id, ring.value.id, 'Sildar')).ok).toBe(false);
    expect((await player.sheetNotes.rename(sheet.id, ring.value.id, 'O selo')).ok).toBe(true);
    expect((await notesOf(sheet.id)).map((n) => n.body)).toContain('Usa [[O selo]].');

    await user.click(await within(panel).findByRole('button', { name: /^Sem tipo ?O selo/ }));
    await user.click(await screen.findByRole('button', { name: 'Apagar O selo' }));
    await user.click(await screen.findByRole('button', { name: 'Apagar' }));
    await waitFor(async () =>
      expect((await notesOf(sheet.id)).map((n) => n.title)).toEqual(['Sildar']),
    );
  });
});

describe('anotações na campanha', () => {
  it('a privada nunca chega ao Mestre; a mostrada chega e some ao esconder', async () => {
    const { campaign, sheet } = await liveTable();
    await player.sheetNotes.create(sheet.id, { title: 'Desconfio do Mestre' });
    const clue = await player.sheetNotes.create(sheet.id, { title: 'A chave', category: 'Pista' });
    if (!clue.ok) throw new Error('não criou');
    await player.sheetNotes.update(sheet.id, clue.value.id, { body: 'Abre a **cripta**' });

    let user = renderApp(player, `#/fichas/${sheet.id}`);
    await user.click(await screen.findByRole('tab', { name: 'Anotações' }));
    const card = (await screen.findByRole('button', { name: /^(?!Fixar).*A chave/ })).closest('li');
    if (!card) throw new Error('sem cartão');
    expect(within(card).getByText('Só eu')).toBeInTheDocument();
    await user.click(within(card).getByRole('button', { name: 'Mostrar ao Mestre' }));
    expect(await within(card).findByText('Mestre vê')).toBeInTheDocument();

    await until(() => expect(gmSheet()?.notes.map((n) => n.title)).toEqual(['A chave']));
    // Nem no que a sessão guarda no aparelho do Mestre.
    await until(async () => expect(await gmDb.sessionStates.count()).toBeGreaterThan(0));
    const bytes = (await gmDb.sessionStates.toArray())
      .map((record) => new TextDecoder().decode(record.state))
      .join();
    expect(bytes).not.toContain('Desconfio');

    cleanup();
    user = renderApp(gm, `#/campanhas/${campaign.id}/jogadores/${sheet.id}`);
    await user.click(await screen.findByRole('tab', { name: 'Anotações' }));
    await user.click(screen.getByRole('button', { name: /^(?!Fixar).*A chave/ }));
    expect(within(await screen.findByRole('dialog')).getByText('cripta')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Título' })).not.toBeInTheDocument();

    await player.sheetNotes.share(sheet.id, clue.value.id, false);
    await until(() => expect(gmSheet()?.notes).toEqual([]));
    await waitFor(() =>
      expect(screen.queryByRole('tab', { name: 'Anotações' })).not.toBeInTheDocument(),
    );
  });

  it('a ficha que vai para outra campanha não leva o que se mostrou ao outro Mestre', async () => {
    const { campaign, sheet } = await liveTable();
    const clue = await player.sheetNotes.create(sheet.id, { title: 'A chave' });
    if (!clue.ok) throw new Error('não criou');
    await player.sheetNotes.share(sheet.id, clue.value.id, true);
    // Vincular de novo à mesma campanha não muda nada.
    expect((await player.campaigns.linkSheet(campaign.id, sheet.id)).ok).toBe(true);
    expect(await notesOf(sheet.id)).toMatchObject([{ shared: true }]);

    const other = await gm.campaigns.create({
      name: 'Outra mesa',
      templateId: TEMPLATE.id,
      gmName: 'Paulo',
    });
    await player.campaigns.join(inviteFor(other), 'Ana');
    expect((await player.campaigns.linkSheet(other.id, sheet.id)).ok).toBe(true);
    expect(await notesOf(sheet.id)).toMatchObject([{ title: 'A chave', shared: false }]);
  });

  it('o texto antigo, que o Mestre já lia, continua à vista dele', async () => {
    const { sheet } = await liveTable('Devo 10 PO ao Ferreiro');
    await until(() => expect(gmSheet()?.values.anotacoes).toBe('Devo 10 PO ao Ferreiro'));
    await player.sheets.open(sheet.id);
    await until(() => {
      expect(gmSheet()?.notes).toMatchObject([{ body: 'Devo 10 PO ao Ferreiro' }]);
      expect(gmSheet()?.values.anotacoes).toBe('');
    });
  });
});
