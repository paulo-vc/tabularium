import { describe, expect, it } from 'vitest';
import {
  canceledMessage,
  DiscordNoticesSchema,
  parseWebhookUrl,
  scheduledMessage,
  startedMessage,
} from './notices';

const URL_OK = 'https://discord.com/api/webhooks/123/abc_DEF-9';
const now = new Date(2027, 0, 5, 12).getTime();
const at = new Date(2027, 0, 9, 20).getTime();

describe('endereço do webhook', () => {
  it('aceita os endereços que o Discord copia e os deixa num só domínio', () => {
    for (const url of [
      URL_OK,
      ` ${URL_OK}/ `,
      `${URL_OK}?wait=true`,
      'https://discordapp.com/api/webhooks/123/abc_DEF-9',
      'https://ptb.discord.com/api/v10/webhooks/123/abc_DEF-9',
    ]) {
      expect(parseWebhookUrl(url)).toBe(URL_OK);
    }
  });

  it('recusa outro site e o que só parece o Discord', () => {
    for (const url of [
      '',
      'http://discord.com/api/webhooks/123/abc',
      'https://discord.com.evil.io/api/webhooks/123/abc',
      'https://evil.io/https://discord.com/api/webhooks/123/abc',
      'https://discord.com/api/webhooks/123',
      'https://discord.com/channels/1/2',
      `${URL_OK}/../../users/@me`,
    ]) {
      expect(parseWebhookUrl(url)).toBeNull();
    }
    const base = { campaignId: 'c1', scheduled: true, started: true, canceled: true };
    expect(DiscordNoticesSchema.safeParse({ ...base, url: URL_OK }).success).toBe(true);
    expect(DiscordNoticesSchema.safeParse({ ...base, url: `${URL_OK}?x=1` }).success).toBe(false);
  });
});

describe('mensagens', () => {
  const embed = (message: ReturnType<typeof scheduledMessage>) => message?.embeds[0];

  it('a data vai por extenso, mesmo perto', () => {
    const session = { id: 's1', at, note: 'O farol *acendeu*' };
    expect(embed(scheduledMessage('Brumal', session, undefined, now))).toMatchObject({
      title: 'Sessão marcada',
      description: 'Sábado, 9 de janeiro, às 20h\nO farol \\*acendeu\\*',
      footer: { text: 'Brumal' },
    });
    expect(embed(canceledMessage('Brumal', session, now))).toMatchObject({
      title: 'Sessão desmarcada',
      description: 'Sábado, 9 de janeiro, às 20h',
    });
  });

  it('remarcada diz a data de antes; só o recado mudou, nada sai', () => {
    const before = { id: 's1', at };
    const session = { id: 's1', at: new Date(2027, 0, 10, 19, 30).getTime() };
    expect(embed(scheduledMessage('Brumal', session, before, now))).toMatchObject({
      title: 'Sessão remarcada',
      description: 'Domingo, 10 de janeiro, às 19h30\nAntes: sábado, 9 de janeiro, às 20h',
    });
    expect(scheduledMessage('Brumal', { ...before, note: 'Oi' }, before, now)).toBeNull();
  });

  it('ninguém é mencionado', () => {
    expect(startedMessage('@everyone')).toMatchObject({ allowed_mentions: { parse: [] } });
  });
});
