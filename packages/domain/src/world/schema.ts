import { z } from 'zod';
import { IdSchema } from '../schema/primitives';
import { daysInMonth } from './dates';

export const WORLD_LIMITS = {
  months: 24,
  days: 100,
  weekdays: 10,
  name: 24,
  events: 400,
  eventText: 80,
  year: 999_999,
} as const;

const NameSchema = z
  .string()
  .trim()
  .min(1, 'Dê um nome a cada mês e dia da semana.')
  .max(WORLD_LIMITS.name, `Os nomes têm até ${WORLD_LIMITS.name} letras.`);

export const WorldMonthSchema = z.object({
  id: IdSchema,
  name: NameSchema,
  days: z
    .number('Diga quantos dias tem cada mês.')
    .int('Diga quantos dias tem cada mês.')
    .min(1, 'Cada mês tem pelo menos 1 dia.')
    .max(WORLD_LIMITS.days, `Cada mês tem até ${WORLD_LIMITS.days} dias.`),
});
export type WorldMonth = z.infer<typeof WorldMonthSchema>;

const YEAR = `O ano vai de 1 a ${WORLD_LIMITS.year.toLocaleString('pt-BR')}.`;

/** Um dia do mundo. O mês é pelo ID: mudar a ordem dos meses não muda a data de nada. */
export const WorldDateSchema = z.object({
  year: z.number(YEAR).int(YEAR).min(1, YEAR).max(WORLD_LIMITS.year, YEAR),
  month: IdSchema,
  day: z.number().int().min(1).max(WORLD_LIMITS.days),
});
export type WorldDate = z.infer<typeof WorldDateSchema>;

export const WorldEventSchema = WorldDateSchema.extend({
  id: IdSchema,
  text: z.string().trim().min(1).max(WORLD_LIMITS.eventText),
  /** `false`: só o Mestre vê, e nunca sai do aparelho dele. */
  shared: z.boolean(),
});
export type WorldEvent = z.infer<typeof WorldEventSchema>;

/** O calendário do mundo de uma campanha. No aparelho do jogador, só com o que a mesa vê. */
export const WorldCalendarSchema = z
  .object({
    weekdays: z
      .array(NameSchema)
      .min(1, 'Escreva pelo menos um dia da semana.')
      .max(WORLD_LIMITS.weekdays, `A semana tem até ${WORLD_LIMITS.weekdays} dias.`),
    months: z
      .array(WorldMonthSchema)
      .min(1, 'O ano precisa de pelo menos um mês.')
      .max(WORLD_LIMITS.months, `O ano tem até ${WORLD_LIMITS.months} meses.`)
      .refine((months) => new Set(months.map((month) => month.id)).size === months.length),
    today: WorldDateSchema,
    events: z.array(WorldEventSchema).max(WORLD_LIMITS.events),
  })
  // Um dia que não existe não teria onde aparecer.
  .refine((calendar) =>
    [calendar.today, ...calendar.events].every((date) => date.day <= daysInMonth(calendar, date)),
  );
export type WorldCalendar = z.infer<typeof WorldCalendarSchema>;
