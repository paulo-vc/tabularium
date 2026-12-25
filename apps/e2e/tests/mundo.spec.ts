import { expect, test, type Page } from '@playwright/test';
import { createCampaign, inviteLink, joinWithInvite, newDevice, startTable } from './helpers';

const captureDir = process.env.CAPTURE_DIR;
const capture = async (page: Page, name: string) => {
  if (captureDir) {
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${captureDir}/mundo-${name}.png` });
  }
};

const PC = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

test('mundo: o Mestre cria o calendário e a mesa acompanha a data', async ({ browser }) => {
  const gm = await newDevice(browser);
  const player = await newDevice(browser);
  await gm.setViewportSize(PC);
  await createCampaign(gm, 'O Farol de Brumal', 'Paulo');
  const campaignUrl = gm.url();
  await capture(gm, 'pc-sem');

  await gm.getByRole('button', { name: 'Calendário do mundo' }).click();
  await capture(gm, 'pc-criar');
  await gm.getByText('Meses do meu mundo').click();
  await gm.getByLabel('Ano').fill('1207');
  await gm.getByLabel('Dias da semana').fill('Lua, Ferro, Rio, Brasa, Pão, Sal, Sol');
  const months = [
    ['Degelo', 28],
    ['Brumal', 30],
    ['Estio', 30],
    ['Colheita', 28],
    ['Geada', 24],
  ] as const;
  for (const [index, [name, days]] of months.entries()) {
    if (index > 0) await gm.getByRole('button', { name: 'Mês', exact: true }).click();
    await gm.getByLabel(`Nome do mês ${index + 1}`).fill(name);
    await gm.getByLabel(`Dias do mês ${index + 1}`).fill(String(days));
  }
  await capture(gm, 'pc-meses');
  await gm.getByRole('button', { name: 'Criar', exact: true }).click();
  await gm.getByRole('link', { name: '1 de Degelo, 1207' }).click();
  await gm.getByRole('button', { name: 'Próximo mês' }).click();

  const add = async (day: number, text: string, shared = true) => {
    await gm.getByRole('button', { name: new RegExp(`, dia ${day}(,|:|$)`) }).click();
    await gm.getByLabel('Acontecimento').fill(text);
    if (!shared) await gm.getByLabel('A mesa vê', { exact: true }).click();
    await gm.getByRole('button', { name: 'Adicionar' }).click();
    await expect(gm.getByRole('listitem').filter({ hasText: text })).toBeVisible();
  };
  await add(3, 'Chegada a Brumal');
  await add(19, 'O navio volta', false);
  await add(27, 'Maré morta');
  await add(12, 'O farol acende');
  await add(14, 'Enterro do prefeito');
  await gm.getByRole('button', { name: 'Hoje é este dia' }).click();
  await expect(gm.getByRole('heading', { name: '14 de Brumal, 1207' })).toBeVisible();
  await capture(gm, 'pc-mes');
  await gm.setViewportSize(PHONE);
  await capture(gm, 'celular-mes');
  await gm.getByRole('button', { name: 'Editar calendário' }).click();
  await capture(gm, 'celular-editar');
  await gm.keyboard.press('Escape');
  await gm.goto(campaignUrl);
  await capture(gm, 'celular-mesa');
  await gm.setViewportSize(PC);

  await joinWithInvite(player, await inviteLink(gm), 'Ana', 'Rita Vasques');
  await startTable(gm, player, 'Ana');
  await player.setViewportSize(PC);
  await player.goto(player.url().replace(/(campanhas\/[^/]+).*/, '$1'));
  const link = player.getByRole('link', { name: '14 de Brumal, 1207' });
  await expect(link).toBeVisible();
  await capture(player, 'jogador-mesa');
  await link.click();
  await expect(player.getByText('Enterro do prefeito').last()).toBeVisible();
  await expect(player.getByText('O navio volta')).toHaveCount(0);
  await capture(player, 'jogador-mes');
  await capture(gm, 'pc-mesa');
  await gm.getByRole('button', { name: 'Passar 1 dia' }).click();
  await expect(player.getByRole('heading', { name: '15 de Brumal, 1207' })).toBeVisible();
  await gm.getByRole('link', { name: '15 de Brumal, 1207' }).click();
  await capture(gm, 'pc-mes-sessao');
});
