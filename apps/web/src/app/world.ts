import {
  err,
  nextDay,
  ok,
  roleOf,
  shapeCalendar,
  WORLD_LIMITS,
  WorldCalendarSchema,
  type CampaignRepository,
  type DeviceRepository,
  type Issue,
  type Result,
  type WorldCalendar,
  type WorldCalendarRepository,
  type WorldCalendarShape,
  type WorldDate,
  type WorldEvent,
} from '@tabula/domain';
import type { IdGenerator } from './sheets';

const failure = (code: string, message: string): Result<never, Issue> =>
  err({ code, path: [], message });

/** O calendário do mundo. Só o Mestre o muda; a sessão ao vivo leva o que a mesa vê. */
export class WorldCalendarService {
  constructor(
    private readonly calendars: WorldCalendarRepository,
    private readonly campaigns: CampaignRepository,
    private readonly device: DeviceRepository,
    private readonly ids: IdGenerator,
  ) {}

  get(campaignId: string): Promise<WorldCalendar | undefined> {
    return this.calendars.get(campaignId);
  }

  newMonthId(): string {
    return this.ids.newId();
  }

  /** Cria o calendário ou muda os meses, os dias da semana e o ano. */
  async shape(campaignId: string, shape: WorldCalendarShape): Promise<Result<void, Issue>> {
    if (!(await this.isGameMaster(campaignId))) {
      return failure('nao-e-mestre', 'Só o Mestre muda o calendário.');
    }
    let problem: string | undefined;
    await this.calendars.change(campaignId, (current) => {
      const next = WorldCalendarSchema.safeParse(shapeCalendar(current, shape));
      if (next.success) return next.data;
      problem = next.error.issues[0]?.message;
      return current;
    });
    return problem === undefined ? ok(undefined) : failure('calendario-invalido', problem);
  }

  passDay(campaignId: string): Promise<void> {
    return this.change(campaignId, nextDay);
  }

  /** Leva a história direto a um dia, para a frente ou para trás. */
  goTo(campaignId: string, { year, month, day }: WorldDate): Promise<void> {
    return this.change(campaignId, (calendar) => ({ ...calendar, today: { year, month, day } }));
  }

  async addEvent(
    campaignId: string,
    { year, month, day }: WorldDate,
    { text, shared }: Pick<WorldEvent, 'text' | 'shared'>,
  ): Promise<Result<void, Issue>> {
    let full = false;
    const event = { id: this.ids.newId(), year, month, day, text, shared };
    await this.change(campaignId, (calendar) => {
      full = calendar.events.length >= WORLD_LIMITS.events;
      return full ? calendar : { ...calendar, events: [...calendar.events, event] };
    });
    return full
      ? failure('calendario-cheio', `Cabem até ${WORLD_LIMITS.events} acontecimentos.`)
      : ok(undefined);
  }

  showEvent(campaignId: string, eventId: string, shared: boolean): Promise<void> {
    return this.change(campaignId, (calendar) => ({
      ...calendar,
      events: calendar.events.map((event) => (event.id === eventId ? { ...event, shared } : event)),
    }));
  }

  removeEvent(campaignId: string, eventId: string): Promise<void> {
    return this.change(campaignId, (calendar) => ({
      ...calendar,
      events: calendar.events.filter((event) => event.id !== eventId),
    }));
  }

  async remove(campaignId: string): Promise<void> {
    if (await this.isGameMaster(campaignId)) await this.calendars.deleteCampaign(campaignId);
  }

  private async change(
    campaignId: string,
    change: (calendar: WorldCalendar) => WorldCalendar,
  ): Promise<void> {
    if (!(await this.isGameMaster(campaignId))) return;
    await this.calendars.change(campaignId, (calendar) => calendar && change(calendar));
  }

  private async isGameMaster(campaignId: string): Promise<boolean> {
    const campaign = await this.campaigns.get(campaignId);
    return campaign !== undefined && roleOf(campaign, await this.device.getDeviceId()) === 'mestre';
  }
}
