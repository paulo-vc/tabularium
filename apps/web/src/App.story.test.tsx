import { TabulaDatabase } from '@tabula/storage';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';

let db: TabulaDatabase;
let services: Services;
let campaignId: string;

beforeEach(async () => {
  db = new TabulaDatabase(`ui-historia-${crypto.randomUUID()}`);
  services = createServices(db);
  const campaign = await services.campaigns.create({
    name: 'A Mina Perdida',
    templateId: 'dnd5e-srd',
    gmName: 'Paulo',
  });
  campaignId = campaign.id;
});

afterEach(async () => {
  cleanup();
  db.close();
  await db.delete();
});

async function openStory(part?: 'Notas') {
  window.location.hash = `#/campanhas/${campaignId}`;
  const user = userEvent.setup();
  render(<App services={services} />);
  await user.click(await screen.findByRole('tab', { name: 'História' }));
  if (part) await user.click(await screen.findByRole('tab', { name: part }));
  return user;
}

async function createNote(title: string, body = '') {
  const created = await services.story.create(campaignId, { title });
  if (!created.ok) throw new Error(created.error.message);
  if (body) await services.story.update(campaignId, created.value.id, { body });
  return created.value.id;
}

const cards = (column: string) =>
  within(screen.getByRole('list', { name: `Cartões de ${column}` }))
    .queryAllByRole('listitem')
    .map((item) => item.textContent);

