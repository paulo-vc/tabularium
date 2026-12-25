import { expect, test, type Page } from '@playwright/test';
import { createCampaign, inviteLink, joinWithInvite, newDevice, startTable } from './helpers';

const captureDir = process.env.CAPTURE_DIR;
const capture = async (page: Page, name: string) => {
  if (captureDir) await page.screenshot({ path: `${captureDir}/criatura-${name}.png` });
};

const PC = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

/** Um vulto em pé, para ver o corte do retrato. */
async function figure(page: Page): Promise<Buffer> {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1300;
    const context = canvas.getContext('2d') as CanvasRenderingContext2D;
    const fog = context.createLinearGradient(0, 0, 0, 1300);
    fog.addColorStop(0, '#5b6a70');
    fog.addColorStop(1, '#1d2326');
    context.fillStyle = fog;
    context.fillRect(0, 0, 900, 1300);
    context.fillStyle = '#0c0e0f';
    context.beginPath();
    context.arc(450, 330, 130, 0, Math.PI * 2);
    context.fill();
    context.fillRect(270, 460, 360, 840);
    context.fillStyle = '#e8b04a';
    context.fillRect(660, 700, 70, 100);
    return canvas.toDataURL('image/jpeg', 0.9).split(',')[1] as string;
  });
  return Buffer.from(base64, 'base64');
}

test('criatura: do bestiário ao combate, com retrato mostrado à mesa', async ({ browser }) => {
  const gm = await newDevice(browser);
  await gm.setViewportSize(PC);
  const ana = await newDevice(browser);
  await ana.setViewportSize(PHONE);
  await createCampaign(gm, 'O Farol de Brumal', 'Paulo');
  const campaignUrl = gm.url();
  await joinWithInvite(ana, await inviteLink(gm), 'Ana', 'Rita Vasques');

  await gm.goto(`${campaignUrl}/consulta/bestiario`);
  await gm.getByRole('button', { name: 'Nova criatura' }).click();
  const form = gm.getByRole('dialog', { name: 'Nova criatura' });
  await form.getByLabel('Nome', { exact: true }).first().fill('O Faroleiro');
  await form.getByLabel('Tipo', { exact: true }).fill('Espírito médio, ameaça 5');
  await form.getByLabel('PV', { exact: true }).fill('95');
  await form.getByLabel('Iniciativa').fill('17');
  await form
    .getByLabel('Escolher o retrato')
    .setInputFiles({ name: 'r.jpg', mimeType: 'image/jpeg', buffer: await figure(gm) });
  const values = form.getByRole('textbox', { name: /: valor$/ });
  for (let i = 0; i < (await values.count()); i++) await values.nth(i).fill(String(12 + i));
  await form.getByRole('button', { name: 'Recurso', exact: true }).click();
  await form.getByLabel('Nome do recurso 1').fill('Óleo da lanterna');
  await form.getByLabel('Óleo da lanterna: máximo').fill('10');
  const abilities = [
    ['Feito de neblina', 'Passiva', '', 'Ataque comum causa metade do dano com a lanterna acesa.'],
    ['Golpe de gancho', 'Ação', '', 'Corte, 3 m.', '1d20+7', '2d8+4'],
    ['Chamar pelo nome', 'Ação', '3', 'O alvo anda até ele no próximo turno.'],
    ['Apagar a luz', 'Reação', '1', 'Some até o começo do próximo turno.'],
  ] as const;
  for (const [i, [name, type, uses, text, roll, damage]] of abilities.entries()) {
    await form.getByRole('button', { name: 'Habilidade', exact: true }).click();
    await form.getByLabel(`Nome da habilidade ${i + 1}`).fill(name);
    if (type !== 'Ação') {
      await form.getByRole('combobox', { name: `${name}: tipo` }).click();
      await gm.getByRole('option', { name: type }).click();
    }
    await form.getByLabel(`${name}: usos`).fill(uses);
    await form.getByLabel(`${name}: descrição`).fill(text);
    if (roll) await form.getByLabel(`${name}: acerto`).fill(roll);
    if (damage) await form.getByLabel(`${name}: dano`).fill(damage);
  }
  await form.evaluate((element) => element.scrollTo(0, 0));
  await capture(gm, 'form-pc');
  await gm.setViewportSize(PHONE);
  await capture(gm, 'form-celular');
  await form.getByLabel('Chamar pelo nome: usos').scrollIntoViewIfNeeded();
  await capture(gm, 'form-celular-habilidades');
  await gm.setViewportSize(PC);
  await capture(gm, 'form-pc-habilidades');
  await form.getByRole('button', { name: 'Salvar criatura' }).click();
  await expect(form).toBeHidden();
  await gm.getByRole('button', { name: /^O Faroleiro/ }).click();
  await expect(gm.getByRole('button', { name: 'Ver o retrato de O Faroleiro' })).toBeVisible();
  await capture(gm, 'bestiario-pc');

  await gm.goto(campaignUrl);
  await startTable(gm, ana, 'Ana');
  await gm.getByRole('button', { name: 'Iniciar combate' }).click();
  await gm.getByRole('combobox', { name: 'Do bestiário' }).click();
  await gm.getByRole('option', { name: 'O Faroleiro · 95 PV' }).click();
  await gm.getByRole('button', { name: 'Adicionar', exact: true }).click();
  await gm.getByRole('button', { name: 'Ficha de O Faroleiro' }).click();
  const sheet = gm.getByRole('dialog', { name: 'O Faroleiro' });
  await sheet.getByRole('button', { name: 'Tirar 1 de Óleo da lanterna' }).click();
  await sheet.getByRole('button', { name: 'Gastar um uso de Chamar pelo nome' }).first().click();
  await expect(
    sheet.getByRole('group', { name: 'Usos de Chamar pelo nome: 2 de 3' }),
  ).toBeVisible();
  await sheet.getByRole('button', { name: /^PV de O Faroleiro/ }).click();
  await gm.getByRole('textbox', { name: 'Quanto' }).fill('33');
  await gm.getByRole('button', { name: 'Dano', exact: true }).click();
  await expect(sheet.getByText('62/95')).toBeVisible();
  await capture(gm, 'ficha-pc');
  await gm.setViewportSize(PHONE);
  await capture(gm, 'ficha-celular');
  await gm.setViewportSize(PC);

  await sheet.getByRole('button', { name: 'Editar' }).click();
  const edit = gm.getByRole('dialog', { name: 'Editar O Faroleiro' });
  await edit.getByLabel('Óleo da lanterna: máximo').fill('12');
  await edit.getByRole('button', { name: 'Salvar criatura' }).click();
  await expect(sheet.getByRole('list', { name: 'Recursos' })).toContainText('11/12');

  await sheet.getByRole('button', { name: 'Ver o retrato de O Faroleiro' }).click();
  await gm.getByRole('button', { name: 'Mostrar à mesa' }).click();
  await expect(gm.getByRole('button', { name: 'Parar de mostrar' })).toBeVisible();
  await capture(gm, 'retrato-pc');
  const shown = ana.getByRole('dialog', { name: 'O Faroleiro' });
  await expect(shown.getByRole('img')).toBeVisible();
  await capture(ana, 'jogadora-retrato');
  await gm.keyboard.press('Escape');
  await expect(sheet).toBeVisible();
  await gm.keyboard.press('Escape');
  await capture(gm, 'ordem-pc');
});
