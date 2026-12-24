import { expect, test, type Page } from '@playwright/test';
import { createCampaign, inviteLink, joinWithInvite, newDevice, startTable } from './helpers';

const captureDir = process.env.CAPTURE_DIR;
const capture = async (page: Page, name: string) => {
  if (!captureDir) return;
  // Deixa as transições terminarem: sem isso a foto sai no meio delas.
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${captureDir}/mesa-${name}.png` });
};

/** Nada passa da largura da tela. */
const fits = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );

async function createSheet(page: Page, name: string) {
  await page.goto('#/fichas');
  await page.getByRole('button', { name: 'Nova ficha' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill(name);
  await dialog.getByRole('button', { name: /^Criar/ }).click();
  await expect(page).toHaveURL(/#\/fichas\/[\w-]+$/);
}

async function join(page: Page, link: string, name: string) {
  await page.goto(link);
  await page.getByLabel('Seu nome (como o Mestre verá)').fill(name);
  await page.getByRole('button', { name: 'Entrar na campanha' }).click();
  await expect(page.getByLabel(/crie (sua|uma) ficha/i)).toBeVisible();
}

test('o Mestre coloca fichas na mesa, e cada jogador pega a sua', async ({ browser }) => {
  const gm = await newDevice(browser);
  await gm.setViewportSize({ width: 1440, height: 900 });
  await createSheet(gm, 'Nico Vance');
  await createSheet(gm, 'Tamara Quill');
  await createCampaign(gm, 'Rota do sul', 'Rui');
  const link = await inviteLink(gm);

  const bia = await newDevice(browser);
  await bia.setViewportSize({ width: 390, height: 844 });
  const caio = await newDevice(browser);
  await Promise.all([join(bia, link, 'Bia'), join(caio, link, 'Caio')]);
  await expect(bia.getByText(/As fichas que Rui colocar na mesa/)).toBeVisible();
  await capture(bia, 'celular-esperando');

  await gm.getByRole('button', { name: 'Iniciar sessão' }).click();
  const table = gm.getByRole('region', { name: 'Personagens' });
  await expect(table.getByRole('listitem').filter({ hasText: 'Bia' })).toBeVisible();
  await expect(table.getByRole('listitem').filter({ hasText: 'Caio' })).toBeVisible();

  const offer = async (sheet: string, to: string) => {
    await table.getByRole('button', { name: 'Colocar ficha' }).click();
    const dialog = gm.getByRole('dialog');
    await dialog.getByRole('radio', { name: sheet }).check();
    await dialog.getByRole('radio', { name: to }).check();
    await capture(gm, `pc-colocar-${to === 'Bia' ? 'bia' : 'livre'}`);
    await dialog.getByRole('button', { name: 'Colocar', exact: true }).click();
    await expect(dialog).toBeHidden();
  };
  await offer('Nico Vance', 'Bia');
  await offer('Tamara Quill', 'Quem quiser');
  await expect(table.getByText('Para Bia')).toBeVisible();
  await expect(table.getByText('Livre')).toBeVisible();

  // A ficha separada para a Bia não aparece para o Caio.
  await expect(bia.getByText('Rui separou para você')).toBeVisible();
  await expect(bia.getByRole('button', { name: 'Tamara Quill' })).toBeVisible();
  await expect(caio.getByRole('button', { name: 'Tamara Quill' })).toBeVisible();
  await expect(caio.getByText('Nico Vance')).toBeHidden();
  await bia.getByText('Rui separou para você').scrollIntoViewIfNeeded();
  await fits(bia);
  await capture(bia, 'celular-escolher');

  await bia.getByRole('button', { name: 'Jogar com Nico Vance' }).click();
  await expect(bia.getByRole('link', { name: 'Abrir ficha' })).toBeVisible();
  await expect(table.getByText('Com Bia')).toBeVisible();

  await caio.getByRole('button', { name: 'Tamara Quill' }).click();
  await capture(caio, 'pc-ver-ficha');
  await caio.getByRole('button', { name: 'Jogar', exact: true }).click();
  await expect(table.getByText('Com Caio')).toBeVisible();

  // Quem pegou entra na sessão com a ficha, e o Mestre a vê na mesa.
  await bia.getByRole('button', { name: 'Entrar na sessão' }).click();
  await expect(bia.getByText(/Conectado\./)).toBeVisible();
  await expect(gm.getByRole('article', { name: 'Jogador Bia' })).toBeVisible();
  await table.scrollIntoViewIfNeeded();
  await fits(gm);
  await capture(gm, 'pc-mesa');
  await gm.setViewportSize({ width: 390, height: 844 });
  await table.scrollIntoViewIfNeeded();
  await fits(gm);
  await capture(gm, 'celular-mestre');
});

test('trocar de ficha na sessão troca a da mesa, sem criar outro jogador', async ({ browser }) => {
  const gm = await newDevice(browser);
  await gm.setViewportSize({ width: 390, height: 844 }); // no celular, um card por jogador
  await createCampaign(gm);
  const link = await inviteLink(gm);
  const ana = await newDevice(browser);
  await joinWithInvite(ana, link, 'Ana', 'Lia');
  await startTable(gm, ana, 'Ana');
  const cards = gm.getByRole('article', { name: 'Jogador Ana' });
  await expect(cards).toContainText('Lia');

  await ana.getByRole('button', { name: 'Trocar' }).click();
  await ana.getByLabel('Ou crie uma ficha nova').fill('Higana');
  await ana.getByRole('button', { name: 'Criar', exact: true }).click();

  await expect(cards).toContainText('Higana');
  await expect(cards).toContainText('Online');
  await expect(cards).toHaveCount(1);
});

test('Personagens mostra a ficha que o jogador trouxe, e quem já joga recebe outra', async ({
  browser,
}) => {
  const gm = await newDevice(browser);
  await gm.setViewportSize({ width: 1440, height: 900 });
  await createSheet(gm, 'Nico Vance');
  await createCampaign(gm, 'Rota do sul', 'Rui');
  const link = await inviteLink(gm);
  const ana = await newDevice(browser);
  await ana.setViewportSize({ width: 390, height: 844 });
  await joinWithInvite(ana, link, 'Ana', 'Lia');
  await startTable(gm, ana, 'Ana');

  const table = gm.getByRole('region', { name: 'Personagens' });
  await expect(table.getByText('Ficha de Ana')).toBeVisible();
  await expect(table.getByRole('link', { name: 'Lia' })).toBeVisible();
  await expect(table.getByRole('button', { name: 'Tirar Lia da mesa' })).toHaveCount(0);

  await ana.getByRole('link', { name: 'Abrir ficha' }).click();
  await expect(ana).toHaveURL(/#\/fichas\//);
  await table.getByRole('button', { name: 'Colocar ficha' }).click();
  const dialog = gm.getByRole('dialog');
  await dialog.getByRole('radio', { name: 'Ana · Lia' }).check();
  await capture(gm, 'pc-para-quem-joga');
  await dialog.getByRole('button', { name: 'Colocar', exact: true }).click();
  await expect(table.getByText('Para Ana')).toBeVisible();

  // Em outra tela, um aviso leva à oferta; na Mesa, ela aparece sozinha.
  await ana.getByRole('button', { name: 'Ver', exact: true }).click();
  await expect(ana.getByText('Rui separou para você')).toBeVisible();
  await ana.getByRole('button', { name: 'Jogar com Nico Vance' }).scrollIntoViewIfNeeded();
  await fits(ana);
  await capture(ana, 'celular-oferta-na-sessao');
  await ana.getByRole('button', { name: 'Jogar com Nico Vance' }).click();

  // Um cartão só: a ficha do Mestre passa a ser a da Ana, e a Lia sai.
  await expect(table.getByText('Com Ana')).toBeVisible();
  await expect(table.getByRole('article')).toHaveCount(1);
  await expect(gm.getByRole('article', { name: 'Jogador Ana' })).toContainText('Nico Vance');
  await expect(ana.getByText(/Conectado\./)).toBeVisible();
  await expect(ana.getByRole('button', { name: 'Jogar com Nico Vance' })).toBeHidden();
  await table.scrollIntoViewIfNeeded();
  await fits(gm);
  await capture(gm, 'pc-personagens-ao-vivo');
  await table.getByRole('link', { name: 'Nico Vance' }).click();
  await expect(gm).toHaveURL(/\/jogadores\//);
});
