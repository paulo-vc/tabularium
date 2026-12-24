import { z } from 'zod';
import { CampaignInviteSchema } from '../campaign/schema';
import { MAX_FRIEND_SCHEDULES, SignedDatesSchema } from '../schedule/schema';
import { IdSchema, LabelSchema, TimestampSchema } from '../schema/primitives';
import { CharacterSheetSchema } from '../sheet/schema';

/** Código de amigo: 20 letras e números em grupos de 4, como o convite curto. */
export const FriendCodeSchema = z
  .string()
  .regex(/^[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){4}$/);

/** Chave de 32 bytes em base64url. */
const KeySchema32 = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

/** Limites: cada amigo é uma caixa a mais para acompanhar nos relays. */
export const MAX_FRIENDS = 100;
export const MAX_FRIEND_REQUESTS = 30;

/** Sem notícia há mais que isto, a pessoa não está mais no app (ms). */
export const PRESENCE_FRESH_MS = 5 * 60_000;
/** Depois disto, um convite para a mesa some (ms). */
export const FRIEND_INVITE_MS = 7 * 24 * 60 * 60_000;

/** Onde ler a presença de um amigo: quem a assina e a chave que a abre. */
export const PresenceKeySchema = z.object({
  author: z.string().regex(/^[0-9a-f]{64}$/),
  key: KeySchema32,
});
export type PresenceKey = z.infer<typeof PresenceKeySchema>;

/** A mesa em que a pessoa está: um resumo do ID da campanha (não dá acesso a ela) e o nome. */
export const FriendTableSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{22}$/),
  name: LabelSchema,
  /** Quantos jogadores estão na mesa (só o Mestre informa). */
  players: z.number().int().min(0).max(100).optional(),
});
export type FriendTable = z.infer<typeof FriendTableSchema>;

export const PresenceSchema = z.object({
  at: TimestampSchema,
  online: z.boolean(),
  table: FriendTableSchema.optional(),
});
export type Presence = z.infer<typeof PresenceSchema>;

export const FriendInviteSchema = z.object({
  id: IdSchema,
  at: TimestampSchema,
  invite: CampaignInviteSchema,
});
export type FriendInvite = z.infer<typeof FriendInviteSchema>;

/** Fichas de um amigo esperando ao mesmo tempo (para mandar, ou para responder). */
export const MAX_FRIEND_SHEETS = 5;
/** De quantas campanhas minhas lembrar que um amigo participa. */
export const MAX_FRIEND_TABLES = 50;
/** Quantos envios já respondidos são lembrados, para não receber o mesmo de novo. */
export const MAX_SHEETS_SEEN = 100;

/** Uma cópia de ficha entre amigos. O ID é o do envio, não o da ficha. */
export const SentSheetSchema = z.object({
  id: IdSchema,
  templateName: LabelSchema,
  sheet: CharacterSheetSchema,
});
export type SentSheet = z.infer<typeof SentSheetSchema>;

export const FriendStatusSchema = z.enum(['enviado', 'recebido', 'amigo', 'bloqueado']);
export type FriendStatus = z.infer<typeof FriendStatusSchema>;

