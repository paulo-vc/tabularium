import { inviteFor } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';

const databases: TabulaDatabase[] = [];

function device(name: string): Services {
  const db = new TabulaDatabase(`ui-celular-${name}-${crypto.randomUUID()}`);
  databases.push(db);
  return createServices(db);
}

beforeEach(() => {
  localStorage.setItem('tabula:celular', '1');
  window.location.hash = '';
});

afterEach(async () => {
  cleanup();
  localStorage.clear();
  delete window.TabulariumAndroid;
  for (const db of databases.splice(0)) {
    db.close();
    await db.delete();
  }
});

const campaignOf = (services: Services) =>
  services.campaigns.create({
    name: 'A Mina Perdida',
    templateId: 'dnd5e-srd',
    gmName: 'Paulo',
  });

describe('o app do celular', () => {
  it('sem ficha, oferece os dois começos; com ficha, abre na última', async () => {
    const services = device('comeco');
    const user = userEvent.setup();
    render(<App services={services} />);
    expect(await screen.findByRole('link', { name: 'Entrar com convite' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Criar uma ficha' }));
    await user.type(await screen.findByLabelText('Nome do personagem'), 'Lia');
    await user.click(screen.getByRole('radio', { name: /D&D 5ª Edição/ }));
    await user.click(screen.getByRole('button', { name: 'Criar ficha' }));
    await screen.findByRole('button', { name: 'Ações da ficha' });
    const sheet = window.location.hash;
    expect(sheet).toMatch(/^#\/fichas\/.+/);
    cleanup();

    window.location.hash = '#/';
    render(<App services={services} />);
    await screen.findByRole('button', { name: 'Ações da ficha' });
    expect(window.location.hash).toBe(sheet);
  });

  it('as telas do computador levam à lista de fichas', async () => {
    const services = device('computador');
    await services.sheets.create({ name: 'Lia', templateId: 'dnd5e-srd' });
    window.location.hash = '#/sistemas';
    render(<App services={services} />);
    expect(await screen.findByRole('link', { name: /Lia/ })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/fichas');
  });

  it('a campanha do Mestre fica guardada, com a cópia para levar ao computador', async () => {
    const services = device('mestre');
    await campaignOf(services);
    let answer = false;
    const saved: string[] = [];
    window.TabulariumAndroid = {
      saveStart: (name) => saved.push(name),
      savePart: () => {},
      saveEnd: () => window.tabulariumSaved?.(answer),
      print: () => {},
    };
    window.location.hash = '#/fichas';
    const user = userEvent.setup();
    render(<App services={services} />);
    await user.click(await screen.findByRole('link', { name: /A Mina Perdida/ }));
    expect(
      await screen.findByRole('heading', { name: 'Esta mesa abre no computador' }),
    ).toBeInTheDocument();

    const save = screen.getByRole('button', { name: 'Salvar cópia para levar' });
    await user.click(save);
    // Desistiu de escolher o lugar: o app não diz que a cópia foi feita.
    expect(await screen.findByText('A cópia não foi salva')).toBeInTheDocument();
    answer = true;
    await user.click(save);
    expect(await screen.findByText('Cópia feita')).toBeInTheDocument();
    expect(saved).toHaveLength(2);
  });

  it('a ficha da campanha tem o lado da mesa, e sair da campanha a mantém', async () => {
    const gm = device('dono');
    const player = device('jogadora');
    const campaign = await campaignOf(gm);
    await player.campaigns.join(inviteFor(campaign), 'Ana');
    const sheet = await player.campaigns.createLinkedSheet(campaign.id, 'Lia');
    if (!sheet.ok) throw new Error(sheet.error.message);

    // O endereço da campanha leva à mesa da ficha.
    window.location.hash = `#/campanhas/${campaign.id}`;
    const user = userEvent.setup();
    render(<App services={player} />);
    await waitFor(() => expect(window.location.hash).toBe(`#/fichas/${sheet.value.id}/mesa`));

    await user.click(await screen.findByRole('button', { name: 'Ações da ficha' }));
    await user.click(await screen.findByRole('button', { name: 'Sair da campanha' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Sair' }),
    );
    await waitFor(() => expect(window.location.hash).toBe(`#/fichas/${sheet.value.id}`));
    expect(await player.campaignRepository.get(campaign.id)).toBeUndefined();
    expect(await player.sheetRepository.get(sheet.value.id)).toBeDefined();
  });

  it('salvar em PDF usa a impressão do Android', async () => {
    const services = device('pdf');
    const sheet = await services.sheets.create({ name: 'Lia', templateId: 'dnd5e-srd' });
    const print = vi.fn();
    window.TabulariumAndroid = {
      saveStart: () => {},
      savePart: () => {},
      saveEnd: () => {},
      print,
    };
    window.location.hash = `#/fichas/${sheet.id}/imprimir`;
    const user = userEvent.setup();
    render(<App services={services} />);
    await user.click(await screen.findByRole('button', { name: 'Imprimir ou salvar PDF' }));
    expect(print).toHaveBeenCalledOnce();
  });
});
