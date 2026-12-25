import { z } from 'zod';
import { sessionDate } from '../schedule/format';
import type { SessionDate } from '../schedule/schema';
import { IdSchema, TimestampSchema } from '../schema/primitives';

/** Endereço que escreve num canal do Discord. Quem o tem escreve no canal: é um segredo. */
const WEBHOOK =
  /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/(?:v\d{1,2}\/)?webhooks\/(\d{1,25})\/([\w-]{1,100})\/?(?:\?.*)?$/;

/** O endereço que a pessoa colou, sempre em `discord.com`; `null` se não for de um webhook. */
export function parseWebhookUrl(text: string): string | null {
  const match = WEBHOOK.exec(text.trim());
  return match ? `https://discord.com/api/webhooks/${match[1]}/${match[2]}` : null;
}

/** O que avisar: sessão marcada ou remarcada, começada e desmarcada. */
export const DiscordChoicesSchema = z.object({
  scheduled: z.boolean(),
  started: z.boolean(),
  canceled: z.boolean(),
});
export type DiscordChoices = z.infer<typeof DiscordChoicesSchema>;

/** Os avisos de uma campanha, só no aparelho do Mestre: não vão à mesa nem à cópia de segurança. */
export const DiscordNoticesSchema = DiscordChoicesSchema.extend({
  campaignId: IdSchema,
  url: z.string().refine((url) => parseWebhookUrl(url) === url, 'Endereço inválido'),
  /** O último aviso de sessão começada: abrir e fechar a mesa não repete. */
  startedAt: TimestampSchema.optional(),
});
export type DiscordNotices = z.infer<typeof DiscordNoticesSchema>;

/** O corpo que o webhook recebe. */
export interface DiscordMessage {
  username: string;
  /** Nada do que o Mestre escreve menciona alguém (`@everyone`). */
  allowed_mentions: { parse: [] };
  embeds: [{ title: string; description: string; color: number; footer?: { text: string } }];
}

const GOLD = 0xd9a93f;

const plain = (text: string) => text.replace(/([\\*_~`|>#[\]])/g, '\\$1');
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const message = (title: string, lines: (string | undefined)[], campaign?: string) =>
  ({
    username: 'Tabularium',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title,
        description: lines.filter(Boolean).join('\n'),
        color: GOLD,
        ...(campaign && { footer: { text: campaign } }),
      },
    ],
  }) satisfies DiscordMessage;

/**
 * Sessão marcada ou, com `before`, remarcada. Só o recado mudou: sem mensagem. A data vai sempre
 * por extenso, porque "amanhã" deixa de valer no dia seguinte.
 */
export function scheduledMessage(
  campaign: string,
  session: SessionDate,
  before: SessionDate | undefined,
  now: number,
): DiscordMessage | null {
  if (before?.at === session.at) return null;
  return message(
    before ? 'Sessão remarcada' : 'Sessão marcada',
    [
      capital(sessionDate(session.at, now)),
      before && `Antes: ${sessionDate(before.at, now)}`,
      session.note && plain(session.note),
    ],
    campaign,
  );
}

export const canceledMessage = (
  campaign: string,
  session: SessionDate,
  now: number,
): DiscordMessage =>
  message('Sessão desmarcada', [capital(sessionDate(session.at, now))], campaign);

export const startedMessage = (campaign: string): DiscordMessage =>
  message('A sessão começou', [plain(campaign), 'Abra o Tabularium para entrar.']);

export const testMessage = (campaign: string): DiscordMessage =>
  message('Avisos ligados', [`As sessões de ${plain(campaign)} vão aparecer aqui.`]);
