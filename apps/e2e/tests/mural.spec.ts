import { expect, test, type Locator, type Page } from '@playwright/test';
import { createCampaign, inviteLink, joinWithInvite, newDevice, startTable } from './helpers';

const captureDir = process.env.CAPTURE_DIR;
const capture = async (page: Page, name: string) => {
  if (captureDir) await page.screenshot({ path: `${captureDir}/mural-${name}.png` });
};

const PC = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

/** Nada passa da largura da tela. */
const fits = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );

const card = (page: Page, title: string) =>
  page.getByRole('list', { name: 'Cartões do mural' }).getByRole('button', {
    name: title,
    exact: true,
  });

/** Onde o cartão está no quadro, sem contar a posição e a ampliação de quem olha. */
const spot = (item: Locator) =>
  item.evaluate((element) => {
    const { left, top } = (element.closest('li') as HTMLElement).style;
    return `${left} ${top}`;
  });

async function drag(page: Page, from: Locator, to: { dx: number; dy: number }) {
  const box = await from.boundingBox();
  if (!box) throw new Error('cartão fora da tela');
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + to.dx / 2, start.y + to.dy / 2);
  await page.mouse.move(start.x + to.dx, start.y + to.dy);
  await page.mouse.up();
}

async function pinClue(page: Page, title: string, text: string, kind = 'Pista') {
  await page.getByRole('button', { name: 'Cartão', exact: true }).click();
  await page.getByRole('menuitem', { name: kind }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Título').fill(title);
  await dialog.getByLabel('Texto').fill(text);
  await page.keyboard.press('Escape');
  await expect(card(page, title)).toBeVisible();
}

/** Uma foto de verdade, para o app reduzir. */
async function photo(page: Page): Promise<Buffer> {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1000;
    const context = canvas.getContext('2d') as CanvasRenderingContext2D;
    const sky = context.createLinearGradient(0, 0, 0, 1000);
    sky.addColorStop(0, '#27384a');
    sky.addColorStop(1, '#b98a5a');
    context.fillStyle = sky;
    context.fillRect(0, 0, 1600, 1000);
    context.fillStyle = '#17130f';
    for (let i = 0; i < 40; i++) context.fillRect(i * 41, 420 + ((i * 97) % 200), 26, 600);
    return canvas.toDataURL('image/jpeg', 0.9).split(',')[1] as string;
  });
  return Buffer.from(base64, 'base64');
}

