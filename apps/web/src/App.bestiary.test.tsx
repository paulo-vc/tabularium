import { inviteFor, type Creature, type SystemTemplate } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';
import { openFromMore } from './testing/campaign-menu';
import { fakePng, fakeProcessImage } from './testing/fake-images';

let network: MemoryNetwork;
let gmDb: TabulaDatabase;
let playerDb: TabulaDatabase;
let gm: Services;
let player: Services;

beforeEach(() => {
  window.location.hash = '';
  network = new MemoryNetwork();
  gmDb = new TabulaDatabase(`ui-bestiario-mestre-${crypto.randomUUID()}`);
  playerDb = new TabulaDatabase(`ui-bestiario-jogador-${crypto.randomUUID()}`);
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

const until = (assertion: () => void) =>
  waitFor(
    async () => {
      await network.settle();
      assertion();
    },
    { timeout: 8000 },
  );

function renderApp(services: Services, hash: string) {
  window.location.hash = hash;
  const user = userEvent.setup();
  render(<App services={services} />);
  return user;
}

async function setUpTable(templateId = 'dnd5e-srd') {
  const campaign = await gm.campaigns.create({
    name: 'A Mina Perdida',
    templateId,
    gmName: 'Paulo',
  });
  await player.campaigns.join(inviteFor(campaign), 'Ana');
  if (templateId === 'dnd5e-srd') {
    const created = await player.campaigns.createLinkedSheet(campaign.id, 'Lia');
    if (!created.ok) throw new Error(created.error.message);
  }
  return campaign;
}

describe('bestiário e criaturas no combate', () => {
  it('o goblin do sistema entra com PV; o dano muda o estado que os jogadores veem', async () => {
    const campaign = await setUpTable();
    const user = renderApp(gm, `#/campanhas/${campaign.id}`);
    await user.click(await screen.findByRole('button', { name: 'Iniciar sessão' }));
    await player.session.joinAsPlayer(campaign.id);
    await user.click(await screen.findByRole('button', { name: 'Iniciar combate' }));

    await user.click(screen.getByRole('combobox', { name: 'Do bestiário' }));
    await user.click(await screen.findByRole('option', { name: 'Goblin · 7 PV' }));
    expect(screen.getByRole('textbox', { name: 'Criatura' })).toHaveValue('Goblin');
    expect(screen.getByRole('textbox', { name: 'PV' })).toHaveValue('7');
    await user.click(screen.getByRole('button', { name: 'Adicionar' }));

    const hp = await screen.findByRole('button', { name: /PV de Goblin: 7 de 7/ });
    await user.click(hp);
    await user.type(screen.getByRole('textbox', { name: 'Quanto' }), '5{Enter}');
    expect(
      await screen.findByRole('button', { name: /PV de Goblin: 2 de 7 \(Muito ferida\)/ }),
    ).toBeInTheDocument();

    // O jogador recebe o estado, nunca o PV nem a ficha da criatura.
    await until(() => {
      const snapshot = player.session.getSnapshot();
      const goblin =
        snapshot.kind === 'jogador'
          ? snapshot.initiative?.combatants.find((c) => c.name === 'Goblin')
          : undefined;
      expect(goblin).toMatchObject({ condition: 'muito-ferida' });
      expect(goblin).not.toHaveProperty('hp');
      expect(goblin).not.toHaveProperty('creature');
    });

    // A ficha abre pelo combate, com os ataques do bestiário.
    await user.click(screen.getByRole('button', { name: 'Ficha de Goblin' }));
    const sheet = await screen.findByRole('dialog', { name: 'Goblin' });
    expect(
      within(sheet).getByRole('button', { name: 'Rolar o acerto de Cimitarra (1d20+4)' }),
    ).toBeInTheDocument();
    expect(within(sheet).getByRole('button', { name: /PV de Goblin: 2 de 7/ })).toBeInTheDocument();
    // As do sistema mudam no editor, não por aqui.
    expect(within(sheet).queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
  });

  it('o Mestre marca condições do códice; a mesa vê e abre a página', async () => {
    const campaign = await setUpTable();
    const user = renderApp(gm, `#/campanhas/${campaign.id}`);
    await user.click(await screen.findByRole('button', { name: 'Iniciar sessão' }));
    await player.session.joinAsPlayer(campaign.id);
    await user.click(await screen.findByRole('button', { name: 'Iniciar combate' }));
    await user.type(screen.getByRole('textbox', { name: 'Criatura' }), 'Orc');
    await user.type(screen.getByRole('textbox', { name: 'Iniciativa' }), '12');
    await user.click(screen.getByRole('button', { name: 'Adicionar' }));

    await user.click(await screen.findByRole('button', { name: 'Condições de Orc' }));
    const picker = await screen.findByRole('dialog', { name: 'Condições de Orc' });
    await user.click(within(picker).getByRole('button', { name: 'Caído' }));
    await user.type(
      within(picker).getByRole('textbox', { name: 'Outra condição' }),
      'Marcado{Enter}',
    );
    await user.keyboard('{Escape}');

    await until(() => {
      const snapshot = player.session.getSnapshot();
      const orc =
        snapshot.kind === 'jogador'
          ? snapshot.initiative?.combatants.find((c) => c.name === 'Orc')
          : undefined;
      expect(orc?.effects).toEqual(['Caído', 'Marcado']);
    });

    // "Caído" tem página no códice do D&D; "Marcado" é só uma etiqueta.
    await user.click(await screen.findByRole('button', { name: 'Caído: ver no códice' }));
    const page = await screen.findByRole('dialog', { name: 'Caído' });
    expect(page).toHaveTextContent('rastejando');
    await user.keyboard('{Escape}');
    expect(
      screen.queryByRole('button', { name: 'Marcado: ver no códice' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remover Marcado' }));
    await until(() => {
      const snapshot = player.session.getSnapshot();
      const orc =
        snapshot.kind === 'jogador'
          ? snapshot.initiative?.combatants.find((c) => c.name === 'Orc')
          : undefined;
      expect(orc?.effects).toEqual(['Caído']);
    });
  });

  it('uma condição com duração some sozinha quando a vez passa', async () => {
    const campaign = await setUpTable();
    const user = renderApp(gm, `#/campanhas/${campaign.id}`);
    await user.click(await screen.findByRole('button', { name: 'Iniciar sessão' }));
    await player.session.joinAsPlayer(campaign.id);
    await user.click(await screen.findByRole('button', { name: 'Iniciar combate' }));
    await user.type(screen.getByRole('textbox', { name: 'Criatura' }), 'Orc');
    await user.type(screen.getByRole('textbox', { name: 'Iniciativa' }), '12');
    await user.click(screen.getByRole('button', { name: 'Adicionar' }));
    await user.click(screen.getByRole('button', { name: /Começar/ })); // vez do Orc

    await user.click(await screen.findByRole('button', { name: 'Condições de Orc' }));
    const picker = await screen.findByRole('dialog', { name: 'Condições de Orc' });
    await user.click(within(picker).getByRole('button', { name: '1 rodada' }));
    await user.click(within(picker).getByRole('button', { name: 'Atordoado' }));
    await user.keyboard('{Escape}');

    const orcOf = () => {
      const snapshot = player.session.getSnapshot();
      return snapshot.kind === 'jogador'
        ? snapshot.initiative?.combatants.find((c) => c.name === 'Orc')
        : undefined;
    };
    await until(() => expect(orcOf()?.effectRounds).toEqual({ Atordoado: 1 }));
    expect(screen.getByLabelText('faltam 1 rodada(s)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Próximo turno/ }));
    await until(() => expect(orcOf()).not.toHaveProperty('effects'));
    expect(screen.queryByRole('button', { name: 'Atordoado: ver no códice' })).toBeNull();

    // Um clique a mais: voltar a vez traz a condição de volta.
    await user.click(screen.getByRole('button', { name: 'Turno anterior' }));
    await until(() => expect(orcOf()?.effects).toEqual(['Atordoado']));
  });

  it('o Mestre copia uma criatura do sistema para a campanha e a ajusta', async () => {
    const campaign = await setUpTable();
    const user = renderApp(gm, `#/campanhas/${campaign.id}`);
    await openFromMore(user, 'Consulta');
    await user.click(screen.getByRole('tab', { name: /Bestiário/ }));
    await user.click(await screen.findByRole('button', { name: 'Copiar Lobo para a campanha' }));
    const own = await screen.findByRole('region', { name: 'Criaturas da campanha' });
    await user.click(await within(own).findByRole('button', { name: 'Editar Lobo' }));

    const dialog = await screen.findByRole('dialog', { name: 'Editar Lobo' });
    await user.clear(within(dialog).getByRole('textbox', { name: 'Nome' }));
    await user.type(within(dialog).getByRole('textbox', { name: 'Nome' }), 'Lobo Alfa');
    await user.clear(within(dialog).getByRole('textbox', { name: 'PV' }));
    await user.type(within(dialog).getByRole('textbox', { name: 'PV' }), '30');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar criatura' }));

    await waitFor(async () =>
      expect((await gm.campaignRepository.get(campaign.id))?.bestiary).toEqual([
        expect.objectContaining({ name: 'Lobo Alfa', hp: 30 }),
      ]),
    );
  });

  it('recusa um ataque que não rola, com a mensagem na janela', async () => {
    const campaign = await setUpTable();
    const user = renderApp(gm, `#/campanhas/${campaign.id}`);
    await openFromMore(user, 'Consulta');
    await user.click(screen.getByRole('tab', { name: /Bestiário/ }));
    await user.click(await screen.findByRole('button', { name: 'Nova criatura' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nova criatura' });
    await user.click(within(dialog).getByRole('button', { name: 'Habilidade' }));
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Nome da habilidade 1' }),
      'Mordida',
    );
    await user.type(within(dialog).getByRole('textbox', { name: 'Mordida: dano' }), '2d4+x');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar criatura' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Mordida');
    expect((await gm.campaignRepository.get(campaign.id))?.bestiary).toBeUndefined();
  });
});

describe('criatura completa', () => {
  const lantern = { id: 'oleo', name: 'Óleo da lanterna', max: 3 };
  const keeper: Creature = {
    id: 'faroleiro',
    name: 'O Faroleiro',
    hp: 95,
    stats: [],
    resources: [lantern],
    attacks: [
      { id: 'gancho', name: 'Golpe de gancho', roll: '1d20+7', damage: '2d8+4' },
      { id: 'nevoa', name: 'Feito de neblina', type: 'passiva', notes: 'Metade do dano.' },
      { id: 'nome', name: 'Chamar pelo nome', type: 'especial', uses: 2 },
    ],
  };
  const png = (seed: number) => new File([fakePng(5_000, seed)], 'r.png', { type: 'image/png' });
  const portraits = async (campaignId: string) =>
    (await gm.gallery.list(campaignId)).length === 0
      ? (await gmDb.images.where({ campaignId }).toArray()).map((image) => image.origin)
      : 'na galeria';

  it('o Mestre cria com retrato, recurso e habilidade com tipo e usos', async () => {
    const campaign = await setUpTable();
    const user = renderApp(gm, `#/campanhas/${campaign.id}`);
    await openFromMore(user, 'Consulta');
    await user.click(screen.getByRole('tab', { name: /Bestiário/ }));
    await user.click(await screen.findByRole('button', { name: 'Nova criatura' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nova criatura' });
    const field = (name: string) => within(dialog).getByRole('textbox', { name });
    await user.clear(field('Nome'));
    await user.type(field('Nome'), 'O Faroleiro');
    await user.upload(within(dialog).getByLabelText('Escolher o retrato'), png(3));
    await user.click(within(dialog).getByRole('button', { name: 'Recurso' }));
    await user.type(field('Nome do recurso 1'), 'Óleo');
    await user.click(within(dialog).getByRole('button', { name: 'Habilidade' }));
    await user.type(field('Nome da habilidade 1'), 'Grito');
    await user.click(within(dialog).getByRole('combobox', { name: 'Grito: tipo' }));
    await user.click(await screen.findByRole('option', { name: 'Reação' }));
    await user.type(field('Grito: usos'), '20');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar criatura' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Usos de Grito');
    await user.clear(field('Grito: usos'));
    await user.type(field('Grito: usos'), '2');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar criatura' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Máximo de Óleo');
    await user.type(field('Óleo: máximo'), '8');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar criatura' }));

    await user.click(await screen.findByRole('button', { name: /^O Faroleiro/ }));
    expect(
      await screen.findByRole('button', { name: 'Ver o retrato de O Faroleiro' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Reações' })).toHaveTextContent('2 usos');
    const saved = (await gm.campaignRepository.get(campaign.id))?.bestiary?.[0];
    expect(saved).toMatchObject({
      resources: [{ name: 'Óleo', max: 8 }],
      attacks: [{ name: 'Grito', type: 'reacao', uses: 2 }],
    });
    expect(await portraits(campaign.id)).toEqual(['criatura']);
  });

  it('o retrato sem uso sai do aparelho; um que outra criatura usa fica', async () => {
    const campaign = await setUpTable();
    const first = await gm.campaigns.saveCreature(campaign.id, keeper, png(1));
    if (!first.ok) throw new Error(first.error.message);
    await gm.campaigns.saveCreature(campaign.id, { ...first.value, id: 'outro' });
    await gm.campaigns.saveCreature(campaign.id, first.value, png(2));
    expect(await portraits(campaign.id)).toHaveLength(2);
    await gm.campaigns.removeCreature(campaign.id, 'outro');
    expect(await portraits(campaign.id)).toHaveLength(1);
    await gm.campaigns.saveCreature(campaign.id, keeper);
    expect(await portraits(campaign.id)).toEqual([]);
  });

  it('no combate, gasta só os dela e mostra o retrato à mesa', async () => {
    const campaign = await setUpTable();
    await gm.campaigns.saveCreature(campaign.id, keeper, png(1));
    const user = renderApp(gm, `#/campanhas/${campaign.id}`);
    await user.click(await screen.findByRole('button', { name: 'Iniciar sessão' }));
    await player.session.joinAsPlayer(campaign.id);
    await user.click(await screen.findByRole('button', { name: 'Iniciar combate' }));
    await user.click(screen.getByRole('combobox', { name: 'Do bestiário' }));
    await user.click(await screen.findByRole('option', { name: 'O Faroleiro · 95 PV' }));
    await user.type(screen.getByRole('textbox', { name: 'Iniciativa' }), '17');
    const quantity = screen.getByRole('textbox', { name: 'Qtd.' });
    await user.clear(quantity);
    await user.type(quantity, '2');
    await user.click(screen.getByRole('button', { name: 'Adicionar' }));

    await user.click(await screen.findByRole('button', { name: 'Ficha de O Faroleiro 1' }));
    const sheet = await screen.findByRole('dialog', { name: 'O Faroleiro 1' });
    const inSheet = within(sheet);
    await user.click(inSheet.getByRole('button', { name: 'Tirar 1 de Óleo da lanterna' }));
    await user.click(inSheet.getByRole('button', { name: 'Tirar 1 de PV' }));
    const [use] = inSheet.getAllByRole('button', { name: 'Gastar um uso de Chamar pelo nome' });
    await user.click(use as HTMLElement);
    expect(inSheet.getByRole('list', { name: 'Recursos' })).toHaveTextContent('2/3');
    expect(inSheet.getByRole('button', { name: /PV de O Faroleiro 1: 94 de 95/ })).toBeVisible();
    expect(
      inSheet.getByRole('group', { name: 'Usos de Chamar pelo nome: 1 de 2' }),
    ).toBeInTheDocument();
    const live = gm.session.getSnapshot();
    const [one, two] = (live.kind === 'mestre' && live.initiative?.combatants.slice(-2)) || [];
    expect(one).toMatchObject({ spentResources: { oleo: 1 }, spentUses: { nome: 1 } });
    expect(two).not.toHaveProperty('spentResources');

    await user.click(inSheet.getByRole('button', { name: 'Ver o retrato de O Faroleiro' }));
    const image = await screen.findByRole('dialog', { name: 'O Faroleiro' });
    await user.click(within(image).getByRole('button', { name: 'Mostrar à mesa' }));
    expect(
      await within(image).findByRole('button', { name: 'Parar de mostrar' }),
    ).toBeInTheDocument();
    await until(() => {
      const snapshot = player.session.getSnapshot();
      if (snapshot.kind !== 'jogador') throw new Error('fora da sessão');
      expect(snapshot.cutscene).toMatchObject({ ready: true, info: { title: 'O Faroleiro' } });
      // O nome e o estado, e nada do que ela tem ou gastou.
      expect(snapshot.initiative?.combatants.find((c) => c.name === 'O Faroleiro 1')).toEqual({
        id: one?.id,
        name: 'O Faroleiro 1',
        initiative: 17,
        kind: 'npc',
        condition: 'ferida',
      });
    });
  });
});

describe('códice do sistema', () => {
  const homebrew: SystemTemplate = {
    id: 'laminas',
    version: '1.0.0',
    name: 'Lâminas do Norte',
    source: 'local',
    fields: [{ id: 'nome', key: 'nome', label: 'Nome', type: 'text' }],
    layouts: { full: [{ kind: 'field', fieldId: 'nome' }] },
    codex: [
      {
        id: 'furia',
        title: 'Fúria',
        category: 'Habilidades',
        body: '# Fúria\n\nComo **ação bônus**. Veja [[Ataque Extra]].',
      },
      { id: 'extra', title: 'Ataque Extra', category: 'Habilidades', body: 'Dois ataques.' },
      { id: 'segredo', title: 'O Traidor', body: 'É o ferreiro.', gmOnly: true },
    ],
  };

  it('o jogador lê o códice pela campanha, sem as páginas do Mestre', async () => {
    await gm.files.installTemplate(homebrew);
    // No jogador, o sistema chega pela sessão, como da comunidade.
    await player.files.installTemplate({ ...homebrew, source: 'community' });
    const campaign = await setUpTable('laminas');
    const user = renderApp(player, `#/campanhas/${campaign.id}`);

    await user.click(await screen.findByRole('link', { name: 'Códice do sistema' }));
    const pages = await screen.findByRole('navigation', { name: 'Páginas do códice' });
    expect(within(pages).getByRole('button', { name: 'Fúria' })).toBeInTheDocument();
    expect(within(pages).queryByRole('button', { name: /O Traidor/ })).not.toBeInTheDocument();

    // O link leva à outra página.
    await user.click(
      within(screen.getByRole('article', { name: 'Fúria' })).getByRole('button', {
        name: 'Ataque Extra',
      }),
    );
    expect(await screen.findByRole('article', { name: 'Ataque Extra' })).toHaveTextContent(
      'Dois ataques.',
    );

    await user.type(screen.getByRole('searchbox', { name: 'Buscar no códice' }), 'traidor');
    expect(screen.getByText(/Nada encontrado/)).toBeInTheDocument();
  });

  it('o Mestre vê também as páginas só dele', async () => {
    await gm.files.installTemplate(homebrew);
    const campaign = await setUpTable('laminas');
    const user = renderApp(gm, `#/campanhas/${campaign.id}`);
    await openFromMore(user, 'Consulta');
    await user.click(screen.getByRole('tab', { name: /Códice/ }));
    const pages = await screen.findByRole('navigation', { name: 'Páginas do códice' });
    expect(within(pages).getByRole('button', { name: /O Traidor/ })).toBeInTheDocument();
  });
});
