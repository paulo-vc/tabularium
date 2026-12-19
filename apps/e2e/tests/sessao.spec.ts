import { expect, test } from '@playwright/test';
import { createCampaign, inviteLink, joinWithInvite, newDevice, startTable } from './helpers';

test.describe('mesa ao vivo, de ponta a ponta', () => {
  test('convite, sessão e a ficha da jogadora mudando no painel do Mestre', async ({ browser }) => {
    const gm = await newDevice(browser);
    const player = await newDevice(browser);

    await createCampaign(gm);
    await joinWithInvite(player, await inviteLink(gm), 'Ana', 'Lia');
    await startTable(gm, player, 'Ana');

    const card = gm.getByRole('article', { name: 'Jogador Ana' });
    await expect(card.getByText('Lia', { exact: true })).toBeVisible();
    await expect(card.getByRole('meter', { name: 'Pontos de Vida: 10 de 10' })).toBeVisible();

    // A jogadora toma 4 de dano na própria ficha; o Mestre vê na hora.
    await player.getByRole('link', { name: 'Abrir ficha' }).click();
    const vitals = player.getByRole('region', { name: 'Resumo do personagem' });
    await vitals.getByLabel('Quanto de Pontos de Vida').fill('4');
    await vitals.getByRole('button', { name: 'Dano' }).click();
    await expect(card.getByRole('meter', { name: 'Pontos de Vida: 6 de 10' })).toBeVisible();

    // Uma condição marcada no painel fixo também chega.
    await vitals.getByRole('button', { name: 'Condições' }).click();
    await player
      .getByRole('dialog', { name: 'Condições' })
      .getByRole('button', { name: 'Envenenado' })
      .click();
    await expect(card.getByText('Envenenado')).toBeVisible();
  });

  test('o Mestre altera a ficha da jogadora, e ela vê a mudança', async ({ browser }) => {
    const gm = await newDevice(browser);
    const player = await newDevice(browser);
    await createCampaign(gm);
    await joinWithInvite(player, await inviteLink(gm), 'Ana', 'Lia');
    await startTable(gm, player, 'Ana');
    await player.getByRole('link', { name: 'Abrir ficha' }).click();

    await gm.getByRole('link', { name: 'Abrir ficha de Lia' }).click();
    const strength = gm.getByRole('textbox', { name: 'Força' });
    await strength.fill('18');
    await strength.blur();

    await expect(player.getByRole('textbox', { name: 'Força' })).toHaveValue('18');
    await expect(player.getByRole('status', { name: 'Mod. Força' })).toHaveText('+4');
  });

  test('anotações da ficha: o Mestre só vê as que a jogadora mostra', async ({ browser }) => {
    const gm = await newDevice(browser);
    const player = await newDevice(browser);
    await createCampaign(gm);
    await joinWithInvite(player, await inviteLink(gm), 'Ana', 'Lia');
    await startTable(gm, player, 'Ana');
    await player.getByRole('link', { name: 'Abrir ficha' }).click();
    await player.getByRole('tab', { name: 'Anotações' }).click();

    const write = async (title: string, text: string) => {
      await player.getByRole('button', { name: 'Anotação', exact: true }).click();
      const note = player.getByRole('dialog');
      await note.getByRole('textbox', { name: 'Título' }).fill(title);
      await player.keyboard.press('Enter');
      await expect(note.getByRole('textbox', { name: 'Texto' })).toBeFocused();
      await player.keyboard.type(text);
      // Com a lista de sugestões do `[[` ainda aberta, o primeiro Esc fecha só a lista.
      await expect(async () => {
        await player.keyboard.press('Escape');
        await expect(note).toBeHidden({ timeout: 1000 });
      }).toPass();
    };
    await write('Plano secreto', 'Fugir com o **ouro**');
    await write('O anel', 'Brilha perto da [[Plano secreto]]');

    const ring = player.getByRole('listitem').filter({ hasText: 'O anel' });
    await expect(ring).toContainText('Só eu');
    await ring.getByRole('button', { name: 'Mostrar ao Mestre' }).click();
    await expect(ring).toContainText('Mestre vê');

    await gm.getByRole('link', { name: 'Abrir ficha de Lia' }).click();
    await gm.getByRole('tab', { name: 'Anotações' }).click();
    const seen = gm.getByRole('region', { name: 'Anotações' });
    await expect(seen.getByRole('listitem')).toHaveCount(1);
    await expect(seen).toContainText('O anel');

    await ring.getByRole('button', { name: 'Esconder do Mestre' }).click();
    await expect(seen).toBeHidden();

    // Guardadas na ficha: continuam lá ao abrir de novo.
    await player.reload();
    await player.getByRole('tab', { name: 'Anotações' }).click();
    await expect(player.getByRole('listitem').filter({ hasText: 'Fugir' })).toContainText(
      'Fugir com o ouro',
    );
  });

  test('rolagens aparecem para a mesa; a secreta do Mestre, não', async ({ browser }) => {
    const gm = await newDevice(browser);
    const player = await newDevice(browser);
    await createCampaign(gm);
    await joinWithInvite(player, await inviteLink(gm), 'Ana', 'Lia');
    await startTable(gm, player, 'Ana');

    // 1d1+4 sempre dá 5: o resultado é conhecido sem depender do sorteio.
    const gmLog = gm.getByRole('list', { name: 'Registro de rolagens' });
    await gm.getByLabel('Rolagem livre').fill('1d1+4');
    await gm.getByLabel('Rolagem livre').press('Enter');
    await expect(gmLog.getByRole('listitem').first()).toContainText('5');

    const playerLog = player.getByRole('list', { name: 'Registro de rolagens' });
    await expect(playerLog.getByRole('listitem').first()).toContainText('Paulo');
    await expect(playerLog.getByRole('listitem').first()).toContainText('5');

    await gm.getByLabel('Rolagem livre').fill('1d1+10');
    await gm.getByRole('checkbox', { name: 'Secreta' }).check();
    await gm.getByLabel('Rolagem livre').press('Enter');
    await expect(gmLog.getByRole('listitem').first()).toContainText('11');
    // Uma rolagem pública depois prova que a secreta teria tido tempo de chegar.
    await gm.getByRole('checkbox', { name: 'Secreta' }).uncheck();
    await gm.getByLabel('Rolagem livre').fill('1d1+20');
    await gm.getByLabel('Rolagem livre').press('Enter');
    await expect(playerLog.getByRole('listitem').first()).toContainText('21');
    await expect(playerLog).not.toContainText('1d1 + 10');
  });

  test('dados lacrados: o Mestre pede, só a jogadora vê o resultado, e ele revela', async ({
    browser,
  }) => {
    const gm = await newDevice(browser);
    const player = await newDevice(browser);
    await createCampaign(gm);
    await joinWithInvite(player, await inviteLink(gm), 'Ana', 'Lia');
    await startTable(gm, player, 'Ana');

    await gm.getByRole('button', { name: 'Pedir rolagem' }).first().click();
    await gm.getByRole('combobox', { name: 'Teste' }).click();
    await gm.getByRole('option', { name: 'Furtividade' }).click();
    await gm.getByRole('button', { name: 'Pedir a 1 jogador' }).click();

    // A jogadora rola pelo cartão do pedido; só ela vê o número.
    const request = player.getByRole('region', { name: 'Rolagem pedida: Furtividade (Des)' });
    await request.getByRole('button', { name: /Rolar Furtividade/ }).click();
    await expect(request).toContainText('Esperando o Mestre revelar.');
    const sealed = player.getByRole('list', { name: 'Rolagens lacradas' }).getByRole('listitem');
    await expect(sealed).toContainText('só você vê');
    // O número no selo é o primeiro do item.
    const total = /\d+/.exec(await sealed.innerText())?.[0];
    expect(total).toBeDefined();

    const panel = gm.getByRole('list', { name: 'Quem rola Furtividade (Des)' });
    await expect(panel).toContainText('Lacrada');
    await expect(gm.getByRole('list', { name: 'Registro de rolagens' })).toHaveCount(0);

    await gm.getByRole('button', { name: 'Revelar a rolagem de Lia' }).first().click();
    const gmLog = gm.getByRole('list', { name: 'Registro de rolagens' });
    await expect(gmLog.getByRole('listitem').first()).toContainText('conferida com o lacre');
    await expect(gmLog.getByRole('listitem').first()).toContainText(total ?? '?');
    await expect(panel).not.toContainText('Lacrada');
    await expect(player.getByRole('list', { name: 'Rolagens lacradas' })).toHaveCount(0);
  });

  test('combate: a ordem chega à jogadora sem o inimigo oculto, e ela vê a própria vez', async ({
    browser,
  }) => {
    const gm = await newDevice(browser);
    const player = await newDevice(browser);
    await createCampaign(gm);
    await joinWithInvite(player, await inviteLink(gm), 'Ana', 'Lia');
    await startTable(gm, player, 'Ana');

    await gm.getByRole('button', { name: 'Iniciar combate' }).click();
    const lia = gm.getByRole('textbox', { name: 'Iniciativa de Lia' });
    await lia.fill('14');
    await lia.press('Enter');
    await gm.getByRole('textbox', { name: 'Criatura' }).fill('Emboscada');
    await gm.getByRole('textbox', { name: 'Iniciativa', exact: true }).fill('18');
    await gm.getByRole('checkbox', { name: 'Oculto' }).check();
    await gm.getByRole('button', { name: 'Adicionar', exact: true }).click();
    await gm.getByRole('button', { name: 'Começar' }).click();

    const playerOrder = player.getByRole('list', { name: 'Ordem de turno' });
    await expect(player.getByText('Vez do Mestre.')).toBeVisible();
    await expect(playerOrder.getByRole('listitem')).toHaveCount(1);
    await expect(playerOrder).not.toContainText('Emboscada');

    await gm.getByRole('button', { name: 'Próximo turno' }).click();
    await expect(player.getByText('É a sua vez!').first()).toBeVisible();
    // A faixa grande no topo, em qualquer tela (aqui, a da campanha).
    const banner = player.getByRole('alert').filter({ hasText: 'É a sua vez!' });
    await expect(banner).toContainText('Rodada 1');
    await expect(playerOrder.getByRole('listitem').first()).toHaveAttribute('aria-current', 'step');
  });

  test('a jogadora que entra depois, no meio do combate, recebe a ordem atual', async ({
    browser,
  }) => {
    const gm = await newDevice(browser);
    const ana = await newDevice(browser);
    const bia = await newDevice(browser);
    await createCampaign(gm);
    const link = await inviteLink(gm);
    await joinWithInvite(ana, link, 'Ana', 'Lia');
    await joinWithInvite(bia, link, 'Bia', 'Mira');
    await startTable(gm, ana, 'Ana');

    await gm.getByRole('button', { name: 'Iniciar combate' }).click();
    await gm.getByRole('button', { name: 'Começar' }).click();
    await expect(ana.getByText('É a sua vez!').first()).toBeVisible();

    await bia.getByRole('button', { name: 'Entrar na sessão' }).click();
    await expect(bia.getByRole('list', { name: 'Ordem de turno' })).toContainText('Lia');
    await expect(bia.getByText('Vez de Lia.')).toBeVisible();
  });

  test('recarregar a página no meio da sessão retoma a mesa dos dois lados', async ({
    browser,
  }) => {
    const gm = await newDevice(browser);
    const player = await newDevice(browser);
    await createCampaign(gm);
    await joinWithInvite(player, await inviteLink(gm), 'Ana', 'Lia');
    await startTable(gm, player, 'Ana');
    const card = gm.getByRole('article', { name: 'Jogador Ana' });

    await player.reload();
    await expect(player.getByText(/Conectado\./)).toBeVisible();

    await gm.reload();
    await expect(card.getByText('Online')).toBeVisible();

    // A sincronização continua depois das duas recargas.
    await player.getByRole('link', { name: 'Abrir ficha' }).click();
    const vitals = player.getByRole('region', { name: 'Resumo do personagem' });
    await vitals.getByLabel('Quanto de Pontos de Vida').fill('3');
    await vitals.getByRole('button', { name: 'Dano' }).click();
    await expect(card.getByRole('meter', { name: 'Pontos de Vida: 7 de 10' })).toBeVisible();
  });

  test('a jogadora rola a iniciativa pela ficha e o valor entra na ordem do Mestre', async ({
    browser,
  }) => {
    const gm = await newDevice(browser);
    const player = await newDevice(browser);
    await createCampaign(gm);
    await joinWithInvite(player, await inviteLink(gm), 'Ana', 'Lia');
    await startTable(gm, player, 'Ana');

    await gm.getByRole('button', { name: 'Iniciar combate' }).click();
    // D&D com Destreza 10: a rolagem é só o d20.
    await player.getByRole('button', { name: 'Rolar iniciativa (1d20)' }).click();

    const playerLog = player.getByRole('list', { name: 'Registro de rolagens' });
    await expect(playerLog.getByRole('listitem').first()).toContainText('Iniciativa');
    const total = (
      await playerLog.getByRole('listitem').first().locator('span').first().textContent()
    )?.trim();
    expect(Number(total)).toBeGreaterThanOrEqual(1);
    await expect(gm.getByRole('textbox', { name: 'Iniciativa de Lia' })).toHaveValue(String(total));
  });

  test('o diário compartilhado chega à jogadora; as notas do Mestre, não', async ({ browser }) => {
    const gm = await newDevice(browser);
    const player = await newDevice(browser);
    await createCampaign(gm);
    await joinWithInvite(player, await inviteLink(gm), 'Ana', 'Lia');
    await startTable(gm, player, 'Ana');

    await gm.getByRole('link', { name: /História/ }).click();
    await gm.getByRole('tab', { name: 'Diário' }).click();
    const write = async (title: string, text: string, shared: boolean) => {
      await gm.getByRole('button', { name: 'Nova entrada' }).click();
      const dialog = gm.getByRole('dialog', { name: 'Nova entrada' });
      await dialog.getByLabel('Título').fill(title);
      await dialog.getByLabel('Texto').fill(text);
      const share = dialog.getByRole('checkbox', { name: 'Compartilhar com a mesa' });
      if ((await share.getAttribute('aria-checked')) !== String(shared)) await share.click();
      await dialog.getByRole('button', { name: 'Salvar' }).click();
      await expect(dialog).toBeHidden();
    };
    await write('Sessão 1', 'A mesa chegou à mina.', true);
    await write('O vilão é o prefeito', 'Não contar ainda.', false);

    const diary = player.getByRole('list', { name: 'Entradas do diário' });
    await expect(diary).toContainText('Sessão 1');
    await expect(diary).toContainText('A mesa chegou à mina.');
    await expect(diary).not.toContainText('prefeito');
  });

  test('cutscene: o Mestre mostra uma imagem e a jogadora a vê em tela cheia', async ({
    browser,
  }) => {
    const gm = await newDevice(browser);
    const player = await newDevice(browser);
    await createCampaign(gm);
    await joinWithInvite(player, await inviteLink(gm), 'Ana', 'Lia');
    await startTable(gm, player, 'Ana');

    // Uma imagem de verdade (PNG): uma captura da própria tela. A redução (canvas → WebP)
    // e o IndexedDB são os do navegador.
    const png = await gm.screenshot();
    await gm.getByRole('link', { name: /Acervo/ }).click();
    await gm.getByRole('tab', { name: /Imagens/ }).click();
    await gm.getByLabel('Escolher imagem').setInputFiles({
      name: 'mapa-da-mina.png',
      mimeType: 'image/png',
      buffer: png,
    });
    const dialog = gm.getByRole('dialog', { name: 'Adicionar imagem' });
    await dialog.getByLabel('Nome').fill('Mapa da mina');
    await dialog.getByLabel('Legenda (opcional)').fill('O túnel norte está marcado.');
    await dialog.getByRole('button', { name: 'Adicionar', exact: true }).click();
    await gm.getByRole('button', { name: 'Mostrar Mapa da mina à mesa' }).click();

    const overlay = player.getByRole('dialog', { name: 'Mapa da mina' });
    await expect(overlay.getByRole('img')).toBeVisible();
    // A imagem chegou inteira e o navegador a decodificou (largura real > 0).
    await expect
      .poll(() => overlay.getByRole('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    await expect(overlay).toContainText('O túnel norte está marcado.');

    await gm.getByRole('button', { name: 'Parar de mostrar' }).click();
    await expect(overlay).toBeHidden();
  });

  test('chat: a mesa conversa, e o sussurro chega só a quem foi mandado', async ({ browser }) => {
    const gm = await newDevice(browser);
    const ana = await newDevice(browser);
    const bia = await newDevice(browser);
    await createCampaign(gm);
    const link = await inviteLink(gm);
    await joinWithInvite(ana, link, 'Ana', 'Lia');
    await joinWithInvite(bia, link, 'Bia', 'Mira');
    await startTable(gm, ana, 'Ana');
    await bia.getByRole('button', { name: 'Entrar na sessão' }).click();
    // Na mesa redonda, o card ao lado é o do lugar escolhido.
    await gm
      .getByRole('group', { name: 'Lugares da mesa' })
      .getByRole('button', { name: /^Mira, (conectado|ficha mudou)$/ })
      .click();
    await expect(
      gm.getByRole('article', { name: 'Jogador Bia' }).getByText('Online'),
    ).toBeVisible();

    const open = async (page: typeof gm) => {
      await page.getByRole('button', { name: /Abrir chat/ }).click();
      return page.getByRole('region', { name: 'Chat da sessão' });
    };
    const gmChat = await open(gm);
    const anaChat = await open(ana);
    const biaChat = await open(bia);

    await gmChat.getByLabel('Falar como').fill('Taverneiro');
    await gmChat.getByLabel('Mensagem').fill('Bem-vindos à Taverna do Javali!');
    await gmChat.getByLabel('Mensagem').press('Enter');
    await expect(anaChat).toContainText('Taverneiro (Paulo): Bem-vindos à Taverna do Javali!');
    await expect(biaChat).toContainText('Bem-vindos à Taverna do Javali!');

    await anaChat.getByRole('button', { name: 'Como Lia' }).click();
    await anaChat.getByLabel('Mensagem').fill('/me pede uma caneca');
    await anaChat.getByLabel('Mensagem').press('Enter');
    await expect(biaChat).toContainText('Lia pede uma caneca (Ana)');
    await expect(gmChat).toContainText('Lia pede uma caneca (Ana)');

    await anaChat.getByRole('button', { name: 'Como Lia' }).click();
    await anaChat.getByLabel('Para').selectOption({ label: 'Sussurro: Paulo' });
    await anaChat.getByLabel('Mensagem').fill('Desconfio do taverneiro.');
    await anaChat.getByLabel('Mensagem').press('Enter');
    await expect(gmChat).toContainText('Ana: Desconfio do taverneiro.');
    // Uma mensagem pública depois prova que o sussurro teria tido tempo de chegar à Bia.
    await gmChat.getByLabel('Falar como').fill('');
    await gmChat.getByLabel('Mensagem').fill('/r 1d1+4 Teste');
    await gmChat.getByLabel('Mensagem').press('Enter');
    await expect(biaChat).toContainText('Paulo · Teste');
    await expect(biaChat).not.toContainText('Desconfio');

    // Entre jogadoras, o sussurro vai cifrado: chega à Bia, e o Mestre não o vê.
    await anaChat.getByLabel('Para').selectOption({ label: 'Sussurro: Bia' });
    await anaChat.getByLabel('Mensagem').fill('Vamos sair pelos fundos.');
    await anaChat.getByLabel('Mensagem').press('Enter');
    await expect(biaChat).toContainText('Ana: Vamos sair pelos fundos.');
    await gmChat.getByLabel('Mensagem').fill('/r 1d1+4 Outro teste');
    await gmChat.getByLabel('Mensagem').press('Enter');
    await expect(anaChat).toContainText('Paulo · Outro teste');
    await expect(gmChat).not.toContainText('fundos');
  });

  test('retrato: a jogadora escolhe um retrato e o Mestre o vê no card', async ({ browser }) => {
    const gm = await newDevice(browser);
    const player = await newDevice(browser);
    await createCampaign(gm);
    await joinWithInvite(player, await inviteLink(gm), 'Ana', 'Lia');
    await startTable(gm, player, 'Ana');

    await player.getByRole('link', { name: 'Abrir ficha' }).click();
    // Uma imagem de verdade (PNG): a redução (canvas → WebP, até 384 px) é a do navegador.
    await player.getByLabel('Arquivo do retrato').setInputFiles({
      name: 'lia.png',
      mimeType: 'image/png',
      buffer: await player.screenshot(),
    });
    const own = player.getByRole('img', { name: 'Retrato de Lia' });
    await expect(own).toHaveAttribute('src', /^data:image\/webp;base64,/);

    const card = gm.getByRole('article', { name: 'Jogador Ana' });
    const portrait = card.getByRole('img', { name: 'Retrato de Lia' });
    await expect(portrait).toBeVisible();
    const size = await portrait.evaluate((img: HTMLImageElement) => [
      img.naturalWidth,
      img.naturalHeight,
    ]);
    expect(Math.max(...size)).toBeLessThanOrEqual(384);
    expect(Math.min(...size)).toBeGreaterThan(0);
  });

  test('capa: o Mestre escolhe a capa e a jogadora a recebe na sessão', async ({ browser }) => {
    const gm = await newDevice(browser);
    const player = await newDevice(browser);
    await createCampaign(gm);
    await joinWithInvite(player, await inviteLink(gm), 'Ana', 'Lia');
    await startTable(gm, player, 'Ana');

    await gm.getByRole('link', { name: /Ajustes/ }).click();
    await gm.getByLabel('Arquivo da capa').setInputFiles({
      name: 'mina.png',
      mimeType: 'image/png',
      buffer: await gm.screenshot({ fullPage: true }),
    });
    await expect(gm.getByRole('img', { name: /^Capa de / })).toHaveAttribute(
      'src',
      /^data:image\/webp;base64,/,
    );

    const cover = player.getByRole('img', { name: /^Capa de / });
    await expect(cover).toBeVisible();
    const size = await cover.evaluate((img: HTMLImageElement) => [
      img.naturalWidth,
      img.naturalHeight,
    ]);
    expect(Math.max(...size)).toBeLessThanOrEqual(1200);
    expect(Math.min(...size)).toBeGreaterThan(0);

    await gm.getByRole('button', { name: 'Remover capa' }).click();
    await expect(cover).toBeHidden();
  });

  test('música: o Mestre toca uma trilha e a jogadora a recebe pela sessão', async ({
    browser,
  }) => {
    const gm = await newDevice(browser);
    const player = await newDevice(browser);
    await createCampaign(gm);
    await joinWithInvite(player, await inviteLink(gm), 'Ana', 'Lia');
    await startTable(gm, player, 'Ana');

    // "MP3" de 2 MB (8 partes): marca ID3 e o resto qualquer. A transferência, a conferência
    // (hash e tipo) e a tela são as de verdade; tocar o som não é o que se testa aqui.
    const mp3 = Buffer.alloc(2 * 1024 * 1024, 7);
    mp3.write('ID3', 0, 'latin1');
    await gm.getByRole('link', { name: /Acervo/ }).click();
    await gm.getByRole('tab', { name: /Música/ }).click();
    await gm.getByLabel('Arquivo da trilha').setInputFiles({
      name: 'Taverna do Javali.mp3',
      mimeType: 'audio/mpeg',
      buffer: mp3,
    });
    await gm.getByRole('button', { name: 'Tocar Taverna do Javali' }).click();
    await expect(gm.getByRole('region', { name: 'Tocando agora' })).toContainText(
      'Tocando para a mesa',
    );

    const music = player.getByRole('region', { name: 'Música da mesa' });
    await expect(music).toContainText('Taverna do Javali');
    // Terminado o download, o selo deixa de mostrar o progresso.
    await expect(music).not.toContainText('baixando', { timeout: 20_000 });
    if (process.env.SHOTS) {
      await gm.screenshot({ path: `${process.env.SHOTS}/musica-mestre.png` });
      await player.screenshot({ path: `${process.env.SHOTS}/musica-jogadora.png` });
    }

    await gm.getByRole('button', { name: 'Parar a música' }).click();
    await expect(music).toBeHidden();
  });

  test('convite curto: a jogadora digita o código e entra, com a sessão do Mestre aberta', async ({
    browser,
  }) => {
    const gm = await newDevice(browser);
    const ana = await newDevice(browser);
    await createCampaign(gm);
    await gm.getByRole('button', { name: 'Convidar jogadores' }).click();
    const code = (await gm.getByLabel('Código do convite').textContent()) ?? '';
    expect(code).toMatch(/^[0-9A-Z]{4}(-[0-9A-Z]{4}){4}$/);
    await gm.keyboard.press('Escape');
    await gm.getByRole('button', { name: 'Iniciar sessão' }).click();

    await ana.goto('#/campanhas');
    await ana.getByRole('button', { name: 'Entrar com convite' }).click();
    await ana.getByRole('textbox', { name: 'Convite' }).fill(code.toLowerCase().replace(/-/g, ' '));
    await ana.getByRole('button', { name: 'Continuar' }).click();
    await ana.getByLabel('Seu nome (como o Mestre verá)').fill('Ana');
    await ana.getByRole('button', { name: 'Entrar na campanha' }).click();
    await ana.getByLabel('Crie sua ficha').fill('Lia');
    await ana.getByRole('button', { name: 'Criar', exact: true }).click();
    await ana.getByRole('button', { name: 'Entrar na sessão' }).click();
    await expect(ana.getByText(/Conectado\./)).toBeVisible();
    await expect(gm.getByRole('article', { name: 'Jogador Ana' })).toBeVisible();
  });
});
