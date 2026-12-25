import { expect, test, type Page } from '@playwright/test';
import { createCampaign, inviteLink, joinWithInvite, newDevice, startTable } from './helpers';

const captureDir = process.env.CAPTURE_DIR;
const capture = async (page: Page, name: string) => {
  if (captureDir) await page.screenshot({ path: `${captureDir}/obs-${name}.png` });
};

test('obs: a janela acompanha a mesa e não mostra o que é só do Mestre', async ({ browser }) => {
  const gm = await newDevice(browser);
  // A opção só existe no app de computador: aqui, um Tauri de mentira que abre uma aba.
  await gm.context().addInitScript(() => {
    if (location.pathname.endsWith('obs.html')) return;
    Object.assign(window, {
      __TAURI_INTERNALS__: {
        invoke: async (command: string) => {
          if (command === 'open_obs_window') window.open('obs.html');
          return null;
        },
        transformCallback: () => 0,
      },
    });
  });
  await gm.setViewportSize({ width: 1440, height: 900 });
  await gm.reload();
  await createCampaign(gm, 'O Farol de Brumal', 'Paulo');
  const campaignUrl = gm.url();
  const link = await inviteLink(gm);
  await gm.goto(`${campaignUrl}/ajustes`);
  const opened = gm.context().waitForEvent('page');
  await gm.getByRole('button', { name: 'Abrir janela' }).click();
  const stage = gm.getByRole('img', { name: 'Exemplo da tela' });
  await stage.scrollIntoViewIfNeeded();
  await capture(gm, 'ajustes');
  await gm.setViewportSize({ width: 480, height: 844 });
  await stage.scrollIntoViewIfNeeded();
  await capture(gm, 'ajustes-estreita');
  await gm.setViewportSize({ width: 1440, height: 900 });
  const obs = await opened;
  await obs.setViewportSize({ width: 1280, height: 720 });
  await expect(obs.getByRole('list')).toHaveCount(0);

  const player = await newDevice(browser);
  await joinWithInvite(player, link, 'Ana', 'Rita Vasques');
  await gm.goto(campaignUrl);
  await startTable(gm, player, 'Ana');
  await expect(obs.getByRole('list', { name: 'Grupo' })).toContainText('Rita Vasques');
  await expect(obs.getByRole('meter', { name: 'Vida de Rita Vasques' })).toBeVisible();

  // A secreta não aparece; a aberta, sim.
  const roll = obs.getByRole('group', { name: 'Última rolagem' });
  const secret = gm.getByRole('checkbox', { name: 'Secreta' });
  await secret.click();
  await gm.getByLabel('Rolagem livre').fill('1d1+40');
  await gm.getByLabel('Rolagem livre').press('Enter');
  await secret.click();
  await expect(roll).toHaveCount(0);
  await gm.getByLabel('Rolagem livre').fill('1d1+11');
  await gm.getByLabel('Rolagem livre').press('Enter');
  await expect(roll).toContainText('12');

  await gm.getByRole('button', { name: 'Iniciar combate' }).click();
  await gm.getByRole('button', { name: /^Começar/ }).click();
  await expect(obs.getByRole('list', { name: 'Ordem do combate' })).toContainText('Rita Vasques');
  await capture(obs, 'janela');

  await gm.goto(`${campaignUrl}/ajustes`);
  await gm.getByRole('checkbox', { name: 'Grupo e PV' }).click();
  await expect(obs.getByRole('list', { name: 'Grupo' })).toHaveCount(0);
  await gm.getByRole('button', { name: 'Encerrar sessão' }).click();
  await expect(roll).toHaveCount(0);
  await expect(obs.getByRole('list')).toHaveCount(0);
});
