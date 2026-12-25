import { describe, expect, it } from 'vitest';
import { commonShape, daysInMonth, shiftMonth, weekdayOf, worldDateText } from './dates';
import { lostEvents, nextDay, publicCalendar, shapeCalendar } from './operations';
import { WorldCalendarSchema, type WorldCalendar } from './schema';

const WORLD: WorldCalendar = {
  weekdays: ['Lua', 'Ferro', 'Rio', 'Brasa', 'Sal'],
  months: [
    { id: 'degelo', name: 'Degelo', days: 3 },
    { id: 'brumal', name: 'Brumal', days: 4 },
  ],
  today: { year: 1207, month: 'brumal', day: 4 },
  events: [
    { id: 'e1', year: 1207, month: 'brumal', day: 4, text: 'O farol acende', shared: true },
    { id: 'e2', year: 1207, month: 'degelo', day: 1, text: 'O navio volta', shared: false },
  ],
};
const common = (year: number): WorldCalendar =>
  shapeCalendar(undefined, { ...commonShape(), year });

describe('calendário do mundo', () => {
  it('passa o dia, o mês e o ano', () => {
    const next = nextDay(WORLD);
    expect(next.today).toEqual({ year: 1208, month: 'degelo', day: 1 });
    expect(worldDateText(next, next.today)).toBe('1 de Degelo, 1208');
    expect(nextDay(next).today.day).toBe(2);
    const end = { ...WORLD, today: { year: 999_999, month: 'brumal', day: 4 } };
    expect(nextDay(end)).toBe(end);
  });

  it('a semana segue sem pausa entre os meses e os anos', () => {
    let calendar: WorldCalendar = { ...WORLD, today: { year: 1, month: 'degelo', day: 1 } };
    for (let day = 0; day < 40; day++) {
      expect(weekdayOf(calendar, calendar.today)).toBe(day % 5);
      calendar = nextDay(calendar);
    }
  });

  it('o calendário comum é o de verdade, com ano bissexto', () => {
    const calendar = common(2028);
    const february = { year: 2028, month: 'mes-2' };
    expect(daysInMonth(calendar, february)).toBe(29);
    expect(daysInMonth(calendar, { ...february, year: 2027 })).toBe(28);
    expect(daysInMonth(calendar, { ...february, year: 1900 })).toBe(28);
    // 25 de dezembro de 2026 é uma sexta; 1º de janeiro de 50, um sábado.
    expect(weekdayOf(calendar, { year: 2026, month: 'mes-12', day: 25 })).toBe(5);
    expect(weekdayOf(calendar, { year: 50, month: 'mes-1', day: 1 })).toBe(6);
    const own = { ...calendar, weekdays: ['Lua'] };
    expect(daysInMonth(own, february)).toBe(28);
  });

  it('anda pelos meses e para nas pontas', () => {
    expect(shiftMonth(WORLD, WORLD.today, 1, 9999)).toEqual({ year: 1208, month: 'degelo' });
    expect(shiftMonth(WORLD, WORLD.today, -1, 9999)).toEqual({ year: 1207, month: 'degelo' });
    expect(shiftMonth(WORLD, { year: 1, month: 'degelo' }, -1, 9999)).toBeNull();
    expect(shiftMonth(WORLD, WORLD.today, 1, 1207)).toBeNull();
  });

  it('mudar os meses leva junto a data e os acontecimentos', () => {
    const [degelo, brumal] = WORLD.months as [never, WorldCalendar['months'][number]];
    const shape = { weekdays: WORLD.weekdays, year: 1300 };
    const turned = shapeCalendar(WORLD, { ...shape, months: [{ ...brumal, days: 2 }, degelo] });
    expect(turned.today).toEqual({ year: 1300, month: 'brumal', day: 2 });
    expect(turned.events[0]).toMatchObject({ month: 'brumal', day: 2, year: 1207 });
    expect(WorldCalendarSchema.safeParse(turned).success).toBe(true);

    expect(lostEvents(WORLD, [degelo])).toBe(1);
    const shorter = shapeCalendar(WORLD, { ...shape, months: [degelo] });
    expect(shorter.today).toEqual({ year: 1300, month: 'degelo', day: 1 });
    expect(shorter.events.map((event) => event.id)).toEqual(['e2']);
  });

  it('recusa datas que não existem', () => {
    const at = (day: number, month = 'brumal') =>
      WorldCalendarSchema.safeParse({ ...WORLD, today: { year: 1, month, day } }).success;
    expect(at(4)).toBe(true);
    expect(at(5)).toBe(false);
    expect(at(1, 'outro')).toBe(false);
    const empty = shapeCalendar(undefined, { weekdays: ['Lua'], months: [], year: 1 });
    expect(WorldCalendarSchema.safeParse(empty).success).toBe(false);
  });

  it('o que é só do Mestre não vai à mesa', () => {
    expect(JSON.stringify(publicCalendar(WORLD))).not.toContain('navio');
    expect(publicCalendar(WORLD).events).toHaveLength(1);
  });
});
