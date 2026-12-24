import { describe, expect, it } from 'vitest';
import { calendarFile, googleCalendarUrl, sessionWhen } from './format';
import {
  addReply,
  changeSessions,
  emptySchedule,
  receiveDates,
  upcomingSessions,
} from './operations';
import { SESSION_SPAN_MS, SessionDateSchema, type MemberReply, type Schedule } from './schema';

const at = (day: number, hour = 20, minute = 0) => new Date(2026, 2, day, hour, minute).getTime();
const NOW = at(10, 12); // terça, 10 de março

const schedule = (...days: number[]): Schedule =>
  changeSessions(
    emptySchedule('c1'),
    () => days.map((day) => ({ id: `s${day}`, at: at(day) })),
    NOW,
  );
const reply = (changes: Partial<MemberReply> = {}): MemberReply => ({
  sessionId: 's14',
  startsAt: at(14),
  attendance: 'vou',
  at: 1,
  userId: 'bia',
  name: 'Bia',
  ...changes,
});

describe('datas da campanha', () => {
  it('ficam em ordem, sem as que passaram, e cada mudança é mais nova', () => {
    const first = schedule(21, 14, 9);
    expect(first.sessions.map(({ id }) => id)).toEqual(['s14', 's21']);
    const second = changeSessions(first, (sessions) => sessions.slice(1), NOW);
    expect(second.sessions.map(({ id }) => id)).toEqual(['s21']);
    expect(second.updatedAt).toBeGreaterThan(first.updatedAt);
  });

  it('a sessão que começou continua à vista por algumas horas', () => {
    const { sessions } = schedule(14);
    expect(upcomingSessions(sessions, at(14, 23))).toHaveLength(1);
    expect(upcomingSessions(sessions, at(14) + SESSION_SPAN_MS)).toEqual([]);
  });

  it('recusa uma hora que nenhum calendário mostra', () => {
    expect(SessionDateSchema.safeParse({ id: 's', at: 9e15 }).success).toBe(false);
  });
});

describe('respostas', () => {
  it('vale a mais nova de cada pessoa', () => {
    let current = addReply(schedule(14), reply({ at: 5 }));
    current = addReply(current, reply({ at: 3, attendance: 'nao' }));
    expect(current.replies).toMatchObject([{ attendance: 'vou' }]);
    current = addReply(current, reply({ at: 6, attendance: 'nao' }));
    current = addReply(current, reply({ userId: 'caio', name: 'Caio' }));
    expect(current.replies.map((r) => [r.userId, r.attendance])).toEqual([
      ['bia', 'nao'],
      ['caio', 'vou'],
    ]);
  });

  it('não contam para outra sessão nem para outro horário', () => {
    const before = schedule(14);
    expect(addReply(before, reply({ sessionId: 'outra' }))).toBe(before);
    expect(addReply(before, reply({ startsAt: at(15) }))).toBe(before);
  });

  it('mudar o recado mantém as respostas; mudar o horário pede outras', () => {
    const answered = addReply(schedule(14), reply());
    const noted = { updatedAt: NOW + 5, sessions: [{ id: 's14', at: at(14), note: 'Na Bia' }] };
    expect(receiveDates(answered, noted).replies).toHaveLength(1);
    const moved = { updatedAt: NOW + 6, sessions: [{ id: 's14', at: at(15) }] };
    expect(receiveDates(answered, moved).replies).toEqual([]);
  });
});

describe('quando é', () => {
  it('fala como a mesa fala', () => {
    expect(sessionWhen(at(10), NOW)).toBe('hoje às 20h');
    expect(sessionWhen(at(11, 19, 30), NOW)).toBe('amanhã às 19h30');
    expect(sessionWhen(at(14, 1), NOW)).toBe('sábado à 1h');
    expect(sessionWhen(at(17), NOW)).toBe('terça, 17 de março, às 20h');
    expect(sessionWhen(new Date(2027, 0, 2, 20).getTime(), NOW)).toBe(
      'sábado, 2 de janeiro de 2027, às 20h',
    );
  });
});

describe('salvar na agenda', () => {
  const session = { id: 's1', at: Date.UTC(2026, 2, 14, 23), note: 'Pizza; vinho, dados\\' };

  it('gera um .ics válido, com os sinais escapados e linhas curtas', () => {
    const file = calendarFile(`A Mina, ${'é'.repeat(60)}`, session, Date.UTC(2026, 2, 1));
    expect(file).toContain('\r\nDTSTART:20260314T230000Z\r\nDTEND:20260315T020000Z\r\n');
    expect(file).toContain('\r\nDESCRIPTION:Pizza\\; vinho\\, dados\\\\\r\n');
    const lines = file.split('\r\n');
    expect(lines.every((line) => unescape(encodeURIComponent(line)).length <= 75)).toBe(true);
    expect(file.replaceAll('\r\n ', '')).toContain(`SUMMARY:A Mina\\, ${'é'.repeat(60)}\r\n`);
    expect(file.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('abre o Google Agenda preenchido', () => {
    const url = googleCalendarUrl('A Mina & o Rei', session);
    expect(url).toMatch(/^https:\/\/calendar\.google\.com\/calendar\/render\?action=TEMPLATE&/);
    expect(url).toContain('&text=A%20Mina%20%26%20o%20Rei&');
    expect(url).toContain('&dates=20260314T230000Z%2F20260315T020000Z&');
  });
});
