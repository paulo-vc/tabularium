import { expect, test } from '@playwright/test';
import { befriend, createCampaign, newDevice, signUpForFriends } from './helpers';

test('duas pessoas viram amigas e uma chama a outra para a mesa', async ({ browser }) => {
  const [gm, player] = [await newDevice(browser), await newDevice(browser)];
  await signUpForFriends(gm, 'Paulo');
  const code = await signUpForFriends(player, 'Ana');
  await befriend(gm, player, code);
  await expect(gm.getByRole('listitem').filter({ hasText: 'Ana' })).toContainText('No app agora');
  await expect(player.getByRole('listitem').filter({ hasText: 'Paulo' })).toContainText(
    'No app agora',
  );

  await createCampaign(gm, 'Mesa de Sábado');
  await gm.getByRole('button', { name: 'Iniciar sessão' }).click();
  await gm.getByRole('button', { name: 'Convidar jogadores' }).click();
  const row = gm.getByRole('dialog').getByRole('listitem').filter({ hasText: 'Ana' });
  await row.getByRole('button', { name: 'Convidar' }).click();
  await expect(row).toContainText('Convite enviado');

  // Noutra tela, um aviso; no Início, o convite.
  await player.getByRole('button', { name: 'Ver', exact: true }).click();
  const invite = player.getByRole('region', { name: 'Convite de Paulo' });
  await expect(invite).toContainText('Mesa de Sábado');
  await invite.getByRole('link', { name: 'Entrar' }).click();
  await player.getByRole('button', { name: 'Entrar na campanha' }).click();
  await expect(player).toHaveURL(/#\/campanhas\/[\w-]+$/);
  await player.getByLabel('Crie sua ficha').fill('Lia');
  await player.getByRole('button', { name: 'Criar', exact: true }).click();
  await player.getByRole('button', { name: 'Entrar na sessão' }).click();
  await expect(row).toContainText('Na mesa');
  await expect(row).toContainText('Já está na mesa');
  await player.goto('#/');
  await expect(invite).toBeHidden();
});

test('o pedido e o convite esperam o app da outra pessoa abrir', async ({ browser }) => {
  const [gm, player] = [await newDevice(browser), await newDevice(browser)];
  await signUpForFriends(gm, 'Paulo');
  const code = await signUpForFriends(player, 'Ana');
  await player.goto('about:blank');
  await gm.getByLabel('Código da pessoa').fill(code);
  await gm.getByRole('button', { name: 'Enviar pedido' }).click();
  await expect(gm.getByRole('listitem').filter({ hasText: code })).toContainText('Pedido enviado');

  await player.goto('/#/amigos');
  await player.getByRole('button', { name: 'Aceitar' }).click();
  await expect(gm.getByRole('listitem').filter({ hasText: 'Ana' })).toContainText('No app agora');
  await player.goto('about:blank');
  await expect(gm.getByRole('listitem').filter({ hasText: 'Ana' })).toContainText('Visto há');

  await createCampaign(gm, 'Mesa de Sábado');
  await gm.goto('#/amigos');
  await gm.getByRole('button', { name: 'Convidar', exact: true }).click();
  await expect(gm.getByText('Convite enviado')).toBeVisible();
  await player.goto('/');
  const invite = player.getByRole('region', { name: 'Convite de Paulo' });
  await expect(invite).toContainText('Mesa de Sábado');
  await invite.getByRole('button', { name: 'Agora não' }).click();
  await expect(invite).toBeHidden();

  // Remover tira das duas listas.
  await gm.getByRole('button', { name: 'Mais opções de Ana' }).click();
  await gm.getByRole('menuitem', { name: 'Remover amigo' }).click();
  await gm.getByRole('button', { name: 'Remover', exact: true }).click();
  await player.goto('#/amigos');
  await expect(player.getByText('Nenhum amigo ainda.')).toBeVisible();
});
