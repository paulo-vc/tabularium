import { z } from 'zod';
import { IdSchema, LabelSchema, LIMITS, TimestampSchema } from '../schema/primitives';

/** Quantas sessões marcadas cabem numa campanha. */
export const SESSION_DATE_LIMIT = 6;
export const SESSION_NOTE_LIMIT = 80;
/** Depois deste tempo do começo, a sessão já passou (ms). */
export const SESSION_SPAN_MS = 6 * 60 * 60_000;
/** A hora vem de outros aparelhos: além de 2100 é lixo, e o calendário não teria como mostrar. */
const SESSION_MAX_AT = Date.UTC(2100, 0, 1);

/** O dia e a hora de uma sessão. Cada aparelho mostra no próprio fuso. */
export const SessionDateSchema = z.object({
  id: IdSchema,
  at: TimestampSchema.max(SESSION_MAX_AT),
  /** Recado curto ("Na casa da Bia", "Tragam a ficha no nível 5"). */
  note: z.string().trim().min(1).max(SESSION_NOTE_LIMIT).optional(),
});
export type SessionDate = z.infer<typeof SessionDateSchema>;

/** As datas de uma campanha, como o Mestre as deixou em `updatedAt`. */
export const SessionDatesSchema = z.object({
  updatedAt: TimestampSchema,
  sessions: z.array(SessionDateSchema).max(SESSION_DATE_LIMIT),
});
export type SessionDates = z.infer<typeof SessionDatesSchema>;

export const ATTENDANCES = ['vou', 'talvez', 'nao'] as const;
export type Attendance = (typeof ATTENDANCES)[number];

/** Se a pessoa vai. Vale para o horário respondido: se o Mestre muda a sessão, não conta mais. */
export const SessionReplySchema = z.object({
  sessionId: IdSchema,
  startsAt: TimestampSchema,
  attendance: z.enum(ATTENDANCES),
  /** Quando respondeu: vale a resposta mais nova. */
  at: TimestampSchema,
});
export type SessionReply = z.infer<typeof SessionReplySchema>;

export const MemberReplySchema = SessionReplySchema.extend({ userId: IdSchema, name: LabelSchema });
export type MemberReply = z.infer<typeof MemberReplySchema>;

/** A agenda de uma campanha neste aparelho. No do jogador, `replies` só tem as dele. */
export const ScheduleSchema = SessionDatesSchema.extend({
  campaignId: IdSchema,
  replies: z.array(MemberReplySchema).max(SESSION_DATE_LIMIT * LIMITS.members),
  /** No jogador: o código do Mestre, se for amigo. As respostas podem ir por ele. */
  friend: z.string().max(40).optional(),
});
export type Schedule = z.infer<typeof ScheduleSchema>;

/** As datas num bilhete de amigo. `proof`: assinatura do Mestre, com a chave da campanha. */
export const SignedDatesSchema = z.object({
  campaignId: IdSchema,
  dates: SessionDatesSchema,
  proof: z.string().regex(/^[A-Za-z0-9_-]{86}$/),
});
export type SignedDates = z.infer<typeof SignedDatesSchema>;

/** As respostas de um jogador num bilhete de amigo. */
export const CampaignRepliesSchema = z.object({
  campaignId: IdSchema,
  userId: IdSchema,
  replies: z.array(SessionReplySchema).min(1).max(SESSION_DATE_LIMIT),
});
export type CampaignReplies = z.infer<typeof CampaignRepliesSchema>;

/** De quantas campanhas um bilhete de amigo leva datas ou respostas. */
export const MAX_FRIEND_SCHEDULES = 20;