test('mural: a mesa monta junta, ao vivo e fora da sessão', async ({ browser }) => {
  const gm = await newDevice(browser);
  await gm.setViewportSize(PC);
  const ana = await newDevice(browser);
  await createCampaign(gm, 'O Segredo na Mata', 'Paulo');
  const campaignUrl = gm.url();
  await joinWithInvite(ana, await inviteLink(gm), 'Ana', 'Rita Vasques');
  await ana.setViewportSize(PHONE);

  // Antes da sessão, cada uma na sua cópia.
  await gm.getByRole('link', { name: 'Mural' }).click();
  await expect(gm.getByText('Mural vazio')).toBeVisible();
  await capture(gm, 'mestre-pc-vazio');
  await pinClue(gm, 'O barão mentiu', 'Disse que estava em casa, mas a carruagem saiu às 3h.');
  await capture(ana, 'jogadora-celular-mesa');
  await ana.getByRole('link', { name: 'Mural' }).click();
  await expect(ana.getByText(/^Sessão fechada/)).toBeVisible();
  await fits(ana);
  await capture(ana, 'jogadora-celular-vazio');
  await pinClue(ana, 'Pegadas na trilha', 'Descalças. Vão para a mata e não voltam.');
  await capture(ana, 'jogadora-celular-fechado');

  await ana.getByRole('link', { name: 'Mesa' }).click();
  await gm.goto(campaignUrl);
  await startTable(gm, ana, 'Ana');
  await gm.getByRole('link', { name: 'Mural' }).click();
  await ana.getByRole('link', { name: 'Mural' }).click();
  await expect(card(gm, 'Pegadas na trilha')).toBeVisible();
  await expect(card(ana, 'O barão mentiu')).toBeAttached();
  await expect(gm.getByText('Ao vivo: a sessão está aberta. 2 pessoas na mesa.')).toBeVisible();

  // A foto da jogadora aparece para o Mestre.
  await ana.getByLabel('Escolher imagem para o mural').setInputFiles({
    name: 'A porteira velha.jpg',
    mimeType: 'image/jpeg',
    buffer: await photo(ana),
  });
  await expect(ana.getByRole('dialog').getByLabel('Título')).toHaveValue('A porteira velha');
  await capture(ana, 'jogadora-celular-cartao');
  await ana.keyboard.press('Escape');
  await expect(card(gm, 'A porteira velha').locator('img')).toBeVisible();
  await pinClue(gm, 'Dona Marta', 'Benzedeira. Sabe mais do que conta.', 'Pessoa');

  // O Mestre arrasta e liga; a jogadora vê no mesmo lugar.
  await gm.getByRole('button', { name: 'Ver tudo' }).click();
  const before = await spot(card(gm, 'Dona Marta'));
  await drag(gm, card(gm, 'Dona Marta'), { dx: 150, dy: 120 });
  await expect.poll(() => spot(card(gm, 'Dona Marta'))).not.toBe(before);
  const after = await spot(card(gm, 'Dona Marta'));
  await expect.poll(() => spot(card(ana, 'Dona Marta'))).toBe(after);
  await expect(gm.getByRole('dialog')).toBeHidden();
  await gm.getByRole('button', { name: 'Ligar com fio' }).click();
  await card(gm, 'O barão mentiu').click();
  await card(gm, 'Dona Marta').click();
  await gm.getByLabel('O que liga os dois').fill('foi vê-la naquela noite');
  await gm.keyboard.press('Enter');
  await expect(ana.getByRole('button', { name: 'foi vê-la naquela noite' })).toBeAttached();
  await gm.getByRole('button', { name: 'Ver tudo' }).click();
  await capture(gm, 'mestre-pc-ao-vivo');
  await ana.getByRole('button', { name: 'Ver tudo' }).click();
  await fits(ana);
  await capture(ana, 'jogadora-celular-ao-vivo');

  // Um documento do Mestre, fixado a partir dele.
  await gm.getByRole('link', { name: 'Acervo' }).click();
  await gm.getByRole('button', { name: 'Ficha policial' }).click();
  await gm.getByLabel('Título').fill('Relatório da Trilha');
  await gm.getByLabel('Texto', { exact: true }).fill('Três desaparecidos desde agosto.');
  await gm.getByRole('button', { name: 'Mandar' }).click();
  await capture(gm, 'mestre-pc-fixar-documento');
  await gm.getByRole('menuitem', { name: 'Fixar no mural' }).click();
  await expect(gm.getByText('Fixado no mural.')).toBeVisible();
  await ana.getByRole('button', { name: 'Ver tudo' }).click();
  await card(ana, 'Relatório da Trilha').click();
  const reader = ana.getByRole('dialog', { name: 'Relatório da Trilha' });
  await expect(reader.getByText('Três desaparecidos desde agosto.')).toBeVisible();
  await reader.getByRole('button', { name: 'Fechar' }).click();

  // Com a sessão fechada, a mudança espera a próxima.
  await ana.getByRole('link', { name: 'Mesa' }).click();
  await ana.getByRole('button', { name: 'Sair da sessão' }).click();
  await ana.getByRole('link', { name: 'Mural' }).click();
  await ana.getByRole('button', { name: 'Opções de Pegadas na trilha' }).click();
  await ana.getByRole('menuitem', { name: 'Tirar do mural' }).click();
  await ana.getByRole('button', { name: 'Tirar', exact: true }).click();
  await expect(card(ana, 'Pegadas na trilha')).toBeHidden();
  await gm.getByRole('link', { name: 'Mural' }).click();
  await expect(card(gm, 'Pegadas na trilha')).toBeVisible();
  await ana.getByRole('link', { name: 'Mesa' }).click();
  await ana.getByRole('button', { name: 'Entrar na sessão' }).click();
  await expect(card(gm, 'Pegadas na trilha')).toBeHidden();

  // As mesmas telas no outro tamanho.
  await ana.setViewportSize(PC);
  await ana.getByRole('link', { name: 'Mural' }).click();
  await ana.getByRole('button', { name: 'Ver tudo' }).click();
  await capture(ana, 'jogadora-pc-ao-vivo');
  await ana.getByRole('link', { name: 'Documentos' }).click();
  await capture(ana, 'jogadora-pc-documentos');
  await gm.setViewportSize(PHONE);
  await gm.getByRole('button', { name: 'Ver tudo' }).click();
  await fits(gm);
  await capture(gm, 'mestre-celular-ao-vivo');
  await card(gm, 'Dona Marta').click();
  await capture(gm, 'mestre-celular-cartao');
});

