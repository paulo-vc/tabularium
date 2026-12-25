import { MONTHS, WEEKDAYS } from '../schedule/format';
// Estruturais, e não os do `schema`: é ele que usa estas contas para conferir as datas.
interface MonthShape {
  id: string;
  name: string;
  days: number;
}

interface Shape {
  weekdays: string[];
  months: MonthShape[];
}
interface Month {
  year: number;
  month: string;
}
interface Day extends Month {
  day: number;
}

const COMMON_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

/** Os meses e os dias da semana de verdade, para começar. */
export const commonShape = (): Shape => ({
  weekdays: [...WEEKDAYS],
  months: MONTHS.map((name, index) => ({
    id: `mes-${index + 1}`,
    name,
    days: COMMON_DAYS[index] as number,
  })),
});

/** Sem mudanças, é o calendário real: anos bissextos e os dias da semana certos. */
const isCommon = ({ weekdays, months }: Shape): boolean =>
  weekdays.length === WEEKDAYS.length &&
  months.length === MONTHS.length &&
  WEEKDAYS.every((name, index) => weekdays[index] === name) &&
  MONTHS.every(
    (name, index) => months[index]?.name === name && months[index].days === COMMON_DAYS[index],
  );

const isLeap = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

export const monthIndex = (shape: Shape, id: string): number =>
  shape.months.findIndex((month) => month.id === id);

/** Quantos dias tem o mês naquele ano; 0 se o mês não existe. */
export function daysInMonth(shape: Shape, { year, month }: Month): number {
  const index = monthIndex(shape, month);
  const days = shape.months[index]?.days ?? 0;
  return index === 1 && isLeap(year) && isCommon(shape) ? days + 1 : days;
}

/** Em que coluna da semana cai o dia. As semanas seguem sem pausa de um ano para o outro. */
export function weekdayOf(shape: Shape, date: Day): number {
  const index = monthIndex(shape, date.month);
  if (isCommon(shape)) {
    const real = new Date(0);
    // `Date.UTC` leria o ano 50 como 1950.
    real.setUTCFullYear(date.year, index, date.day);
    return real.getUTCDay();
  }
  const sum = (months: readonly MonthShape[]) =>
    months.reduce((days, month) => days + month.days, 0);
  const passed =
    (date.year - 1) * sum(shape.months) + sum(shape.months.slice(0, index)) + date.day - 1;
  return passed % shape.weekdays.length;
}

/** O mês seguinte ou, com `-1`, o anterior; `null` antes do ano 1 e depois do último. */
export function shiftMonth(
  shape: Shape,
  { year, month }: Month,
  by: 1 | -1,
  lastYear: number,
): Month | null {
  const index = monthIndex(shape, month) + by;
  const turned = index < 0 ? year - 1 : index >= shape.months.length ? year + 1 : year;
  if (turned < 1 || turned > lastYear) return null;
  const next = shape.months.at(index % shape.months.length);
  return next ? { year: turned, month: next.id } : null;
}

const monthTitle = (shape: Shape, id: string) => shape.months[monthIndex(shape, id)]?.name ?? '';

/** "14 de Brumal, 1207". */
export const worldDateText = (shape: Shape, { year, month, day }: Day): string =>
  `${day} de ${monthTitle(shape, month)}, ${year}`;

/** "Brumal, 1207". */
export const worldMonthText = (shape: Shape, { year, month }: Month): string =>
  `${monthTitle(shape, month)}, ${year}`;