/** Uma pessoa da lista deste aparelho: pedido (enviado ou recebido), amigo ou bloqueado. */
export const FriendSchema = z.object({
  code: FriendCodeSchema,
  status: FriendStatusSchema,
  /** Pedido enviado: ainda não se sabe o nome. */
  name: LabelSchema.optional(),
  /** Como este aparelho chama a pessoa. Ela não fica sabendo. */
  nickname: LabelSchema.optional(),
  /** Quando o pedido foi feito ou a amizade começou. */
  since: TimestampSchema,
  /** O pedido que deu origem. */
  requestId: IdSchema,
  /** Identifica esta amizade: bilhetes de uma anterior, desfeita, não valem. */
  bond: IdSchema.optional(),
  /** Chave pública da pessoa (Ed25519). */
  key: KeySchema32.optional(),
  /** Já chegou um bilhete dela: sabe que o pedido foi aceito. */
  confirmed: z.boolean().optional(),
  /** Hora do último pedido ou aceite dela (um mais antigo, de um relay atrasado, não vale). */
  heardAt: TimestampSchema.optional(),
  /** Hora do último bilhete recebido (um mais antigo não volta a valer). */
  letterAt: TimestampSchema.optional(),
  /** Hora do último bilhete mandado. */
  sentAt: TimestampSchema.optional(),
  presenceKey: PresenceKeySchema.optional(),
  presence: PresenceSchema.optional(),
  /** Convite que ela mandou. `answered`: "Agora não" ou já entrou. */
  received: FriendInviteSchema.extend({ answered: z.boolean().optional() }).optional(),
  /** Convite mandado a ela. */
  sent: FriendInviteSchema.optional(),
  /** Fichas para mandar a ela, até o aparelho dela confirmar. */
  sheetsOut: z.array(SentSheetSchema).max(MAX_FRIEND_SHEETS).optional(),
  /** Envios que ela anunciou no bilhete. */
  sheetsWaiting: z.array(IdSchema).max(MAX_FRIEND_SHEETS).optional(),
  /** Fichas recebidas dela, esperando "Guardar" ou "Agora não". */
  sheetsIn: z.array(SentSheetSchema).max(MAX_FRIEND_SHEETS).optional(),
  /** Envios dela já respondidos. */
  sheetsSeen: z.array(IdSchema).max(MAX_SHEETS_SEEN).optional(),
  /** Campanhas deste aparelho em que ela joga (ou para as quais foi chamada). */
  tables: z.array(IdSchema).max(MAX_FRIEND_TABLES).optional(),
  /** Datas das campanhas dela, como chegaram: servem também a quem entrar na mesa depois. */
  schedules: z.array(SignedDatesSchema).max(MAX_FRIEND_SCHEDULES).optional(),
});
export type Friend = z.infer<typeof FriendSchema>;

/** Uma mensagem já cifrada e assinada que ainda não saiu (sem internet). */
const OutboxPostSchema = z.object({
  id: z.string(),
  pubkey: z.string(),
  created_at: z.number(),
  kind: z.number(),
  tags: z.array(z.array(z.string())),
  content: z.string(),
  sig: z.string(),
});

/** Este aparelho, para os amigos: as chaves e o que ficou por mandar. */
export const FriendSelfSchema = z.object({
  publicKey: KeySchema32,
  secretKey: KeySchema32,
  presence: z.object({ secret: KeySchema32, key: KeySchema32 }),
  /** O nome que os amigos têm: se mudar, eles recebem o novo. */
  name: LabelSchema,
  /** Pedidos já respondidos (a caixa do relay ainda os tem). */
  handled: z.array(IdSchema),
  outbox: z.array(OutboxPostSchema),
});
export type FriendSelf = z.infer<typeof FriendSelfSchema>;

export const friendName = (friend: Friend): string => friend.nickname ?? friend.name ?? friend.code;

export function isOnline(friend: Friend, now: number): boolean {
  const { presence } = friend;
  return presence?.online === true && Math.abs(now - presence.at) < PRESENCE_FRESH_MS;
}

/** A mesa em que a pessoa está agora, se estiver. */
export const tableOf = (friend: Friend, now: number): FriendTable | undefined =>
  isOnline(friend, now) ? friend.presence?.table : undefined;

/** Os amigos na ordem da lista: quem está no app primeiro, depois por nome. */
export function sortFriends(friends: readonly Friend[], now: number): Friend[] {
  return [...friends].sort(
    (a, b) =>
      Number(isOnline(b, now)) - Number(isOnline(a, now)) ||
      friendName(a).localeCompare(friendName(b), 'pt-BR'),
  );
}

const DAY = 24 * 60 * 60_000;

/** "Visto ontem", "Visto há 3 dias"… Sem notícia nenhuma, `undefined`. */
export function lastSeenText(friend: Friend, now: number): string | undefined {
  const at = friend.presence?.at;
  if (at === undefined) return undefined;
  const minutes = Math.max(1, Math.round((now - at) / 60_000));
  if (minutes < 60) return `Visto há ${minutes} min`;
  const midnight = new Date(now).setHours(0, 0, 0, 0);
  if (at >= midnight) return `Visto há ${Math.round(minutes / 60)} h`;
  const days = Math.max(1, Math.round((midnight - new Date(at).setHours(0, 0, 0, 0)) / DAY));
  if (days === 1) return 'Visto ontem';
  if (days < 14) return `Visto há ${days} dias`;
  if (days < 60) return `Visto há ${Math.floor(days / 7)} semanas`;
  return `Visto há ${Math.floor(days / 30)} meses`;
}
