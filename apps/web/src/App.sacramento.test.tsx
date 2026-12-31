import { dealDuel, inviteFor, type SheetValues, type SystemTemplate } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import sacramento from '../../../packages/templates/community/sacramento.json';
import { App } from './App';
import { createServices, type Services } from './app/services';
import {
  campChange,
  NEW_HELPER,
  readBand,
  saveHelper,
  setStock,
} from './components/sheet/sacramento/band';
import { libraryOf, NO_HOMEBREW } from './components/sheet/sacramento/book';
import { readCharacter, writeCharacter } from './components/sheet/sacramento/character';
import type { Character } from './components/sheet/sacramento/rules';

const TEMPLATE = sacramento as unknown as SystemTemplate;

let network: MemoryNetwork;
/** Entrega as mensagens entre os aparelhos. */
let mail: ReturnType<typeof setInterval> | undefined;
/** A face que todo dado mostra. */
let face: number;
let opened: { db: TabulaDatabase; services: Services }[];

function device() {
  const db = new TabulaDatabase(`ui-sac-${crypto.randomUUID()}`);
  const services = createServices(db, {
    dieRoller: () => face,
    createTransport: () => network.join(),
  });
  opened.push({ db, services });
  return services;
}
beforeEach(() => {
  window.location.hash = '';
  localStorage.clear();
  face = 4;
  opened = [];
  network = new MemoryNetwork();
});
afterEach(async () => {
  cleanup();
  clearInterval(mail);
  for (const { services } of opened) await services.session.stop();
  await network.settle();
  for (const { db } of opened) {
    db.close();
    await db.delete();
  }
});

async function fill(services: Services, id: string, changes: Partial<Character>) {
  const values = writeCharacter({ ...readCharacter({}), ...changes }, libraryOf(NO_HOMEBREW));
  for (const [key, value] of Object.entries(values)) await services.sheets.setValue(id, key, value);
}
async function show(services: Services, id: string) {
  window.location.hash = `#/fichas/${id}`;
  render(<App services={services} />);
  await screen.findByRole('navigation', { name: 'Telas' }, { timeout: 8000 });
  const values = async (): Promise<SheetValues> =>
    (await services.sheetRepository.get(id))?.values ?? {};
  return {
    user: userEvent.setup(),
    values,
    stored: async () => readCharacter(await values()),
  };
}
async function openSheet(changes: Partial<Character> = {}) {
  const services = device();
  await services.files.installTemplate(TEMPLATE);
  const { id } = await services.sheets.create({ name: 'Bento', templateId: TEMPLATE.id });
  await fill(services, id, changes);
  return show(services, id);
}
type User = ReturnType<typeof userEvent.setup>;
const go = (user: User, tab: string) =>
  user.click(
    within(screen.getByRole('navigation', { name: 'Telas' })).getByRole('button', { name: tab }),
  );
const GUNMAN: Partial<Character> = {
  attributes: [1, 1, 1, 1],
  backgrounds: [1, 0, 1, 0, 0, 0, 1, 2],
  weapons: [{ id: 'a', ref: 'revolver', load: Array<boolean>(6).fill(true) }],
};

