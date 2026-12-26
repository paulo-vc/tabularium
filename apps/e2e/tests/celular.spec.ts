import { expect, test, type Page } from '@playwright/test';
import { createCampaign, inviteLink, newDevice, newPhone } from './helpers';

const captureDir = process.env.CAPTURE_DIR;
const capture = async (page: Page, name: string) => {
  if (!captureDir) return;
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${captureDir}/celular-${name}.png` });
};

/** Nada passa da largura da tela. */
const fits = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );

const table = (phone: Page) =>
  phone.getByRole('navigation', { name: 'Lados' }).getByRole('link', { name: /Mesa/ });
const part = (phone: Page, name: string) =>
  phone.getByRole('navigation', { name: 'Mesa' }).getByRole('link', { name: new RegExp(name) });

/** Pelo link do Mestre: o nome, uma ficha nova e a mesa, numa tela só. */
async function enter(phone: Page, link: string, name: string, character: string) {
  await phone.goto(link);
  await phone.getByLabel('Seu nome na mesa').fill(name);
  await phone.getByLabel('Nome do personagem').fill(character);
  await capture(phone, 'convite');
  await phone.getByRole('button', { name: 'Entrar na mesa' }).click();
  await expect(phone.getByRole('img', { name: 'Conectado' })).toBeVisible();
}

test('do convite à ficha: o Mestre vê a vida mudar na hora', async ({ browser }) => {
  const gm = await newDevice(browser);
  await gm.setViewportSize({ width: 1440, height: 900 });
  const phone = await newPhone(browser);

  // Sem nada no aparelho, só os dois começos.
  await phone.goto('');
  await expect(phone.getByRole('link', { name: 'Criar uma ficha' })).toBeVisible();
  await capture(phone, 'primeira-vez');
  await phone.getByRole('link', { name: 'Entrar com convite' }).click();
  await capture(phone, 'codigo');

  await createCampaign(gm);
  const link = await inviteLink(gm);
  await gm.getByRole('button', { name: 'Iniciar sessão' }).click();
  await enter(phone, link, 'Ana', 'Lia');

  const card = gm.getByRole('article', { name: 'Jogador Ana' });
  await expect(card.getByText('Online')).toBeVisible();
  await fits(phone);
  await capture(phone, 'ficha');
  await phone.getByRole('toolbar', { name: 'Ações rápidas' }).getByRole('button').first().click();
  await phone.getByLabel('Quanto de Pontos de Vida').last().fill('3');
  await phone.getByRole('button', { name: 'Dano' }).last().click();
  await expect(card.getByRole('meter', { name: 'Pontos de Vida: 7 de 10' })).toBeVisible();
  await phone.keyboard.press('Escape');

  // O app abre de novo na ficha, já na mesa.
  await phone.goto('about:blank');
  await phone.goto('');
  await expect(phone.getByRole('img', { name: 'Conectado' })).toBeVisible();
  await expect(phone.getByRole('textbox', { name: 'Nome da ficha' })).toHaveValue('Lia');

  await phone.getByRole('button', { name: 'Ações da ficha' }).click();
  await capture(phone, 'menu');
  await phone.keyboard.press('Escape');
  await phone.getByRole('link', { name: 'Voltar às fichas' }).click();
  await expect(phone.getByRole('link', { name: /Lia/ })).toContainText('Na mesa');
  await fits(phone);
  await capture(phone, 'lista');
  await phone.getByRole('link', { name: 'Nova ficha' }).click();
  await capture(phone, 'nova');
});

test('o outro lado da ficha: o combate, o que o Mestre mostrou e o chat', async ({ browser }) => {
  const gm = await newDevice(browser);
  await gm.setViewportSize({ width: 1440, height: 900 });
  const phone = await newPhone(browser);
  await createCampaign(gm);
  const link = await inviteLink(gm);
  await gm.getByRole('button', { name: 'Iniciar sessão' }).click();
  await enter(phone, link, 'Ana', 'Lia');

  // A vez avisa na ficha, sem cobrir a barra; no Agora, a própria ordem já mostra.
  await gm.getByRole('button', { name: 'Iniciar combate' }).click();
  await gm.getByRole('textbox', { name: 'Iniciativa de Lia' }).fill('14');
  await gm.getByRole('textbox', { name: 'Criatura' }).fill('Orc');
  await gm.getByRole('textbox', { name: 'Iniciativa', exact: true }).fill('9');
  await gm.getByRole('button', { name: 'Adicionar', exact: true }).click();
  await gm.getByRole('button', { name: 'Começar' }).click();
  const turn = phone.getByRole('alert').filter({ hasText: 'É a sua vez' });
  await expect(turn).toBeVisible();
  await capture(phone, 'vez');
  await table(phone).click();
  await expect(turn).toBeHidden();
  const order = phone.getByRole('list', { name: 'Ordem de turno' });
  await expect(order.getByRole('listitem').first()).toHaveAttribute('aria-current', 'step');

  // O pedido de teste chega com a ficha ou a mesa à vista.
  await gm.getByRole('button', { name: 'Pedir rolagem' }).first().click();
  await gm.getByRole('combobox', { name: 'Teste' }).click();
  await gm.getByRole('option', { name: 'Percepção' }).click();
  await gm.getByRole('button', { name: 'Pedir a 1 jogador' }).click();
  const request = phone.getByRole('region', { name: /Rolagem pedida: Percepção/ });
  await expect(request).toContainText('Paulo pediu um teste');
  await capture(phone, 'pedido');
  await request.getByRole('button', { name: /Rolar/ }).click();
  await gm.getByRole('button', { name: 'Revelar a rolagem de Lia' }).first().click();
  await expect(phone.getByRole('list', { name: 'Registro de rolagens' })).toContainText(
    'Percepção',
  );
  await fits(phone);
  await capture(phone, 'agora');

  // O chat avisa na aba enquanto se olha a ficha.
  await phone.getByRole('link', { name: 'Ficha', exact: true }).click();
  await gm.getByRole('button', { name: /Abrir chat/ }).click();
  await gm.getByPlaceholder(/Mensagem, \/me/).fill('A porta da mina range. Quem entra primeiro?');
  await gm.keyboard.press('Enter');
  await expect(table(phone)).toContainText('1');
  await table(phone).click();
  await part(phone, 'Chat').click();
  await expect(phone.getByText('A porta da mina range.')).toBeVisible();
  await phone.getByPlaceholder(/Mensagem, \/me/).fill('Eu seguro o lampião.');
  await phone.keyboard.press('Enter');
  await expect(gm.getByText('Eu seguro o lampião.')).toBeVisible();
  await expect(part(phone, 'Chat')).not.toContainText('1');
  await capture(phone, 'chat');
  await gm.getByRole('button', { name: 'Fechar chat' }).click();

  // O que o Mestre mostra fica guardado, e o mural é só para ver.
  const png = await gm.screenshot();
  await gm.getByRole('link', { name: 'Mural' }).click();
  await gm.getByRole('button', { name: 'Cartão', exact: true }).click();
  await gm.getByRole('menuitem', { name: 'Pista' }).click();
  await gm.getByRole('dialog').getByLabel('Título').fill('Pegadas');
  await gm.keyboard.press('Escape');
  await gm.getByRole('link', { name: 'Acervo' }).click();
  await gm.getByRole('tab', { name: /Imagens/ }).click();
  await gm.getByLabel('Escolher imagem').setInputFiles({
    name: 'mapa.png',
    mimeType: 'image/png',
    buffer: png,
  });
  const adding = gm.getByRole('dialog', { name: 'Adicionar imagem' });
  await adding.getByLabel('Nome').fill('Mapa da mina');
  await adding.getByRole('button', { name: 'Adicionar', exact: true }).click();
  await gm.getByRole('button', { name: 'Mostrar Mapa da mina à mesa' }).click();
  await expect(phone.getByRole('dialog', { name: 'Mapa da mina' })).toBeVisible();
  await gm.getByRole('button', { name: 'Parar de mostrar' }).click();
  await part(phone, 'Mostrado').click();
  const shown = phone.getByRole('list', { name: 'Mostrado pelo Mestre' });
  await expect(shown.getByRole('button', { name: 'Mapa da mina' })).toBeVisible();
  await capture(phone, 'mostrado');
  await shown.getByRole('button', { name: 'Mural' }).click();
  const board = phone.getByRole('dialog', { name: 'Mural' });
  await capture(phone, 'mural');
  await expect(board.getByRole('button', { name: 'Ligar com fio' })).toHaveCount(0);
  await board.getByRole('button', { name: 'Pegadas', exact: true }).click();
  await expect(phone.getByRole('dialog', { name: 'Pegadas' })).toBeVisible();
  await phone.keyboard.press('Escape');
  await board.getByRole('button', { name: 'Fechar o mural' }).click();
  await expect(board).toBeHidden();
});
