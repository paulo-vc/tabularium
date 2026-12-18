import { inviteFor, type SystemTemplate } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';

let db: TabulaDatabase;
let services: Services;

beforeEach(() => {
  window.location.hash = '';
  db = new TabulaDatabase(`ui-leitura-${crypto.randomUUID()}`);
  services = createServices(db);
});

afterEach(async () => {
  cleanup();
  db.close();
  await db.delete();
});

// Como o jogador o recebe: de outra pessoa, não criado neste aparelho.
const homebrew: SystemTemplate = {
  id: 'laminas',
  version: '1.0.0',
  name: 'Lâminas do Norte',
  source: 'community',
  fields: [{ id: 'nome', key: 'nome', label: 'Nome', type: 'text' }],
  layouts: { full: [{ kind: 'field', fieldId: 'nome' }] },
  bestiary: [{ id: 'urso', name: 'Urso das Neves', hp: 40, stats: [], attacks: [] }],
};
const codex = [{ id: 'furia', title: 'Fúria', body: 'Como ação bônus.' }];

function open(hash: string) {
  window.location.hash = hash;
  render(<App services={services} />);
  return userEvent.setup();
}
const systemLinks = () =>
  screen.queryAllByRole('link').filter((a) => a.getAttribute('href') === '#/sistemas/laminas');
/** O botão de leitura do sistema do teste (o D&D 5e, nativo, tem o dele ao lado). */
const firstLink = () => {
  const [link] = systemLinks();
  if (!link) throw new Error('Sem o botão de leitura');
  return link;
};

describe('ler um sistema', () => {
  it('com o bestiário aberto, o jogador lê o códice e as criaturas em Sistemas', async () => {
    await services.files.installTemplate({ ...homebrew, codex, bestiaryForPlayers: true });
    const user = open('#/sistemas');
    await waitFor(() => expect(systemLinks()).toHaveLength(1));
    expect(systemLinks()[0]).toHaveTextContent('Códice e bestiário');
    await user.click(firstLink());
    expect(await screen.findByRole('article', { name: 'Fúria' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Bestiário/ }));
    expect(screen.getByRole('button', { name: /Urso das Neves/ })).toBeInTheDocument();
  });

  it('sem o autor abrir, o bestiário não aparece para o jogador', async () => {
    await services.files.installTemplate({ ...homebrew, codex });
    const user = open('#/sistemas');
    await waitFor(() => expect(systemLinks()).toHaveLength(1));
    expect(systemLinks()[0]).toHaveTextContent(/^\s*Códice$/);
    await user.click(firstLink());
    expect(await screen.findByRole('article', { name: 'Fúria' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Bestiário/ })).not.toBeInTheDocument();
  });

  it('sem nada que o jogador possa ler, não há botão', async () => {
    await services.files.installTemplate(homebrew);
    open('#/sistemas');
    expect(await screen.findByText('Lâminas do Norte')).toBeInTheDocument();
    expect(systemLinks()).toHaveLength(0);
  });

  it('só com o bestiário aberto, a campanha do jogador leva direto às criaturas', async () => {
    await services.files.installTemplate({ ...homebrew, bestiaryForPlayers: true });
    const campaign = await services.campaigns.create({
      name: 'O Degelo',
      templateId: 'laminas',
      gmName: 'Paulo',
    });
    const invite = inviteFor({ ...campaign, id: crypto.randomUUID(), gmId: crypto.randomUUID() });
    const joined = await services.campaigns.join(invite, 'Ana');
    if (!joined.ok) throw new Error(joined.error.message);
    // Aqui só importa o lado do jogador: sem a campanha que ele mestraria.
    await services.campaignRepository.delete(campaign.id);
    const user = open(`#/campanhas/${joined.value.id}`);
    await user.click(await screen.findByRole('link', { name: 'Bestiário do sistema' }));
    expect(await screen.findByRole('button', { name: /Urso das Neves/ })).toBeInTheDocument();
  });

  it('o criador abre e fecha o bestiário no editor', async () => {
    await services.files.installTemplate({ ...homebrew, source: 'local' });
    const draft = await services.editor.edit('laminas');
    const user = open(`#/sistemas/editor/${draft.id}`);
    await user.click(await screen.findByRole('tab', { name: 'Bestiário' }));
    const box = screen.getByRole('checkbox', { name: 'Os jogadores podem ler o bestiário' });
    const saved = async () =>
      (await services.editor.list()).find((d) => d.id === draft.id)?.template.bestiaryForPlayers;
    await user.click(box);
    await waitFor(async () => expect(await saved()).toBe(true), { timeout: 4000 });
    await user.click(box);
    await waitFor(async () => expect(await saved()).toBeUndefined(), { timeout: 4000 });
  });
});
