import {
  SESSION_SPAN_MS,
  type MemberReply,
  type Schedule,
  type SessionDate,
  type SessionDates,
} from './schema';

export const emptySchedule = (campaignId: string): Schedule => ({
  campaignId,
  updatedAt: 0,
  sessions: [],
  replies: [],
});

export const isSessionOver = (session: SessionDate, now: number): boolean =>
  session.at + SESSION_SPAN_MS <= now;

/** As sessões que ainda não passaram, da mais próxima à mais distante. */
export const upcomingSessions = (sessions: readonly SessionDate[], now: number): SessionDate[] =>
  sessions.filter((session) => !isSessionOver(session, now)).sort((a, b) => a.at - b.at);

/** Só ficam as respostas de sessões que existem e para o horário atual delas. */
const currentReplies = (replies: readonly MemberReply[], sessions: readonly SessionDate[]) =>
  replies.filter((reply) =>
    sessions.some((session) => session.id === reply.sessionId && session.at === reply.startsAt),
  );

const withSessions = (
  schedule: Schedule,
  sessions: SessionDate[],
  updatedAt: number,
): Schedule => ({
  ...schedule,
  sessions,
  updatedAt,
  replies: currentReplies(schedule.replies, sessions),
});

/** O Mestre muda as datas. As que passaram saem, e a versão é sempre mais nova que a anterior. */
export function changeSessions(
  schedule: Schedule,
  change: (sessions: SessionDate[]) => SessionDate[],
  now: number,
): Schedule {
  const sessions = upcomingSessions(change(upcomingSessions(schedule.sessions, now)), now);
  return withSessions(schedule, sessions, Math.max(now, schedule.updatedAt + 1));
}

/** As datas do Mestre chegam ao jogador, que mantém as respostas que ainda servem. */
export const receiveDates = (schedule: Schedule, dates: SessionDates): Schedule =>
  dates.updatedAt === schedule.updatedAt
    ? schedule
    : withSessions(schedule, dates.sessions, dates.updatedAt);

/** Junta uma resposta: só para o horário atual da sessão, e só se for mais nova. */
export function addReply(schedule: Schedule, reply: MemberReply): Schedule {
  if (currentReplies([reply], schedule.sessions).length === 0) return schedule;
  const same = (other: MemberReply) =>
    other.sessionId === reply.sessionId && other.userId === reply.userId;
  const before = schedule.replies.find(same);
  if (before && before.at >= reply.at) return schedule;
  return {
    ...schedule,
    replies: [...schedule.replies.filter((other) => !same(other)), reply],
  };
}

export const repliesTo = (schedule: Schedule, session: SessionDate): MemberReply[] =>
  schedule.replies.filter((reply) => reply.sessionId === session.id);
