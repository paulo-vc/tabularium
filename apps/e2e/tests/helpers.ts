import { expect, type Browser, type Page } from '@playwright/test';

/**
 * Um aparelho: contexto de navegador próprio (banco, ID do dispositivo e sessão separados),
 * como o computador do Mestre e o celular de um jogador.
 */
export async function newDevice(browser: Browser): Promise<Page> {
  const context = await browser.newContext();
  return context.newPage();
}

/** O app do Android: a versão do celular, que só joga (`isPhoneApp`). */
export async function newPhone(
  browser: Browser,
  viewport = { width: 390, height: 844 },
): Promise<Page> {
  const context = await browser.newContext({ viewport, hasTouch: true });
  await context.addInitScript(() => localStorage.setItem('tabula:celular', '1'));
  return context.newPage();
}

/** Abre a página Amigos pela primeira vez e dá um nome. @returns o código do aparelho. */
export async function signUpForFriends(page: Page, name: string): Promise<string> {
  await page.goto('#/amigos');
  await page.getByLabel('Como os amigos verão você').fill(name);
  await page.getByRole('button', { name: 'Continuar' }).click();
  return (await page.getByLabel('Seu código').innerText()).trim();
}

/** `asker` pede pelo código de `other`, que aceita. */
export async function befriend(asker: Page, other: Page, code: string) {
  await asker.getByLabel('Código da pessoa').fill(code);
  await asker.getByRole('button', { name: 'Enviar pedido' }).click();
  await other.getByRole('button', { name: 'Aceitar' }).click();
  // Na lista de quem pediu, o pedido vira o amigo, com a presença dele.
  await expect(asker.getByRole('listitem').filter({ hasText: code })).toBeHidden();
  await expect(asker.getByText('No app agora')).toBeVisible();
}

/** O Mestre cria a campanha (D&D 5e, o sistema padrão) e fica na página dela. */
export async function createCampaign(gm: Page, name = 'A Mina Perdida', gmName = 'Paulo') {
  await gm.goto('#/campanhas');
  await gm.getByRole('button', { name: 'Nova campanha' }).click();
  await gm.getByLabel('Nome da campanha').fill(name);
  await gm.getByLabel('Seu nome (como os jogadores verão)').fill(gmName);
  await gm.getByRole('button', { name: 'Criar campanha' }).click();
  await expect(gm).toHaveURL(/#\/campanhas\/[\w-]+$/);
}

/** O link de convite que o Mestre copia e manda no grupo. */
export async function inviteLink(gm: Page): Promise<string> {
  await gm.getByRole('button', { name: 'Convidar jogadores' }).click();
  // A área de transferência é uma só para todos os testes em paralelo: aqui, uma da página.
  await gm.evaluate(() => {
    navigator.clipboard.writeText = async (text) => {
      document.documentElement.dataset.copiado = text;
    };
  });
  await gm.getByRole('button', { name: 'Copiar link' }).click();
  const html = gm.locator('html');
  await expect(html).toHaveAttribute('data-copiado', /#\/convite\//);
  await gm.keyboard.press('Escape');
  await expect(gm.getByRole('dialog')).toBeHidden();
  return (await html.getAttribute('data-copiado')) ?? '';
}

/** O jogador abre o convite, entra na campanha e cria a ficha vinculada. */
export async function joinWithInvite(
  player: Page,
  link: string,
  playerName: string,
  character: string,
) {
  await player.goto(link);
  await player.getByLabel('Seu nome (como o Mestre verá)').fill(playerName);
  await player.getByRole('button', { name: 'Entrar na campanha' }).click();
  await player.getByLabel('Crie sua ficha').fill(character);
  await player.getByRole('button', { name: 'Criar', exact: true }).click();
  await expect(player.getByRole('link', { name: 'Abrir ficha' })).toBeVisible();
}

/** Mestre com a sessão aberta e o jogador conectado a ela (vendo o próprio status). */
export async function startTable(gm: Page, player: Page, playerName: string) {
  await gm.getByRole('button', { name: 'Iniciar sessão' }).click();
  await player.getByRole('button', { name: 'Entrar na sessão' }).click();
  await expect(player.getByText(/Conectado\./)).toBeVisible();
  await expect(gm.getByRole('article', { name: `Jogador ${playerName}` })).toBeVisible();
}
