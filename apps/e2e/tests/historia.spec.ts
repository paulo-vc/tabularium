import { expect, test } from '@playwright/test';
import { createCampaign, newDevice } from './helpers';

/**
 * O editor das notas num navegador de verdade: o jsdom dos testes de unidade não digita num
 * `contenteditable`.
 */
test('história: escreve já formatado, liga notas, e nada do texto se perde', async ({
  browser,
}) => {
  const gm = await newDevice(browser);
  await createCampaign(gm);
  await gm.getByRole('link', { name: 'História' }).click();
  await expect(gm).toHaveURL(/\/historia$/);

  // A busca rápida cria a nota, que abre com o cursor no título.
  const create = async (title: string) => {
    await gm.keyboard.press('Control+o');
    await gm.getByRole('combobox', { name: 'Nome da nota' }).fill(title);
    await gm.getByRole('option', { name: `Criar "${title}"` }).click();
    await expect(gm.getByRole('article', { name: title })).toBeVisible();
  };
  await create('Dona Marta');
  await create('Sessão 1');

  const text = gm.getByRole('textbox', { name: 'Texto' });
  await text.click();
  await gm.keyboard.type('- [ ] Separar o **mapa**');
  await gm.keyboard.press('Enter');
  await gm.keyboard.type('Imprimir a carta');
  // Enter numa tarefa vazia sai da lista.
  await gm.keyboard.press('Enter');
  await gm.keyboard.press('Enter');
  await gm.keyboard.type('Falar com [[marta');
  await gm.getByRole('option', { name: /Dona Marta/ }).click();
  await gm.keyboard.type('.');
  await expect(text.getByRole('checkbox')).toHaveCount(2);
  await expect(text).not.toContainText('**');

  // Como um ditado ou o colar do teclado do Android: várias linhas de uma vez, e de novo depois
  // de uma tabela já desenhada.
  await gm.keyboard.insertText('\n\n| Quem | Quer |\n| --- | --- |\n| Marta | Fugir |\n\nMeio');
  await expect(text.getByRole('table')).toBeVisible();
  await gm.keyboard.insertText('\n\nFim');
  await text.getByRole('checkbox').first().check();

  // Ler o capítulo, o grafo e voltar: o que foi escrito continua lá, linha por linha.
  await gm.getByRole('tab', { name: 'Grafo' }).click();
  await gm.getByRole('button', { name: 'Dona Marta, 1 ligação' }).click();
  const marta = gm.getByRole('dialog', { name: 'Dona Marta' });
  await expect(marta.getByRole('region', { name: 'Citada em' })).toContainText('Sessão 1');
  await gm.keyboard.press('Escape');
  await gm.goBack();
  await expect(gm.getByRole('article', { name: 'Sessão 1' })).toBeVisible();

  const lines = text.locator('.cm-line');
  await expect(lines).toHaveText([
    'Separar o mapa',
    'Imprimir a carta',
    'Falar com Dona Marta.',
    '',
    /Quem.*Quer.*Marta.*Fugir/s,
    '',
    'Meio',
    '',
    'Fim',
  ]);
  await expect(text.getByRole('checkbox').first()).toBeChecked();
});