describe('quadro da história', () => {
  it('cria cartões em sequência, move pelo menu e tira do quadro sem apagar a nota', async () => {
    const user = await openStory();
    await user.click(await screen.findByRole('button', { name: 'Novo cartão em Ideias' }));
    await user.keyboard('A capela{Enter}');
    await waitFor(() => expect(cards('Ideias')).toEqual(['A capela']));
    await user.keyboard('O rádio{Enter}{Escape}');
    await waitFor(() => expect(cards('Ideias')).toEqual(['A capela', 'O rádio']));

    await user.click(screen.getByRole('button', { name: 'Mover O rádio' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Subir' }));
    await waitFor(() => expect(cards('Ideias')).toEqual(['O rádio', 'A capela']));

    await user.click(screen.getByRole('button', { name: 'Mover O rádio' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Para Em jogo' }));
    await waitFor(() => expect(cards('Em jogo')).toEqual(['O rádio']));

    await user.click(screen.getByRole('button', { name: 'Mover O rádio' }));
    await user.click(await screen.findByRole('menuitem', { name: /Tirar do quadro/ }));
    await waitFor(() => expect(cards('Em jogo')).toEqual([]));
    await user.click(screen.getByRole('tab', { name: 'Notas' }));
    expect(await screen.findByRole('button', { name: 'O rádio' })).toBeInTheDocument();
  });

  it('um título que já está fora do quadro traz a nota; repetido no quadro, avisa', async () => {
    await createNote('Dona Marta', 'Viu a luz na mina.');
    const user = await openStory();
    await user.click(await screen.findByRole('button', { name: 'Novo cartão em Preparar' }));
    await user.keyboard('dona marta{Enter}');
    await waitFor(() => expect(cards('Preparar')).toEqual(['Dona Marta']));
    await user.keyboard('Dona Marta{Enter}');
    expect(await screen.findByText(/Já existe uma nota chamada/)).toBeInTheDocument();
    expect(await services.story.list(campaignId)).toHaveLength(1);
  });

  it('o cartão abre a nota, e o que se escreve fica gravado ao fechar', async () => {
    await services.story.create(campaignId, { title: 'A capela', column: 'ideias' });
    const user = await openStory();
    await user.click(await screen.findByRole('button', { name: 'A capela' }));
    const dialog = await screen.findByRole('dialog', { name: 'A capela' });
    await user.click(within(dialog).getByRole('button', { name: 'Escrever' }));
    await user.type(within(dialog).getByLabelText('Texto'), 'O sino toca sozinho.');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(async () =>
      expect((await services.story.list(campaignId))[0]?.body).toBe('O sino toca sozinho.'),
    );
  });

  it('colunas: cria, renomeia, muda de lugar e apaga mantendo as notas', async () => {
    await services.story.create(campaignId, { title: 'A capela', column: 'ideias' });
    const user = await openStory();
    await user.click(await screen.findByRole('button', { name: 'Nova coluna' }));
    await user.keyboard('Ganchos{Enter}');
    const names = () => screen.getAllByRole('list', { name: /Cartões de/ }).map((l) => l.ariaLabel);
    await screen.findByRole('list', { name: 'Cartões de Ganchos' });

    await user.click(screen.getByRole('button', { name: 'Opções da coluna Ideias' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Renomear' }));
    const input = await screen.findByRole('textbox', { name: 'Nome da coluna' });
    await user.clear(input);
    await user.type(input, 'Baú{Enter}');
    await screen.findByRole('list', { name: 'Cartões de Baú' });

    await user.click(screen.getByRole('button', { name: 'Opções da coluna Baú' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Mover para a direita' }));
    await waitFor(() =>
      expect(names().slice(0, 2)).toEqual(['Cartões de Preparar', 'Cartões de Baú']),
    );

    await user.click(screen.getByRole('button', { name: 'Opções da coluna Baú' }));
    await user.click(await screen.findByRole('menuitem', { name: /as notas ficam/ }));
    await waitFor(() => expect(names()).not.toContain('Cartões de Baú'));
    await waitFor(async () => {
      const [note] = await services.story.list(campaignId);
      expect(note).toMatchObject({ title: 'A capela' });
      expect(note).not.toHaveProperty('place');
    });
  });
});

describe('notas da história', () => {
  it('liga notas, cria a que falta pela ligação e mostra quem cita', async () => {
    await createNote('A capela', 'Guardada por [[Dona Marta]].');
    const user = await openStory('Notas');
    const note = await screen.findByRole('article', { name: 'A capela' });
    await user.click(within(note).getByRole('button', { name: 'Dona Marta' }));

    // Criada e aberta para escrever.
    const created = await screen.findByRole('article', { name: 'Dona Marta' });
    await user.type(within(created).getByLabelText('Texto'), 'Zeladora.');
    await user.click(within(created).getByRole('button', { name: 'Pronto' }));
    expect(await within(created).findByText('Zeladora.')).toBeInTheDocument();
    const citing = within(created).getByRole('region', { name: 'Citada em' });
    await user.click(within(citing).getByRole('button', { name: 'A capela' }));
    expect(await screen.findByRole('article', { name: 'A capela' })).toBeInTheDocument();
  });

  it('trocar o título acompanha as ligações; um título repetido não vale', async () => {
    await createNote('A capela', 'Guardada por [[Marta|ela]] e [[marta]].');
    await createNote('Marta');
    const user = await openStory('Notas');
    await user.click(await screen.findByRole('button', { name: 'Marta' }));
    await user.click(screen.getByRole('button', { name: 'Escrever' }));
    const title = screen.getByLabelText('Título');
    await user.clear(title);
    await user.type(title, 'Dona Marta');
    await user.tab();
    await waitFor(async () =>
      expect((await services.story.list(campaignId))[0]?.body).toBe(
        'Guardada por [[Dona Marta|ela]] e [[Dona Marta]].',
      ),
    );

    await user.clear(title);
    await user.type(title, 'a capela');
    await user.tab();
    expect(await screen.findByText(/Já existe uma nota chamada/)).toBeInTheDocument();
    await waitFor(() => expect(title).toHaveValue('Dona Marta'));
  });

  it('insere a ligação pelo botão, põe no quadro e apaga com confirmação', async () => {
    await createNote('A capela');
    await createNote('Dona Marta');
    const user = await openStory('Notas');
    await user.click(await screen.findByRole('button', { name: 'Escrever' }));
    await user.type(screen.getByLabelText('Texto'), 'Ver ');
    await user.click(screen.getByRole('button', { name: 'Ligar a outra nota' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Dona Marta' }));
    await waitFor(() => expect(screen.getByLabelText('Texto')).toHaveValue('Ver [[Dona Marta]]'));

    await user.click(screen.getByRole('button', { name: 'Apagar A capela' }));
    const confirm = await screen.findByRole('alertdialog');
    await user.click(within(confirm).getByRole('button', { name: 'Apagar' }));
    await waitFor(async () =>
      expect((await services.story.list(campaignId)).map((n) => n.title)).toEqual(['Dona Marta']),
    );
  });

  it('excluir a campanha apaga a história dela', async () => {
    await createNote('A capela');
    await services.campaigns.delete(campaignId);
    expect(await services.story.list(campaignId)).toEqual([]);
  });
});
