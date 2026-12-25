import {
  addReply,
  changeSessions,
  err,
  isSessionOver,
  ok,
  roleOf,
  SESSION_DATE_LIMIT,
  SessionDateSchema,
  upcomingSessions,
  type Attendance,
  type Campaign,
  type CampaignRepository,
  type DeviceRepository,
  type Issue,
  type Result,
  type Schedule,
  type ScheduleRepository,
  type SessionDate,
} from '@tabula/domain';
import type { DiscordService } from './discord';
import type { Clock, IdGenerator } from './sheets';

const failure = (code: string, message: string): { ok: false; error: Issue } =>
  err({ code, path: [], message });

/** Uma sessão marcada, com a campanha dela. */
export interface AgendaItem {
  campaign: Campaign;
  schedule: Schedule;
  session: SessionDate;
  gm: boolean;
}

/**
 * As sessões marcadas. O Mestre marca; cada jogador diz se vai. A sessão ao vivo leva as mudanças
 * à mesa e `share`, aos amigos dela, mesmo com a mesa fechada.
 */
export class ScheduleService {
  constructor(
    private readonly schedules: ScheduleRepository,
    private readonly campaigns: CampaignRepository,
    private readonly device: DeviceRepository,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly share: (campaignId: string) => Promise<void>,
    private readonly discord: Pick<DiscordService, 'scheduled' | 'canceled'>,
  ) {}

  get(campaignId: string): Promise<Schedule | undefined> {
    return this.schedules.get(campaignId);
  }

  /**
   * O que vem pela frente em todas as campanhas deste aparelho, do mais próximo ao mais longe.
   * `me` vem de fora: criar o ID do aparelho grava, e consultas reativas só leem.
   */
  async agenda(me: string): Promise<AgendaItem[]> {
    const schedules = (await this.schedules.list()).filter((s) => s.sessions.length > 0);
    if (schedules.length === 0) return [];
    const now = this.clock.now();
    const items = await Promise.all(
      schedules.map(async (schedule) => {
        const campaign = await this.campaigns.get(schedule.campaignId);
        if (!campaign) return [];
        const gm = roleOf(campaign, me) === 'mestre';
        return upcomingSessions(schedule.sessions, now).map((session) => ({
          campaign,
          schedule,
          session,
          gm,
        }));
      }),
    );
    return items.flat().sort((a, b) => a.session.at - b.session.at);
  }

  /** O Mestre marca uma sessão ou, com `id`, muda uma marcada. */
  async save(
    campaignId: string,
    input: { id?: string; at: number; note?: string },
  ): Promise<Result<SessionDate, Issue>> {
    if (!(await this.isGameMaster(campaignId))) {
      return failure('nao-e-mestre', 'Só o Mestre marca as sessões.');
    }
    const note = input.note?.trim();
    const parsed = SessionDateSchema.safeParse({
      id: input.id ?? this.ids.newId(),
      at: input.at,
      ...(note && { note }),
    });
    if (!parsed.success) return failure('data-invalida', 'Escolha o dia e a hora.');
    const session = parsed.data;
    const now = this.clock.now();
    if (isSessionOver(session, now)) return failure('data-passada', 'Este dia já passou.');
    let full = false;
    let before: SessionDate | undefined;
    await this.schedules.change(campaignId, (schedule) => {
      before = schedule.sessions.find((s) => s.id === session.id);
      const others = upcomingSessions(schedule.sessions, now).filter((s) => s.id !== session.id);
      full = others.length >= SESSION_DATE_LIMIT;
      return full ? schedule : changeSessions(schedule, () => [...others, session], now);
    });
    if (full) {
      return failure('agenda-cheia', `Dá para marcar até ${SESSION_DATE_LIMIT} sessões.`);
    }
    this.send(campaignId);
    this.notify(this.discord.scheduled(campaignId, session, before));
    return ok(session);
  }

  async remove(campaignId: string, sessionId: string): Promise<void> {
    if (!(await this.isGameMaster(campaignId))) return;
    let removed: SessionDate | undefined;
    await this.schedules.change(campaignId, (schedule) => {
      removed = schedule.sessions.find((session) => session.id === sessionId);
      return changeSessions(
        schedule,
        (sessions) => sessions.filter((session) => session.id !== sessionId),
        this.clock.now(),
      );
    });
    this.send(campaignId);
    if (removed) this.notify(this.discord.canceled(campaignId, removed));
  }

  /** O jogador diz se vai. Sem conexão, a resposta segue quando houver. */
  async reply(campaignId: string, session: SessionDate, attendance: Attendance): Promise<void> {
    const userId = await this.device.getDeviceId();
    const campaign = await this.campaigns.get(campaignId);
    if (!campaign || roleOf(campaign, userId) !== 'jogador') return;
    const name = campaign.members.find((m) => m.userId === userId)?.displayName ?? 'Jogador';
    await this.schedules.change(campaignId, (schedule) => {
      const before = schedule.replies.find((r) => r.sessionId === session.id);
      return addReply(schedule, {
        sessionId: session.id,
        startsAt: session.at,
        attendance,
        at: Math.max(this.clock.now(), (before?.at ?? 0) + 1),
        userId,
        name,
      });
    });
    this.send(campaignId);
  }

  private send(campaignId: string): void {
    this.share(campaignId).catch((error: unknown) =>
      console.error('Falha ao mandar a agenda aos amigos', error),
    );
  }

  /** O aviso sai por trás: marcar a sessão não espera o Discord. */
  private notify(sending: Promise<void>): void {
    sending.catch((error: unknown) => console.error('Falha ao avisar no Discord', error));
  }

  private async isGameMaster(campaignId: string): Promise<boolean> {
    const campaign = await this.campaigns.get(campaignId);
    return campaign !== undefined && roleOf(campaign, await this.device.getDeviceId()) === 'mestre';
  }
}