test('mural: fixa uma anotação da ficha', async ({ browser }) => {
  const gm = await newDevice(browser);
  const ana = await newDevice(browser);
  await ana.setViewportSize(PHONE);
  await createCampaign(gm, 'O Segredo na Mata', 'Paulo');
  await joinWithInvite(ana, await inviteLink(gm), 'Ana', 'Rita Vasques');
  await ana.getByRole('link', { name: 'Minha ficha' }).click();
  await ana.getByRole('tab', { name: 'Anotações' }).click();
  await ana.getByRole('button', { name: 'Anotação', exact: true }).click();
  const note = ana.getByRole('dialog');
  await note.getByLabel('Título', { exact: true }).fill('O símbolo na árvore');
  await note.getByRole('textbox', { name: 'Texto' }).click();
  await ana.keyboard.type('Igual ao do anel do barão.');
  await fits(ana);
  await capture(ana, 'anotacao-celular');
  // Fixa o que está escrito agora, mesmo sem ter dado tempo de salvar.
  await note.getByRole('button', { name: 'Fixar no mural' }).click();
  await expect(ana.getByText(/^Fixado no mural\./)).toBeVisible();
  await ana.keyboard.press('Escape');
  await capture(ana, 'anotacoes-celular');
  await ana.goBack();
  await ana.getByRole('link', { name: 'Mural' }).click();
  await expect(card(ana, 'O símbolo na árvore')).toContainText('Igual ao do anel do barão.');
});

test('mural: fixa uma imagem da galeria e abre o quadro nela', async ({ browser }) => {
  const gm = await newDevice(browser);
  await gm.setViewportSize(PC);
  await createCampaign(gm, 'O Segredo na Mata', 'Paulo');
  await gm.getByRole('link', { name: 'Mural' }).click();
  for (const title of ['O barão mentiu', 'Pegadas na trilha', 'A carruagem']) {
    await pinClue(gm, title, 'Uma pista para o quadro.');
  }
  await gm.getByRole('link', { name: 'Acervo' }).click();
  await gm.getByRole('tab', { name: 'Imagens' }).click();
  await gm.getByLabel('Escolher imagem').setInputFiles({
    name: 'A mata.jpg',
    mimeType: 'image/jpeg',
    buffer: await photo(gm),
  });
  await gm.getByLabel('Legenda (opcional)').fill('Ninguém entra depois das seis.');
  await gm.getByRole('button', { name: 'Adicionar', exact: true }).click();
  await gm.getByRole('button', { name: 'Ver A mata' }).click();
  await expect(gm.getByRole('dialog', { name: 'A mata' }).getByRole('img')).toBeVisible();
  await capture(gm, 'imagem-aberta-pc');
  await gm.getByRole('button', { name: 'Fixar no mural' }).click();
  await expect(card(gm, 'A mata')).toBeInViewport();
  await expect(card(gm, 'A mata').locator('img')).toBeVisible();
  await expect(card(gm, 'A mata')).toContainText('Ninguém entra depois das seis.');
  await capture(gm, 'imagem-fixada-pc');

  // De novo pela galeria, no celular: o mesmo cartão, e o quadro abre nele.
  await gm.setViewportSize(PHONE);
  await gm.getByRole('button', { name: /^Mais/ }).click();
  await gm.getByRole('menuitem', { name: 'Acervo' }).click();
  await gm.getByRole('button', { name: 'Ver A mata' }).click();
  await expect(gm.getByRole('button', { name: 'Ver no mural' })).toBeVisible();
  await capture(gm, 'imagem-aberta-celular');
  await gm.getByRole('button', { name: 'Ver no mural' }).click();
  await expect(card(gm, 'A mata')).toBeInViewport();
  await expect(card(gm, 'A mata')).toHaveCount(1);
  await fits(gm);
  await capture(gm, 'imagem-fixada-celular');
});
