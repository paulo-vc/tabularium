import { daysInMonth, monthIndex, shiftMonth } from './dates';
import {
  WORLD_LIMITS,
  type WorldCalendar,
  type WorldDate,
  type WorldEvent,
  type WorldMonth,
} from './schema';

/** O que o Mestre edita no calendário: a data muda só pelo ano. */
export interface WorldCalendarShape {
  weekdays: string[];
  months: WorldMonth[];
  year: number;
}

/**
 * Cria o calendário ou muda o que existe. Os acontecimentos de um mês tirado saem com ele, e os de
 * um mês que encolheu vão para o último dia.
 */
export function shapeCalendar(
  current: WorldCalendar | undefined,
  { weekdays, months, year }: WorldCalendarShape,
): WorldCalendar {
  const shape = { weekdays, months };
  const fit = <T extends WorldDate>(date: T): T => {
    const days = daysInMonth(shape, date);
    return date.day > days ? { ...date, day: Math.max(1, days) } : date;
  };
  const kept = (id: string) => monthIndex(shape, id) >= 0;
  const before = current?.today;
  // Se o mês de hoje saiu, hoje passa a ser no mês que ficou no lugar dele.
  const place = before && current ? monthIndex(current, before.month) : 0;
  const month =
    before && kept(before.month) ? before.month : months[Math.min(place, months.length - 1)]?.id;
  return {
    ...shape,
    today: fit({
      year,
      month: month ?? '',
      day: before && month === before.month ? before.day : 1,
    }),
    events: (current?.events ?? []).filter((event) => kept(event.month)).map(fit),
  };
}

/** Quantos acontecimentos sairiam junto com os meses tirados. */
export const lostEvents = (calendar: WorldCalendar, months: readonly WorldMonth[]): number =>
  calendar.events.filter((event) => !months.some((month) => month.id === event.month)).length;

/** Passa um dia. No último dia do último ano, nada muda. */
export function nextDay(calendar: WorldCalendar): WorldCalendar {
  const { today } = calendar;
  if (today.day < daysInMonth(calendar, today)) {
    return { ...calendar, today: { ...today, day: today.day + 1 } };
  }
  const month = shiftMonth(calendar, today, 1, WORLD_LIMITS.year);
  return month ? { ...calendar, today: { ...month, day: 1 } } : calendar;
}

export const sameDay = (a: WorldDate, b: WorldDate): boolean =>
  a.day === b.day && a.month === b.month && a.year === b.year;

export const eventsOn = (calendar: WorldCalendar, date: WorldDate): WorldEvent[] =>
  calendar.events.filter((event) => sameDay(event, date));

/** O que vai aos jogadores: nada do que é só do Mestre. */
export const publicCalendar = (calendar: WorldCalendar): WorldCalendar => ({
  ...calendar,
  events: calendar.events.filter((event) => event.shared),
});
