import { expect, test, type Page } from '@playwright/test';
import { createCampaign, inviteLink, joinWithInvite, newDevice, startTable } from './helpers';

const captureDir = process.env.CAPTURE_DIR;
const capture = async (page: Page, name: string) => {
  if (captureDir) await page.screenshot({ path: `${captureDir}/docs-${name}.png` });
};

const PC = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const LONG =
  'Moradores relatam luzes estranhas na trilha velha. O lenhador Joaquim não volta para casa há três noites. A polícia diz que não há motivo para alarme.\n\n';

/** Nada passa da largura da tela. */
const fits = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );

test('documentos: o Mestre cria, manda, e a jogadora lê no celular', async ({ browser }) => {
  const gm = await newDevice(browser);
  await gm.setViewportSize(PC);
  const ana = await newDevice(browser);
  await createCampaign(gm, 'O Segredo na Mata', 'Paulo');
  await joinWithInvite(ana, await inviteLink(gm), 'Ana', 'Rita Vasques');
  await startTable(gm, ana, 'Ana');
  await ana.setViewportSize(PHONE);

  await gm.getByRole('link', { name: 'Acervo' }).click();
  await expect(gm.getByRole('button', { name: 'Pergaminho' })).toBeVisible();
  await capture(gm, 'mestre-pc-modelos');
  await gm.getByRole('button', { name: 'Jornal' }).click();
  await gm.getByLabel('Manchete').fill('Desaparecimento na Mata do Sabiá');
  await gm.getByLabel('Nome do jornal').fill('Gazeta do Vale');
  await gm.getByLabel('Texto').fill(`${LONG.repeat(12)}https://exemplo.com/${'a'.repeat(120)}`);

  // Escrever e o papel, lado a lado.
  const paper = gm.getByRole('article').filter({ hasText: 'Gazeta do Vale' });
  await expect(paper.getByRole('heading')).toHaveText('Desaparecimento na Mata do Sabiá');
  await fits(gm);
  await capture(gm, 'mestre-pc-editor');
  await gm.getByRole('button', { name: 'Mandar' }).click();
  await gm.getByRole('menuitem', { name: 'Ana' }).click();
  await expect(gm.getByText('Aberto na tela de Ana.')).toBeVisible();

  // Um texto longo começa do começo, e o botão de fechar não sai do lugar ao rolar.
  const reader = ana.getByRole('dialog', { name: 'Desaparecimento na Mata do Sabiá' });
  await expect(reader.getByText('Gazeta do Vale')).toBeInViewport();
  await fits(ana);
  await capture(ana, 'jogadora-celular-leitor');
  await reader.getByRole('group', { name: 'Documento' }).hover();
  await ana.mouse.wheel(0, 20_000);
  await expect(reader.getByText('Gazeta do Vale')).not.toBeInViewport();
  await capture(ana, 'jogadora-celular-leitor-fim');
  await reader.getByRole('button', { name: 'Fechar' }).click();
  await expect(reader).toBeHidden();

  await ana.getByRole('link', { name: 'Documentos' }).click();
  const received = ana.getByRole('list', { name: 'Documentos recebidos' });
  await received.scrollIntoViewIfNeeded();
  await capture(ana, 'jogadora-celular-lista');
  await received.getByRole('button').click();
  await expect(reader).toBeVisible();
  await ana.setViewportSize(PC);
  await capture(ana, 'jogadora-pc-leitor');
  await ana.keyboard.press('Escape');
  await received.scrollIntoViewIfNeeded();
  await capture(ana, 'jogadora-pc-lista');

  // No celular do Mestre, escrever e ver são duas abas.
  await gm.setViewportSize(PHONE);
  await gm.getByRole('link', { name: 'Voltar aos documentos' }).click();
  await gm.getByRole('button', { name: 'Documento', exact: true }).click();
  await gm.getByRole('button', { name: 'Celular' }).click();
  await expect(gm.getByLabel('Contato', { exact: true })).toBeFocused();
  await gm.getByLabel('Mensagem 1, do contato').fill('Você ouviu o rádio às 3h?');
  await gm.getByRole('button', { name: 'Mensagem', exact: true }).click();
  await gm.keyboard.type('Quem é você?');
  await fits(gm);
  await capture(gm, 'mestre-celular-escrever');
  await gm.getByRole('tab', { name: 'Ver', exact: true }).click();
  await expect(gm.getByLabel('Contato', { exact: true })).toBeHidden();
  await expect(gm.getByRole('article').getByText('Quem é você?')).toBeVisible();
  await capture(gm, 'mestre-celular-ver');
  await gm.getByRole('button', { name: 'Mandar' }).click();
  await expect(gm.getByRole('menuitem', { name: 'Todos' })).toBeVisible();
  await capture(gm, 'mestre-celular-mandar');
  await gm.getByRole('menuitem', { name: 'Todos' }).click();
  await expect(ana.getByRole('dialog', { name: 'Número desconhecido' })).toBeVisible();
  await capture(ana, 'jogadora-pc-celular');
  await capture(gm, 'mestre-celular-aviso');

  await gm.getByRole('link', { name: 'Voltar aos documentos' }).click();
  await expect(
    gm.getByRole('list', { name: 'Documentos guardados' }).getByRole('link'),
  ).toHaveCount(2);
  await capture(gm, 'mestre-celular-lista');
});
