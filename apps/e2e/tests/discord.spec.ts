import { expect, test, type Page } from '@playwright/test';
import { createCampaign, newDevice } from './helpers';

const captureDir = process.env.CAPTURE_DIR;
const capture = async (page: Page, name: string) => {
  if (captureDir) await page.screenshot({ path: `${captureDir}/discord-${name}.png` });
};

const PC = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

test('discord: o Mestre liga os avisos e a mesa começa', async ({ browser }) => {
  const gm = await newDevice(browser);
  await gm.setViewportSize(PC);
  // O Discord de mentira: nada sai para a internet.
  const titles: string[] = [];
  await gm.context().route('https://discord.com/**', async (route) => {
    const body = route.request().postDataJSON() as { embeds: { title: string }[] };
    titles.push(body.embeds[0]?.title ?? '');
    await route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
  });
  await createCampaign(gm, 'O Farol de Brumal', 'Paulo');
  const campaignUrl = gm.url();
  await gm.goto(`${campaignUrl}/ajustes`);
  const field = gm.getByLabel('Endereço do webhook');
  await field.scrollIntoViewIfNeeded();
  await capture(gm, 'pc');
  await gm.setViewportSize(PHONE);
  await field.scrollIntoViewIfNeeded();
  await capture(gm, 'celular');
  await field.fill('https://discord.com/api/webhooks/123/abc');
  await gm.getByRole('button', { name: 'Salvar e testar' }).click();
  await expect(gm.getByText('Ligado a um canal.')).toBeVisible();
  await gm.getByText('Ligado a um canal.').scrollIntoViewIfNeeded();
  await capture(gm, 'celular-ligado');
  await gm.setViewportSize(PC);
  await capture(gm, 'pc-ligado');
  await gm.goto(campaignUrl);
  await gm.getByRole('button', { name: 'Iniciar sessão' }).click();
  await expect.poll(() => titles).toEqual(['Avisos ligados', 'A sessão começou']);
});
