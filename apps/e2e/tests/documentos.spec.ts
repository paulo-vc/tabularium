import { expect, test } from '@playwright/test';
import { createCampaign, inviteLink, joinWithInvite, newDevice, startTable } from './helpers';

const captureDir = process.env.CAPTURE_DIR;

test('documentos: Mestre cria com prévia ao vivo, manda à mesa e jogadora lê em tela cheia e na campanha', async ({
  browser,
}) => {
  const gm = await newDevice(browser);
  await gm.setViewportSize({ width: 1440, height: 900 });
  const ana = await newDevice(browser);
  await ana.setViewportSize({ width: 1440, height: 900 });

  await createCampaign(gm, 'O Segredo na Mata', 'Paulo');
  const link = await inviteLink(gm);
  await joinWithInvite(ana, link, 'Ana', 'Rita Vasques');
  await startTable(gm, ana, 'Ana');

  // Abre Acervo -> Documentos (primeira parte do Acervo).
  await gm.getByRole('link', { name: 'Acervo' }).click();
  await expect(gm.getByText('Prévia ao vivo')).toBeVisible();

  // Escreve um jornal e confere a prévia ao vivo.
  await gm.getByLabel('Manchete').fill('Desaparecimento na Mata do Sabiá');
  await gm.getByLabel('Nome do jornal').fill('Gazeta do Vale');
  await gm.getByLabel('Data / edição').fill('Terça-feira · Edição 412');
  await gm
    .getByLabel('Texto')
    .fill(
      'Moradores relatam luzes estranhas na trilha velha. O lenhador Joaquim não volta para casa há três noites. A polícia diz que não há motivo para alarme.',
    );

  await gm.getByRole('button', { name: 'Mandar agora' }).click();
  await expect(gm.getByText('Guardados (1)')).toBeVisible();

  if (captureDir) {
    await gm.screenshot({ path: `${captureDir}/docs-gm-pc.png` });
  }

  // Abre em tela cheia na tela da jogadora (como a cutscene).
  const dialog = ana.getByRole('dialog', { name: 'Desaparecimento na Mata do Sabiá' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Gazeta do Vale');

  if (captureDir) {
    await ana.screenshot({ path: `${captureDir}/docs-player-overlay.png` });
  }

  await dialog.getByRole('button', { name: 'Fechar' }).click();
  await expect(dialog).toBeHidden();

  // Continua disponível na seção Documentos da jogadora.
  const received = ana.getByRole('list', { name: 'Documentos recebidos' });
  await expect(received.getByText('Desaparecimento na Mata do Sabiá')).toBeVisible();

  if (captureDir) {
    await ana.screenshot({ path: `${captureDir}/docs-player-pc.png` });
  }

  // Confere também a tela no celular (390×844) com o modelo Celular.
  await gm.getByRole('button', { name: 'Novo documento' }).click();
  await gm.getByRole('button', { name: 'Celular' }).click();
  await gm.getByLabel('Contato').fill('Número desconhecido');
  await gm
    .getByLabel('Texto')
    .fill('Você ouviu o rádio às 3h?\n> Quem é você?\nNão volte para a trilha hoje.');
  await gm.getByRole('button', { name: 'Guardar' }).click();
  await expect(gm.getByText('Guardados (2)')).toBeVisible();

  await gm.setViewportSize({ width: 390, height: 844 });
  if (captureDir) {
    await gm.screenshot({ path: `${captureDir}/docs-gm-mobile.png`, fullPage: true });
  }
});