describe('a folha de Sacramento', () => {
  it('a ficha em branco abre o guia, e um tipo pronto preenche os pontos', async () => {
    const { user, stored } = await openSheet();
    await user.click(screen.getByRole('button', { name: 'Abrir o guia' }));
    const guide = await screen.findByRole('dialog');
    const [first] = within(guide).getAllByRole('button', { name: /Físico|Velocidade|Coragem/ });
    await user.click(first as HTMLElement);
    await waitFor(async () => {
      const { attributes, abilities } = await stored();
      expect(attributes.reduce((sum, one) => sum + one, 0)).toBe(4);
      expect(abilities).toHaveLength(2);
    });
  });

  it('atirar gasta a bala e a ação, e mostra a Defesa que acerta', async () => {
    const { user, stored } = await openSheet(GUNMAN);
    await user.click(screen.getByRole('tab', { name: 'Equipamento' }));
    await user.click(screen.getByRole('button', { name: 'Atirar com Revólver' }));
    expect(await screen.findByText(/Acerta Defesa até 6/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ação 1: gasta' })).toBeInTheDocument();
    await waitFor(async () =>
      expect((await stored()).weapons[0]?.load.filter(Boolean)).toHaveLength(5),
    );
    await user.click(screen.getByRole('button', { name: 'Recarregar Revólver' }));
    await waitFor(async () => expect((await stored()).reserve.rr).toBe(11));
  });

  it('riscar Vida, desfazer e um aliado que soma no teste', async () => {
    const { user, stored } = await openSheet(GUNMAN);
    await user.click(screen.getByRole('button', { name: /^Vida 7/ }));
    await waitFor(async () => expect((await stored()).lost).toBe(1));
    await user.click(screen.getAllByRole('button', { name: /^Desfazer: Vida/ })[0] as HTMLElement);
    await waitFor(async () => expect((await stored()).lost).toBe(0));
    await user.click(screen.getByRole('tab', { name: 'Personagem' }));
    await user.click(screen.getByRole('button', { name: 'Somar um aliado' }));
    await user.selectOptions(await screen.findByLabelText('Em que aliado ajuda'), 'Negócios');
    await user.click(screen.getByRole('tab', { name: 'Combate' }));
    expect(
      await screen.findByRole('button', { name: 'Testar Negócios, 1d6 + 1' }),
    ).toBeInTheDocument();
  });

  it('comprar na loja paga e põe a arma na ficha', async () => {
    const { user, stored } = await openSheet(GUNMAN);
    await go(user, 'Catálogo');
    await user.type(screen.getByRole('searchbox', { name: 'Procurar na loja' }), 'faca');
    await user.click((await screen.findAllByRole('button', { name: /^Faca/ }))[0] as HTMLElement);
    await user.click(screen.getByRole('button', { name: /^Comprar por/ }));
    await waitFor(async () => {
      expect((await stored()).weapons).toHaveLength(2);
      expect((await stored()).money).toBeLessThan(200);
    });
  });

  it('uma habilidade criada entra na ficha, muda a conta e se apaga nas Criações', async () => {
    const { user, stored, values } = await openSheet(GUNMAN);
    await user.click(screen.getByRole('button', { name: 'Criar habilidade' }));
    const editor = await screen.findByRole('dialog');
    await user.type(within(editor).getByLabelText('Nome'), 'Couro grosso');
    await user.click(within(editor).getByRole('button', { name: /Aumentar Vida|Mais Vida/ }));
    await user.click(within(editor).getByRole('button', { name: 'Salvar habilidade' }));
    await waitFor(async () => expect(await values()).toMatchObject({ vida_max: 8 }));
    await go(user, 'Criações');
    await user.click(screen.getByRole('button', { name: 'Apagar Couro grosso' }));
    await user.click(await screen.findByRole('button', { name: 'Apagar' }));
    await waitFor(async () => {
      expect(await values()).toMatchObject({ vida_max: 7 });
      expect((await stored()).abilities).toEqual([]);
    });
  });
});

describe('na mesa', () => {
  /** O Mestre e a Ana com a ficha dela, cada um no seu aparelho. */
  async function table() {
    mail = setInterval(() => void network.settle(), 20);
    const gm = device();
    const ana = device();
    await gm.files.installTemplate(TEMPLATE);
    await ana.files.installTemplate(TEMPLATE);
    const campaign = await gm.campaigns.create({
      name: 'Cova Rasa',
      templateId: TEMPLATE.id,
      gmName: 'Paulo',
    });
    await gm.session.startAsGameMaster(campaign.id);
    await ana.campaigns.join(inviteFor(campaign), 'Ana');
    const sheet = await ana.campaigns.createLinkedSheet(campaign.id, 'Rosa');
    if (!sheet.ok) throw new Error('sem ficha');
    await fill(ana, sheet.value.id, GUNMAN);
    await ana.session.joinAsPlayer(campaign.id);
    await waitFor(() => {
      const live = gm.session.getSnapshot();
      expect(live.kind === 'mestre' && live.players[0]?.sheet?.name).toBe('Rosa');
    });
    return { gm, ana, campaign, sheetId: sheet.value.id };
  }

  it('o duelo com o Mestre: aposta, revela e risca a Vida na ficha', async () => {
    const { gm, ana, sheetId } = await table();
    const { user, stored } = await show(ana, sheetId);
    await go(user, 'Duelo');
    await user.click(screen.getByRole('button', { name: 'Desafiar na mesa ao vivo' }));
    await waitFor(() => {
      const live = gm.session.getSnapshot();
      expect(live.kind === 'mestre' && live.duelCalls).toEqual([sheetId]);
    });
    gm.session.setDuel({
      ...dealDuel('duelo-1', [
        { sheetId, name: 'Rosa', life: 7 },
        { sheetId: null, name: 'Tião Navalha', life: 6 },
      ]),
      table: ['2♠', '7♥', '9♦', 'J♣', '4♠'],
      sides: [
        { sheetId, name: 'Rosa', life: 7, cards: ['3♥', '5♣'] },
        { sheetId: null, name: 'Tião Navalha', life: 6, cards: ['A♠', 'A♥'] },
      ],
    });
    expect(await screen.findAllByRole('img', { name: 'Carta virada' })).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Apostar 1' }));
    expect(await screen.findByText('Tião Navalha está decidindo.')).toBeInTheDocument();
    await waitFor(() => {
      const live = gm.session.getSnapshot();
      expect(live.kind === 'mestre' && live.duel).toMatchObject({ bet: 1, turn: 1 });
    });
    gm.session.playDuel({ kind: 'apostar', bet: 3 }, 1);
    await user.click(await screen.findByRole('button', { name: 'Cobrir e revelar' }));
    expect(await screen.findByText('Tião Navalha foi mais rápido')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Ás de Espadas' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Riscar 3 de Vida' }));
    await waitFor(async () => expect((await stored()).lost).toBe(3));
    expect(screen.queryByRole('button', { name: /^Riscar/ })).not.toBeInTheDocument();
  });

  it('a carta puxada na ficha entra na ordem de turno do Mestre', async () => {
    const { gm, ana, campaign, sheetId } = await table();
    const { user, stored } = await show(ana, sheetId);
    gm.session.updateInitiative(campaign.id, () => ({
      phase: 'preparando',
      round: 1,
      activeId: null,
      combatants: [
        {
          id: sheetId,
          name: 'Rosa',
          kind: 'jogador',
          initiative: 0,
          userId: (ana.session.getSnapshot() as { userId: string }).userId,
          hidden: false,
        } as never,
      ],
    }));
    await screen.findByText(/Puxe a carta de Iniciativa/);
    await user.click(screen.getByRole('button', { name: 'Puxar' }));
    await waitFor(async () => {
      const { hand } = await stored();
      expect(hand).toHaveLength(1);
      const live = gm.session.getSnapshot();
      const own = live.kind === 'mestre' ? live.initiative?.combatants[0]?.initiative : 0;
      expect(own).toBeGreaterThan(1);
      const card = live.kind === 'mestre' ? live.initiative?.combatants[0]?.card : '';
      expect(card).toBe(hand[0]);
    });
    // Não fica rolagem de dado no registro.
    expect(await gm.session.rolls(campaign.id)).toHaveLength(0);

    // O Mestre troca a carta: ela vem para a mão. Gasta, a Rosa age por último e ganha a Ação.
    gm.session.playCard(sheetId, 'K♥');
    await user.click(
      await screen.findByRole('button', {
        name: 'Descartar: +1 Ação de Combate, e agir por último',
      }),
    );
    await waitFor(() => {
      const live = gm.session.getSnapshot();
      expect(live.kind === 'mestre' && live.initiative?.combatants[0]).toMatchObject({
        initiative: 1,
        card: 'K♥',
        cardSpent: true,
      });
    });
    expect(await screen.findByRole('button', { name: /^Ação 2/ })).toBeInTheDocument();

    // Acabou o combate: a carta e o bônus vão embora.
    gm.session.updateInitiative(campaign.id, () => null);
    await waitFor(async () => expect(await stored()).toMatchObject({ hand: [], discard: '' }));
  });

  it('o bando é um só: o Mestre põe a cozinheira, a Ana usa e o estoque baixa nos dois', async () => {
    const { gm, ana, campaign, sheetId } = await table();
    await gm.ship.change(campaign.id, (ship, actor) => {
      const cook = { ...NEW_HELPER, id: 'mirilia', name: 'Mirília', role: 'Cozinheira' };
      const next = saveHelper({ ...cook, boon: 'acao', cost: 'alimentos' })(ship, actor);
      return campChange(setStock('alimentos', 4)(next, actor), actor);
    });
    const { user, stored } = await show(ana, sheetId);
    await go(user, 'Bando');
    await user.click(await screen.findByRole('button', { name: 'Usar Mirília' }));
    await waitFor(async () =>
      expect((await stored()).allies).toMatchObject([{ gives: 'acao', until: 'combate' }]),
    );
    expect(
      await screen.findByRole('button', { name: 'Seu serviço desta fase já foi' }),
    ).toBeDisabled();
    await waitFor(async () => {
      const band = readBand(await gm.ship.get(campaign.id));
      expect(band.stocks.alimentos).toBe(3);
      expect(band.mates).toMatchObject([{ name: 'Rosa', used: 'Mirília' }]);
    });
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(async () => {
      expect(readBand(await ana.ship.get(campaign.id)).money).toBe(10);
      expect((await stored()).money).toBe(190);
    });
  });

  it('o Mestre põe um NPC no bando pela campanha', async () => {
    const { gm, campaign } = await table();
    window.location.hash = `#/campanhas/${campaign.id}/bando`;
    render(<App services={gm} />);
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole('button', { name: 'Somar alguém' }, { timeout: 8000 }),
    );
    await user.selectOptions(screen.getByLabelText('Começar de um NPC'), 'Doutora Lídia');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByRole('article', { name: 'Doutora Lídia' })).toHaveTextContent(
      '+1 em Medicina',
    );
  });

  it('o Mestre desafia pela parte Duelo da campanha', async () => {
    const { gm, campaign } = await table();
    window.location.hash = `#/campanhas/${campaign.id}/duelo`;
    render(<App services={gm} />);
    const user = userEvent.setup();
    const against = await screen.findByLabelText('Contra', {}, { timeout: 8000 });
    // Os NPCs entram na lista um instante depois do campo.
    await within(against).findByRole('option', { name: 'Tião Navalha, 6 de Vida' });
    await user.selectOptions(against, 'Tião Navalha, 6 de Vida');
    await user.click(screen.getByRole('button', { name: 'Dar as cartas' }));
    expect(await screen.findByText('Rosa está decidindo.')).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'Carta virada' })).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Encerrar o duelo' }));
    expect(await screen.findByRole('button', { name: 'Dar as cartas' })).toBeInTheDocument();
  });
});
